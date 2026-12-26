// ElectroLab Pro — Main Bootstrap, Simulation Loop & Service Worker Registration

import {
  state, on, buildNetlist, detectSimMode, loadCircuitData, formatEng,
} from './state.js';
import { COMPONENT_DEFS } from './components.js';
import { initCanvas, renderAll, fitCircuitToView, stepCurrentDotAnimation } from './canvas.js';
import { runDCSolver } from './dcSolver.js';
import { TransientSolver } from './transientSolver.js';
import { LogicEngine } from './logicEngine.js';
import { Oscilloscope } from './scope.js';
import { TEMPLATES } from './templates.js';
import { loadAutoSave, scheduleAutoSave } from './storage.js';
import {
  initUI, showToast, updateModePill, updateSimStatusUI, refreshNodesTab,
} from './ui.js';

const transientSolver = new TransientSolver();
const logicEngine = new LogicEngine();
let scope = null;
let rafId = null;
let lastFrameTime = 0;
let lastRenderTime = 0;

function registerSW() {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
}

function rebuildNetlistAndMode() {
  buildNetlist(COMPONENT_DEFS);
  detectSimMode(COMPONENT_DEFS);
  updateModePill();
}

function runSingleStep(dtRealSec = 0.016) {
  rebuildNetlistAndMode();
  state.simError = null;

  if (state.activeSimMode === 'dc') {
    const res = runDCSolver(state.components, state.netlist);
    state.dcResult = res;
    if (res.error) {
      state.simError = res.error;
      state.simRunning = false;
      showToast(res.error, 'error');
    }
  } else if (state.activeSimMode === 'transient') {
    // Sub-step transient solver for crisp AC waveforms
    const dt = 0.0002; // 200 µs step
    const subSteps = 4;
    let res = null;
    for (let i = 0; i < subSteps; i++) {
      res = transientSolver.step(state.components, state.netlist, dt, state.integrationMethod);
      if (res.error) break;
      transientSolver.recordScopeSamples(state, res);
    }
    state.dcResult = res;
    state.simTime = transientSolver.time;
    if (res?.error) {
      state.simError = res.error;
      state.simRunning = false;
      showToast(res.error, 'error');
    }
  } else if (state.activeSimMode === 'logic') {
    logicEngine.tickClocks(state.components, dtRealSec);
    state.logicResult = logicEngine.evaluate(state.components, state.netlist);
    state.simTime += dtRealSec;
    recordLogicSamples();
  }

  updateSimStatusUI();
  updateTimeReadout();
}

function recordLogicSamples() {
  if (!state.logicResult?.netValues) return;
  const MAX_LOGIC_SAMPLES = 240;
  const push = (label, val) => {
    if (!state.logicSamples.has(label)) state.logicSamples.set(label, []);
    const arr = state.logicSamples.get(label);
    arr.push({ t: state.simTime, v: val === 1 ? 1 : val === 0 ? 0 : 'X' });
    if (arr.length > MAX_LOGIC_SAMPLES) arr.shift();
  };
  const getPinVal = (compId, pinId) => {
    const net = state.netlist.pinToNet.get(`${compId}:${pinId}`);
    return state.logicResult.netValues.get(net) ?? 'X';
  };

  for (const c of state.components) {
    if (c.type === 'clock') push(c.ref, c.params?.value ? 1 : 0);
    else if (c.type === 'counter_4bit' || c.type === 'shift_reg') {
      push(`${c.ref}.Q0`, getPinVal(c.id, 'q0'));
      push(`${c.ref}.Q1`, getPinVal(c.id, 'q1'));
      push(`${c.ref}.Q2`, getPinVal(c.id, 'q2'));
      push(`${c.ref}.Q3`, getPinVal(c.id, 'q3'));
    } else if (c.type === 'ff_d' || c.type === 'ff_jk' || c.type === 'ff_t') {
      push(`${c.ref}.Q`, getPinVal(c.id, 'q'));
    } else if (c.type === 'logic_probe') {
      push(c.ref, getPinVal(c.id, 'in'));
    }
  }
}

function updateTimeReadout() {
  const el = document.getElementById('sim-time-readout');
  if (!el) return;
  if (state.activeSimMode === 'dc') {
    el.textContent = 'DC Steady';
  } else {
    el.textContent = `t = ${formatEng(state.simTime, 's', 2)}`;
  }
}

function simLoop(now) {
  if (!state.simRunning) {
    rafId = null;
    return;
  }
  const dtReal = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
  lastFrameTime = now;

  runSingleStep(dtReal);

  // Smooth animated current flow dots every frame
  stepCurrentDotAnimation(dtReal);

  // Refresh SVG labels/LEDs & Scope at ~15 fps to stay battery-friendly on Android
  if (now - lastRenderTime > 65) {
    lastRenderTime = now;
    renderAll();
    scope?.render();
    refreshNodesTab();
  }

  rafId = requestAnimationFrame(simLoop);
}

function toggleRun() {
  state.simRunning = !state.simRunning;
  state.simError = null;
  if (state.simRunning) {
    rebuildNetlistAndMode();
    if (state.activeSimMode === 'transient' && transientSolver.time === 0) {
      state.scopeSamples.clear();
    }
    lastFrameTime = performance.now();
    lastRenderTime = 0;
    runSingleStep(0.016);
    renderAll();
    scope?.render();
    refreshNodesTab();
    if (!rafId) rafId = requestAnimationFrame(simLoop);
    showToast(`بدأت المحاكاة (${state.activeSimMode.toUpperCase()})`);
  } else {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    renderAll();
  }
  updateSimStatusUI();
}

function stepOnce() {
  state.simRunning = false;
  if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
  runSingleStep(0.05);
  renderAll();
  scope?.render();
  refreshNodesTab();
}

function resetSim() {
  state.simRunning = false;
  if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
  transientSolver.reset();
  logicEngine.reset();
  for (const c of state.components) {
    if (c.type === 'fuse') c._blown = false;
    if (c.type === 'ne555') c._q555 = 1;
    if (c.type === 'relay_spdt') c._energized = false;
  }
  state.simTime = 0;
  state.simError = null;
  state.dcResult = null;
  state.logicResult = null;
  state.scopeSamples.clear();
  state.logicSamples.clear();
  rebuildNetlistAndMode();
  updateSimStatusUI();
  updateTimeReadout();
  renderAll();
  scope?.render();
  refreshNodesTab();
}

function bootstrap() {
  registerSW();

  const scopeCanvas = document.getElementById('scope-canvas');
  const scopeStats = document.getElementById('scope-stats');
  scope = new Oscilloscope(scopeCanvas, scopeStats);

  initUI(scope, {
    toggleRun,
    stepOnce,
    resetSim,
    onModeChanged: () => {
      resetSim();
      showToast(`وضع المحاكاة: ${state.simModeSetting.toUpperCase()}`);
    },
    onCircuitEdited: () => {
      rebuildNetlistAndMode();
      if (state.simRunning && state.activeSimMode === 'dc') {
        runSingleStep(0);
      } else if (state.activeSimMode === 'logic') {
        state.logicResult = logicEngine.evaluate(state.components, state.netlist);
      }
      renderAll();
      refreshNodesTab();
    },
  });

  // Load autosaved circuit or default Voltage Divider template
  const saved = loadAutoSave();
  if (saved) {
    loadCircuitData(saved, saved.name || 'Saved Circuit', true);
  } else {
    const defTpl = TEMPLATES[0];
    loadCircuitData(defTpl.data, defTpl.subEn, true);
  }

  initCanvas(document.getElementById('schematic-svg'));
  fitCircuitToView();
  rebuildNetlistAndMode();

  // Compute initial DC/logic preview so values look alive right away
  if (state.activeSimMode === 'dc') {
    state.dcResult = runDCSolver(state.components, state.netlist);
  } else if (state.activeSimMode === 'logic') {
    state.logicResult = logicEngine.evaluate(state.components, state.netlist);
  }
  renderAll();
  scope.render();
  refreshNodesTab();

  on('circuitChanged', () => {
    rebuildNetlistAndMode();
    scheduleAutoSave();
    if (state.activeSimMode === 'logic') {
      state.logicResult = logicEngine.evaluate(state.components, state.netlist);
    } else if (state.activeSimMode === 'dc' && !state.simRunning) {
      state.dcResult = runDCSolver(state.components, state.netlist);
    }
    renderAll();
  });

  window.addEventListener('resize', () => {
    scope?.render();
  });
}

bootstrap();

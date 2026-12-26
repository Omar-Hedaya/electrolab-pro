// Touch-First Schematic Canvas: Pan, Pinch-Zoom, Snap-to-Grid, Auto-Route Wires, Current Dots

import {
  state, emit, snap, genId, genRef, pushHistory,
  getPinWorldPos, pinKey, formatEng, GRID_SIZE,
} from './state.js';
import { COMPONENT_DEFS } from './components.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

let svgEl, worldGroup, layerWires, layerDots, layerComps, layerNodes, layerOverlay;
let wireStartPin = null; // { compId, pin }
let dragInfo = null;     // active pointer drag state
let activePointers = new Map();
let pinchState = null;
let animPhase = 0;
let lastTapTime = 0;
let lastTapCompId = null;

function el(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, v);
  }
  return node;
}

export function initCanvas(svgElement) {
  svgEl = svgElement;
  worldGroup = svgEl.querySelector('#world-group');
  layerWires = svgEl.querySelector('#layer-wires');
  layerDots = svgEl.querySelector('#layer-current-dots');
  layerComps = svgEl.querySelector('#layer-components');
  layerNodes = svgEl.querySelector('#layer-nodes');
  layerOverlay = svgEl.querySelector('#layer-overlay');

  centerView();
  bindPointerEvents();
  renderAll();
}

export function centerView() {
  if (!svgEl) return;
  const rect = svgEl.getBoundingClientRect();
  state.view.x = Math.round(rect.width / 2);
  state.view.y = Math.round(rect.height / 2);
  state.view.zoom = 1;
  applyViewTransform();
}

export function fitCircuitToView() {
  if (!svgEl || state.components.length === 0) {
    centerView();
    return;
  }
  const rect = svgEl.getBoundingClientRect();
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const c of state.components) {
    minX = Math.min(minX, c.x - 60);
    maxX = Math.max(maxX, c.x + 60);
    minY = Math.min(minY, c.y - 60);
    maxY = Math.max(maxY, c.y + 60);
  }
  const w = Math.max(200, maxX - minX);
  const h = Math.max(200, maxY - minY);
  const zoom = Math.max(0.4, Math.min(1.35, Math.min((rect.width - 40) / w, (rect.height - 60) / h)));
  state.view.zoom = zoom;
  state.view.x = rect.width / 2 - ((minX + maxX) / 2) * zoom;
  state.view.y = rect.height / 2 - ((minY + maxY) / 2) * zoom;
  applyViewTransform();
  emit('viewChanged');
}

export function resetZoom() {
  fitCircuitToView();
}

export function applyViewTransform() {
  if (!worldGroup) return;
  worldGroup.setAttribute('transform', `translate(${state.view.x}, ${state.view.y}) scale(${state.view.zoom})`);
}

export function clientToWorld(clientX, clientY) {
  const rect = svgEl.getBoundingClientRect();
  return {
    x: (clientX - rect.left - state.view.x) / state.view.zoom,
    y: (clientY - rect.top - state.view.y) / state.view.zoom,
  };
}

export function addComponentAtCenter(type) {
  const def = COMPONENT_DEFS[type];
  if (!def) return null;
  const rect = svgEl.getBoundingClientRect();
  const center = clientToWorld(rect.left + rect.width / 2, rect.top + rect.height / 2);
  // Slight offset if stacking
  const offset = (state.components.length % 5) * 20;
  const comp = {
    id: genId('c'),
    type,
    ref: genRef(def.refPrefix),
    x: snap(center.x + offset),
    y: snap(center.y + offset),
    rotation: 0,
    params: structuredClone(def.defaults || {}),
  };
  state.components.push(comp);
  state.selectedIds.clear();
  state.selectedIds.add(comp.id);
  state.selectedWireId = null;
  pushHistory();
  renderAll();
  emit('selectionChanged');
  return comp;
}

export function rotateSelected() {
  if (state.selectedIds.size === 0) return;
  for (const id of state.selectedIds) {
    const c = state.components.find((x) => x.id === id);
    if (c) c.rotation = ((c.rotation || 0) + 90) % 360;
  }
  pushHistory();
  renderAll();
}

export function flipSelected(axis = 'x') {
  if (state.selectedIds.size === 0) return;
  for (const id of state.selectedIds) {
    const c = state.components.find((x) => x.id === id);
    if (!c) continue;
    if (axis === 'y') c.flipY = !c.flipY;
    else c.flipX = !c.flipX;
  }
  pushHistory();
  renderAll();
}

export function duplicateSelected() {
  if (state.selectedIds.size === 0) return;
  const newIds = new Set();
  for (const id of state.selectedIds) {
    const orig = state.components.find((x) => x.id === id);
    if (!orig) continue;
    const def = COMPONENT_DEFS[orig.type];
    const copy = {
      id: genId('c'),
      type: orig.type,
      ref: genRef(def.refPrefix),
      x: snap(orig.x + GRID_SIZE * 3),
      y: snap(orig.y + GRID_SIZE * 3),
      rotation: orig.rotation || 0,
      params: structuredClone(orig.params || {}),
    };
    state.components.push(copy);
    newIds.add(copy.id);
  }
  state.selectedIds = newIds;
  state.selectedWireId = null;
  pushHistory();
  renderAll();
  emit('selectionChanged');
}

export function deleteSelected() {
  let changed = false;
  if (state.selectedWireId) {
    state.wires = state.wires.filter((w) => w.id !== state.selectedWireId);
    state.selectedWireId = null;
    changed = true;
  }
  if (state.selectedIds.size > 0) {
    const ids = state.selectedIds;
    state.components = state.components.filter((c) => !ids.has(c.id));
    state.wires = state.wires.filter((w) => !ids.has(w.from.compId) && !ids.has(w.to.compId));
    state.selectedIds.clear();
    changed = true;
  }
  if (changed) {
    pushHistory();
    renderAll();
    emit('selectionChanged');
  }
}

export function cancelWireDraft() {
  wireStartPin = null;
  layerOverlay.innerHTML = '';
  renderAll();
}

// Compute orthogonal Manhattan polyline between two pin positions
export function computeAutoRoute(p1, p2) {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  if (Math.abs(dx) < 1 || Math.abs(dy) < 1) {
    return [p1, p2];
  }
  // Clean L-bend or Z-bend routing
  if (Math.abs(dx) >= Math.abs(dy)) {
    const midX = snap((p1.x + p2.x) / 2);
    return [p1, { x: midX, y: p1.y }, { x: midX, y: p2.y }, p2];
  } else {
    const midY = snap((p1.y + p2.y) / 2);
    return [p1, { x: p1.x, y: midY }, { x: p2.x, y: midY }, p2];
  }
}

function pointsToPath(pts) {
  return pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
}

function findPinPos(compId, pinId) {
  const comp = state.components.find((c) => c.id === compId);
  if (!comp) return null;
  const def = COMPONENT_DEFS[comp.type];
  const pinDef = def?.pins.find((p) => p.id === pinId);
  if (!pinDef) return null;
  return getPinWorldPos(comp, pinDef);
}

// Compute per-component simulation display metadata
function getCompSimInfo(comp) {
  const info = {};
  const dc = state.dcResult;
  const lg = state.logicResult;
  const def = COMPONENT_DEFS[comp.type];
  if (!def) return info;

  if (dc && dc.compResults?.has(comp.id)) {
    const r = dc.compResults.get(comp.id);
    if (r.power != null) info.power = r.power;
    if (r.current != null) info.current = r.current;
    if (comp.type === 'led') {
      info.glow = Math.max(0, Math.min(1, (r.current || 0) / 0.02));
    }
    if (comp.type === 'lamp') {
      const rated = Math.max(0.05, Number(comp.params?.ratedPower) || 0.5);
      info.glow = Math.max(0, Math.min(1, Math.abs(r.power || 0) / rated));
    }
    if (comp.type === 'buzzer') {
      const vth = Number(comp.params?.vThreshold) || 3;
      info.active = Math.abs(r.voltage || 0) >= vth;
    }
    if (comp.type === 'fuse') {
      info.blown = Boolean(comp._blown);
    }
    if (comp.type === 'relay_spdt') {
      info.energized = Boolean(comp._energized);
    }
    if (comp.type === 'voltmeter') {
      const vp = dc.nodeVoltages.get(state.netlist.pinToNet.get(pinKey(comp.id, '+'))) ?? 0;
      const vn = dc.nodeVoltages.get(state.netlist.pinToNet.get(pinKey(comp.id, '-'))) ?? 0;
      info.reading = formatEng(vp - vn, 'V');
    }
    if (comp.type === 'ammeter') {
      info.reading = formatEng(r.current ?? 0, 'A');
    }
    if (comp.type === 'wattmeter') {
      info.reading = formatEng(r.power ?? 0, 'W');
    }
  } else if (comp.type === 'voltmeter' && dc) {
    const vp = dc.nodeVoltages.get(state.netlist.pinToNet.get(pinKey(comp.id, '+'))) ?? 0;
    const vn = dc.nodeVoltages.get(state.netlist.pinToNet.get(pinKey(comp.id, '-'))) ?? 0;
    info.reading = formatEng(vp - vn, 'V');
  }

  if (lg) {
    if (comp.type === 'logic_probe') {
      const net = state.netlist.pinToNet.get(pinKey(comp.id, 'in'));
      info.logicVal = lg.netValues.get(net) ?? 'X';
    }
    if (comp.type === 'seven_seg') {
      const b0 = lg.netValues.get(state.netlist.pinToNet.get(pinKey(comp.id, 'd0'))) === 1 ? 1 : 0;
      const b1 = lg.netValues.get(state.netlist.pinToNet.get(pinKey(comp.id, 'd1'))) === 1 ? 2 : 0;
      const b2 = lg.netValues.get(state.netlist.pinToNet.get(pinKey(comp.id, 'd2'))) === 1 ? 4 : 0;
      const b3 = lg.netValues.get(state.netlist.pinToNet.get(pinKey(comp.id, 'd3'))) === 1 ? 8 : 0;
      info.hexVal = b0 | b1 | b2 | b3;
    }
    if (comp.type === 'counter_4bit' || comp.type === 'counter_bcd') {
      info.count = lg.compStates?.get(comp.id)?.count ?? 0;
    }
    if (comp.type === 'shift_reg') {
      info.bits = lg.compStates?.get(comp.id)?.bits ?? '0000';
    }
  }
  return info;
}

export function renderAll() {
  if (!svgEl) return;
  applyViewTransform();
  renderWires();
  renderComponents();
  renderNodeBadges();
  renderCurrentDots();
  const emptyHint = document.getElementById('canvas-empty-hint');
  if (emptyHint) {
    emptyHint.classList.toggle('hidden', state.components.length > 0);
  }
}

function renderWires() {
  layerWires.innerHTML = '';
  const lg = state.logicResult;
  const junctionCount = new Map();

  for (const w of state.wires) {
    const p1 = findPinPos(w.from.compId, w.from.pin);
    const p2 = findPinPos(w.to.compId, w.to.pin);
    if (!p1 || !p2) continue;

    const pts = computeAutoRoute(p1, p2);
    w._pts = pts; // cache for current dot animation
    const d = pointsToPath(pts);

    const k1 = `${p1.x},${p1.y}`;
    const k2 = `${p2.x},${p2.y}`;
    junctionCount.set(k1, (junctionCount.get(k1) || 0) + 1);
    junctionCount.set(k2, (junctionCount.get(k2) || 0) + 1);

    let cls = 'wire-path';
    if (w.id === state.selectedWireId) cls += ' selected';
    else if (state.activeSimMode === 'logic' && lg) {
      const net = state.netlist.pinToNet.get(pinKey(w.from.compId, w.from.pin));
      const lv = lg.netValues.get(net);
      if (lv === 1) cls += ' logic-high';
      else if (lv === 0) cls += ' logic-low';
      else cls += ' logic-x';
    }

    const hit = el('path', { d, class: 'wire-hit', 'data-wire-id': w.id });
    const path = el('path', { d, class: cls });
    layerWires.appendChild(path);
    layerWires.appendChild(hit);
  }

  // Draw junction dots where >= 3 wires meet
  for (const [k, count] of junctionCount.entries()) {
    if (count >= 2) {
      const [x, y] = k.split(',').map(Number);
      layerWires.appendChild(el('circle', { cx: x, cy: y, r: 3.5, class: 'node-dot' }));
    }
  }
}

function renderComponents() {
  layerComps.innerHTML = '';

  for (const comp of state.components) {
    const def = COMPONENT_DEFS[comp.type];
    if (!def) continue;

    const g = el('g', {
      class: `comp-group${state.selectedIds.has(comp.id) ? ' selected' : ''}`,
      transform: `translate(${comp.x}, ${comp.y})`,
      'data-comp-id': comp.id,
    });

    // Selection dashed highlight box
    if (state.selectedIds.has(comp.id)) {
      g.appendChild(el('rect', {
        class: 'comp-sel-box',
        x: -44, y: -44, width: 88, height: 88, rx: 10,
      }));
    }

    // Rotated symbol group
    const sx = comp.flipX ? -1 : 1;
    const sy = comp.flipY ? -1 : 1;
    const symGroup = el('g', { transform: `rotate(${comp.rotation || 0}) scale(${sx}, ${sy})` });
    const simInfo = getCompSimInfo(comp);
    symGroup.innerHTML = def.svg(comp.params, simInfo);
    g.appendChild(symGroup);

    // Orientation-aware component reference & value labels (kept upright & strictly LTR)
    if (comp.type !== 'gnd' && comp.type !== 'junction') {
      const nativelyVertical =
        comp.type === 'v_dc' || comp.type === 'i_dc' ||
        comp.type === 'v_ac' || comp.type === 'v_pulse' ||
        comp.type === 'voltmeter';
      const rotMod = ((comp.rotation || 0) % 180 + 180) % 180;
      const isVertical = nativelyVertical ? rotMod === 0 : rotMod !== 0;

      const isVeryTallIC = comp.type === 'dec_3to8' || comp.type === 'adder_4bit' || comp.type === 'comp_4bit' || comp.type === 'bcd_7seg' || comp.type === 'mux_8to1' || comp.type === 'enc_8to3' || comp.type === 'ic_74ls161';
      const isTallIC = comp.type === 'counter_4bit' || comp.type === 'counter_bcd' || comp.type === 'seven_seg' || comp.type === 'shift_reg' || comp.type === 'dec_2to4' || comp.type === 'mux_4to1' || comp.type === 'dip_switch4' || comp.type === 'ne555' || comp.type === 'ic_74ls75' || comp.type === 'ic_74ls155' || comp.type === 'hex_keypad';
      const isFlipFlop = comp.type === 'ff_d' || comp.type === 'ff_jk' || comp.type === 'ff_t';
      const isDepSource = comp.type === 'vcvs' || comp.type === 'vccs' || comp.type === 'ccvs' || comp.type === 'cccs';
      const isCircleBody = nativelyVertical || comp.type === 'ammeter' || comp.type === 'wattmeter' || comp.type === 'npn' || comp.type === 'pnp';

      const valStr = def.formatVal(comp.params, simInfo);
      const showVal = Boolean(valStr && comp.type !== 'voltmeter');
      const showPower = Boolean(
        state.dcResult && simInfo.power != null && Math.abs(simInfo.power) > 1e-6 &&
        (comp.type === 'resistor' || comp.type === 'led' || comp.type === 'diode' || comp.type === 'zener' || comp.type === 'lamp')
      );

      if (isVertical) {
        // Place all labels cleanly to the right side of vertical components
        const sideX =
          comp.type === 'voltmeter' ? 32 :
          isVeryTallIC ? 88 :
          isTallIC ? 50 :
          isFlipFlop ? 42 :
          isDepSource ? 46 :
          isCircleBody ? 30 :
          comp.type === 'potentiometer' ? 32 :
          22;
        const lines = [{ text: comp.ref, cls: 'comp-label-ref' }];
        if (showVal) lines.push({ text: valStr, cls: 'comp-label-val' });
        if (showPower) lines.push({ text: formatEng(Math.abs(simInfo.power), 'W', 1), cls: 'comp-power-readout' });

        const lineStep = 12;
        const startY = -((lines.length - 1) * lineStep) / 2 + 3;
        lines.forEach((ln, idx) => {
          const t = el('text', {
            x: sideX,
            y: startY + idx * lineStep,
            'text-anchor': 'start',
            class: ln.cls,
          });
          t.textContent = ln.text;
          g.appendChild(t);
        });
      } else {
        // Horizontal: reference above body, value & power below body
        const labelY = comp.type === 'adder_4bit' ? -99 : isVeryTallIC ? -89 : comp.type === 'ne555' ? -68 : isTallIC ? -51 : isFlipFlop ? -43 : isDepSource ? -29 : comp.type === 'opamp' ? -36 : comp.type === 'voltmeter' ? -31 : -28;
        const valY = comp.type === 'adder_4bit' ? 102 : comp.type === 'mux_8to1' ? 112 : isVeryTallIC ? 94 : comp.type === 'ne555' ? 72 : comp.type === 'mux_4to1' ? 72 : isTallIC ? 56 : isFlipFlop ? 48 : isDepSource ? 31 : comp.type === 'opamp' ? 42 : 36;

        const refText = el('text', {
          x: 0,
          y: labelY,
          'text-anchor': 'middle',
          class: 'comp-label-ref',
        });
        refText.textContent = comp.ref;
        g.appendChild(refText);

        if (showVal) {
          const valText = el('text', {
            x: 0,
            y: valY,
            'text-anchor': 'middle',
            class: 'comp-label-val',
          });
          valText.textContent = valStr;
          g.appendChild(valText);
        }

        if (showPower) {
          const pText = el('text', {
            x: 0,
            y: valY + 12,
            'text-anchor': 'middle',
            class: 'comp-power-readout',
          });
          pText.textContent = formatEng(Math.abs(simInfo.power), 'W', 1);
          g.appendChild(pText);
        }
      }
    }

    // Pins & generous touch hit targets
    for (const p of def.pins) {
      const wp = getPinWorldPos(comp, p);
      const lx = wp.x - comp.x;
      const ly = wp.y - comp.y;
      const isWireStart = wireStartPin && wireStartPin.compId === comp.id && wireStartPin.pin === p.id;
      const circle = el('circle', {
        cx: lx, cy: ly, r: isWireStart ? 6 : 3.5,
        class: `pin-circle${isWireStart ? ' active' : ''}`,
      });
      const hit = el('circle', {
        cx: lx, cy: ly, r: 16,
        class: 'pin-hit',
        'data-pin-comp': comp.id,
        'data-pin-id': p.id,
      });
      g.appendChild(circle);
      g.appendChild(hit);
    }

    layerComps.appendChild(g);
  }
}

function renderNodeBadges() {
  layerNodes.innerHTML = '';
  if (!state.showNodeLabels || !state.netlist?.nets) return;

  const shownNets = new Set();
  for (const w of state.wires) {
    const netId = state.netlist.pinToNet.get(pinKey(w.from.compId, w.from.pin));
    if (netId == null || netId === 0 || shownNets.has(netId)) continue;
    shownNets.add(netId);

    const p1 = findPinPos(w.from.compId, w.from.pin);
    if (!p1) continue;
    const v = state.dcResult?.nodeVoltages?.get(netId);
    const label = v != null ? `N${netId}: ${formatEng(v, 'V', 2)}` : `N${netId}`;
    const width = Math.max(26, label.length * 5.8 + 8);
    const bg = el('rect', {
      x: p1.x - width / 2, y: p1.y - 22, width, height: 14, rx: 4,
      class: 'node-badge-bg',
    });
    const txt = el('text', {
      x: p1.x, y: p1.y - 12, 'text-anchor': 'middle', class: 'node-badge-text',
    });
    txt.textContent = label;
    layerNodes.appendChild(bg);
    layerNodes.appendChild(txt);
  }
}

export function stepCurrentDotAnimation(dtSec) {
  if ((!state.showCurrentDots && !state.showCurrentArrows) || state.activeSimMode === 'logic') {
    if (layerDots) layerDots.innerHTML = '';
    return;
  }
  if (state.simRunning) animPhase = (animPhase + dtSec * 1.4) % 1;
  renderCurrentDots();
}

function renderCurrentDots() {
  if (!layerDots) return;
  layerDots.innerHTML = '';
  if ((!state.showCurrentDots && !state.showCurrentArrows) || !state.dcResult || state.activeSimMode === 'logic') return;
  if (!state.simRunning && !state.showCurrentArrows) return;

  const nodeV = state.dcResult.nodeVoltages;
  if (!nodeV) return;

  for (const w of state.wires) {
    const pts = w._pts;
    if (!pts || pts.length < 2) continue;

    // Estimate direction by comparing connected component voltages
    const compA = state.components.find((c) => c.id === w.from.compId);
    const compB = state.components.find((c) => c.id === w.to.compId);
    const rA = compA ? state.dcResult.compResults?.get(compA.id) : null;
    const rB = compB ? state.dcResult.compResults?.get(compB.id) : null;
    const mag = Math.max(Math.abs(rA?.current || 0), Math.abs(rB?.current || 0));
    if (mag < 1e-6) continue;

    // Speed scales gently with log current
    const speed = Math.min(2.2, 0.35 + Math.log10(1 + mag * 1000) * 0.45);
    const dir = ((rA?.current ?? rB?.current ?? 0) >= 0) ? 1 : -1;

    // Total path length
    let totalLen = 0;
    const segs = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const len = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
      if (len > 0) {
        segs.push({ a: pts[i], b: pts[i + 1], len, start: totalLen });
        totalLen += len;
      }
    }
    if (totalLen < 24) continue;

    if (state.showCurrentDots && state.simRunning) {
      const spacing = 36;
      const offset = ((animPhase * speed * dir) % 1 + 1) % 1;
      for (let d = offset * spacing; d < totalLen; d += spacing) {
        const seg = segs.find((s) => d >= s.start && d <= s.start + s.len);
        if (!seg) continue;
        const t = (d - seg.start) / seg.len;
        const x = seg.a.x + (seg.b.x - seg.a.x) * t;
        const y = seg.a.y + (seg.b.y - seg.a.y) * t;
        layerDots.appendChild(el('circle', { cx: x, cy: y, r: 2.8, class: 'current-dot' }));
      }
    }
    if (state.showCurrentArrows) {
      const midDist = totalLen / 2;
      const seg = segs.find((s) => midDist >= s.start && midDist <= s.start + s.len) || segs[0];
      const t = seg.len > 0 ? (midDist - seg.start) / seg.len : 0.5;
      const mx = seg.a.x + (seg.b.x - seg.a.x) * t;
      const my = seg.a.y + (seg.b.y - seg.a.y) * t;
      const ang = Math.atan2(dir * (seg.b.y - seg.a.y), dir * (seg.b.x - seg.a.x)) * 180 / Math.PI;
      const arrowG = el('g', { transform: `translate(${mx},${my}) rotate(${ang})` });
      arrowG.appendChild(el('polygon', { points: '5,0 -4,-3.5 -4,3.5', fill: '#facc15', stroke: '#0b1220', 'stroke-width': '0.6' }));
      layerDots.appendChild(arrowG);
      const lbl = el('text', { x: mx, y: my - 7, 'text-anchor': 'middle', class: 'comp-power-readout' });
      lbl.textContent = formatEng(mag, 'A', 1);
      layerDots.appendChild(lbl);
    }
  }
}

// ---------- Pointer / Touch Gesture Engine ----------
let longPressTimer = null;
function startLongPressHint(fn) {
  cancelLongPressHint();
  longPressTimer = setTimeout(() => {
    longPressTimer = null;
    try { fn(); } catch { /* ignore */ }
  }, 450);
}
function cancelLongPressHint() {
  if (longPressTimer) {
    clearTimeout(longPressTimer);
    longPressTimer = null;
  }
}

function bindPointerEvents() {
  svgEl.addEventListener('pointerdown', onPointerDown);
  svgEl.addEventListener('pointermove', onPointerMove);
  svgEl.addEventListener('pointerup', onPointerUp);
  svgEl.addEventListener('pointercancel', onPointerUp);
  svgEl.addEventListener('wheel', onWheel, { passive: false });
}

function onWheel(e) {
  e.preventDefault();
  const factor = e.deltaY < 0 ? 1.1 : 0.9;
  const rect = svgEl.getBoundingClientRect();
  const mx = e.clientX - rect.left;
  const my = e.clientY - rect.top;
  const nextZoom = Math.max(0.35, Math.min(2.6, state.view.zoom * factor));
  state.view.x = mx - ((mx - state.view.x) / state.view.zoom) * nextZoom;
  state.view.y = my - ((my - state.view.y) / state.view.zoom) * nextZoom;
  state.view.zoom = nextZoom;
  applyViewTransform();
  emit('viewChanged');
}

function onPointerDown(e) {
  svgEl.setPointerCapture(e.pointerId);
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

  // Pinch-to-zoom with 2 fingers
  if (activePointers.size === 2) {
    const pts = Array.from(activePointers.values());
    const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
    const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
    pinchState = { dist, mid, startZoom: state.view.zoom, startView: { ...state.view } };
    dragInfo = null;
    return;
  }

  const target = e.target;
  const world = clientToWorld(e.clientX, e.clientY);

  // Check pin tap (works in wire mode OR select mode directly for effortless touch wiring)
  const pinCompId = target.getAttribute?.('data-pin-comp');
  const pinId = target.getAttribute?.('data-pin-id');
  if (pinCompId && pinId) {
    startLongPressHint(() => {
      const netId = state.netlist.pinToNet.get(pinKey(pinCompId, pinId));
      const lbl = netId === 0 ? 'GND' : `N${netId}`;
      const v = state.dcResult?.nodeVoltages?.get(netId);
      const lv = state.logicResult?.netValues?.get(netId);
      if (state.activeSimMode === 'logic' && lv != null) {
        emit('quickHint', `<strong>${lbl}</strong> · Logic = <strong>${lv}</strong>`);
      } else if (v != null) {
        emit('quickHint', `<strong>${lbl}</strong> · V = <strong>${formatEng(v, 'V', 3)}</strong>`);
      }
    });
    handlePinTap(pinCompId, pinId);
    return;
  }

  // Check wire tap (T-junction in wire mode / active draft, select in select mode)
  const wireId = target.getAttribute?.('data-wire-id');
  if (wireId) {
    if (state.tool === 'wire' || wireStartPin) {
      const targetWire = state.wires.find((w) => w.id === wireId);
      if (targetWire) {
        const jx = snap(world.x);
        const jy = snap(world.y);
        const jComp = {
          id: genId('j'),
          type: 'junction',
          ref: genRef('J'),
          x: jx,
          y: jy,
          rotation: 0,
          params: {},
        };
        state.components.push(jComp);
        // Split existing wire into two wires connected through junction:1
        state.wires = state.wires.filter((w) => w.id !== wireId);
        state.wires.push({ id: genId('w'), from: { ...targetWire.from }, to: { compId: jComp.id, pin: '1' } });
        state.wires.push({ id: genId('w'), from: { compId: jComp.id, pin: '1' }, to: { ...targetWire.to } });
        pushHistory();
        handlePinTap(jComp.id, '1');
        return;
      }
    } else if (state.tool === 'select') {
      state.selectedWireId = wireId;
      state.selectedIds.clear();
      renderAll();
      emit('selectionChanged');
      return;
    }
  }

  // Check component tap/drag
  const compGroup = target.closest?.('[data-comp-id]');
  if (compGroup && state.tool === 'select') {
    const compId = compGroup.getAttribute('data-comp-id');
    const comp = state.components.find((c) => c.id === compId);
    if (!comp) return;

    startLongPressHint(() => {
      const r = state.dcResult?.compResults?.get(comp.id);
      if (comp.type === 'resistor') {
        const R = Number(comp.params?.resistance) || 1000;
        const V = r?.voltage ?? 0;
        const I = r?.current ?? 0;
        const P = Math.abs(r?.power ?? 0);
        emit('quickHint', `<strong>${comp.ref}</strong> (Ohm's Law)<br/>V = ${formatEng(V, 'V', 2)} · I = ${formatEng(I, 'A', 2)}<br/>R = ${formatEng(R, 'Ω', 1)} · P = ${formatEng(P, 'W', 2)}`);
      } else if (r) {
        emit('quickHint', `<strong>${comp.ref}</strong><br/>V = ${formatEng(r.voltage ?? 0, 'V', 2)} · I = ${formatEng(r.current ?? 0, 'A', 2)}<br/>P = ${formatEng(Math.abs(r.power ?? 0), 'W', 2)}`);
      }
    });

    if (state.multiSelect) {
      if (state.selectedIds.has(compId)) state.selectedIds.delete(compId);
      else state.selectedIds.add(compId);
    } else if (!state.selectedIds.has(compId)) {
      state.selectedIds.clear();
      state.selectedIds.add(compId);
    }
    state.selectedWireId = null;

    // Save initial positions of all selected components for group drag
    const origins = new Map();
    for (const id of state.selectedIds) {
      const c = state.components.find((x) => x.id === id);
      if (c) origins.set(id, { x: c.x, y: c.y });
    }
    dragInfo = {
      type: 'comp',
      compId,
      startWorld: world,
      origins,
      moved: false,
      startTime: performance.now(),
    };
    renderAll();
    emit('selectionChanged');
    return;
  }

  // Background pan
  if (state.tool === 'wire' && wireStartPin) {
    cancelWireDraft();
  }
  state.selectedIds.clear();
  state.selectedWireId = null;
  dragInfo = {
    type: 'pan',
    startClient: { x: e.clientX, y: e.clientY },
    startView: { ...state.view },
    moved: false,
  };
  renderAll();
  emit('selectionChanged');
}

function handlePinTap(compId, pinId) {
  if (!wireStartPin) {
    wireStartPin = { compId, pin: pinId };
    renderAll();
    emit('wireDraft', { active: true });
    return;
  }

  // Complete wire if different pin
  if (wireStartPin.compId !== compId || wireStartPin.pin !== pinId) {
    const exists = state.wires.some(
      (w) =>
        (w.from.compId === wireStartPin.compId && w.from.pin === wireStartPin.pin && w.to.compId === compId && w.to.pin === pinId) ||
        (w.to.compId === wireStartPin.compId && w.to.pin === wireStartPin.pin && w.from.compId === compId && w.from.pin === pinId)
    );
    if (!exists) {
      state.wires.push({
        id: genId('w'),
        from: { ...wireStartPin },
        to: { compId, pin: pinId },
      });
      pushHistory();
    }
  }
  wireStartPin = null;
  layerOverlay.innerHTML = '';
  renderAll();
  emit('wireDraft', { active: false });
}

function onPointerMove(e) {
  if (activePointers.has(e.pointerId)) {
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  }

  if (pinchState && activePointers.size === 2) {
    const pts = Array.from(activePointers.values());
    const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
    const scale = dist / Math.max(10, pinchState.dist);
    const nextZoom = Math.max(0.35, Math.min(2.6, pinchState.startZoom * scale));
    const rect = svgEl.getBoundingClientRect();
    const mx = pinchState.mid.x - rect.left;
    const my = pinchState.mid.y - rect.top;
    state.view.zoom = nextZoom;
    state.view.x = mx - ((mx - pinchState.startView.x) / pinchState.startZoom) * nextZoom;
    state.view.y = my - ((my - pinchState.startView.y) / pinchState.startZoom) * nextZoom;
    applyViewTransform();
    emit('viewChanged');
    return;
  }

  // Live rubberband wire preview
  if (wireStartPin) {
    const p1 = findPinPos(wireStartPin.compId, wireStartPin.pin);
    if (p1) {
      const p2 = clientToWorld(e.clientX, e.clientY);
      const sp2 = { x: snap(p2.x), y: snap(p2.y) };
      const pts = computeAutoRoute(p1, sp2);
      layerOverlay.innerHTML = '';
      layerOverlay.appendChild(el('path', {
        d: pointsToPath(pts),
        fill: 'none',
        stroke: '#fbbf24',
        'stroke-width': 2.5,
        'stroke-dasharray': '5 4',
      }));
    }
  }

  if (!dragInfo) return;

  if (dragInfo.type === 'pan') {
    const dx = e.clientX - dragInfo.startClient.x;
    const dy = e.clientY - dragInfo.startClient.y;
    if (Math.hypot(dx, dy) > 3) dragInfo.moved = true;
    state.view.x = dragInfo.startView.x + dx;
    state.view.y = dragInfo.startView.y + dy;
    applyViewTransform();
  } else if (dragInfo.type === 'comp') {
    const world = clientToWorld(e.clientX, e.clientY);
    const dx = world.x - dragInfo.startWorld.x;
    const dy = world.y - dragInfo.startWorld.y;
    if (Math.hypot(dx, dy) > 4) { dragInfo.moved = true; cancelLongPressHint(); }
    for (const [id, orig] of dragInfo.origins.entries()) {
      const c = state.components.find((x) => x.id === id);
      if (c && !c.locked) {
        c.x = snap(orig.x + dx);
        c.y = snap(orig.y + dy);
      }
    }
    renderAll();
  }
}

function onPointerUp(e) {
  cancelLongPressHint();
  activePointers.delete(e.pointerId);
  if (activePointers.size < 2) pinchState = null;

  if (!dragInfo) return;

  if (dragInfo.type === 'comp') {
    if (dragInfo.moved) {
      pushHistory();
    } else {
      // Handle tap on interactive components (switch / logic_in) or double-tap for props
      const comp = state.components.find((c) => c.id === dragInfo.compId);
      const now = performance.now();
      if (comp) {
        if (comp.type === 'switch' || comp.type === 'push_btn') {
          comp.params.closed = !comp.params.closed;
          pushHistory();
          renderAll();
        } else if (comp.type === 'switch_spdt') {
          comp.params.position = comp.params.position ? 0 : 1;
          pushHistory();
          renderAll();
        } else if (comp.type === 'hex_keypad') {
          comp.params.value = ((Number(comp.params.value) || 0) + 1) & 15;
          pushHistory();
          renderAll();
        } else if (comp.type === 'logic_in') {
          comp.params.value = comp.params.value ? 0 : 1;
          pushHistory();
          renderAll();
        } else if (lastTapCompId === comp.id && now - lastTapTime < 400) {
          emit('openProps', comp.id);
        }
        lastTapCompId = comp.id;
        lastTapTime = now;
      }
    }
  }
  dragInfo = null;
}

export function getSvgElement() {
  return svgEl;
}

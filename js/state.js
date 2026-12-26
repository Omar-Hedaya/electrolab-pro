// Central State Store, Undo/Redo History, Pub/Sub & Union-Find Netlist Builder

export const GRID_SIZE = 20;
const MAX_HISTORY = 50;

const listeners = new Map();

export const state = {
  projectId: null,
  projectName: 'Voltage Divider',
  theme: 'dark',
  tool: 'select', // 'select' | 'wire'
  multiSelect: false,
  snapToGrid: true,
  showNodeLabels: true,
  showCurrentDots: true,
  showCurrentArrows: false,
  integrationMethod: 'trapezoidal', // 'trapezoidal' | 'backward_euler'
  simModeSetting: 'auto', // 'auto' | 'dc' | 'transient' | 'logic'
  activeSimMode: 'dc',
  simRunning: false,
  simTime: 0,
  simError: null,

  // Circuit graph
  components: [],
  wires: [],
  nextIdCounter: 1,

  // Selection
  selectedIds: new Set(),
  selectedWireId: null,

  // Viewport transform
  view: { x: 0, y: 0, zoom: 1 },

  // Computed netlist & simulation results
  netlist: {
    pinToNet: new Map(),
    nets: [],
    groundNet: null,
  },
  dcResult: null,       // { nodeVoltages, branchCurrents, branchPowers, compResults }
  transientResult: null, // latest step result
  logicResult: null,    // { netValues: Map, compOutputs: Map }
  scopeSamples: new Map(), // channelId -> [{t, v}]
  logicSamples: new Map(), // traceName -> [{t, v: 0|1|'X'}]
  scopeChannels: [],    // [{id, label, color, compId, netId}]

  // Undo/Redo snapshots
  history: [],
  historyIndex: -1,
};

export function on(event, cb) {
  if (!listeners.has(event)) listeners.set(event, new Set());
  listeners.get(event).add(cb);
  return () => listeners.get(event)?.delete(cb);
}

export function emit(event, payload) {
  const set = listeners.get(event);
  if (!set) return;
  for (const cb of set) {
    try { cb(payload); } catch (err) { console.error('[state]', event, err); }
  }
}

export function snap(val) {
  return state.snapToGrid ? Math.round(val / GRID_SIZE) * GRID_SIZE : val;
}

export function genId(prefix = 'c') {
  return `${prefix}${state.nextIdCounter++}`;
}

export function genRef(prefix) {
  let n = 1;
  const used = new Set(state.components.map((c) => c.ref));
  while (used.has(`${prefix}${n}`)) n++;
  return `${prefix}${n}`;
}

function serializeCircuit() {
  return JSON.stringify({
    components: state.components,
    wires: state.wires,
    nextIdCounter: state.nextIdCounter,
  });
}

export function pushHistory() {
  const snapStr = serializeCircuit();
  if (state.historyIndex >= 0 && state.history[state.historyIndex] === snapStr) {
    return;
  }
  state.history = state.history.slice(0, state.historyIndex + 1);
  state.history.push(snapStr);
  if (state.history.length > MAX_HISTORY) {
    state.history.shift();
  } else {
    state.historyIndex++;
  }
  emit('historyChanged');
  emit('circuitChanged');
}

export function undo() {
  if (state.historyIndex <= 0) return false;
  state.historyIndex--;
  restoreSnapshot(state.history[state.historyIndex]);
  emit('historyChanged');
  emit('circuitChanged');
  return true;
}

export function redo() {
  if (state.historyIndex >= state.history.length - 1) return false;
  state.historyIndex++;
  restoreSnapshot(state.history[state.historyIndex]);
  emit('historyChanged');
  emit('circuitChanged');
  return true;
}

function restoreSnapshot(str) {
  const data = JSON.parse(str);
  state.components = data.components || [];
  state.wires = data.wires || [];
  state.nextIdCounter = data.nextIdCounter || 1;
  state.selectedIds.clear();
  state.selectedWireId = null;
}

export function loadCircuitData(data, name = null, resetHistory = true) {
  state.components = structuredClone(data.components || []);
  state.wires = structuredClone(data.wires || []);
  state.nextIdCounter = data.nextIdCounter || (state.components.length + state.wires.length + 10);
  if (name) state.projectName = name;
  state.selectedIds.clear();
  state.selectedWireId = null;
  state.dcResult = null;
  state.logicResult = null;
  state.scopeSamples.clear();
  state.logicSamples.clear();
  state.simTime = 0;
  state.simError = null;
  if (resetHistory) {
    state.history = [serializeCircuit()];
    state.historyIndex = 0;
  } else {
    pushHistory();
  }
  emit('historyChanged');
  emit('circuitChanged');
  emit('projectChanged');
}

export function getCircuitSnapshot() {
  return {
    version: '1.0',
    name: state.projectName,
    updatedAt: Date.now(),
    components: structuredClone(state.components),
    wires: structuredClone(state.wires),
    nextIdCounter: state.nextIdCounter,
  };
}

// Compute absolute world coordinates of a component's pin (supports rotation + flipX/flipY)
export function getPinWorldPos(comp, pinDef) {
  const px = comp.flipX ? -pinDef.x : pinDef.x;
  const py = comp.flipY ? -pinDef.y : pinDef.y;
  const rad = ((comp.rotation || 0) * Math.PI) / 180;
  const cos = Math.round(Math.cos(rad));
  const sin = Math.round(Math.sin(rad));
  return {
    x: comp.x + px * cos - py * sin,
    y: comp.y + px * sin + py * cos,
  };
}

export function pinKey(compId, pinId) {
  return `${compId}:${pinId}`;
}

// Build electrical netlist via Union-Find across all wires & pins
export function buildNetlist(componentDefs) {
  const parent = new Map();
  const find = (k) => {
    if (!parent.has(k)) parent.set(k, k);
    let r = k;
    while (parent.get(r) !== r) r = parent.get(r);
    let curr = k;
    while (parent.get(curr) !== r) {
      const next = parent.get(curr);
      parent.set(curr, r);
      curr = next;
    }
    return r;
  };
  const union = (a, b) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent.set(rb, ra);
  };

  // Register every pin
  for (const comp of state.components) {
    const def = componentDefs[comp.type];
    if (!def) continue;
    for (const p of def.pins) {
      find(pinKey(comp.id, p.id));
    }
  }

  // Merge pins connected by wires
  for (const w of state.wires) {
    const a = pinKey(w.from.compId, w.from.pin);
    const b = pinKey(w.to.compId, w.to.pin);
    union(a, b);
  }

  // Also merge pins that occupy exact same grid coordinates
  const coordMap = new Map();
  for (const comp of state.components) {
    const def = componentDefs[comp.type];
    if (!def) continue;
    for (const p of def.pins) {
      const pos = getPinWorldPos(comp, p);
      const ck = `${Math.round(pos.x)},${Math.round(pos.y)}`;
      const pk = pinKey(comp.id, p.id);
      if (coordMap.has(ck)) {
        union(coordMap.get(ck), pk);
      } else {
        coordMap.set(ck, pk);
      }
    }
  }

  // Identify ground nets
  const groundRoots = new Set();
  for (const comp of state.components) {
    if (comp.type === 'gnd') {
      groundRoots.add(find(pinKey(comp.id, '1')));
    }
  }

  // Assign clean net IDs: 0 for GND, 1..N for others
  const rootToNet = new Map();
  let nextNet = 1;
  for (const root of groundRoots) {
    rootToNet.set(root, 0);
  }

  const pinToNet = new Map();
  const netMembers = new Map();

  for (const k of parent.keys()) {
    const r = find(k);
    if (!rootToNet.has(r)) {
      rootToNet.set(r, nextNet++);
    }
    const netId = rootToNet.get(r);
    pinToNet.set(k, netId);
    if (!netMembers.has(netId)) netMembers.set(netId, []);
    netMembers.get(netId).push(k);
  }

  // Build ordered net list
  const nets = Array.from(netMembers.keys()).sort((a, b) => a - b).map((id) => ({
    id,
    label: id === 0 ? 'GND' : `N${id}`,
    pins: netMembers.get(id),
  }));

  state.netlist = {
    pinToNet,
    nets,
    groundNet: groundRoots.size > 0 ? 0 : null,
  };

  return state.netlist;
}

export function detectSimMode(componentDefs) {
  if (state.simModeSetting !== 'auto') {
    state.activeSimMode = state.simModeSetting;
    return state.activeSimMode;
  }
  let hasAC = false;
  let hasReactive = false;
  let hasDigital = false;
  let hasAnalog = false;

  for (const c of state.components) {
    const def = componentDefs[c.type];
    if (!def) continue;
    if (def.category === 'digital') hasDigital = true;
    else if (def.category !== 'instrument') hasAnalog = true;

    if (c.type === 'v_ac' || c.type === 'v_pulse') hasAC = true;
    if (c.type === 'capacitor' || c.type === 'inductor') hasReactive = true;
  }

  if (hasDigital && !hasAnalog) state.activeSimMode = 'logic';
  else if (hasAC || (hasReactive && hasAnalog)) state.activeSimMode = 'transient';
  else state.activeSimMode = 'dc';

  return state.activeSimMode;
}

export function formatEng(val, unit = '', decimals = 2) {
  if (val == null || !Number.isFinite(val)) return `— ${unit}`.trim();
  const abs = Math.abs(val);
  if (abs === 0) return `0 ${unit}`.trim();
  const prefixes = [
    { p: 1e9, s: 'G' },
    { p: 1e6, s: 'M' },
    { p: 1e3, s: 'k' },
    { p: 1, s: '' },
    { p: 1e-3, s: 'm' },
    { p: 1e-6, s: 'µ' },
    { p: 1e-9, s: 'n' },
    { p: 1e-12, s: 'p' },
  ];
  for (const { p, s } of prefixes) {
    if (abs >= p * 0.999) {
      const scaled = val / p;
      const num = Math.abs(scaled) >= 100 ? scaled.toFixed(0) :
                  Math.abs(scaled) >= 10 ? scaled.toFixed(1) : scaled.toFixed(decimals);
      return `${num.replace(/\.00$/, '')}${s}${unit}`;
    }
  }
  return `${val.toExponential(1)}${unit}`;
}

// Transient / AC Time-Domain Solver
// Supports Backward Euler and Trapezoidal companion models for R, L, C, diodes & AC waveforms

import { solveMNA } from './dcSolver.js';

const MAX_SAMPLES_PER_CH = 1200;

export class TransientSolver {
  constructor() {
    this.reset();
  }

  reset() {
    this.time = 0;
    this.prevNodeVoltages = new Map([[0, 0]]);
    this.capStates = new Map(); // compId -> { v, i }
    this.indStates = new Map(); // compId -> { v, i }
  }

  step(components, netlist, dt, method = 'trapezoidal') {
    const useTrap = method === 'trapezoidal';

    const extraStamps = (stampG, stampI, _stampV, _vGuess, getNet) => {
      for (const c of components) {
        const p = c.params || {};
        if (c.type === 'capacitor') {
          const C = Math.max(1e-12, Number(p.capacitance) || 100e-6);
          const n1 = getNet(c.id, '1');
          const n2 = getNet(c.id, '2');
          const prev = this.capStates.get(c.id) || { v: 0, i: 0 };

          if (useTrap) {
            const gEq = (2 * C) / dt;
            const iEq = -(gEq * prev.v + prev.i);
            stampG(n1, n2, gEq);
            stampI(n2, n1, -iEq);
          } else {
            // Backward Euler
            const gEq = C / dt;
            const iEq = -(gEq * prev.v);
            stampG(n1, n2, gEq);
            stampI(n2, n1, -iEq);
          }
        } else if (c.type === 'inductor') {
          const L = Math.max(1e-9, Number(p.inductance) || 10e-3);
          const n1 = getNet(c.id, '1');
          const n2 = getNet(c.id, '2');
          const prev = this.indStates.get(c.id) || { v: 0, i: 0 };

          if (useTrap) {
            const gEq = dt / (2 * L);
            const iEq = prev.i + gEq * prev.v;
            stampG(n1, n2, gEq);
            stampI(n1, n2, iEq);
          } else {
            // Backward Euler
            const gEq = dt / L;
            const iEq = prev.i;
            stampG(n1, n2, gEq);
            stampI(n1, n2, iEq);
          }
        }
      }
    };

    const nextTime = this.time + dt;
    const res = solveMNA({
      components,
      netlist,
      prevNodeVoltages: this.prevNodeVoltages,
      extraStamps,
      time: nextTime,
      maxIter: 20,
      tol: 1e-4,
    });

    if (res.error) return res;

    // Update reactive companion states from solved node voltages
    for (const c of components) {
      const p = c.params || {};
      if (c.type === 'capacitor') {
        const C = Math.max(1e-12, Number(p.capacitance) || 100e-6);
        const n1 = netlist.pinToNet.get(`${c.id}:1`) ?? 0;
        const n2 = netlist.pinToNet.get(`${c.id}:2`) ?? 0;
        const vNow = (res.nodeVoltages.get(n1) ?? 0) - (res.nodeVoltages.get(n2) ?? 0);
        const prev = this.capStates.get(c.id) || { v: 0, i: 0 };
        const iNow = useTrap
          ? (2 * C / dt) * (vNow - prev.v) - prev.i
          : (C / dt) * (vNow - prev.v);
        this.capStates.set(c.id, { v: vNow, i: iNow });
        res.compResults.set(c.id, { voltage: vNow, current: iNow, power: vNow * iNow });
      } else if (c.type === 'inductor') {
        const L = Math.max(1e-9, Number(p.inductance) || 10e-3);
        const n1 = netlist.pinToNet.get(`${c.id}:1`) ?? 0;
        const n2 = netlist.pinToNet.get(`${c.id}:2`) ?? 0;
        const vNow = (res.nodeVoltages.get(n1) ?? 0) - (res.nodeVoltages.get(n2) ?? 0);
        const prev = this.indStates.get(c.id) || { v: 0, i: 0 };
        const iNow = useTrap
          ? prev.i + (dt / (2 * L)) * (vNow + prev.v)
          : prev.i + (dt / L) * vNow;
        this.indStates.set(c.id, { v: vNow, i: iNow });
        res.compResults.set(c.id, { voltage: vNow, current: iNow, power: vNow * iNow });
      }
    }

    this.prevNodeVoltages = res.nodeVoltages;
    this.time = nextTime;
    return res;
  }

  recordScopeSamples(state, result) {
    if (!result?.nodeVoltages) return;
    const probes = state.components.filter((c) => c.type === 'scope_probe');
    for (const pr of probes) {
      const ch = Number(pr.params?.channel || 1);
      const key = `CH${ch}`;
      const netId = state.netlist.pinToNet.get(`${pr.id}:1`) ?? 0;
      const v = result.nodeVoltages.get(netId) ?? 0;
      if (!state.scopeSamples.has(key)) state.scopeSamples.set(key, []);
      const arr = state.scopeSamples.get(key);
      arr.push({ t: this.time, v });
      if (arr.length > MAX_SAMPLES_PER_CH) {
        arr.splice(0, arr.length - MAX_SAMPLES_PER_CH);
      }
    }
  }
}

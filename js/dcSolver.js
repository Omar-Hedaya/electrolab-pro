// Modified Nodal Analysis (MNA) DC Solver
// Supports Gaussian Elimination with partial pivoting + Newton-Raphson for nonlinear devices

import { pinKey } from './state.js';

const VT = 0.02585; // thermal voltage at ~300K
const IS_DEFAULT = 1e-12;
const GMIN = 1e-10; // small leak conductance to prevent singular floating nodes

// Solve A x = b via Gaussian Elimination with partial pivoting
export function solveLinearSystem(A, b) {
  const n = b.length;
  if (n === 0) return [];
  // Clone augmented matrix
  const M = A.map((row, i) => {
    const copy = row.slice();
    copy.push(b[i]);
    return copy;
  });

  for (let col = 0; col < n; col++) {
    // Partial pivoting
    let pivotRow = col;
    let maxAbs = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const val = Math.abs(M[r][col]);
      if (val > maxAbs) {
        maxAbs = val;
        pivotRow = r;
      }
    }
    if (maxAbs < 1e-15) {
      throw new Error('مصفوفة غير قابلة للحل (عقدة عائمة أو حلقة مصادر جهد)');
    }
    if (pivotRow !== col) {
      const tmp = M[col];
      M[col] = M[pivotRow];
      M[pivotRow] = tmp;
    }

    const diag = M[col][col];
    for (let r = col + 1; r < n; r++) {
      const factor = M[r][col] / diag;
      if (factor === 0) continue;
      for (let c = col; c <= n; c++) {
        M[r][c] -= factor * M[col][c];
      }
    }
  }

  // Back substitution
  const x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let sum = M[r][n];
    for (let c = r + 1; c < n; c++) {
      sum -= M[r][c] * x[c];
    }
    x[r] = sum / M[r][r];
  }
  return x;
}

// Compute safe diode companion model (Shockley + reverse breakdown optional)
export function diodeCompanion(vd, vf = 0.7, vz = null) {
  // Choose saturation current so I(vf) ≈ 10mA
  const n = 1.6;
  const nVt = n * VT;
  const is = 0.01 / Math.exp(Math.min(40, vf / nVt));

  let vClamped = Math.max(-50, Math.min(vf + 0.35, vd));
  const expArg = Math.min(40, vClamped / nVt);
  let id = is * (Math.exp(expArg) - 1);
  let gd = Math.max(GMIN, (is / nVt) * Math.exp(expArg));

  // Zener reverse breakdown region
  if (vz != null && vd < -vz + 0.4) {
    const vRev = -(vd + vz);
    const revArg = Math.min(35, vRev / nVt);
    const iRev = 0.01 * Math.exp(revArg - (0.0 / nVt)) * 0.02;
    id -= iRev;
    gd += Math.max(GMIN, iRev / nVt);
  }

  const ieq = id - gd * vd;
  return { id, gd, ieq };
}

export function ldrResistance(lightPct = 50) {
  const l = Math.max(0, Math.min(100, Number(lightPct) ?? 50));
  return Math.max(10, 100000 * Math.pow(200 / 100000, l / 100));
}

export function ntcResistance(tempC = 25) {
  const tK = (Number(tempC) ?? 25) + 273.15;
  return Math.max(10, 10000 * Math.exp(3950 * (1 / tK - 1 / 298.15)));
}

export function solveMNA({
  components,
  netlist,
  prevNodeVoltages = null,
  extraStamps = null,   // optional callback(stampG, stampI, stampV, vPrev, getNet)
  time = null,          // null => DC mode, number => transient time (s)
  maxIter = 30,
  tol = 1e-5,
}) {
  const { pinToNet, nets } = netlist;
  if (!components || components.length === 0) {
    return { nodeVoltages: new Map([[0, 0]]), compResults: new Map(), error: null };
  }

  // Choose reference node 0 (GND if present, else first net)
  const nonGroundNets = nets.filter((n) => n.id !== 0);
  if (nonGroundNets.length === 0) {
    return { nodeVoltages: new Map([[0, 0]]), compResults: new Map(), error: null };
  }

  const netToIdx = new Map();
  nonGroundNets.forEach((n, idx) => netToIdx.set(n.id, idx));
  const numNodes = nonGroundNets.length;

  // Identify voltage-like branches (need extra MNA current rows)
  let numV = 0;
  for (const c of components) {
    if (c.type === 'v_dc' || c.type === 'v_ac' || c.type === 'v_pulse' || c.type === 'ammeter' || c.type === 'opamp' || c.type === 'vcvs' || c.type === 'cccs' || c.type === 'reg_7805' || c.type === 'reg_7812' || c.type === 'reg_lm317' || c.type === 'ne555' || c.type === 'transformer' || c.type === 'comp_lm393') {
      numV += 1;
    } else if (c.type === 'ccvs') {
      numV += 2; // sense branch + controlled voltage output
    }
  }
  const size = numNodes + numV;

  // Initial voltage guess
  let vGuess = new Map([[0, 0]]);
  for (const n of nonGroundNets) {
    vGuess.set(n.id, prevNodeVoltages?.get(n.id) ?? 0);
  }

  const getNet = (compId, pinId) => pinToNet.get(pinKey(compId, pinId)) ?? 0;

  let sol = new Array(size).fill(0);
  let lastG = null;
  let lastB = null;
  let converged = false;

  for (let iter = 0; iter < maxIter; iter++) {
    const A = Array.from({ length: size }, () => new Array(size).fill(0));
    const z = new Array(size).fill(0);

    // GMIN stabilization on every non-ground node
    for (let i = 0; i < numNodes; i++) {
      A[i][i] += GMIN;
    }

    const stampG = (n1, n2, g) => {
      const i = netToIdx.get(n1);
      const j = netToIdx.get(n2);
      if (i != null) A[i][i] += g;
      if (j != null) A[j][j] += g;
      if (i != null && j != null) {
        A[i][j] -= g;
        A[j][i] -= g;
      }
    };

    const stampI = (nFrom, nTo, curr) => {
      // Current leaves nFrom, enters nTo
      const i = netToIdx.get(nFrom);
      const j = netToIdx.get(nTo);
      if (i != null) z[i] -= curr;
      if (j != null) z[j] += curr;
    };

    const stampV = (branchIdx, nPos, nNeg, val) => {
      const row = numNodes + branchIdx;
      const i = netToIdx.get(nPos);
      const j = netToIdx.get(nNeg);
      if (i != null) {
        A[i][row] += 1;
        A[row][i] += 1;
      }
      if (j != null) {
        A[j][row] -= 1;
        A[row][j] -= 1;
      }
      z[row] = val;
    };

    let vIdx = 0;

    for (const c of components) {
      const p = c.params || {};
      switch (c.type) {
        case 'resistor': {
          const R = Math.max(0.01, Number(p.resistance) || 1000);
          stampG(getNet(c.id, '1'), getNet(c.id, '2'), 1 / R);
          break;
        }
        case 'potentiometer': {
          const Rtot = Math.max(1, Number(p.resistance) || 10000);
          const pos = Math.max(0.01, Math.min(0.99, (Number(p.position) || 50) / 100));
          stampG(getNet(c.id, '1'), getNet(c.id, 'w'), 1 / (Rtot * pos));
          stampG(getNet(c.id, 'w'), getNet(c.id, '2'), 1 / (Rtot * (1 - pos)));
          break;
        }
        case 'switch': {
          const R = p.closed ? 0.01 : 1e9;
          stampG(getNet(c.id, '1'), getNet(c.id, '2'), 1 / R);
          break;
        }
        case 'inductor': {
          if (time === null) {
            // In DC steady state, inductor is nearly a short
            stampG(getNet(c.id, '1'), getNet(c.id, '2'), 1 / 0.01);
          }
          break;
        }
        case 'capacitor': {
          if (time === null) {
            // In DC steady state, capacitor is an open circuit (tiny leak)
            stampG(getNet(c.id, '1'), getNet(c.id, '2'), GMIN);
          }
          break;
        }
        case 'i_dc': {
          stampI(getNet(c.id, '-'), getNet(c.id, '+'), Number(p.current) || 0);
          break;
        }
        case 'v_dc': {
          stampV(vIdx++, getNet(c.id, '+'), getNet(c.id, '-'), Number(p.voltage) || 0);
          break;
        }
        case 'v_ac': {
          let val = Number(p.offset) || 0;
          if (time !== null) {
            const amp = Number(p.amplitude) || 0;
            const freq = Number(p.frequency) || 60;
            const ph = ((Number(p.phase) || 0) * Math.PI) / 180;
            val += amp * Math.sin(2 * Math.PI * freq * time + ph);
          }
          stampV(vIdx++, getNet(c.id, '+'), getNet(c.id, '-'), val);
          break;
        }
        case 'v_pulse': {
          const vh = Number(p.vHigh) || 5;
          const vl = Number(p.vLow) || 0;
          let val = vl;
          if (time !== null) {
            const freq = Math.max(0.1, Number(p.frequency) || 100);
            const duty = Math.max(0.05, Math.min(0.95, (Number(p.duty) || 50) / 100));
            const phase = (time * freq) % 1;
            val = phase < duty ? vh : vl;
          } else {
            val = vh;
          }
          stampV(vIdx++, getNet(c.id, '+'), getNet(c.id, '-'), val);
          break;
        }
        case 'ammeter': {
          stampV(vIdx++, getNet(c.id, '+'), getNet(c.id, '-'), 0);
          break;
        }
        case 'wattmeter': {
          // Low-resistance current sensing path between pin 1 & 2
          stampG(getNet(c.id, '1'), getNet(c.id, '2'), 1 / 0.01);
          break;
        }
        case 'voltmeter':
        case 'scope_probe':
        case 'gnd':
          // Ideal high-impedance / reference
          break;
        case 'diode':
        case 'led': {
          const na = getNet(c.id, 'a');
          const nk = getNet(c.id, 'k');
          const vd = (vGuess.get(na) ?? 0) - (vGuess.get(nk) ?? 0);
          const vf = Number(p.vf) || (c.type === 'led' ? 1.9 : 0.7);
          const { gd, ieq } = diodeCompanion(vd, vf, null);
          stampG(na, nk, gd);
          stampI(na, nk, ieq);
          break;
        }
        case 'zener': {
          const na = getNet(c.id, 'a');
          const nk = getNet(c.id, 'k');
          const vd = (vGuess.get(na) ?? 0) - (vGuess.get(nk) ?? 0);
          const { gd, ieq } = diodeCompanion(vd, Number(p.vf) || 0.7, Number(p.vz) || 5.1);
          stampG(na, nk, gd);
          stampI(na, nk, ieq);
          break;
        }
        case 'npn': {
          const nb = getNet(c.id, 'b');
          const nc = getNet(c.id, 'c');
          const ne = getNet(c.id, 'e');
          const beta = Math.max(10, Number(p.beta) || 100);
          const vbe = (vGuess.get(nb) ?? 0) - (vGuess.get(ne) ?? 0);
          const vce = (vGuess.get(nc) ?? 0) - (vGuess.get(ne) ?? 0);
          // B-E diode junction
          const be = diodeCompanion(vbe, 0.7, null);
          stampG(nb, ne, be.gd);
          stampI(nb, ne, be.ieq);
          // Soft-clamped collector current proportional to Ib
          const satFactor = vce > 0.2 ? 1 : Math.max(0, vce / 0.2);
          const ic = Math.max(0, beta * be.id * satFactor);
          stampI(nc, ne, ic);
          stampG(nc, ne, 1e-6); // ro
          break;
        }
        case 'pnp': {
          const nb = getNet(c.id, 'b');
          const nc = getNet(c.id, 'c');
          const ne = getNet(c.id, 'e');
          const beta = Math.max(10, Number(p.beta) || 100);
          const veb = (vGuess.get(ne) ?? 0) - (vGuess.get(nb) ?? 0);
          const vec = (vGuess.get(ne) ?? 0) - (vGuess.get(nc) ?? 0);
          const eb = diodeCompanion(veb, 0.7, null);
          stampG(ne, nb, eb.gd);
          stampI(ne, nb, eb.ieq);
          const satFactor = vec > 0.2 ? 1 : Math.max(0, vec / 0.2);
          const ic = Math.max(0, beta * eb.id * satFactor);
          stampI(ne, nc, ic);
          stampG(ne, nc, 1e-6);
          break;
        }
        case 'opamp': {
          // Finite high-gain clamped behavioral voltage source
          const np = getNet(c.id, '+');
          const nn = getNet(c.id, '-');
          const nout = getNet(c.id, 'out');
          const gain = Number(p.gain) || 10000;
          const vSat = Number(p.vSat) || 12;
          const vdiff = (vGuess.get(np) ?? 0) - (vGuess.get(nn) ?? 0);
          const vOutTarget = Math.max(-vSat, Math.min(vSat, gain * vdiff));
          stampV(vIdx++, nout, 0, vOutTarget);
          break;
        }
        case 'vcvs': {
          // V(+) - V(-) - mu * (V(cp) - V(cn)) = 0
          const mu = Number(p.gain) || 0;
          const row = numNodes + vIdx++;
          const ip = netToIdx.get(getNet(c.id, '+'));
          const ineg = netToIdx.get(getNet(c.id, '-'));
          const icp = netToIdx.get(getNet(c.id, 'cp'));
          const icn = netToIdx.get(getNet(c.id, 'cn'));
          if (ip != null) { A[ip][row] += 1; A[row][ip] += 1; }
          if (ineg != null) { A[ineg][row] -= 1; A[row][ineg] -= 1; }
          if (icp != null) { A[row][icp] -= mu; }
          if (icn != null) { A[row][icn] += mu; }
          z[row] = 0;
          break;
        }
        case 'vccs': {
          // Current I = gm * (V(cp) - V(cn)) flows from '+' out to '-'
          const gm = Number(p.gm) || 0;
          const ip = netToIdx.get(getNet(c.id, '+'));
          const ineg = netToIdx.get(getNet(c.id, '-'));
          const icp = netToIdx.get(getNet(c.id, 'cp'));
          const icn = netToIdx.get(getNet(c.id, 'cn'));
          if (ip != null && icp != null) A[ip][icp] += gm;
          if (ip != null && icn != null) A[ip][icn] -= gm;
          if (ineg != null && icp != null) A[ineg][icp] -= gm;
          if (ineg != null && icn != null) A[ineg][icn] += gm;
          break;
        }
        case 'ccvs': {
          // Row 1: 0V sense branch between cp and cn (current i_s)
          const senseIdx = vIdx++;
          const outIdx = vIdx++;
          const rm = Number(p.rm) || 0;
          stampV(senseIdx, getNet(c.id, 'cp'), getNet(c.id, 'cn'), 0);
          // Row 2: V(+) - V(-) - rm * i_s = 0
          const sRow = numNodes + senseIdx;
          const oRow = numNodes + outIdx;
          const ip = netToIdx.get(getNet(c.id, '+'));
          const ineg = netToIdx.get(getNet(c.id, '-'));
          if (ip != null) { A[ip][oRow] += 1; A[oRow][ip] += 1; }
          if (ineg != null) { A[ineg][oRow] -= 1; A[oRow][ineg] -= 1; }
          A[oRow][sRow] -= rm;
          z[oRow] = 0;
          break;
        }
        case 'cccs': {
          // Sense branch 0V between cp and cn (current i_s)
          const senseIdx = vIdx++;
          const alpha = Number(p.alpha) || 0;
          stampV(senseIdx, getNet(c.id, 'cp'), getNet(c.id, 'cn'), 0);
          // Output current alpha * i_s flows from '+' to '-'
          const sRow = numNodes + senseIdx;
          const ip = netToIdx.get(getNet(c.id, '+'));
          const ineg = netToIdx.get(getNet(c.id, '-'));
          if (ip != null) A[ip][sRow] += alpha;
          if (ineg != null) A[ineg][sRow] -= alpha;
          break;
        }
        case 'lamp': {
          const R = Math.max(0.5, Number(p.resistance) || 100);
          stampG(getNet(c.id, '1'), getNet(c.id, '2'), 1 / R);
          break;
        }
        case 'push_btn': {
          const R = p.closed ? 0.01 : 1e9;
          stampG(getNet(c.id, '1'), getNet(c.id, '2'), 1 / R);
          break;
        }
        case 'switch_spdt': {
          const nCom = getNet(c.id, 'com');
          const nA = getNet(c.id, 'no');
          const nB = getNet(c.id, 'nc');
          const pos = Number(p.position) || 0;
          stampG(nCom, nA, 1 / (pos === 0 ? 0.01 : 1e9));
          stampG(nCom, nB, 1 / (pos === 1 ? 0.01 : 1e9));
          break;
        }
        case 'bridge_rect': {
          const vf = Number(p.vf) || 0.7;
          const nac1 = getNet(c.id, 'ac1');
          const nac2 = getNet(c.id, 'ac2');
          const np = getNet(c.id, 'p');
          const nn = getNet(c.id, 'n');
          const pairs = [[nac1, np], [nac2, np], [nn, nac1], [nn, nac2]];
          for (const [na, nk] of pairs) {
            const vd = (vGuess.get(na) ?? 0) - (vGuess.get(nk) ?? 0);
            const { gd, ieq } = diodeCompanion(vd, vf, null);
            stampG(na, nk, gd);
            stampI(na, nk, ieq);
          }
          break;
        }
        case 'nmos': {
          const ng = getNet(c.id, 'g');
          const nd = getNet(c.id, 'd');
          const ns = getNet(c.id, 's');
          const vth = Number(p.vth) || 2.0;
          const k = Math.max(0.001, Number(p.k) || 0.05);
          const vgs = (vGuess.get(ng) ?? 0) - (vGuess.get(ns) ?? 0);
          const vds = (vGuess.get(nd) ?? 0) - (vGuess.get(ns) ?? 0);
          if (vgs > vth) {
            const vov = Math.min(20, vgs - vth);
            const rdsOn = 1 / Math.max(0.01, 2 * k * vov);
            stampG(nd, ns, Math.min(10, 1 / rdsOn));
            if (vds > vov) {
              stampI(nd, ns, k * vov * vov * 0.1);
            }
          } else {
            stampG(nd, ns, 1e-8);
          }
          break;
        }
        case 'pmos': {
          const ng = getNet(c.id, 'g');
          const nd = getNet(c.id, 'd');
          const ns = getNet(c.id, 's');
          const vth = Number(p.vth) || 2.0;
          const k = Math.max(0.001, Number(p.k) || 0.05);
          const vsg = (vGuess.get(ns) ?? 0) - (vGuess.get(ng) ?? 0);
          if (vsg > vth) {
            const vov = Math.min(20, vsg - vth);
            const rdsOn = 1 / Math.max(0.01, 2 * k * vov);
            stampG(ns, nd, Math.min(10, 1 / rdsOn));
          } else {
            stampG(ns, nd, 1e-8);
          }
          break;
        }
        case 'reg_7805':
        case 'reg_7812': {
          const nIn = getNet(c.id, 'in');
          const nOut = getNet(c.id, 'out');
          const nGnd = getNet(c.id, 'gnd');
          const vIn = (vGuess.get(nIn) ?? 0) - (vGuess.get(nGnd) ?? 0);
          const target = c.type === 'reg_7805' ? 5.0 : 12.0;
          const vReg = vIn > 1.5 ? Math.min(target, vIn - 1.5) : 0;
          stampG(nIn, nGnd, 1e-4); // quiescent bias
          stampV(vIdx++, nOut, nGnd, vReg);
          break;
        }
        case 'reg_lm317': {
          const nIn = getNet(c.id, 'in');
          const nOut = getNet(c.id, 'out');
          const nAdj = getNet(c.id, 'adj');
          const vIn = vGuess.get(nIn) ?? 0;
          const vAdj = vGuess.get(nAdj) ?? 0;
          const vReg = vIn > 1.5 ? Math.max(0, Math.min(vIn - 1.5, vAdj + 1.25)) : 0;
          stampV(vIdx++, nOut, 0, vReg);
          break;
        }
        case 'ne555': {
          const nVcc = getNet(c.id, 'vcc');
          const nGnd = getNet(c.id, 'gnd');
          const nTrig = getNet(c.id, 'trig');
          const nThr = getNet(c.id, 'thresh');
          const nRst = getNet(c.id, 'rst');
          const nOut = getNet(c.id, 'out');
          const nDis = getNet(c.id, 'dis');
          const vcc = (vGuess.get(nVcc) ?? 0) - (vGuess.get(nGnd) ?? 0);
          const vTrig = (vGuess.get(nTrig) ?? 0) - (vGuess.get(nGnd) ?? 0);
          const vThr = (vGuess.get(nThr) ?? 0) - (vGuess.get(nGnd) ?? 0);
          const vRst = (vGuess.get(nRst) ?? 0) - (vGuess.get(nGnd) ?? 0);
          // Persistent flip-flop latch state on component
          if (c._q555 == null) c._q555 = 1;
          if (vcc > 1.5) {
            if (nRst !== nGnd && vRst < 0.8 && vRst > 0.01) c._q555 = 0;
            else if (vThr >= (2 / 3) * vcc) c._q555 = 0;
            else if (vTrig <= (1 / 3) * vcc) c._q555 = 1;
          } else {
            c._q555 = 0;
          }
          const vOut = c._q555 ? Math.max(0, vcc - 0.5) : 0;
          stampV(vIdx++, nOut, nGnd, vOut);
          // Discharge pin pulls to GND when output is LOW
          stampG(nDis, nGnd, c._q555 ? 1e-8 : 1 / 10);
          break;
        }
        case 'ldr': {
          stampG(getNet(c.id, '1'), getNet(c.id, '2'), 1 / ldrResistance(p.light));
          break;
        }
        case 'ntc': {
          stampG(getNet(c.id, '1'), getNet(c.id, '2'), 1 / ntcResistance(p.temp));
          break;
        }
        case 'buzzer': {
          const R = Math.max(10, Number(p.resistance) || 100);
          stampG(getNet(c.id, '1'), getNet(c.id, '2'), 1 / R);
          break;
        }
        case 'fuse': {
          const R = c._blown ? 1e9 : 0.05;
          stampG(getNet(c.id, '1'), getNet(c.id, '2'), 1 / R);
          break;
        }
        case 'relay_spdt': {
          const coilR = Math.max(10, Number(p.coilR) || 100);
          const tripI = Math.max(0.001, Number(p.tripCurrent) || 0.02);
          const nc1 = getNet(c.id, 'c1');
          const nc2 = getNet(c.id, 'c2');
          stampG(nc1, nc2, 1 / coilR);
          const iCoil = Math.abs(((vGuess.get(nc1) ?? 0) - (vGuess.get(nc2) ?? 0)) / coilR);
          const energized = iCoil >= tripI;
          c._energized = energized;
          const nCom = getNet(c.id, 'com');
          stampG(nCom, getNet(c.id, 'no'), 1 / (energized ? 0.05 : 1e9));
          stampG(nCom, getNet(c.id, 'nc'), 1 / (energized ? 1e9 : 0.05));
          break;
        }
        case 'transformer': {
          // Ideal transformer: V(s1)-V(s2) - (1/ratio)*(V(p1)-V(p2)) = 0
          // Primary current coupling: I_p = -(1/ratio)*I_s
          const ratio = Math.max(0.05, Number(p.ratio) || 10);
          const invN = 1 / ratio;
          const row = numNodes + vIdx++;
          const ip1 = netToIdx.get(getNet(c.id, 'p1'));
          const ip2 = netToIdx.get(getNet(c.id, 'p2'));
          const is1 = netToIdx.get(getNet(c.id, 's1'));
          const is2 = netToIdx.get(getNet(c.id, 's2'));
          if (is1 != null) { A[is1][row] += 1; A[row][is1] += 1; }
          if (is2 != null) { A[is2][row] -= 1; A[row][is2] -= 1; }
          if (ip1 != null) { A[ip1][row] -= invN; A[row][ip1] -= invN; }
          if (ip2 != null) { A[ip2][row] += invN; A[row][ip2] += invN; }
          z[row] = 0;
          break;
        }
        case 'comp_lm393': {
          const vP = vGuess.get(getNet(c.id, '+')) ?? 0;
          const vN = vGuess.get(getNet(c.id, '-')) ?? 0;
          const vHigh = Number(p.vHigh) || 5;
          const vOut = vP >= vN ? vHigh : 0;
          stampV(vIdx++, getNet(c.id, 'out'), 0, vOut);
          break;
        }
        default:
          break;
      }
    }

    if (extraStamps) {
      extraStamps(stampG, stampI, stampV, vGuess, getNet);
    }

    try {
      sol = solveLinearSystem(A, z);
    } catch (err) {
      return {
        nodeVoltages: vGuess,
        compResults: new Map(),
        error: err.message,
      };
    }

    // Damped update for smooth NR convergence
    let maxDiff = 0;
    const damp = iter > 6 ? 0.6 : 0.85;
    for (let i = 0; i < numNodes; i++) {
      const nid = nonGroundNets[i].id;
      const oldV = vGuess.get(nid) ?? 0;
      const nextV = oldV + damp * (sol[i] - oldV);
      maxDiff = Math.max(maxDiff, Math.abs(sol[i] - oldV));
      vGuess.set(nid, nextV);
    }

    lastG = A;
    lastB = z;
    if (maxDiff < tol) {
      converged = true;
      break;
    }
  }

  // Extract final exact node voltages
  const nodeVoltages = new Map([[0, 0]]);
  for (let i = 0; i < numNodes; i++) {
    nodeVoltages.set(nonGroundNets[i].id, sol[i]);
  }

  // Post-process per-component current & power
  const compResults = new Map();
  let vIdx = 0;
  for (const c of components) {
    const p = c.params || {};
    let current = 0;
    let voltage = 0;
    let power = 0;

    if (c.type === 'resistor') {
      const R = Math.max(0.01, Number(p.resistance) || 1000);
      voltage = (nodeVoltages.get(getNet(c.id, '1')) ?? 0) - (nodeVoltages.get(getNet(c.id, '2')) ?? 0);
      current = voltage / R;
      power = voltage * current;
    } else if (c.type === 'potentiometer') {
      const v1 = nodeVoltages.get(getNet(c.id, '1')) ?? 0;
      const v2 = nodeVoltages.get(getNet(c.id, '2')) ?? 0;
      const vw = nodeVoltages.get(getNet(c.id, 'w')) ?? 0;
      const Rtot = Math.max(1, Number(p.resistance) || 10000);
      const pos = Math.max(0.01, Math.min(0.99, (Number(p.position) || 50) / 100));
      const i1 = (v1 - vw) / (Rtot * pos);
      const i2 = (vw - v2) / (Rtot * (1 - pos));
      current = i1;
      voltage = v1 - v2;
      power = Math.abs((v1 - vw) * i1) + Math.abs((vw - v2) * i2);
    } else if (c.type === 'switch') {
      voltage = (nodeVoltages.get(getNet(c.id, '1')) ?? 0) - (nodeVoltages.get(getNet(c.id, '2')) ?? 0);
      current = voltage / (p.closed ? 0.01 : 1e9);
      power = voltage * current;
    } else if (c.type === 'diode' || c.type === 'led' || c.type === 'zener') {
      voltage = (nodeVoltages.get(getNet(c.id, 'a')) ?? 0) - (nodeVoltages.get(getNet(c.id, 'k')) ?? 0);
      const vf = Number(p.vf) || (c.type === 'led' ? 1.9 : 0.7);
      const d = diodeCompanion(voltage, vf, c.type === 'zener' ? (Number(p.vz) || 5.1) : null);
      current = d.id;
      power = Math.abs(voltage * current);
    } else if (c.type === 'v_dc' || c.type === 'v_ac' || c.type === 'v_pulse' || c.type === 'ammeter' || c.type === 'opamp') {
      const iBranch = sol[numNodes + vIdx++] ?? 0;
      current = -iBranch; // positive leaves + terminal
      if (c.type === 'opamp') {
        voltage = nodeVoltages.get(getNet(c.id, 'out')) ?? 0;
      } else {
        voltage = (nodeVoltages.get(getNet(c.id, '+')) ?? 0) - (nodeVoltages.get(getNet(c.id, '-')) ?? 0);
      }
      power = Math.abs(voltage * current);
    } else if (c.type === 'vcvs') {
      const iBranch = sol[numNodes + vIdx++] ?? 0;
      current = -iBranch;
      voltage = (nodeVoltages.get(getNet(c.id, '+')) ?? 0) - (nodeVoltages.get(getNet(c.id, '-')) ?? 0);
      power = Math.abs(voltage * current);
    } else if (c.type === 'vccs') {
      const vCtrl = (nodeVoltages.get(getNet(c.id, 'cp')) ?? 0) - (nodeVoltages.get(getNet(c.id, 'cn')) ?? 0);
      current = (Number(p.gm) || 0) * vCtrl;
      voltage = (nodeVoltages.get(getNet(c.id, '+')) ?? 0) - (nodeVoltages.get(getNet(c.id, '-')) ?? 0);
      power = Math.abs(voltage * current);
    } else if (c.type === 'ccvs') {
      const _iSense = sol[numNodes + vIdx++] ?? 0;
      const iBranch = sol[numNodes + vIdx++] ?? 0;
      current = -iBranch;
      voltage = (nodeVoltages.get(getNet(c.id, '+')) ?? 0) - (nodeVoltages.get(getNet(c.id, '-')) ?? 0);
      power = Math.abs(voltage * current);
    } else if (c.type === 'cccs') {
      const iSense = sol[numNodes + vIdx++] ?? 0;
      current = (Number(p.alpha) || 0) * iSense;
      voltage = (nodeVoltages.get(getNet(c.id, '+')) ?? 0) - (nodeVoltages.get(getNet(c.id, '-')) ?? 0);
      power = Math.abs(voltage * current);
    } else if (c.type === 'reg_7805' || c.type === 'reg_7812' || c.type === 'reg_lm317' || c.type === 'ne555') {
      const iBranch = sol[numNodes + vIdx++] ?? 0;
      current = -iBranch;
      const nOut = getNet(c.id, 'out');
      const nRef = c.type === 'reg_lm317' ? 0 : getNet(c.id, 'gnd');
      voltage = (nodeVoltages.get(nOut) ?? 0) - (nodeVoltages.get(nRef) ?? 0);
      power = Math.abs(voltage * current);
    } else if (c.type === 'lamp') {
      const R = Math.max(0.5, Number(p.resistance) || 100);
      voltage = (nodeVoltages.get(getNet(c.id, '1')) ?? 0) - (nodeVoltages.get(getNet(c.id, '2')) ?? 0);
      current = voltage / R;
      power = Math.abs(voltage * current);
    } else if (c.type === 'push_btn') {
      voltage = (nodeVoltages.get(getNet(c.id, '1')) ?? 0) - (nodeVoltages.get(getNet(c.id, '2')) ?? 0);
      current = voltage / (p.closed ? 0.01 : 1e9);
      power = voltage * current;
    } else if (c.type === 'ldr' || c.type === 'ntc' || c.type === 'buzzer') {
      const R = c.type === 'ldr' ? ldrResistance(p.light) : c.type === 'ntc' ? ntcResistance(p.temp) : Math.max(10, Number(p.resistance) || 100);
      voltage = (nodeVoltages.get(getNet(c.id, '1')) ?? 0) - (nodeVoltages.get(getNet(c.id, '2')) ?? 0);
      current = voltage / R;
      power = Math.abs(voltage * current);
    } else if (c.type === 'fuse') {
      voltage = (nodeVoltages.get(getNet(c.id, '1')) ?? 0) - (nodeVoltages.get(getNet(c.id, '2')) ?? 0);
      current = voltage / (c._blown ? 1e9 : 0.05);
      power = Math.abs(voltage * current);
      if (!c._blown && Math.abs(current) > (Number(p.maxCurrent) || 0.1)) {
        c._blown = true;
      }
    } else if (c.type === 'relay_spdt') {
      const coilR = Math.max(10, Number(p.coilR) || 100);
      voltage = (nodeVoltages.get(getNet(c.id, 'c1')) ?? 0) - (nodeVoltages.get(getNet(c.id, 'c2')) ?? 0);
      current = voltage / coilR;
      power = Math.abs(voltage * current);
      c._energized = Math.abs(current) >= (Number(p.tripCurrent) || 0.02);
    } else if (c.type === 'transformer') {
      const iSec = sol[numNodes + vIdx++] ?? 0;
      current = -iSec;
      voltage = (nodeVoltages.get(getNet(c.id, 's1')) ?? 0) - (nodeVoltages.get(getNet(c.id, 's2')) ?? 0);
      power = Math.abs(voltage * current);
    } else if (c.type === 'comp_lm393') {
      const iBranch = sol[numNodes + vIdx++] ?? 0;
      current = -iBranch;
      voltage = nodeVoltages.get(getNet(c.id, 'out')) ?? 0;
      power = Math.abs(voltage * current);
    } else if (c.type === 'i_dc') {
      current = Number(p.current) || 0;
      voltage = (nodeVoltages.get(getNet(c.id, '+')) ?? 0) - (nodeVoltages.get(getNet(c.id, '-')) ?? 0);
      power = Math.abs(voltage * current);
    } else if (c.type === 'wattmeter') {
      const v1 = nodeVoltages.get(getNet(c.id, '1')) ?? 0;
      const v2 = nodeVoltages.get(getNet(c.id, '2')) ?? 0;
      const vv = nodeVoltages.get(getNet(c.id, 'v')) ?? 0;
      current = (v1 - v2) / 0.01;
      voltage = v1 - vv;
      power = voltage * current;
    }

    compResults.set(c.id, { voltage, current, power });
  }

  return {
    nodeVoltages,
    compResults,
    converged,
    error: null,
    matrix: lastG,
    rhs: lastB,
    netToIdx,
  };
}

export function runDCSolver(components, netlist) {
  return solveMNA({ components, netlist, time: null });
}

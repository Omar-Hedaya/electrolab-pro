// AC Phasor Analysis Solver (Complex MNA) & Mobile-Friendly Bode Plot Renderer

import { pinKey, formatEng } from './state.js';

// Complex number helpers: { re, im }
const cAdd = (a, b) => ({ re: a.re + b.re, im: a.im + b.im });
const cSub = (a, b) => ({ re: a.re - b.re, im: a.im - b.im });
const cMul = (a, b) => ({ re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re });
const cDiv = (a, b) => {
  const den = b.re * b.re + b.im * b.im || 1e-30;
  return { re: (a.re * b.re + a.im * b.im) / den, im: (a.im * b.re - a.re * b.im) / den };
};
const cAbs = (a) => Math.hypot(a.re, a.im);
const cArgDeg = (a) => (Math.atan2(a.im, a.re) * 180) / Math.PI;
const C0 = () => ({ re: 0, im: 0 });
const C1 = (re = 1, im = 0) => ({ re, im });

function solveComplexSystem(A, b) {
  const n = b.length;
  if (n === 0) return [];
  const M = A.map((row, i) => [...row.map((v) => ({ re: v.re, im: v.im })), { re: b[i].re, im: b[i].im }]);

  for (let col = 0; col < n; col++) {
    let pivot = col;
    let maxMag = cAbs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const m = cAbs(M[r][col]);
      if (m > maxMag) { maxMag = m; pivot = r; }
    }
    if (maxMag < 1e-18) {
      throw new Error('AC matrix singular (floating node or voltage loop)');
    }
    if (pivot !== col) {
      const tmp = M[col];
      M[col] = M[pivot];
      M[pivot] = tmp;
    }
    const diag = M[col][col];
    for (let r = col + 1; r < n; r++) {
      const factor = cDiv(M[r][col], diag);
      if (cAbs(factor) < 1e-18) continue;
      for (let c = col; c <= n; c++) {
        M[r][c] = cSub(M[r][c], cMul(factor, M[col][c]));
      }
    }
  }

  const x = Array.from({ length: n }, C0);
  for (let r = n - 1; r >= 0; r--) {
    let sum = M[r][n];
    for (let c = r + 1; c < n; c++) {
      sum = cSub(sum, cMul(M[r][c], x[c]));
    }
    x[r] = cDiv(sum, M[r][r]);
  }
  return x;
}

export function solveACAtFrequency(components, netlist, freqHz) {
  const omega = 2 * Math.PI * Math.max(0.01, freqHz);
  const { pinToNet, nets } = netlist;
  const nonGroundNets = nets.filter((n) => n.id !== 0);
  if (nonGroundNets.length === 0) return { nodePhasors: new Map([[0, C0()]]), error: null };

  const netToIdx = new Map();
  nonGroundNets.forEach((n, idx) => netToIdx.set(n.id, idx));
  const numNodes = nonGroundNets.length;
  const getNet = (cid, pid) => pinToNet.get(pinKey(cid, pid)) ?? 0;

  let numV = 0;
  for (const c of components) {
    if (['v_dc', 'v_ac', 'v_pulse', 'ammeter', 'vcvs', 'cccs'].includes(c.type)) numV += 1;
    else if (c.type === 'ccvs') numV += 2;
  }
  const size = numNodes + numV;
  const A = Array.from({ length: size }, () => Array.from({ length: size }, C0));
  const z = Array.from({ length: size }, C0);

  for (let i = 0; i < numNodes; i++) A[i][i].re += 1e-10;

  const stampY = (n1, n2, y) => {
    const i = netToIdx.get(n1);
    const j = netToIdx.get(n2);
    if (i != null) A[i][i] = cAdd(A[i][i], y);
    if (j != null) A[j][j] = cAdd(A[j][j], y);
    if (i != null && j != null) {
      A[i][j] = cSub(A[i][j], y);
      A[j][i] = cSub(A[j][i], y);
    }
  };

  const stampI = (nFrom, nTo, curr) => {
    const i = netToIdx.get(nFrom);
    const j = netToIdx.get(nTo);
    if (i != null) z[i] = cSub(z[i], curr);
    if (j != null) z[j] = cAdd(z[j], curr);
  };

  const stampV = (branchIdx, nPos, nNeg, val) => {
    const row = numNodes + branchIdx;
    const i = netToIdx.get(nPos);
    const j = netToIdx.get(nNeg);
    if (i != null) { A[i][row].re += 1; A[row][i].re += 1; }
    if (j != null) { A[j][row].re -= 1; A[row][j].re -= 1; }
    z[row] = val;
  };

  let vIdx = 0;
  for (const c of components) {
    const p = c.params || {};
    switch (c.type) {
      case 'resistor': {
        const R = Math.max(0.01, Number(p.resistance) || 1000);
        stampY(getNet(c.id, '1'), getNet(c.id, '2'), C1(1 / R, 0));
        break;
      }
      case 'potentiometer': {
        const Rtot = Math.max(1, Number(p.resistance) || 10000);
        const pos = Math.max(0.01, Math.min(0.99, (Number(p.position) || 50) / 100));
        stampY(getNet(c.id, '1'), getNet(c.id, 'w'), C1(1 / (Rtot * pos), 0));
        stampY(getNet(c.id, 'w'), getNet(c.id, '2'), C1(1 / (Rtot * (1 - pos)), 0));
        break;
      }
      case 'switch': {
        const R = p.closed ? 0.01 : 1e9;
        stampY(getNet(c.id, '1'), getNet(c.id, '2'), C1(1 / R, 0));
        break;
      }
      case 'capacitor': {
        const C = Math.max(1e-12, Number(p.capacitance) || 100e-6);
        stampY(getNet(c.id, '1'), getNet(c.id, '2'), C1(0, omega * C)); // Y = j*w*C
        break;
      }
      case 'inductor': {
        const L = Math.max(1e-9, Number(p.inductance) || 10e-3);
        stampY(getNet(c.id, '1'), getNet(c.id, '2'), C1(0, -1 / (omega * L))); // Y = 1/(j*w*L)
        break;
      }
      case 'v_ac': {
        const amp = Number(p.amplitude) || 1;
        const ph = ((Number(p.phase) || 0) * Math.PI) / 180;
        stampV(vIdx++, getNet(c.id, '+'), getNet(c.id, '-'), C1(amp * Math.cos(ph), amp * Math.sin(ph)));
        break;
      }
      case 'v_pulse': {
        const amp = ((Number(p.vHigh) || 5) - (Number(p.vLow) || 0)) / 2;
        stampV(vIdx++, getNet(c.id, '+'), getNet(c.id, '-'), C1(amp, 0));
        break;
      }
      case 'v_dc': {
        // Small AC test excitation if no AC source exists; otherwise AC short (0V)
        const hasAC = components.some((x) => x.type === 'v_ac' || x.type === 'v_pulse');
        const vTest = hasAC ? 0 : 1;
        stampV(vIdx++, getNet(c.id, '+'), getNet(c.id, '-'), C1(vTest, 0));
        break;
      }
      case 'i_dc': {
        const hasAC = components.some((x) => x.type === 'v_ac' || x.type === 'v_pulse');
        if (!hasAC) stampI(getNet(c.id, '-'), getNet(c.id, '+'), C1(Number(p.current) || 0.001, 0));
        break;
      }
      case 'ammeter': {
        stampV(vIdx++, getNet(c.id, '+'), getNet(c.id, '-'), C0());
        break;
      }
      case 'vcvs': {
        const mu = Number(p.gain) || 0;
        const row = numNodes + vIdx++;
        const ip = netToIdx.get(getNet(c.id, '+'));
        const ineg = netToIdx.get(getNet(c.id, '-'));
        const icp = netToIdx.get(getNet(c.id, 'cp'));
        const icn = netToIdx.get(getNet(c.id, 'cn'));
        if (ip != null) { A[ip][row].re += 1; A[row][ip].re += 1; }
        if (ineg != null) { A[ineg][row].re -= 1; A[row][ineg].re -= 1; }
        if (icp != null) { A[row][icp].re -= mu; }
        if (icn != null) { A[row][icn].re += mu; }
        break;
      }
      case 'vccs': {
        const gm = Number(p.gm) || 0;
        const ip = netToIdx.get(getNet(c.id, '+'));
        const ineg = netToIdx.get(getNet(c.id, '-'));
        const icp = netToIdx.get(getNet(c.id, 'cp'));
        const icn = netToIdx.get(getNet(c.id, 'cn'));
        if (ip != null && icp != null) A[ip][icp].re += gm;
        if (ip != null && icn != null) A[ip][icn].re -= gm;
        if (ineg != null && icp != null) A[ineg][icp].re -= gm;
        if (ineg != null && icn != null) A[ineg][icn].re += gm;
        break;
      }
      case 'ccvs': {
        const senseIdx = vIdx++;
        const outIdx = vIdx++;
        const rm = Number(p.rm) || 0;
        stampV(senseIdx, getNet(c.id, 'cp'), getNet(c.id, 'cn'), C0());
        const sRow = numNodes + senseIdx;
        const oRow = numNodes + outIdx;
        const ip = netToIdx.get(getNet(c.id, '+'));
        const ineg = netToIdx.get(getNet(c.id, '-'));
        if (ip != null) { A[ip][oRow].re += 1; A[oRow][ip].re += 1; }
        if (ineg != null) { A[ineg][oRow].re -= 1; A[oRow][ineg].re -= 1; }
        A[oRow][sRow].re -= rm;
        break;
      }
      case 'cccs': {
        const senseIdx = vIdx++;
        const alpha = Number(p.alpha) || 0;
        stampV(senseIdx, getNet(c.id, 'cp'), getNet(c.id, 'cn'), C0());
        const sRow = numNodes + senseIdx;
        const ip = netToIdx.get(getNet(c.id, '+'));
        const ineg = netToIdx.get(getNet(c.id, '-'));
        if (ip != null) A[ip][sRow].re += alpha;
        if (ineg != null) A[ineg][sRow].re -= alpha;
        break;
      }
      default:
        break;
    }
  }

  try {
    const sol = solveComplexSystem(A, z);
    const nodePhasors = new Map([[0, C0()]]);
    for (let i = 0; i < numNodes; i++) {
      nodePhasors.set(nonGroundNets[i].id, sol[i]);
    }
    return { nodePhasors, error: null };
  } catch (err) {
    return { nodePhasors: new Map([[0, C0()]]), error: err.message };
  }
}

export function generateACPhasorReport(components, netlist, freqHz = 1000) {
  const omega = 2 * Math.PI * Math.max(0.01, freqHz);
  const res = solveACAtFrequency(components, netlist, freqHz);
  if (res.error) {
    return `<div class="eq-card"><h4>AC Error</h4><div class="eq-line">${res.error}</div></div>`;
  }

  // Component impedances Z = R + jX
  const zLines = [];
  for (const c of components) {
    const p = c.params || {};
    if (c.type === 'resistor') {
      const R = Number(p.resistance) || 1000;
      zLines.push(`<div class="eq-line"><strong>${c.ref}</strong>: Z = ${formatEng(R, 'Ω', 2)} + j0 Ω (∠0°)</div>`);
    } else if (c.type === 'capacitor') {
      const C = Math.max(1e-12, Number(p.capacitance) || 100e-6);
      const xc = 1 / (omega * C);
      zLines.push(`<div class="eq-line"><strong>${c.ref}</strong>: Z = 0 − j${formatEng(xc, 'Ω', 2)} (∠−90°)</div>`);
    } else if (c.type === 'inductor') {
      const L = Math.max(1e-9, Number(p.inductance) || 10e-3);
      const xl = omega * L;
      zLines.push(`<div class="eq-line"><strong>${c.ref}</strong>: Z = 0 + j${formatEng(xl, 'Ω', 2)} (∠+90°)</div>`);
    }
  }

  const vLines = [];
  for (const n of netlist.nets) {
    const ph = res.nodePhasors.get(n.id) || C0();
    const mag = cAbs(ph);
    const deg = cArgDeg(ph);
    vLines.push(`<div class="eq-line"><strong>${n.label}</strong>: ${mag.toFixed(3)} V ∠ ${deg.toFixed(1)}°</div>`);
  }

  return `
    <div class="eq-card">
      <h4>Complex Impedances @ ${formatEng(freqHz, 'Hz', 1)}</h4>
      ${zLines.join('') || '<div class="eq-line">No R/L/C elements found.</div>'}
    </div>
    <div class="eq-card">
      <h4>Node Phasors |V| ∠ θ</h4>
      ${vLines.join('')}
    </div>
  `;
}

export function renderBodePlot(canvasEl, components, netlist, outNetId) {
  if (!canvasEl) return;
  const rect = canvasEl.getBoundingClientRect();
  if (rect.width < 10 || rect.height < 10) return;
  const dpr = window.devicePixelRatio || 1;
  canvasEl.width = Math.round(rect.width * dpr);
  canvasEl.height = Math.round(rect.height * dpr);
  const ctx = canvasEl.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const w = rect.width;
  const h = rect.height;
  ctx.fillStyle = '#050a14';
  ctx.fillRect(0, 0, w, h);

  // Sweep 10 Hz to 100 kHz (4 decades, 41 log points)
  const fMin = 10;
  const fMax = 100000;
  const steps = 40;
  const pts = [];

  // Reference input amplitude for dB normalization
  const srcComp = components.find((c) => c.type === 'v_ac' || c.type === 'v_pulse' || c.type === 'v_dc');
  const vInRef = srcComp
    ? (Number(srcComp.params?.amplitude) || (srcComp.type === 'v_pulse' ? ((Number(srcComp.params?.vHigh) || 5) - (Number(srcComp.params?.vLow) || 0)) / 2 : 1))
    : 1;

  for (let i = 0; i <= steps; i++) {
    const f = fMin * Math.pow(fMax / fMin, i / steps);
    const res = solveACAtFrequency(components, netlist, f);
    if (res.error) continue;
    const ph = res.nodePhasors.get(outNetId) || C0();
    const mag = cAbs(ph) / Math.max(1e-6, vInRef);
    const db = 20 * Math.log10(Math.max(1e-5, mag));
    const deg = cArgDeg(ph);
    pts.push({ f, db, deg });
  }

  if (pts.length < 2) {
    ctx.fillStyle = '#64748b';
    ctx.font = '11px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Add AC/DC source + R/L/C + GND to plot Bode', w / 2, h / 2);
    return;
  }

  const padL = 34, padR = 32, padT = 16, padB = 22;
  const pw = w - padL - padR;
  const ph = h - padT - padB;

  const dbMin = -40, dbMax = 10;
  const degMin = -180, degMax = 180;

  // Grid lines
  ctx.strokeStyle = 'rgba(51,65,85,0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let d = 0; d <= 4; d++) {
    const x = padL + (d / 4) * pw;
    ctx.moveTo(x, padT);
    ctx.lineTo(x, padT + ph);
  }
  for (let k = 0; k <= 4; k++) {
    const y = padT + (k / 4) * ph;
    ctx.moveTo(padL, y);
    ctx.lineTo(padL + pw, y);
  }
  ctx.stroke();

  // Magnitude curve (cyan, left axis)
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  pts.forEach((pt, idx) => {
    const x = padL + (Math.log10(pt.f / fMin) / Math.log10(fMax / fMin)) * pw;
    const clampedDb = Math.max(dbMin, Math.min(dbMax, pt.db));
    const y = padT + (1 - (clampedDb - dbMin) / (dbMax - dbMin)) * ph;
    if (idx === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();

  // Phase curve (amber, right axis)
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  pts.forEach((pt, idx) => {
    const x = padL + (Math.log10(pt.f / fMin) / Math.log10(fMax / fMin)) * pw;
    const clampedDeg = Math.max(degMin, Math.min(degMax, pt.deg));
    const y = padT + (1 - (clampedDeg - degMin) / (degMax - degMin)) * ph;
    if (idx === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();
  ctx.setLineDash([]);

  // Axis Labels
  ctx.font = '9px ui-monospace, monospace';
  ctx.fillStyle = '#38bdf8';
  ctx.textAlign = 'left';
  ctx.fillText('dB', 4, padT + 4);
  ctx.fillText(`${dbMax}`, 4, padT + 14);
  ctx.fillText(`${dbMin}`, 4, padT + ph);

  ctx.fillStyle = '#f59e0b';
  ctx.textAlign = 'right';
  ctx.fillText('deg', w - 3, padT + 4);
  ctx.fillText('180°', w - 3, padT + 14);
  ctx.fillText('-180°', w - 3, padT + ph);

  ctx.fillStyle = '#94a3b8';
  ctx.textAlign = 'center';
  const decLabels = ['10', '100', '1k', '10k', '100k'];
  decLabels.forEach((lbl, i) => {
    const x = padL + (i / 4) * pw;
    ctx.fillText(lbl, x, h - 6);
  });
}

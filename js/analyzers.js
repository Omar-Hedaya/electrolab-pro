// Built-in Engineering Analyzers:
// 1. Step-by-step KCL/KVL Nodal Equations formatter
// 2. Thevenin / Norton Equivalent calculator between two nodes
// 3. Auto Truth Table generator for digital logic circuits

import { pinKey, formatEng } from './state.js';
import { solveMNA, runDCSolver } from './dcSolver.js';
import { LogicEngine } from './logicEngine.js';

export function generateKCLKVLEquations(components, netlist) {
  const res = runDCSolver(components, netlist);
  if (res.error) {
    return `<div class="eq-card"><h4>Error</h4><div class="eq-line">${res.error}</div></div>`;
  }

  const { pinToNet, nets } = netlist;
  const getNet = (cid, pid) => pinToNet.get(pinKey(cid, pid)) ?? 0;
  const nodeName = (n) => (n === 0 ? '0 (GND)' : `V${n}`);

  const cards = [];

  // 1. KCL Nodal Equations
  const kclLines = [];
  for (const net of nets) {
    if (net.id === 0) continue;
    const terms = [];
    const numTerms = [];
    for (const c of components) {
      const p = c.params || {};
      if (c.type === 'resistor') {
        const n1 = getNet(c.id, '1');
        const n2 = getNet(c.id, '2');
        const R = Math.max(0.01, Number(p.resistance) || 1000);
        if (n1 === net.id && n2 !== net.id) {
          terms.push(`(${nodeName(n1)} - ${nodeName(n2)}) / ${c.ref}`);
          const iVal = ((res.nodeVoltages.get(n1) ?? 0) - (res.nodeVoltages.get(n2) ?? 0)) / R;
          numTerms.push(`${formatEng(iVal, 'A', 2)}`);
        } else if (n2 === net.id && n1 !== net.id) {
          terms.push(`(${nodeName(n2)} - ${nodeName(n1)}) / ${c.ref}`);
          const iVal = ((res.nodeVoltages.get(n2) ?? 0) - (res.nodeVoltages.get(n1) ?? 0)) / R;
          numTerms.push(`${formatEng(iVal, 'A', 2)}`);
        }
      } else if (c.type === 'i_dc') {
        const nPos = getNet(c.id, '+');
        const nNeg = getNet(c.id, '-');
        const I = Number(p.current) || 0;
        if (nPos === net.id) {
          terms.push(`-${c.ref}`);
          numTerms.push(`-${formatEng(I, 'A', 2)}`);
        } else if (nNeg === net.id) {
          terms.push(`+${c.ref}`);
          numTerms.push(`+${formatEng(I, 'A', 2)}`);
        }
      } else if (c.type === 'v_dc') {
        const nPos = getNet(c.id, '+');
        const nNeg = getNet(c.id, '-');
        const iVal = res.compResults.get(c.id)?.current ?? 0;
        if (nPos === net.id) {
          terms.push(`-I(${c.ref})`);
          numTerms.push(`${formatEng(-iVal, 'A', 2)}`);
        } else if (nNeg === net.id) {
          terms.push(`+I(${c.ref})`);
          numTerms.push(`${formatEng(iVal, 'A', 2)}`);
        }
      }
    }
    if (terms.length > 0) {
      kclLines.push(`<div class="eq-line"><strong>Node ${nodeName(net.id)}:</strong> ΣI_out = 0</div>`);
      kclLines.push(`<div class="eq-line" style="padding-left:10px;color:var(--accent)">${terms.join(' + ')} = 0</div>`);
      kclLines.push(`<div class="eq-line" style="padding-left:10px;color:var(--text-secondary)">⇒ ${numTerms.join(' + ')} ≈ 0 A</div>`);
    }
  }

  cards.push(`<div class="eq-card"><h4>KCL — Nodal Equations</h4>${kclLines.join('') || '<div class="eq-line">No analog nodes found.</div>'}</div>`);

  // 2. KVL Voltage Source & Branch Constraints
  const kvlLines = [];
  for (const c of components) {
    if (c.type === 'v_dc') {
      const nPos = getNet(c.id, '+');
      const nNeg = getNet(c.id, '-');
      kvlLines.push(`<div class="eq-line">${c.ref}: ${nodeName(nPos)} − ${nodeName(nNeg)} = ${c.params.voltage} V</div>`);
    } else if (c.type === 'resistor') {
      const n1 = getNet(c.id, '1');
      const n2 = getNet(c.id, '2');
      const r = res.compResults.get(c.id);
      if (r) {
        kvlLines.push(`<div class="eq-line">${c.ref} (${formatEng(c.params.resistance, 'Ω', 1)}): V(${nodeName(n1)}−${nodeName(n2)}) = ${formatEng(r.voltage, 'V', 2)}, I = ${formatEng(r.current, 'A', 2)}, P = ${formatEng(Math.abs(r.power), 'W', 2)}</div>`);
      }
    }
  }
  if (kvlLines.length > 0) {
    cards.push(`<div class="eq-card"><h4>KVL — Branch Constraints & Power</h4>${kvlLines.join('')}</div>`);
  }

  // 3. Final Solved Node Voltages
  const solLines = [];
  for (const net of nets) {
    const v = res.nodeVoltages.get(net.id) ?? 0;
    solLines.push(`<div class="eq-line"><strong>${net.label}</strong> = ${v.toFixed(4)} V</div>`);
  }
  cards.push(`<div class="eq-card"><h4>Solved Node Voltages</h4>${solLines.join('')}</div>`);

  // 4. Power Balance (Conservation of Power)
  let pSupplied = 0;
  let pAbsorbed = 0;
  const sourceTypes = new Set(['v_dc', 'i_dc', 'v_ac', 'v_pulse', 'vcvs', 'vccs', 'ccvs', 'cccs', 'opamp', 'reg_7805', 'reg_7812', 'reg_lm317']);
  for (const c of components) {
    const r = res.compResults.get(c.id);
    if (!r || !Number.isFinite(r.power)) continue;
    const mag = Math.abs(r.power);
    if (sourceTypes.has(c.type)) pSupplied += mag;
    else if (c.type !== 'gnd' && c.type !== 'junction' && c.type !== 'voltmeter' && c.type !== 'ammeter' && c.type !== 'scope_probe') pAbsorbed += mag;
  }
  cards.push(`
    <div class="eq-card">
      <h4>Power Balance (Conservation)</h4>
      <div class="eq-line"><strong>P_supplied</strong> (Sources) = ${formatEng(pSupplied, 'W', 3)}</div>
      <div class="eq-line"><strong>P_absorbed</strong> (Loads)   = ${formatEng(pAbsorbed, 'W', 3)}</div>
      <div class="eq-line" style="color:var(--text-secondary)">ΔP = ${formatEng(Math.abs(pSupplied - pAbsorbed), 'W', 3)}</div>
    </div>
  `);

  return cards.join('');
}

export function calculateTheveninNorton(components, netlist, nodeA, nodeB) {
  if (nodeA === nodeB) {
    return `<div class="eq-card"><h4>Warning</h4><div class="eq-line">Please select two different nodes.</div></div>`;
  }

  // 1. Open-circuit voltage Vth = V(A) - V(B)
  const ocRes = runDCSolver(components, netlist);
  if (ocRes.error) {
    return `<div class="eq-card"><h4>Error</h4><div class="eq-line">${ocRes.error}</div></div>`;
  }
  const vA = ocRes.nodeVoltages.get(nodeA) ?? 0;
  const vB = ocRes.nodeVoltages.get(nodeB) ?? 0;
  const vTh = vA - vB;

  const lblA = nodeA === 0 ? 'GND' : `N${nodeA}`;
  const lblB = nodeB === 0 ? 'GND' : `N${nodeB}`;

  // Guard: ideal voltage source connected directly between nodeA and nodeB
  const directSource = components.find((c) => {
    if (c.type !== 'v_dc' && c.type !== 'v_ac' && c.type !== 'v_pulse') return false;
    const np = netlist.pinToNet.get(pinKey(c.id, '+')) ?? 0;
    const nn = netlist.pinToNet.get(pinKey(c.id, '-')) ?? 0;
    return (np === nodeA && nn === nodeB) || (np === nodeB && nn === nodeA);
  });
  if (directSource) {
    return `
      <div class="eq-card">
        <h4>Thevenin Equivalent (${lblA} ↔ ${lblB})</h4>
        <div class="eq-line"><strong>V_th</strong> = V(${lblA}) − V(${lblB}) = <strong>${formatEng(vTh, 'V', 3)}</strong></div>
        <div class="eq-line"><strong>R_th</strong> = <strong>0 Ω</strong> (Ideal source ${directSource.ref} connected directly)</div>
      </div>
      <div class="eq-card">
        <h4>Norton Equivalent (${lblA} ↔ ${lblB})</h4>
        <div class="eq-line"><strong>I_N</strong> = <strong>∞ (Short-circuit across ideal source)</strong></div>
        <div class="eq-line"><strong>R_N</strong> = <strong>0 Ω</strong></div>
      </div>
    `;
  }

  // 2. Short-circuit test: insert tiny resistance R_sc = 1e-4 ohm between A & B
  const rSc = 1e-4;
  const scRes = solveMNA({
    components,
    netlist,
    time: null,
    extraStamps: (stampG) => {
      stampG(nodeA, nodeB, 1 / rSc);
    },
  });

  if (scRes.error) {
    return `
      <div class="eq-card">
        <h4>Thevenin Equivalent (${lblA} ↔ ${lblB})</h4>
        <div class="eq-line"><strong>V_th</strong> = <strong>${formatEng(vTh, 'V', 3)}</strong></div>
        <div class="eq-line"><strong>I_N / R_th</strong> = Could not short nodes safely (${scRes.error})</div>
      </div>
    `;
  }

  const vAsc = scRes.nodeVoltages.get(nodeA) ?? 0;
  const vBsc = scRes.nodeVoltages.get(nodeB) ?? 0;
  const iN = (vAsc - vBsc) / rSc;

  if (!Number.isFinite(iN) || Math.abs(iN) > 1e6) {
    return `
      <div class="eq-card">
        <h4>Thevenin Equivalent (${lblA} ↔ ${lblB})</h4>
        <div class="eq-line"><strong>V_th</strong> = V(${lblA}) − V(${lblB}) = <strong>${formatEng(vTh, 'V', 3)}</strong></div>
        <div class="eq-line"><strong>R_th</strong> = <strong>≈ 0 Ω</strong></div>
      </div>
      <div class="eq-card">
        <h4>Norton Equivalent (${lblA} ↔ ${lblB})</h4>
        <div class="eq-line"><strong>I_N</strong> = <strong>∞ (Near-zero impedance path)</strong></div>
        <div class="eq-line"><strong>R_N</strong> = <strong>≈ 0 Ω</strong></div>
      </div>
    `;
  }

  let rTh = null;
  if (Math.abs(iN) > 1e-9) {
    rTh = Math.abs(vTh / iN);
  } else {
    // Fallback: dead network test — zero all independent sources & inject 1A from B to A
    const deadComps = components.map((c) => {
      if (c.type === 'v_dc') return { ...c, params: { ...c.params, voltage: 0 } };
      if (c.type === 'i_dc') return { ...c, params: { ...c.params, current: 0 } };
      return c;
    });
    const testRes = solveMNA({
      components: deadComps,
      netlist,
      time: null,
      extraStamps: (_stampG, stampI) => {
        stampI(nodeB, nodeA, 1);
      },
    });
    if (!testRes.error) {
      rTh = Math.abs((testRes.nodeVoltages.get(nodeA) ?? 0) - (testRes.nodeVoltages.get(nodeB) ?? 0));
    }
  }

  return `
    <div class="eq-card">
      <h4>Thevenin Equivalent (${lblA} ↔ ${lblB})</h4>
      <div class="eq-line"><strong>V_th</strong> = V(${lblA}) − V(${lblB}) = <strong>${formatEng(vTh, 'V', 3)}</strong></div>
      <div class="eq-line"><strong>R_th</strong> = <strong>${rTh != null ? formatEng(rTh, 'Ω', 3) : '∞ (Open)'}</strong></div>
    </div>
    <div class="eq-card">
      <h4>Norton Equivalent (${lblA} ↔ ${lblB})</h4>
      <div class="eq-line"><strong>I_N</strong> = <strong>${formatEng(iN, 'A', 3)}</strong></div>
      <div class="eq-line"><strong>R_N</strong> = R_th = <strong>${rTh != null ? formatEng(rTh, 'Ω', 3) : '∞'}</strong></div>
    </div>
  `;
}

export function generateTruthTable(components, netlist) {
  const inputs = components.filter((c) => c.type === 'logic_in');
  const outputs = components.filter((c) => c.type === 'logic_probe');

  if (inputs.length === 0 || outputs.length === 0) {
    return `<div class="eq-card"><h4>Info</h4><div class="eq-line">Add at least one Toggle Input (IN) and one Logic LED (OUT) to generate a truth table.</div></div>`;
  }
  if (inputs.length > 6) {
    return `<div class="eq-card"><h4>Limit Reached</h4><div class="eq-line">Found ${inputs.length} inputs (2^${inputs.length} rows). Truth table supports up to 6 inputs (64 rows).</div></div>`;
  }

  const engine = new LogicEngine();
  const rows = 1 << inputs.length;

  let html = `<table class="tt-table"><thead><tr>`;
  for (const inp of inputs) html += `<th>${inp.ref}</th>`;
  for (const out of outputs) html += `<th>${out.ref}</th>`;
  html += `</tr></thead><tbody>`;

  for (let r = 0; r < rows; r++) {
    const overrides = new Map();
    html += `<tr>`;
    for (let i = 0; i < inputs.length; i++) {
      const bit = (r >> (inputs.length - 1 - i)) & 1;
      overrides.set(inputs[i].id, bit);
      html += `<td class="tt-val-${bit}">${bit}</td>`;
    }
    const evalRes = engine.evaluate(components, netlist, overrides);
    for (const out of outputs) {
      const net = netlist.pinToNet.get(pinKey(out.id, 'in'));
      const val = evalRes.netValues.get(net) ?? 'X';
      const cls = val === 1 ? 'tt-val-1' : val === 0 ? 'tt-val-0' : 'tt-val-x';
      html += `<td class="${cls}">${val}</td>`;
    }
    html += `</tr>`;
  }
  html += `</tbody></table>`;
  return html;
}

export function renderNodesTable(netlist, dcResult, logicResult, mode) {
  if (!netlist?.nets || netlist.nets.length === 0) {
    return `<div class="eq-card"><div class="eq-line">No nets yet.</div></div>`;
  }
  let html = `<table class="tt-table"><thead><tr><th>Net</th><th>Pins</th><th>Value</th></tr></thead><tbody>`;
  for (const n of netlist.nets) {
    let valStr = '—';
    if (mode === 'logic' && logicResult) {
      const lv = logicResult.netValues.get(n.id) ?? 'X';
      valStr = `<span class="tt-val-${lv === 1 ? '1' : lv === 0 ? '0' : 'x'}">${lv}</span>`;
    } else if (dcResult?.nodeVoltages?.has(n.id)) {
      valStr = formatEng(dcResult.nodeVoltages.get(n.id), 'V', 3);
    }
    html += `<tr><td><strong>${n.label}</strong></td><td>${n.pins.length}</td><td>${valStr}</td></tr>`;
  }
  html += `</tbody></table>`;
  return html;
}


// Electrical Rules Check (ERC)
export function runERC(components, netlist, componentDefs) {
  const warnings = [];
  const { pinToNet, nets } = netlist;
  const getNet = (cid, pid) => pinToNet.get(pinKey(cid, pid));

  const hasAnalog = components.some((c) => {
    const cat = componentDefs[c.type]?.category;
    return cat === 'passive' || cat === 'semiconductor';
  });
  const hasGnd = components.some((c) => c.type === 'gnd');

  // 1. Missing GND in analog circuits
  if (hasAnalog && !hasGnd) {
    warnings.push({ level: 'error', msg: 'Missing Ground (GND) in analog circuit.' });
  }

  // 2. Floating / unconnected pins
  for (const c of components) {
    const def = componentDefs[c.type];
    if (!def || c.type === 'gnd') continue;
    for (const p of def.pins) {
      const nid = getNet(c.id, p.id);
      const net = nets.find((n) => n.id === nid);
      if (net && net.pins.length === 1) {
        warnings.push({ level: 'warn', msg: `Floating pin: ${c.ref}.${p.id} (unconnected)` });
      }
    }
  }

  // 3. Direct short-circuit across ideal voltage source
  for (const c of components) {
    if (c.type === 'v_dc' || c.type === 'v_ac' || c.type === 'v_pulse') {
      const np = getNet(c.id, '+');
      const nn = getNet(c.id, '-');
      if (np != null && np === nn) {
        warnings.push({ level: 'error', msg: `Short-circuit across ideal source ${c.ref} (+ and − on same net).` });
      }
    }
  }

  // 4. Direct LED connection to voltage source without a series resistor
  const vSources = components.filter((c) => c.type === 'v_dc' || c.type === 'v_ac' || c.type === 'v_pulse');
  for (const led of components) {
    if (led.type !== 'led') continue;
    const na = getNet(led.id, 'a');
    const nk = getNet(led.id, 'k');
    for (const vs of vSources) {
      const vp = getNet(vs.id, '+');
      const vn = getNet(vs.id, '-');
      if ((na === vp && nk === vn) || (na === vn && nk === vp)) {
        warnings.push({ level: 'error', msg: `${led.ref} is connected directly across ${vs.ref} without a series resistor!` });
      }
    }
  }

  return warnings;
}

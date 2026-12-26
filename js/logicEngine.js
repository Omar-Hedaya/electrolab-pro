// Event-Driven 3-State Digital Logic Engine (0 / 1 / X)
// Supports combinational gates, clock generator, edge-triggered D/JK/T flip-flops, 4-bit counter & 7-segment display

import { pinKey } from './state.js';

function logicAND(a, b) {
  if (a === 0 || b === 0) return 0;
  if (a === 1 && b === 1) return 1;
  return 'X';
}

function logicOR(a, b) {
  if (a === 1 || b === 1) return 1;
  if (a === 0 && b === 0) return 0;
  return 'X';
}

function logicNOT(a) {
  if (a === 1) return 0;
  if (a === 0) return 1;
  return 'X';
}

function logicXOR(a, b) {
  if (a === 'X' || b === 'X') return 'X';
  return a !== b ? 1 : 0;
}

export class LogicEngine {
  constructor() {
    this.reset();
  }

  reset() {
    this.compStates = new Map(); // compId -> { q, prevClk, count, ... }
    this.clockAccum = new Map(); // compId -> accumulated time
  }

  tickClocks(components, dtSec) {
    let anyChanged = false;
    for (const c of components) {
      if (c.type !== 'clock') continue;
      const freq = Math.max(0.1, Number(c.params?.frequency) || 2);
      const halfPeriod = 1 / (2 * freq);
      const acc = (this.clockAccum.get(c.id) || 0) + dtSec;
      if (acc >= halfPeriod) {
        c.params.value = c.params.value ? 0 : 1;
        this.clockAccum.set(c.id, acc % halfPeriod);
        anyChanged = true;
      } else {
        this.clockAccum.set(c.id, acc);
      }
    }
    return anyChanged;
  }

  evaluate(components, netlist, inputOverrides = null) {
    const { pinToNet, nets } = netlist;
    const netValues = new Map();
    for (const n of nets) netValues.set(n.id, 'X');

    const getNetVal = (compId, pinId) => {
      const nid = pinToNet.get(pinKey(compId, pinId));
      return nid != null ? (netValues.get(nid) ?? 'X') : 'X';
    };

    const setNetVal = (compId, pinId, val) => {
      const nid = pinToNet.get(pinKey(compId, pinId));
      if (nid == null) return false;
      const prev = netValues.get(nid);
      if (prev !== val) {
        netValues.set(nid, val);
        return true;
      }
      return false;
    };

    // Apply primary drivers (Toggle Inputs & Clocks)
    for (const c of components) {
      if (c.type === 'logic_in') {
        const val = inputOverrides?.has(c.id)
          ? inputOverrides.get(c.id)
          : (c.params?.value ? 1 : 0);
        setNetVal(c.id, 'out', val);
      } else if (c.type === 'dip_switch4') {
        for (let i = 0; i < 4; i++) {
          setNetVal(c.id, `q${i}`, c.params?.[`b${i}`] ? 1 : 0);
        }
      } else if (c.type === 'hex_keypad') {
        const hv = (Number(c.params?.value) || 0) & 15;
        for (let i = 0; i < 4; i++) {
          setNetVal(c.id, `q${i}`, (hv >> i) & 1);
        }
      } else if (c.type === 'clock') {
        const val = c.params?.value ? 1 : 0;
        setNetVal(c.id, 'out', val);
      }
    }

    // Event-driven / iterative propagation until steady state (guarded against loops)
    const MAX_PASSES = 32;
    for (let pass = 0; pass < MAX_PASSES; pass++) {
      let changed = false;

      for (const c of components) {
        switch (c.type) {
          case 'gate_and': {
            const y = logicAND(getNetVal(c.id, 'a'), getNetVal(c.id, 'b'));
            if (setNetVal(c.id, 'out', y)) changed = true;
            break;
          }
          case 'gate_or': {
            const y = logicOR(getNetVal(c.id, 'a'), getNetVal(c.id, 'b'));
            if (setNetVal(c.id, 'out', y)) changed = true;
            break;
          }
          case 'gate_not': {
            const y = logicNOT(getNetVal(c.id, 'a'));
            if (setNetVal(c.id, 'out', y)) changed = true;
            break;
          }
          case 'gate_nand': {
            const y = logicNOT(logicAND(getNetVal(c.id, 'a'), getNetVal(c.id, 'b')));
            if (setNetVal(c.id, 'out', y)) changed = true;
            break;
          }
          case 'gate_nor': {
            const y = logicNOT(logicOR(getNetVal(c.id, 'a'), getNetVal(c.id, 'b')));
            if (setNetVal(c.id, 'out', y)) changed = true;
            break;
          }
          case 'gate_xor': {
            const y = logicXOR(getNetVal(c.id, 'a'), getNetVal(c.id, 'b'));
            if (setNetVal(c.id, 'out', y)) changed = true;
            break;
          }
          case 'gate_xnor': {
            const y = logicNOT(logicXOR(getNetVal(c.id, 'a'), getNetVal(c.id, 'b')));
            if (setNetVal(c.id, 'out', y)) changed = true;
            break;
          }
          case 'ff_d': {
            const st = this.compStates.get(c.id) || { q: 0, prevClk: 0 };
            const clk = getNetVal(c.id, 'clk');
            const d = getNetVal(c.id, 'd');
            if (clk === 1 && st.prevClk === 0 && (d === 0 || d === 1)) {
              st.q = d;
            }
            st.prevClk = clk === 1 ? 1 : 0;
            this.compStates.set(c.id, st);
            if (setNetVal(c.id, 'q', st.q)) changed = true;
            if (setNetVal(c.id, 'qn', st.q ? 0 : 1)) changed = true;
            break;
          }
          case 'ff_jk': {
            const st = this.compStates.get(c.id) || { q: 0, prevClk: 0 };
            const clk = getNetVal(c.id, 'clk');
            const j = getNetVal(c.id, 'j');
            const k = getNetVal(c.id, 'k');
            if (clk === 1 && st.prevClk === 0) {
              if (j === 1 && k === 0) st.q = 1;
              else if (j === 0 && k === 1) st.q = 0;
              else if (j === 1 && k === 1) st.q = st.q ? 0 : 1;
            }
            st.prevClk = clk === 1 ? 1 : 0;
            this.compStates.set(c.id, st);
            if (setNetVal(c.id, 'q', st.q)) changed = true;
            if (setNetVal(c.id, 'qn', st.q ? 0 : 1)) changed = true;
            break;
          }
          case 'ff_t': {
            const st = this.compStates.get(c.id) || { q: 0, prevClk: 0 };
            const clk = getNetVal(c.id, 'clk');
            const t = getNetVal(c.id, 't');
            if (clk === 1 && st.prevClk === 0 && t === 1) {
              st.q = st.q ? 0 : 1;
            }
            st.prevClk = clk === 1 ? 1 : 0;
            this.compStates.set(c.id, st);
            if (setNetVal(c.id, 'q', st.q)) changed = true;
            if (setNetVal(c.id, 'qn', st.q ? 0 : 1)) changed = true;
            break;
          }
          case 'counter_4bit': {
            const st = this.compStates.get(c.id) || { count: 0, prevClk: 0 };
            const clk = getNetVal(c.id, 'clk');
            const rst = getNetVal(c.id, 'rst');
            if (rst === 1) {
              st.count = 0;
            } else if (clk === 1 && st.prevClk === 0) {
              st.count = (st.count + 1) & 0x0f;
            }
            st.prevClk = clk === 1 ? 1 : 0;
            this.compStates.set(c.id, st);
            if (setNetVal(c.id, 'q0', (st.count >> 0) & 1)) changed = true;
            if (setNetVal(c.id, 'q1', (st.count >> 1) & 1)) changed = true;
            if (setNetVal(c.id, 'q2', (st.count >> 2) & 1)) changed = true;
            if (setNetVal(c.id, 'q3', (st.count >> 3) & 1)) changed = true;
            break;
          }
          case 'shift_reg': {
            const st = this.compStates.get(c.id) || { q: [0, 0, 0, 0], prevClk: 0, bits: '0000' };
            const clk = getNetVal(c.id, 'clk');
            const rst = getNetVal(c.id, 'rst');
            const din = getNetVal(c.id, 'din') === 1 ? 1 : 0;
            if (rst === 1) {
              st.q = [0, 0, 0, 0];
            } else if (clk === 1 && st.prevClk === 0) {
              st.q = [din, st.q[0], st.q[1], st.q[2]];
            }
            st.prevClk = clk === 1 ? 1 : 0;
            st.bits = st.q.join('');
            this.compStates.set(c.id, st);
            for (let i = 0; i < 4; i++) {
              if (setNetVal(c.id, `q${i}`, st.q[i])) changed = true;
            }
            break;
          }
          case 'mux_4to1': {
            const s0 = getNetVal(c.id, 's0');
            const s1 = getNetVal(c.id, 's1');
            let y = 'X';
            if ((s0 === 0 || s0 === 1) && (s1 === 0 || s1 === 1)) {
              const sel = (s1 << 1) | s0;
              y = getNetVal(c.id, `d${sel}`);
            }
            if (setNetVal(c.id, 'out', y)) changed = true;
            break;
          }
          case 'dec_2to4': {
            const a0 = getNetVal(c.id, 'a0');
            const a1 = getNetVal(c.id, 'a1');
            if ((a0 === 0 || a0 === 1) && (a1 === 0 || a1 === 1)) {
              const sel = (a1 << 1) | a0;
              for (let i = 0; i < 4; i++) {
                if (setNetVal(c.id, `y${i}`, i === sel ? 1 : 0)) changed = true;
              }
            } else {
              for (let i = 0; i < 4; i++) {
                if (setNetVal(c.id, `y${i}`, 'X')) changed = true;
              }
            }
            break;
          }
          case 'dec_3to8': {
            const a0 = getNetVal(c.id, 'a0');
            const a1 = getNetVal(c.id, 'a1');
            const a2 = getNetVal(c.id, 'a2');
            if ((a0 === 0 || a0 === 1) && (a1 === 0 || a1 === 1) && (a2 === 0 || a2 === 1)) {
              const sel = (a2 << 2) | (a1 << 1) | a0;
              for (let i = 0; i < 8; i++) {
                if (setNetVal(c.id, `y${i}`, i === sel ? 1 : 0)) changed = true;
              }
            } else {
              for (let i = 0; i < 8; i++) {
                if (setNetVal(c.id, `y${i}`, 'X')) changed = true;
              }
            }
            break;
          }
          case 'half_adder': {
            const a = getNetVal(c.id, 'a');
            const b = getNetVal(c.id, 'b');
            if (setNetVal(c.id, 's', logicXOR(a, b))) changed = true;
            if (setNetVal(c.id, 'c', logicAND(a, b))) changed = true;
            break;
          }
          case 'full_adder': {
            const a = getNetVal(c.id, 'a');
            const b = getNetVal(c.id, 'b');
            const ci = getNetVal(c.id, 'cin');
            const axorb = logicXOR(a, b);
            const s = logicXOR(axorb, ci);
            const co = logicOR(logicAND(a, b), logicAND(axorb, ci));
            if (setNetVal(c.id, 's', s)) changed = true;
            if (setNetVal(c.id, 'cout', co)) changed = true;
            break;
          }
          case 'adder_4bit': {
            const cin = getNetVal(c.id, 'cin') === 1 ? 1 : 0;
            let aVal = 0, bVal = 0;
            for (let i = 0; i < 4; i++) {
              if (getNetVal(c.id, `a${i}`) === 1) aVal |= (1 << i);
              if (getNetVal(c.id, `b${i}`) === 1) bVal |= (1 << i);
            }
            const sum = aVal + bVal + cin;
            for (let i = 0; i < 4; i++) {
              if (setNetVal(c.id, `s${i}`, (sum >> i) & 1)) changed = true;
            }
            if (setNetVal(c.id, 'cout', (sum >> 4) & 1)) changed = true;
            break;
          }
          case 'comp_4bit': {
            let aVal = 0, bVal = 0;
            for (let i = 0; i < 4; i++) {
              if (getNetVal(c.id, `a${i}`) === 1) aVal |= (1 << i);
              if (getNetVal(c.id, `b${i}`) === 1) bVal |= (1 << i);
            }
            if (setNetVal(c.id, 'agt', aVal > bVal ? 1 : 0)) changed = true;
            if (setNetVal(c.id, 'aeq', aVal === bVal ? 1 : 0)) changed = true;
            if (setNetVal(c.id, 'alt', aVal < bVal ? 1 : 0)) changed = true;
            break;
          }
          case 'bcd_7seg': {
            const b0 = getNetVal(c.id, 'd0') === 1 ? 1 : 0;
            const b1 = getNetVal(c.id, 'd1') === 1 ? 2 : 0;
            const b2 = getNetVal(c.id, 'd2') === 1 ? 4 : 0;
            const b3 = getNetVal(c.id, 'd3') === 1 ? 8 : 0;
            const BCD_MAP = [
              [1,1,1,1,1,1,0], [0,1,1,0,0,0,0], [1,1,0,1,1,0,1], [1,1,1,1,0,0,1],
              [0,1,1,0,0,1,1], [1,0,1,1,0,1,1], [1,0,1,1,1,1,1], [1,1,1,0,0,0,0],
              [1,1,1,1,1,1,1], [1,1,1,1,0,1,1], [0,0,0,0,0,0,0], [0,0,0,0,0,0,0],
              [0,0,0,0,0,0,0], [0,0,0,0,0,0,0], [0,0,0,0,0,0,0], [0,0,0,0,0,0,0],
            ];
            const segs = BCD_MAP[(b0 | b1 | b2 | b3) & 15];
            const names = ['a','b','c','d','e','f','g'];
            for (let i = 0; i < 7; i++) {
              if (setNetVal(c.id, names[i], segs[i])) changed = true;
            }
            break;
          }
          case 'mux_8to1': {
            const s0 = getNetVal(c.id, 's0');
            const s1 = getNetVal(c.id, 's1');
            const s2 = getNetVal(c.id, 's2');
            let y = 'X';
            if ((s0 === 0 || s0 === 1) && (s1 === 0 || s1 === 1) && (s2 === 0 || s2 === 1)) {
              const sel = (s2 << 2) | (s1 << 1) | s0;
              y = getNetVal(c.id, `d${sel}`);
            }
            if (setNetVal(c.id, 'out', y)) changed = true;
            break;
          }
          case 'enc_8to3': {
            let found = -1;
            for (let i = 7; i >= 0; i--) {
              if (getNetVal(c.id, `d${i}`) === 1) { found = i; break; }
            }
            if (found >= 0) {
              if (setNetVal(c.id, 'a0', (found >> 0) & 1)) changed = true;
              if (setNetVal(c.id, 'a1', (found >> 1) & 1)) changed = true;
              if (setNetVal(c.id, 'a2', (found >> 2) & 1)) changed = true;
              if (setNetVal(c.id, 'gs', 1)) changed = true;
            } else {
              if (setNetVal(c.id, 'a0', 0)) changed = true;
              if (setNetVal(c.id, 'a1', 0)) changed = true;
              if (setNetVal(c.id, 'a2', 0)) changed = true;
              if (setNetVal(c.id, 'gs', 0)) changed = true;
            }
            break;
          }
          case 'counter_bcd': {
            const st = this.compStates.get(c.id) || { count: 0, prevClk: 0 };
            const clk = getNetVal(c.id, 'clk');
            const rst = getNetVal(c.id, 'rst');
            if (rst === 1) {
              st.count = 0;
            } else if (clk === 1 && st.prevClk === 0) {
              st.count = (st.count + 1) % 10;
            }
            st.prevClk = clk === 1 ? 1 : 0;
            this.compStates.set(c.id, st);
            if (setNetVal(c.id, 'q0', (st.count >> 0) & 1)) changed = true;
            if (setNetVal(c.id, 'q1', (st.count >> 1) & 1)) changed = true;
            if (setNetVal(c.id, 'q2', (st.count >> 2) & 1)) changed = true;
            if (setNetVal(c.id, 'q3', (st.count >> 3) & 1)) changed = true;
            break;
          }
          case 'ic_74ls161': {
            const st = this.compStates.get(c.id) || { count: 0, prevClk: 0 };
            const clk = getNetVal(c.id, 'clk');
            const clr = getNetVal(c.id, 'clr');
            const ld = getNetVal(c.id, 'ld');
            const en = getNetVal(c.id, 'en');
            if (clr === 1) {
              st.count = 0;
            } else if (clk === 1 && st.prevClk === 0) {
              if (ld === 1) {
                let dVal = 0;
                for (let i = 0; i < 4; i++) {
                  if (getNetVal(c.id, `d${i}`) === 1) dVal |= (1 << i);
                }
                st.count = dVal & 0x0f;
              } else if (en === 1 || en === 'X') {
                st.count = (st.count + 1) & 0x0f;
              }
            }
            st.prevClk = clk === 1 ? 1 : 0;
            this.compStates.set(c.id, st);
            for (let i = 0; i < 4; i++) {
              if (setNetVal(c.id, `q${i}`, (st.count >> i) & 1)) changed = true;
            }
            const rco = (st.count === 15 && en === 1) ? 1 : 0;
            if (setNetVal(c.id, 'rco', rco)) changed = true;
            break;
          }
          case 'ic_74ls75': {
            const st = this.compStates.get(c.id) || { q: [0, 0, 0, 0] };
            const en = getNetVal(c.id, 'en');
            if (en === 1) {
              for (let i = 0; i < 4; i++) {
                const dv = getNetVal(c.id, `d${i}`);
                if (dv === 0 || dv === 1) st.q[i] = dv;
              }
            }
            this.compStates.set(c.id, st);
            for (let i = 0; i < 4; i++) {
              if (setNetVal(c.id, `q${i}`, st.q[i])) changed = true;
            }
            break;
          }
          case 'ic_74ls155': {
            const d = getNetVal(c.id, 'd');
            const s0 = getNetVal(c.id, 's0');
            const s1 = getNetVal(c.id, 's1');
            if ((s0 === 0 || s0 === 1) && (s1 === 0 || s1 === 1)) {
              const sel = (s1 << 1) | s0;
              for (let i = 0; i < 4; i++) {
                const out = i === sel ? (d === 1 ? 1 : d === 0 ? 0 : 'X') : 0;
                if (setNetVal(c.id, `y${i}`, out)) changed = true;
              }
            } else {
              for (let i = 0; i < 4; i++) {
                if (setNetVal(c.id, `y${i}`, 'X')) changed = true;
              }
            }
            break;
          }
          case 'ic_tristate': {
            const en = getNetVal(c.id, 'en');
            const inp = getNetVal(c.id, 'in');
            const out = en === 1 ? inp : 'X';
            if (setNetVal(c.id, 'out', out)) changed = true;
            break;
          }
          default:
            break;
        }
      }

      if (!changed) break;
    }

    return { netValues, compStates: this.compStates };
  }
}

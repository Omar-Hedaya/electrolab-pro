// High-DPI Multi-Channel Virtual Oscilloscope & Auto-Measurements
// Computes Vpp, Vrms, Vavg, Frequency, and Phase Difference between CH1 and CH2

import { state, formatEng } from './state.js';
import { SCOPE_COLORS } from './components.js';

const TIME_DIVS = [0.0002, 0.0005, 0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1]; // sec/div
const VOLT_DIVS = [0.5, 1, 2, 5, 10, 20]; // V/div

export class Oscilloscope {
  constructor(canvasEl, statsEl) {
    this.canvas = canvasEl;
    this.ctx = canvasEl.getContext('2d');
    this.statsEl = statsEl;
    this.tIdx = 3; // 2 ms/div
    this.vIdx = 3; // 5 V/div
    this.hold = false;
    this.frozenSamples = null;
  }

  get timePerDiv() { return TIME_DIVS[this.tIdx]; }
  get voltsPerDiv() { return VOLT_DIVS[this.vIdx]; }

  zoomTime(dir) {
    this.tIdx = Math.max(0, Math.min(TIME_DIVS.length - 1, this.tIdx + dir));
    this.render();
    return formatEng(this.timePerDiv, 's', 0);
  }

  zoomVolts(dir) {
    this.vIdx = Math.max(0, Math.min(VOLT_DIVS.length - 1, this.vIdx + dir));
    this.render();
    return `${this.voltsPerDiv} V`;
  }

  toggleHold() {
    this.hold = !this.hold;
    if (this.hold) {
      this.frozenSamples = new Map();
      for (const [k, arr] of state.scopeSamples.entries()) {
        this.frozenSamples.set(k, arr.slice());
      }
    } else {
      this.frozenSamples = null;
    }
    this.render();
    return this.hold;
  }

  clear() {
    state.scopeSamples.clear();
    state.logicSamples.clear();
    if (this.frozenSamples) this.frozenSamples.clear();
    this.render();
  }

  exportCSV() {
    const isLogic = state.activeSimMode === 'logic' && state.logicSamples.size > 0;
    const dataMap = isLogic ? state.logicSamples : (this.hold && this.frozenSamples ? this.frozenSamples : state.scopeSamples);
    const keys = Array.from(dataMap.keys()).sort();
    if (keys.length === 0) return null;

    const maxLen = Math.max(...keys.map((k) => (dataMap.get(k) || []).length));
    if (maxLen === 0) return null;

    const lines = [['time_s', ...keys].join(',')];
    for (let i = 0; i < maxLen; i++) {
      let tVal = '';
      const row = [];
      for (const k of keys) {
        const s = (dataMap.get(k) || [])[i];
        if (s) {
          if (tVal === '') tVal = s.t.toExponential(6);
          row.push(typeof s.v === 'number' ? s.v.toFixed(5) : String(s.v));
        } else {
          row.push('');
        }
      }
      lines.push([tVal, ...row].join(','));
    }
    const csv = lines.join('\n') + '\n';
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${(state.projectName || 'scope').replace(/[^\w\-]+/g, '_')}_${isLogic ? 'timing' : 'waveforms'}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    return lines.length - 1;
  }

  render() {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;

    const dpr = window.devicePixelRatio || 1;
    this.canvas.width = Math.round(rect.width * dpr);
    this.canvas.height = Math.round(rect.height * dpr);
    const ctx = this.ctx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const w = rect.width;
    const h = rect.height;

    // Background
    ctx.fillStyle = '#050a14';
    ctx.fillRect(0, 0, w, h);

    // Graticule grid (10 horizontal x 6 vertical divisions)
    const xDivs = 10;
    const yDivs = 6;
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 1; i < xDivs; i++) {
      const x = (w / xDivs) * i;
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let j = 1; j < yDivs; j++) {
      const y = (h / yDivs) * j;
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();

    // Center axis lines
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.6)';
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w / 2, h);
    ctx.stroke();

    // Digital Logic Analyzer Timing Diagram mode
    if (state.activeSimMode === 'logic') {
      this.renderTimingDiagram(ctx, w, h);
      return;
    }

    const dataMap = this.hold && this.frozenSamples ? this.frozenSamples : state.scopeSamples;
    const keys = Array.from(dataMap.keys()).sort();

    if (keys.length === 0) {
      ctx.fillStyle = '#64748b';
      ctx.font = '12px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Add a Scope Probe (CH1–CH4) & press Simulate', w / 2, h / 2 - 8);
      if (this.statsEl) this.statsEl.innerHTML = '';
      return;
    }

    const totalTimeWindow = this.timePerDiv * xDivs;
    const totalVoltSpan = this.voltsPerDiv * yDivs;
    const midY = h / 2;

    // Determine end time across active channels
    let tEnd = 0;
    for (const k of keys) {
      const arr = dataMap.get(k);
      if (arr && arr.length > 0) {
        tEnd = Math.max(tEnd, arr[arr.length - 1].t);
      }
    }
    const tStart = Math.max(0, tEnd - totalTimeWindow);

    const statsHtml = [];
    const measurements = {};

    keys.forEach((key) => {
      const arr = dataMap.get(key);
      if (!arr || arr.length < 2) return;
      const chNum = parseInt(key.replace('CH', ''), 10) || 1;
      const color = SCOPE_COLORS[(chNum - 1) % SCOPE_COLORS.length];

      // Draw waveform trace
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      let started = false;
      const visible = [];
      for (const s of arr) {
        if (s.t < tStart) continue;
        visible.push(s);
        const x = ((s.t - tStart) / totalTimeWindow) * w;
        const y = midY - (s.v / totalVoltSpan) * h;
        if (!started) {
          ctx.moveTo(x, y);
          started = true;
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();

      // Auto-measurements on visible window (fallback to full buffer for freq)
      const meas = computeMeasurements(visible.length >= 4 ? visible : arr);
      if (meas.freq === 0 && arr.length > visible.length) {
        const fullMeas = computeMeasurements(arr);
        meas.freq = fullMeas.freq;
        meas.lastRising = fullMeas.lastRising;
      }
      measurements[key] = meas;

      statsHtml.push(`
        <div class="stat-chip">
          <div class="ch-title" style="color:${color}">${key}</div>
          <div class="ch-vals">
            Vpp: ${meas.vpp.toFixed(2)}V · Vrms: ${meas.vrms.toFixed(2)}V<br/>
            Vavg: ${meas.vavg.toFixed(2)}V · f: ${meas.freq > 0 ? formatEng(meas.freq, 'Hz', 1) : '—'}
          </div>
        </div>
      `);
    });

    // Phase difference between CH1 & CH2 if both present
    if (measurements.CH1?.freq > 0 && measurements.CH2?.freq > 0 &&
        measurements.CH1.lastRising != null && measurements.CH2.lastRising != null) {
      const period = 1 / measurements.CH1.freq;
      let dt = measurements.CH2.lastRising - measurements.CH1.lastRising;
      dt = ((dt % period) + period) % period;
      let phase = (dt / period) * 360;
      if (phase > 180) phase -= 360;
      statsHtml.push(`
        <div class="stat-chip">
          <div class="ch-title" style="color:#e2e8f0">Δφ (CH2−CH1)</div>
          <div class="ch-vals">${phase.toFixed(1)}°</div>
        </div>
      `);
    }

    if (this.statsEl) {
      this.statsEl.innerHTML = statsHtml.join('');
    }
  }

  renderTimingDiagram(ctx, w, h) {
    const keys = Array.from(state.logicSamples.keys());
    if (keys.length === 0) {
      ctx.fillStyle = '#64748b';
      ctx.font = '12px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Press Simulate to capture Timing Diagram (CLK, Q0–Q3)', w / 2, h / 2);
      if (this.statsEl) this.statsEl.innerHTML = '';
      return;
    }

    const palette = ['#38bdf8', '#10b981', '#facc15', '#f472b6', '#a78bfa', '#fb923c', '#2dd4bf', '#e2e8f0'];
    const maxTracks = Math.min(keys.length, 6);
    const activeKeys = keys.slice(0, maxTracks);
    const labelW = 46;
    const plotW = Math.max(40, w - labelW - 6);
    const trackH = h / maxTracks;

    let tMin = Infinity, tMax = -Infinity;
    for (const k of activeKeys) {
      const arr = state.logicSamples.get(k);
      if (arr && arr.length > 0) {
        tMin = Math.min(tMin, arr[0].t);
        tMax = Math.max(tMax, arr[arr.length - 1].t);
      }
    }
    const span = Math.max(0.5, tMax - tMin);

    activeKeys.forEach((key, idx) => {
      const arr = state.logicSamples.get(key) || [];
      const col = palette[idx % palette.length];
      const yTop = idx * trackH + trackH * 0.22;
      const yBot = (idx + 1) * trackH - trackH * 0.22;

      // Track separator
      if (idx > 0) {
        ctx.strokeStyle = 'rgba(51, 65, 85, 0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, idx * trackH);
        ctx.lineTo(w, idx * trackH);
        ctx.stroke();
      }

      // Label badge
      ctx.fillStyle = col;
      ctx.font = 'bold 10px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(key.slice(0, 7), 6, (yTop + yBot) / 2 + 3);

      // Stepped square-wave path
      if (arr.length < 2) return;
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.beginPath();
      let prevY = null;
      arr.forEach((s, i) => {
        const x = labelW + ((s.t - tMin) / span) * plotW;
        const y = s.v === 1 ? yTop : s.v === 0 ? yBot : (yTop + yBot) / 2;
        if (i === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, prevY);
          ctx.lineTo(x, y);
        }
        prevY = y;
      });
      ctx.stroke();
    });

    if (this.statsEl) {
      this.statsEl.innerHTML = `<div class="stat-chip"><div class="ch-title" style="color:#10b981">Logic Analyzer</div><div class="ch-vals">${activeKeys.join(' · ')} · Window: ${span.toFixed(1)}s</div></div>`;
    }
  }
}

function computeMeasurements(samples) {
  if (!samples || samples.length === 0) {
    return { vpp: 0, vrms: 0, vavg: 0, freq: 0, lastRising: null };
  }
  let vMin = Infinity, vMax = -Infinity, sum = 0, sumSq = 0;
  for (const s of samples) {
    if (s.v < vMin) vMin = s.v;
    if (s.v > vMax) vMax = s.v;
    sum += s.v;
    sumSq += s.v * s.v;
  }
  const n = samples.length;
  const vavg = sum / n;
  const vrms = Math.sqrt(sumSq / n);
  const vpp = vMax - vMin;

  // Estimate frequency via rising crossings across vavg
  const crossings = [];
  for (let i = 1; i < n; i++) {
    if (samples[i - 1].v < vavg && samples[i].v >= vavg && vpp > 0.05) {
      const dv = samples[i].v - samples[i - 1].v;
      const frac = dv > 1e-9 ? (vavg - samples[i - 1].v) / dv : 0;
      crossings.push(samples[i - 1].t + frac * (samples[i].t - samples[i - 1].t));
    }
  }
  let freq = 0;
  if (crossings.length >= 2) {
    let sumT = 0;
    for (let i = 1; i < crossings.length; i++) sumT += crossings[i] - crossings[i - 1];
    const avgPeriod = sumT / (crossings.length - 1);
    if (avgPeriod > 0) freq = 1 / avgPeriod;
  }
  const lastRising = crossings.length > 0 ? crossings[crossings.length - 1] : null;
  return { vpp, vrms, vavg, freq, lastRising };
}

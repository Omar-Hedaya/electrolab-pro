// LocalStorage Auto-Save, Multi-Project Manager, JSON Import/Export & High-Res PNG/SVG Export

import { state, getCircuitSnapshot, loadCircuitData } from './state.js';

const STORAGE_PROJECTS_KEY = 'electrolab_pro_projects_v1';
const STORAGE_ACTIVE_KEY = 'electrolab_pro_active_id_v1';
const STORAGE_AUTOSAVE_KEY = 'electrolab_pro_autosave_v1';

let saveTimer = null;

export function listProjects() {
  try {
    const raw = localStorage.getItem(STORAGE_PROJECTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeProjects(list) {
  localStorage.setItem(STORAGE_PROJECTS_KEY, JSON.stringify(list));
}

export function saveProject(nameOverride = null, createNew = false) {
  const snap = getCircuitSnapshot();
  if (nameOverride) {
    snap.name = nameOverride.trim() || 'Untitled';
    state.projectName = snap.name;
  }
  const list = listProjects();
  let id = createNew ? `proj_${Date.now()}` : (state.projectId || `proj_${Date.now()}`);
  snap.id = id;
  state.projectId = id;

  const idx = list.findIndex((p) => p.id === id);
  if (idx >= 0) list[idx] = snap;
  else list.unshift(snap);

  writeProjects(list);
  localStorage.setItem(STORAGE_ACTIVE_KEY, id);
  localStorage.setItem(STORAGE_AUTOSAVE_KEY, JSON.stringify(snap));
  return snap;
}

export function deleteProject(id) {
  const list = listProjects().filter((p) => p.id !== id);
  writeProjects(list);
  if (state.projectId === id) {
    state.projectId = null;
    localStorage.removeItem(STORAGE_ACTIVE_KEY);
  }
}

export function openProject(id) {
  const proj = listProjects().find((p) => p.id === id);
  if (!proj) return false;
  state.projectId = proj.id;
  localStorage.setItem(STORAGE_ACTIVE_KEY, proj.id);
  loadCircuitData(proj, proj.name, true);
  return true;
}

export function loadAutoSave() {
  try {
    const raw = localStorage.getItem(STORAGE_AUTOSAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.components) && parsed.components.length > 0) {
      state.projectId = parsed.id || null;
      return parsed;
    }
  } catch {
    // ignore corrupt storage
  }
  return null;
}

export function scheduleAutoSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      const snap = getCircuitSnapshot();
      snap.id = state.projectId;
      localStorage.setItem(STORAGE_AUTOSAVE_KEY, JSON.stringify(snap));
    } catch {
      // storage quota exceeded
    }
  }, 600);
}

export function exportCircuitJSON() {
  const snap = getCircuitSnapshot();
  const blob = new Blob([JSON.stringify(snap, null, 2)], { type: 'application/json' });
  const filename = `${(state.projectName || 'circuit').replace(/[^\w\-]+/g, '_')}.json`;
  triggerDownload(blob, filename);
}

export function importCircuitJSON(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        if (!Array.isArray(data.components)) throw new Error('ملف JSON غير صالح');
        const name = data.name || file.name.replace(/\.json$/i, '');
        state.projectId = null;
        loadCircuitData(data, name, true);
        resolve(name);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error('تعذر قراءة الملف'));
    reader.readAsText(file);
  });
}

function buildStandaloneSVG(svgElement, lightMode = false) {
  const clone = svgElement.cloneNode(true);
  // Compute tight bounding box around components
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const c of state.components) {
    minX = Math.min(minX, c.x - 80);
    maxX = Math.max(maxX, c.x + 120);
    minY = Math.min(minY, c.y - 110);
    maxY = Math.max(maxY, c.y + 110);
  }
  if (!Number.isFinite(minX)) {
    minX = -200; maxX = 200; minY = -150; maxY = 150;
  }
  const w = Math.max(300, maxX - minX);
  const h = Math.max(220, maxY - minY);

  const world = clone.querySelector('#world-group');
  if (world) world.setAttribute('transform', 'translate(0,0) scale(1)');
  const bg = clone.querySelector('#canvas-bg');
  if (bg) bg.remove();
  const dots = clone.querySelector('#layer-current-dots');
  if (dots) dots.remove();

  clone.setAttribute('viewBox', `${minX} ${minY} ${w} ${h}`);
  clone.setAttribute('width', String(w * 2));
  clone.setAttribute('height', String(h * 2));

  // Inline styles so exported SVG/PNG renders crisply everywhere
  const style = document.createElementNS('http://www.w3.org/2000/svg', 'style');
  const fg = lightMode ? '#0f172a' : '#e2e8f0';
  const fill = lightMode ? '#ffffff' : '#0f172a';
  const wire = lightMode ? '#1d4ed8' : '#60a5fa';
  const lbl = lightMode ? '#0369a1' : '#bae6fd';
  const val = lightMode ? '#334155' : '#cbd5e1';
  const pwr = lightMode ? '#b45309' : '#f59e0b';
  style.textContent = `
    .comp-body { stroke: ${fg}; stroke-width: 2; fill: ${fill}; stroke-linecap: round; stroke-linejoin: round; }
    .comp-stroke { stroke: ${fg}; stroke-width: 2; fill: none; stroke-linecap: round; stroke-linejoin: round; }
    .comp-fill { fill: ${fg}; stroke: none; }
    .wire-path { fill: none; stroke: ${wire}; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
    .wire-hit, .pin-hit, .comp-sel-box { display: none; }
    .pin-circle { fill: ${fill}; stroke: ${wire}; stroke-width: 1.5; }
    .node-dot { fill: ${wire}; }
    .comp-label-ref { fill: ${lbl}; font-family: monospace; font-size: 10px; font-weight: 700; }
    .comp-label-val { fill: ${val}; font-family: monospace; font-size: 9.5px; }
    .comp-power-readout { fill: ${pwr}; font-family: monospace; font-size: 8.5px; font-weight: 700; }
    .node-badge-bg { fill: ${lightMode ? '#f1f5f9' : '#0f172a'}; stroke: ${lightMode ? '#cbd5e1' : '#334155'}; stroke-width: 0.8; }
    .node-badge-text { fill: ${lbl}; font-family: monospace; font-size: 8.5px; font-weight: 600; }
  `;
  clone.insertBefore(style, clone.firstChild);

  const bgRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  bgRect.setAttribute('x', String(minX));
  bgRect.setAttribute('y', String(minY));
  bgRect.setAttribute('width', String(w));
  bgRect.setAttribute('height', String(h));
  bgRect.setAttribute('fill', lightMode ? '#ffffff' : '#0b1220');
  clone.insertBefore(bgRect, clone.firstChild);

  const xml = new XMLSerializer().serializeToString(clone);
  return { xml, w: w * 2, h: h * 2 };
}

export function exportSchematicSVG(svgElement, lightMode = false) {
  const { xml } = buildStandaloneSVG(svgElement, lightMode);
  const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
  const filename = `${(state.projectName || 'schematic').replace(/[^\w\-]+/g, '_')}.svg`;
  triggerDownload(blob, filename);
}

export function exportSchematicPNG(svgElement, lightMode = false) {
  return new Promise((resolve) => {
    const { xml, w, h } = buildStandaloneSVG(svgElement, lightMode);
    const img = new Image();
    const url = URL.createObjectURL(new Blob([xml], { type: 'image/svg+xml;charset=utf-8' }));
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = lightMode ? '#ffffff' : '#0b1220';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      canvas.toBlob((blob) => {
        if (blob) {
          const suffix = lightMode ? '_print' : '_dark';
          const filename = `${(state.projectName || 'schematic').replace(/[^\w\-]+/g, '_')}${suffix}.png`;
          triggerDownload(blob, filename);
        }
        resolve();
      }, 'image/png');
    };
    img.src = url;
  });
}

function triggerDownload(blob, filename) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}


export function generateSpiceNetlist(components, netlist, mode = 'dc') {
  const { pinToNet } = netlist;
  const n = (cid, pid) => {
    const id = pinToNet.get(`${cid}:${pid}`);
    return id == null ? 0 : id;
  };
  const lines = [
    `* ElectroLab Pro SPICE Netlist: ${state.projectName || 'Circuit'}`,
    `* Generated: ${new Date().toISOString()}`,
    '',
  ];

  for (const c of components) {
    const p = c.params || {};
    const ref = (c.ref || c.id).replace(/\s+/g, '_');
    switch (c.type) {
      case 'resistor':
        lines.push(`R_${ref} ${n(c.id,'1')} ${n(c.id,'2')} ${Number(p.resistance)||1000}`);
        break;
      case 'capacitor':
        lines.push(`C_${ref} ${n(c.id,'1')} ${n(c.id,'2')} ${Number(p.capacitance)||1e-6}`);
        break;
      case 'inductor':
        lines.push(`L_${ref} ${n(c.id,'1')} ${n(c.id,'2')} ${Number(p.inductance)||1e-3}`);
        break;
      case 'v_dc':
        lines.push(`V_${ref} ${n(c.id,'+')} ${n(c.id,'-')} DC ${Number(p.voltage)||0}`);
        break;
      case 'v_ac':
        lines.push(`V_${ref} ${n(c.id,'+')} ${n(c.id,'-')} SINE(${Number(p.offset)||0} ${Number(p.amplitude)||1} ${Number(p.frequency)||60})`);
        break;
      case 'i_dc':
        lines.push(`I_${ref} ${n(c.id,'-')} ${n(c.id,'+')} DC ${Number(p.current)||0}`);
        break;
      case 'diode':
      case 'led':
      case 'zener':
        lines.push(`D_${ref} ${n(c.id,'a')} ${n(c.id,'k')} D_${c.type.toUpperCase()}`);
        break;
      case 'vcvs':
        lines.push(`E_${ref} ${n(c.id,'+')} ${n(c.id,'-')} ${n(c.id,'cp')} ${n(c.id,'cn')} ${Number(p.gain)||1}`);
        break;
      case 'vccs':
        lines.push(`G_${ref} ${n(c.id,'+')} ${n(c.id,'-')} ${n(c.id,'cp')} ${n(c.id,'cn')} ${Number(p.gm)||0.01}`);
        break;
      case 'ccvs':
        lines.push(`V_SENSE_${ref} ${n(c.id,'cp')} ${n(c.id,'cn')} 0`);
        lines.push(`H_${ref} ${n(c.id,'+')} ${n(c.id,'-')} V_SENSE_${ref} ${Number(p.rm)||1000}`);
        break;
      case 'cccs':
        lines.push(`V_SENSE_${ref} ${n(c.id,'cp')} ${n(c.id,'cn')} 0`);
        lines.push(`F_${ref} ${n(c.id,'+')} ${n(c.id,'-')} V_SENSE_${ref} ${Number(p.alpha)||1}`);
        break;
      default:
        break;
    }
  }

  lines.push('');
  lines.push(mode === 'transient' ? '.tran 0.2m 50m' : '.op');
  lines.push('.end');
  return lines.join('\n') + '\n';
}

export function exportSpiceNetlist(components, netlist, mode = 'dc') {
  const txt = generateSpiceNetlist(components, netlist, mode);
  const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
  const filename = `${(state.projectName || 'circuit').replace(/[^\w\-]+/g, '_')}.cir`;
  triggerDownload(blob, filename);
}

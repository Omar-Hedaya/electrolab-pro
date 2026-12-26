// Arabic RTL UI Shell Controller: Dock, Drawers, Inspector, Bottom Sheet, Theme & Toasts

import { state, on, emit, undo, redo, pushHistory, loadCircuitData } from './state.js';
import { COMPONENT_DEFS, LIBRARY_TABS } from './components.js';
import {
  addComponentAtCenter, rotateSelected, flipSelected, duplicateSelected, deleteSelected,
  cancelWireDraft, resetZoom, renderAll, getSvgElement, fitCircuitToView,
} from './canvas.js';
import {
  generateKCLKVLEquations, calculateTheveninNorton, generateTruthTable, renderNodesTable, runERC,
} from './analyzers.js';
import { generateACPhasorReport, renderBodePlot } from './acSolver.js';
import { TEMPLATES } from './templates.js';
import {
  listProjects, saveProject, openProject, deleteProject,
  exportCircuitJSON, importCircuitJSON, exportSchematicSVG, exportSchematicPNG, printSchematicPDF, exportSpiceNetlist,
} from './storage.js';

let scopeRef = null;
let simCallbacks = null;
let activeLibTab = 'passive';
let sheetLevel = 'collapsed'; // 'collapsed' | 'half' | 'expanded'

export function initUI(scope, callbacks) {
  scopeRef = scope;
  simCallbacks = callbacks;

  bindTopbar();
  bindDock();
  bindSelectionPill();
  bindBottomSheet();
  bindDrawers();
  bindToolsPanel();
  bindProjectsPanel();
  bindStateEvents();

  renderLibraryGrid(activeLibTab);
  renderTemplatesList();
  updateHistoryButtons();
  updateProjectLabel();
  updateModePill();
}

export function showToast(msg, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const div = document.createElement('div');
  div.className = `toast ${type}`;
  div.textContent = msg;
  container.appendChild(div);
  setTimeout(() => div.remove(), 2000);
}

function openDrawer(id) {
  closeAllDrawers();
  document.getElementById('modal-backdrop')?.classList.remove('hidden');
  document.getElementById(id)?.classList.remove('hidden');
}

function closeAllDrawers() {
  document.getElementById('modal-backdrop')?.classList.add('hidden');
  document.querySelectorAll('.drawer').forEach((d) => d.classList.add('hidden'));
}

function bindTopbar() {
  document.getElementById('btn-undo')?.addEventListener('click', () => {
    if (undo()) { renderAll(); simCallbacks?.onCircuitEdited(); }
  });
  document.getElementById('btn-redo')?.addEventListener('click', () => {
    if (redo()) { renderAll(); simCallbacks?.onCircuitEdited(); }
  });
  document.getElementById('btn-theme')?.addEventListener('click', () => {
    const next = state.theme === 'dark' ? 'light' : 'dark';
    state.theme = next;
    document.documentElement.setAttribute('data-theme', next);
    document.getElementById('icon-sun')?.classList.toggle('hidden', next === 'light');
    document.getElementById('icon-moon')?.classList.toggle('hidden', next === 'dark');
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', next === 'dark' ? '#0f172a' : '#ffffff');
    showToast(next === 'light' ? 'تم تفعيل وضع الطباعة الفاتح' : 'تم تفعيل الوضع الداكن');
  });
  document.getElementById('btn-project-menu')?.addEventListener('click', () => {
    renderProjectsList();
    openDrawer('drawer-projects');
  });
  document.getElementById('btn-zoom-reset')?.addEventListener('click', () => {
    resetZoom();
    updateZoomButton();
  });
  document.getElementById('btn-toggle-nodes')?.addEventListener('click', (e) => {
    state.showNodeLabels = !state.showNodeLabels;
    e.currentTarget.classList.toggle('active', state.showNodeLabels);
    const cb = document.getElementById('toggle-node-labels');
    if (cb) cb.checked = state.showNodeLabels;
    renderAll();
    showToast(state.showNodeLabels ? 'إظهار أسماء العقد' : 'إخفاء أسماء العقد');
  });
  document.getElementById('btn-mode-cycle')?.addEventListener('click', () => {
    const order = ['auto', 'dc', 'transient', 'logic'];
    const next = order[(order.indexOf(state.simModeSetting) + 1) % order.length];
    state.simModeSetting = next;
    simCallbacks?.onModeChanged();
    updateModePill();
  });
  document.getElementById('btn-sim-step')?.addEventListener('click', () => simCallbacks?.stepOnce());
  document.getElementById('btn-sim-reset')?.addEventListener('click', () => simCallbacks?.resetSim());
  document.getElementById('btn-cancel-mode')?.addEventListener('click', () => {
    cancelWireDraft();
    setTool('select');
  });
}

function setTool(tool) {
  state.tool = tool;
  document.querySelectorAll('.dock-btn[data-tool]').forEach((b) => {
    const t = b.getAttribute('data-tool');
    if (t === 'select' || t === 'wire') {
      b.classList.toggle('active', t === tool);
    }
  });
  const banner = document.getElementById('mode-banner');
  const txt = document.getElementById('mode-banner-text');
  if (tool === 'wire') {
    banner?.classList.remove('hidden');
    if (txt) txt.textContent = 'انقر على طرف مكون لبدء التوصيل ثم الطرف الآخر';
  } else {
    banner?.classList.add('hidden');
    cancelWireDraft();
  }
}

function bindDock() {
  document.querySelectorAll('.dock-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tool = btn.getAttribute('data-tool');
      if (tool === 'select') setTool('select');
      else if (tool === 'wire') setTool('wire');
      else if (tool === 'library') {
        openDrawer('drawer-library');
      } else if (tool === 'probes') {
        activeLibTab = 'instrument';
        updateLibTabsUI();
        renderLibraryGrid('instrument');
        openDrawer('drawer-library');
      } else if (tool === 'simulate') {
        simCallbacks?.toggleRun();
      } else if (tool === 'tools') {
        openDrawer('drawer-tools');
      }
    });
  });
}

function bindSelectionPill() {
  document.getElementById('btn-sel-rotate')?.addEventListener('click', rotateSelected);
  document.getElementById('btn-sel-flip')?.addEventListener('click', () => flipSelected('x'));
  document.getElementById('sel-label')?.addEventListener('click', () => {
    if (state.selectedIds.size === 1) {
      const firstId = Array.from(state.selectedIds)[0];
      if (firstId) openPropsInspector(firstId);
    }
  });
  document.getElementById('btn-sel-duplicate')?.addEventListener('click', duplicateSelected);
  document.getElementById('btn-sel-delete')?.addEventListener('click', deleteSelected);
  document.getElementById('btn-sel-props')?.addEventListener('click', () => {
    const firstId = Array.from(state.selectedIds)[0];
    if (firstId) openPropsInspector(firstId);
  });
}

function bindDrawers() {
  document.getElementById('modal-backdrop')?.addEventListener('click', closeAllDrawers);
  document.querySelectorAll('.drawer-close').forEach((btn) => {
    btn.addEventListener('click', closeAllDrawers);
  });
  document.querySelectorAll('.lib-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      activeLibTab = tab.getAttribute('data-lib-tab');
      updateLibTabsUI();
      renderLibraryGrid(activeLibTab);
    });
  });
}

function updateLibTabsUI() {
  document.querySelectorAll('.lib-tab').forEach((t) => {
    t.classList.toggle('active', t.getAttribute('data-lib-tab') === activeLibTab);
  });
}

let libSearchBound = false;
function renderLibraryGrid(category, query = '') {
  const grid = document.getElementById('library-grid');
  if (!grid) return;
  if (!libSearchBound) {
    libSearchBound = true;
    document.getElementById('lib-search')?.addEventListener('input', (e) => {
      renderLibraryGrid(activeLibTab, e.target.value);
    });
  }
  const q = (query || document.getElementById('lib-search')?.value || '').trim().toLowerCase();
  grid.innerHTML = '';
  const items = Object.values(COMPONENT_DEFS).filter((d) => {
    if (d.category === 'internal') return false;
    if (!q) return d.category === category;
    const hay = `${d.nameEn} ${d.nameAr} ${d.type} ${d.partNumber || ''}`.toLowerCase();
    return hay.includes(q);
  });
  if (items.length === 0) {
    grid.innerHTML = `<p style="grid-column:1/-1;text-align:center;color:var(--text-muted);font-size:12px;padding:18px 0">لا توجد نتائج مطابقة لـ "${q}"</p>`;
    return;
  }
  for (const def of items) {
    const card = document.createElement('button');
    card.className = 'lib-card';
    card.type = 'button';
    card.innerHTML = `
      <svg viewBox="-50 -45 100 90" xmlns="http://www.w3.org/2000/svg">${def.svg(def.defaults)}</svg>
      <span class="lib-en ltr">${def.nameEn}</span>
      <span class="lib-ar">${def.nameAr}</span>
    `;
    card.addEventListener('click', () => {
      addComponentAtCenter(def.type);
      closeAllDrawers();
      setTool('select');
      showToast(`تمت إضافة ${def.nameEn}`);
    });
    grid.appendChild(card);
  }
}

const UNIT_PRESETS = {
  R: [
    { label: 'Ω', mult: 1 },
    { label: 'kΩ', mult: 1e3 },
    { label: 'MΩ', mult: 1e6 },
  ],
  C: [
    { label: 'pF', mult: 1e-12 },
    { label: 'nF', mult: 1e-9 },
    { label: 'µF', mult: 1e-6 },
    { label: 'mF', mult: 1e-3 },
  ],
  L: [
    { label: 'µH', mult: 1e-6 },
    { label: 'mH', mult: 1e-3 },
    { label: 'H', mult: 1 },
  ],
};

function getUnitKind(key) {
  if (key === 'resistance' || key === 'rm') return 'R';
  if (key === 'capacitance') return 'C';
  if (key === 'inductance') return 'L';
  return null;
}

export function openPropsInspector(compId) {
  const comp = state.components.find((c) => c.id === compId);
  if (!comp) return;
  const def = COMPONENT_DEFS[comp.type];
  if (!def) return;

  const title = document.getElementById('props-title');
  const body = document.getElementById('props-body');
  if (title) title.textContent = `خصائص ${comp.ref} — ${def.nameAr}`;
  if (!body) return;

  body.innerHTML = '';

  if (def.partNumber) {
    const partSub = document.createElement('div');
    partSub.className = 'ltr';
    partSub.style.cssText = 'font-family:var(--font-mono);font-size:11.5px;color:var(--accent);margin:-4px 0 12px;opacity:0.9;';
    partSub.textContent = `IC / Part: ${def.partNumber}`;
    body.appendChild(partSub);
  }

  // Reference label editor
  const refRow = document.createElement('div');
  refRow.className = 'prop-row';
  refRow.innerHTML = `<label><span>Reference</span></label><input class="text-input ltr" type="text" value="${comp.ref}" />`;
  const refInput = refRow.querySelector('input');
  refInput.addEventListener('input', (e) => {
    comp.ref = e.target.value.trim() || comp.ref;
    renderAll();
  });
  refInput.addEventListener('change', () => {
    pushHistory();
  });
  body.appendChild(refRow);

  // Component parameter controls
  for (const prop of def.props) {
    const row = document.createElement('div');
    row.className = 'prop-row';
    const curVal = comp.params[prop.key];
    const unitKind = prop.type === 'number' ? getUnitKind(prop.key) : null;

    if (prop.type === 'range') {
      row.innerHTML = `
        <label><span>${prop.label}</span><span class="ltr" id="lbl-${prop.key}">${curVal}</span></label>
        <input type="range" min="${prop.min}" max="${prop.max}" step="${prop.step || 1}" value="${curVal}" />
      `;
      const input = row.querySelector('input');
      const valSpan = row.querySelector(`#lbl-${prop.key}`);
      input.addEventListener('input', () => {
        comp.params[prop.key] = Number(input.value);
        if (valSpan) valSpan.textContent = input.value;
        pushHistory();
        renderAll();
        simCallbacks?.onCircuitEdited();
      });
    } else if (prop.type === 'checkbox') {
      row.innerHTML = `
        <label style="align-items:center"><span>${prop.label}</span><input type="checkbox" ${curVal ? 'checked' : ''} style="width:22px;height:22px;accent-color:var(--accent)"/></label>
      `;
      row.querySelector('input').addEventListener('change', (e) => {
        comp.params[prop.key] = (comp.type === 'logic_in' || comp.type === 'dip_switch4') ? (e.target.checked ? 1 : 0) : e.target.checked;
        pushHistory();
        renderAll();
        simCallbacks?.onCircuitEdited();
      });
    } else if (prop.type === 'select') {
      const opts = prop.options.map((o) => `<option value="${o}" ${String(o) === String(curVal) ? 'selected' : ''}>${o}</option>`).join('');
      row.innerHTML = `<label><span>${prop.label}</span></label><select class="ltr">${opts}</select>`;
      row.querySelector('select').addEventListener('change', (e) => {
        const v = e.target.value;
        comp.params[prop.key] = prop.key === 'channel' ? Number(v) : v;
        pushHistory();
        renderAll();
        simCallbacks?.onCircuitEdited();
      });
    } else if (unitKind) {
      const units = UNIT_PRESETS[unitKind];
      const absV = Math.abs(Number(curVal) || 0);
      let chosen = units[0];
      for (const u of units) {
        if (absV >= u.mult * 0.999) chosen = u;
      }
      const scaled = (Number(curVal) || 0) / chosen.mult;
      const displayVal = Number(scaled.toPrecision(4));
      const opts = units.map((u) => `<option value="${u.mult}" ${u.mult === chosen.mult ? 'selected' : ''}>${u.label}</option>`).join('');
      row.innerHTML = `
        <label><span>${prop.label.replace(/\s*\([^)]*\)/, '')}</span></label>
        <div class="unit-input-row">
          <input class="text-input ltr" type="number" step="any" value="${displayVal}" />
          <select class="ltr">${opts}</select>
        </div>
      `;
      const numEl = row.querySelector('input');
      const unitEl = row.querySelector('select');
      const applyVal = (commit = false) => {
        const num = parseFloat(numEl.value);
        const mult = parseFloat(unitEl.value) || 1;
        if (!Number.isFinite(num)) return;
        let v = num * mult;
        if (prop.min != null) v = Math.max(prop.min, v);
        if (prop.max != null) v = Math.min(prop.max, v);
        comp.params[prop.key] = v;
        if (commit) pushHistory();
        renderAll();
        simCallbacks?.onCircuitEdited();
      };
      numEl.addEventListener('input', () => applyVal(false));
      numEl.addEventListener('change', () => applyVal(true));
      unitEl.addEventListener('change', () => applyVal(true));
    } else {
      row.innerHTML = `<label><span>${prop.label}</span></label><input class="text-input ltr" type="number" step="${prop.step || 'any'}" value="${curVal}" />`;
      const plainInput = row.querySelector('input');
      const applyPlain = (commit = false) => {
        let v = parseFloat(plainInput.value);
        if (!Number.isFinite(v)) return;
        if (prop.min != null) v = Math.max(prop.min, v);
        if (prop.max != null) v = Math.min(prop.max, v);
        comp.params[prop.key] = v;
        if (commit) pushHistory();
        renderAll();
        simCallbacks?.onCircuitEdited();
      };
      plainInput.addEventListener('input', () => applyPlain(false));
      plainInput.addEventListener('change', () => applyPlain(true));
    }
    body.appendChild(row);
  }

  // Component Swap (keeps existing wires attached)
  const SWAP_GROUPS = [
    ['resistor', 'ldr', 'ntc', 'lamp', 'fuse', 'buzzer', 'push_btn'],
    ['diode', 'zener', 'led'],
    ['npn', 'pnp'],
    ['nmos', 'pmos'],
    ['gate_and', 'gate_or', 'gate_nand', 'gate_nor', 'gate_xor', 'gate_xnor'],
    ['ff_d', 'ff_t'],
    ['reg_7805', 'reg_7812'],
    ['counter_4bit', 'counter_bcd'],
  ];
  const group = SWAP_GROUPS.find((g) => g.includes(comp.type));
  if (group) {
    const swapRow = document.createElement('div');
    swapRow.className = 'prop-row';
    const opts = group.map((t) => {
      const d = COMPONENT_DEFS[t];
      return `<option value="${t}" ${t === comp.type ? 'selected' : ''}>${d?.nameEn || t} (${d?.nameAr || ''})</option>`;
    }).join('');
    swapRow.innerHTML = `<label><span>تبديل العنصر (مع حفظ الأسلاك)</span></label><select class="ltr">${opts}</select>`;
    swapRow.querySelector('select').addEventListener('change', (e) => {
      const nextType = e.target.value;
      const nextDef = COMPONENT_DEFS[nextType];
      if (!nextDef || nextType === comp.type) return;
      comp.type = nextType;
      comp.params = structuredClone(nextDef.defaults || {});
      pushHistory();
      renderAll();
      simCallbacks?.onCircuitEdited();
      openPropsInspector(comp.id);
      showToast(`تم تبديل العنصر إلى ${nextDef.nameEn}`);
    });
    body.appendChild(swapRow);
  }

  // Lock toggle (prevents accidental dragging on touchscreens)
  const lockRow = document.createElement('div');
  lockRow.className = 'prop-row';
  lockRow.innerHTML = `<label style="align-items:center"><span>قفل الموقع (Lock)</span><input type="checkbox" ${comp.locked ? 'checked' : ''} style="width:22px;height:22px;accent-color:var(--accent)"/></label>`;
  lockRow.querySelector('input').addEventListener('change', (e) => {
    comp.locked = e.target.checked;
    pushHistory();
    showToast(comp.locked ? 'تم قفل العنصر' : 'تم فك قفل العنصر');
  });
  body.appendChild(lockRow);

  // Quick actions inside inspector
  const actRow = document.createElement('div');
  actRow.className = 'prop-actions';
  actRow.style.flexWrap = 'wrap';
  actRow.innerHTML = `
    <button class="primary-btn sm" type="button" id="insp-rot">تدوير 90°</button>
    <button class="mini-btn" type="button" id="insp-fx">عكس X</button>
    <button class="mini-btn" type="button" id="insp-fy">عكس Y</button>
    <button class="mini-btn" type="button" id="insp-dup">تكرار</button>
    <button class="mini-btn" type="button" id="insp-del" style="color:var(--danger)">حذف</button>
  `;
  actRow.querySelector('#insp-rot').addEventListener('click', rotateSelected);
  actRow.querySelector('#insp-fx').addEventListener('click', () => flipSelected('x'));
  actRow.querySelector('#insp-fy').addEventListener('click', () => flipSelected('y'));
  actRow.querySelector('#insp-dup').addEventListener('click', () => { duplicateSelected(); closeAllDrawers(); });
  actRow.querySelector('#insp-del').addEventListener('click', () => { deleteSelected(); closeAllDrawers(); });
  body.appendChild(actRow);

  openDrawer('drawer-props');
}

function setSheetLevel(level) {
  sheetLevel = level;
  const sheet = document.getElementById('bottom-sheet');
  if (!sheet) return;
  sheet.classList.remove('sheet-collapsed', 'sheet-half', 'sheet-expanded');
  sheet.classList.add(`sheet-${level}`);
  setTimeout(() => {
    scopeRef?.render();
  }, 260);
}

function bindBottomSheet() {
  document.getElementById('btn-sheet-toggle')?.addEventListener('click', () => {
    if (sheetLevel === 'collapsed') setSheetLevel('half');
    else if (sheetLevel === 'half') setSheetLevel('expanded');
    else setSheetLevel('collapsed');
  });

  document.querySelectorAll('.sheet-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.getAttribute('data-sheet-tab');
      document.querySelectorAll('.sheet-tab').forEach((t) => {
        const isActive = t === tab;
        t.classList.toggle('active', isActive);
        t.setAttribute('aria-selected', isActive ? 'true' : 'false');
      });
      document.querySelectorAll('.sheet-panel').forEach((p) => p.classList.toggle('active', p.id === `panel-${target}`));
      if (sheetLevel === 'collapsed') setSheetLevel('half');
      if (target === 'ac') populateACNodeSelect();
      if (target === 'thevenin') populateTheveninNodeSelects();
      if (target === 'nodes') refreshNodesTab();
      if (target === 'scope') setTimeout(() => scopeRef?.render(), 50);
    });
  });

  // Scope controls
  document.getElementById('scope-t-minus')?.addEventListener('click', () => {
    const lbl = scopeRef?.zoomTime(-1);
    if (lbl) document.getElementById('scope-t-val').textContent = lbl;
  });
  document.getElementById('scope-t-plus')?.addEventListener('click', () => {
    const lbl = scopeRef?.zoomTime(1);
    if (lbl) document.getElementById('scope-t-val').textContent = lbl;
  });
  document.getElementById('scope-v-minus')?.addEventListener('click', () => {
    const lbl = scopeRef?.zoomVolts(-1);
    if (lbl) document.getElementById('scope-v-val').textContent = lbl;
  });
  document.getElementById('scope-v-plus')?.addEventListener('click', () => {
    const lbl = scopeRef?.zoomVolts(1);
    if (lbl) document.getElementById('scope-v-val').textContent = lbl;
  });
  document.getElementById('scope-hold')?.addEventListener('click', (e) => {
    const held = scopeRef?.toggleHold();
    e.currentTarget.classList.toggle('active', held);
    e.currentTarget.textContent = held ? 'مستمر' : 'تجميد';
  });
  document.getElementById('scope-clear')?.addEventListener('click', () => scopeRef?.clear());
  document.getElementById('scope-csv')?.addEventListener('click', () => {
    const count = scopeRef?.exportCSV();
    if (count) showToast(`تم تصدير CSV (${count} عينة)`, 'success');
    else showToast('لا توجد بيانات للتصدير بعد');
  });

  // AC Phasor & Bode Plot button
  document.getElementById('btn-run-ac')?.addEventListener('click', () => {
    const freq = Math.max(0.1, Number(document.getElementById('ac-freq-input')?.value) || 1000);
    const outNetId = Number(document.getElementById('ac-out-node')?.value ?? 1);
    const acOut = document.getElementById('ac-output');
    if (acOut) acOut.innerHTML = generateACPhasorReport(state.components, state.netlist, freq);
    const bodeCanvas = document.getElementById('bode-canvas');
    if (bodeCanvas) renderBodePlot(bodeCanvas, state.components, state.netlist, outNetId);
  });

  // Analyzer buttons
  document.getElementById('btn-gen-equations')?.addEventListener('click', () => {
    const out = document.getElementById('equations-output');
    if (out) out.innerHTML = generateKCLKVLEquations(state.components, state.netlist);
  });
  document.getElementById('btn-calc-thevenin')?.addEventListener('click', () => {
    const a = Number(document.getElementById('thev-node-a')?.value ?? 1);
    const b = Number(document.getElementById('thev-node-b')?.value ?? 0);
    const out = document.getElementById('thevenin-output');
    if (out) out.innerHTML = calculateTheveninNorton(state.components, state.netlist, a, b);
  });
  document.getElementById('btn-gen-tt')?.addEventListener('click', () => {
    const out = document.getElementById('truthtable-output');
    if (out) out.innerHTML = generateTruthTable(state.components, state.netlist);
  });
}

function populateACNodeSelect() {
  const sel = document.getElementById('ac-out-node');
  if (!sel) return;
  const nets = (state.netlist?.nets || []).filter((n) => n.id !== 0);
  sel.innerHTML = nets.map((n) => `<option value="${n.id}">${n.label}</option>`).join('');
  if (nets.length > 0) sel.value = String(nets[nets.length - 1].id);
}

function populateTheveninNodeSelects() {
  const selA = document.getElementById('thev-node-a');
  const selB = document.getElementById('thev-node-b');
  if (!selA || !selB) return;
  const nets = state.netlist?.nets || [];
  const opts = nets.map((n) => `<option value="${n.id}">${n.label}</option>`).join('');
  selA.innerHTML = opts;
  selB.innerHTML = opts;
  if (nets.length >= 2) {
    selA.value = String(nets[1].id);
    selB.value = String(nets[0].id);
  }
}

export function refreshNodesTab() {
  const out = document.getElementById('nodes-output');
  if (!out) return;
  out.innerHTML = renderNodesTable(state.netlist, state.dcResult, state.logicResult, state.activeSimMode);
}

function clearAnalyzerOutputs() {
  for (const id of ['equations-output', 'thevenin-output', 'truthtable-output', 'ac-output']) {
    const el = document.getElementById(id);
    if (el) el.innerHTML = '';
  }
}

let activeTplCat = 'all';
let tplTabsBound = false;

function renderTemplatesList(cat = activeTplCat) {
  const container = document.getElementById('templates-list');
  if (!container) return;
  if (!tplTabsBound) {
    tplTabsBound = true;
    document.querySelectorAll('.tpl-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        activeTplCat = tab.getAttribute('data-tpl-cat') || 'all';
        document.querySelectorAll('.tpl-tab').forEach((t) => t.classList.toggle('active', t === tab));
        renderTemplatesList(activeTplCat);
      });
    });
  }
  activeTplCat = cat;
  container.innerHTML = '';
  const list = cat === 'all' ? TEMPLATES : TEMPLATES.filter((t) => t.category === cat);
  for (const tpl of list) {
    const btn = document.createElement('button');
    btn.className = 'template-card';
    btn.type = 'button';
    btn.innerHTML = `<span class="template-title">${tpl.titleAr}</span><span class="template-sub ltr">${tpl.subEn}</span>`;
    btn.addEventListener('click', () => {
      state.projectId = null;
      loadCircuitData(tpl.data, tpl.subEn, true);
      clearAnalyzerOutputs();
      closeAllDrawers();
      fitCircuitToView();
      simCallbacks?.resetSim();
      showToast(`تم تحميل قالب: ${tpl.titleAr}`, 'success');
    });
    container.appendChild(btn);
  }
}

function bindToolsPanel() {
  document.getElementById('btn-export-json')?.addEventListener('click', () => {
    exportCircuitJSON();
    showToast('تم تصدير ملف JSON', 'success');
  });
  document.getElementById('btn-import-json')?.addEventListener('click', () => {
    document.getElementById('file-import-json')?.click();
  });
  document.getElementById('file-import-json')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const name = await importCircuitJSON(file);
      fitCircuitToView();
      closeAllDrawers();
      showToast(`تم استيراد: ${name}`, 'success');
    } catch (err) {
      showToast(err.message || 'خطأ في الاستيراد', 'error');
    }
    e.target.value = '';
  });
  const getPrintOptions = () => ({
    title: document.getElementById('print-title')?.value?.trim() || '',
    bgColor: document.getElementById('print-bg')?.value || '#ffffff',
    strokeColor: document.getElementById('print-stroke')?.value || '#0f172a',
    wireColor: document.getElementById('print-wire')?.value || '#1d4ed8',
    showGrid: Boolean(document.getElementById('print-grid')?.checked),
    showLabels: document.getElementById('print-labels')?.checked !== false,
  });

  document.querySelectorAll('.swatch-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-target');
      const color = btn.getAttribute('data-color');
      const inp = targetId ? document.getElementById(targetId) : null;
      if (inp && color) inp.value = color;
    });
  });

  document.getElementById('btn-print-pdf')?.addEventListener('click', () => {
    const opened = printSchematicPDF(getSvgElement(), getPrintOptions());
    showToast(opened ? 'جاري فتح نافذة الطباعة / PDF' : 'تم تنزيل صفحة طباعة HTML', 'success');
  });

  document.getElementById('btn-export-svg')?.addEventListener('click', () => {
    const printOpen = Boolean(document.querySelector('.print-settings')?.open);
    exportSchematicSVG(getSvgElement(), state.theme === 'light', printOpen ? getPrintOptions() : null);
    showToast('تم تصدير SVG', 'success');
  });
  document.getElementById('btn-export-png-dark')?.addEventListener('click', async () => {
    await exportSchematicPNG(getSvgElement(), false);
    showToast('تم تصدير PNG الداكن', 'success');
  });
  document.getElementById('btn-run-erc')?.addEventListener('click', () => {
    const box = document.getElementById('erc-results');
    if (!box) return;
    const issues = runERC(state.components, state.netlist, COMPONENT_DEFS);
    box.classList.remove('hidden');
    if (issues.length === 0) {
      box.innerHTML = `<div class="eq-card" style="border-color:var(--success)"><h4>ERC Passed ✓</h4><div class="eq-line">No electrical rule violations found.</div></div>`;
      showToast('فحص ERC سليم ✓', 'success');
    } else {
      box.innerHTML = `<div class="eq-card"><h4>ERC Findings (${issues.length})</h4>` +
        issues.map((it) => `<div class="eq-line" style="color:${it.level === 'error' ? 'var(--danger)' : 'var(--warning)'}">[${it.level.toUpperCase()}] ${it.msg}</div>`).join('') +
        `</div>`;
      showToast(`تم العثور على ${issues.length} ملاحظة`, 'error');
    }
  });
  document.getElementById('btn-export-spice')?.addEventListener('click', () => {
    exportSpiceNetlist(state.components, state.netlist, state.activeSimMode);
    showToast('تم تصدير ملف SPICE (.cir)', 'success');
  });
  document.getElementById('btn-export-png-light')?.addEventListener('click', async () => {
    await exportSchematicPNG(getSvgElement(), true, getPrintOptions());
    showToast('تم تصدير PNG للطباعة', 'success');
  });
  document.getElementById('btn-clear-wires')?.addEventListener('click', () => {
    if (state.wires.length === 0) {
      showToast('لا توجد أسلاك لمسحها');
      return;
    }
    state.wires = [];
    state.selectedWireId = null;
    pushHistory();
    renderAll();
    simCallbacks?.onCircuitEdited();
    closeAllDrawers();
    showToast('تم مسح جميع الأسلاك (يمكن التراجع)');
  });
  document.getElementById('btn-clear-canvas')?.addEventListener('click', () => {
    loadCircuitData({ components: [], wires: [], nextIdCounter: 1 }, 'Untitled', true);
    closeAllDrawers();
    showToast('تم مسح اللوحة');
  });

  // Settings toggles
  document.getElementById('select-integration')?.addEventListener('change', (e) => {
    state.integrationMethod = e.target.value;
    showToast(`طريقة التكامل: ${e.target.value}`);
  });
  document.getElementById('toggle-node-labels')?.addEventListener('change', (e) => {
    state.showNodeLabels = e.target.checked;
    document.getElementById('btn-toggle-nodes')?.classList.toggle('active', state.showNodeLabels);
    renderAll();
  });
  document.getElementById('toggle-current-dots')?.addEventListener('change', (e) => {
    state.showCurrentDots = e.target.checked;
    renderAll();
  });
  document.getElementById('toggle-current-arrows')?.addEventListener('change', (e) => {
    state.showCurrentArrows = e.target.checked;
    renderAll();
  });
  document.getElementById('toggle-snap')?.addEventListener('change', (e) => {
    state.snapToGrid = e.target.checked;
  });
  document.getElementById('toggle-multiselect')?.addEventListener('change', (e) => {
    state.multiSelect = e.target.checked;
    showToast(e.target.checked ? 'تم تفعيل التحديد المتعدد' : 'تم إيقاف التحديد المتعدد');
  });
}

function bindProjectsPanel() {
  document.getElementById('btn-save-new-project')?.addEventListener('click', () => {
    const inp = document.getElementById('input-project-name');
    const name = inp?.value.trim() || state.projectName || 'Circuit';
    saveProject(name, true);
    if (inp) inp.value = '';
    updateProjectLabel();
    renderProjectsList();
    showToast(`تم حفظ المشروع: ${name}`, 'success');
  });
}

function renderProjectsList() {
  const listEl = document.getElementById('projects-list');
  if (!listEl) return;
  const projects = listProjects();
  if (projects.length === 0) {
    listEl.innerHTML = `<p style="color:var(--text-muted);text-align:center;font-size:12px">لا توجد مشاريع محفوظة بعد.</p>`;
    return;
  }
  listEl.innerHTML = '';
  for (const p of projects) {
    const item = document.createElement('div');
    item.className = `project-item${p.id === state.projectId ? ' active' : ''}`;
    const dt = new Date(p.updatedAt || Date.now()).toLocaleDateString('ar-EG');
    item.innerHTML = `
      <div class="project-meta">
        <div class="p-name ltr">${p.name}</div>
        <div class="p-date">${p.components?.length || 0} عنصر · ${dt}</div>
      </div>
      <button class="mini-btn" data-act="rename" type="button">تسمية</button>
      <button class="mini-btn" data-act="del" type="button" style="color:var(--danger)">حذف</button>
    `;
    item.querySelector('.project-meta').addEventListener('click', () => {
      openProject(p.id);
      fitCircuitToView();
      closeAllDrawers();
      showToast(`تم فتح: ${p.name}`, 'success');
    });
    item.querySelector('[data-act="rename"]').addEventListener('click', () => {
      const next = prompt('اسم المشروع الجديد:', p.name);
      if (next && next.trim()) {
        state.projectId = p.id;
        saveProject(next.trim(), false);
        updateProjectLabel();
        renderProjectsList();
      }
    });
    item.querySelector('[data-act="del"]').addEventListener('click', () => {
      deleteProject(p.id);
      renderProjectsList();
      showToast('تم حذف المشروع');
    });
    listEl.appendChild(item);
  }
}

function bindStateEvents() {
  on('historyChanged', updateHistoryButtons);
  on('projectChanged', updateProjectLabel);
  on('viewChanged', updateZoomButton);
  on('selectionChanged', updateSelectionPill);
  on('openProps', (compId) => openPropsInspector(compId));
  let hintTimer = null;
  on('quickHint', (html) => {
    const el = document.getElementById('quick-ohm-hint');
    if (!el) return;
    if (!html) { el.classList.add('hidden'); return; }
    el.innerHTML = html;
    el.classList.remove('hidden');
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => el.classList.add('hidden'), 4500);
  });
  on('wireDraft', ({ active }) => {
    const txt = document.getElementById('mode-banner-text');
    const banner = document.getElementById('mode-banner');
    if (active) {
      banner?.classList.remove('hidden');
      if (txt) txt.textContent = 'اختر طرف التوصيل الثاني لإتمام السلك';
    } else if (state.tool !== 'wire') {
      banner?.classList.add('hidden');
    }
  });
}

function updateHistoryButtons() {
  const undoBtn = document.getElementById('btn-undo');
  const redoBtn = document.getElementById('btn-redo');
  if (undoBtn) undoBtn.disabled = state.historyIndex <= 0;
  if (redoBtn) redoBtn.disabled = state.historyIndex >= state.history.length - 1;
}

function updateProjectLabel() {
  const el = document.getElementById('project-name');
  if (el) el.textContent = state.projectName || 'Untitled';
}

function updateZoomButton() {
  const el = document.getElementById('btn-zoom-reset');
  if (el) el.textContent = `${Math.round(state.view.zoom * 100)}%`;
}

export function updateModePill() {
  const el = document.getElementById('btn-mode-cycle');
  if (!el) return;
  const m = state.activeSimMode.toUpperCase();
  el.textContent = state.simModeSetting === 'auto' ? `AUTO: ${m}` : m;
}

export function updateSimStatusUI() {
  const badge = document.getElementById('sim-badge');
  const txt = document.getElementById('sim-status-text');
  const playIcon = document.getElementById('icon-play');
  const pauseIcon = document.getElementById('icon-pause');
  const playLbl = document.getElementById('label-sim-toggle');
  const playBtn = document.getElementById('btn-sim-toggle');

  if (badge) {
    badge.classList.toggle('running', state.simRunning && !state.simError);
    badge.classList.toggle('error', Boolean(state.simError));
  }
  if (txt) {
    txt.textContent = state.simError ? 'خطأ' : (state.simRunning ? 'يعمل' : 'متوقف');
  }
  if (playIcon && pauseIcon) {
    playIcon.classList.toggle('hidden', state.simRunning);
    pauseIcon.classList.toggle('hidden', !state.simRunning);
  }
  if (playLbl) playLbl.textContent = state.simRunning ? 'إيقاف' : 'محاكاة';
  if (playBtn) playBtn.classList.toggle('running', state.simRunning);
}

function updateSelectionPill() {
  const pill = document.getElementById('selection-pill');
  const lbl = document.getElementById('sel-label');
  const propsBtn = document.getElementById('btn-sel-props');
  const rotBtn = document.getElementById('btn-sel-rotate');
  const dupBtn = document.getElementById('btn-sel-duplicate');

  if (state.selectedIds.size > 0) {
    pill?.classList.remove('hidden');
    if (lbl) {
      if (state.selectedIds.size === 1) {
        const c = state.components.find((x) => state.selectedIds.has(x.id));
        const d = c ? COMPONENT_DEFS[c.type] : null;
        const val = d?.formatVal ? d.formatVal(c.params || {}) : '';
        lbl.textContent = c ? (val && c.type !== 'voltmeter' ? `${c.ref} · ${val}` : c.ref) : '1';
      } else {
        lbl.textContent = `${state.selectedIds.size} items`;
      }
    }
    propsBtn?.classList.toggle('hidden', state.selectedIds.size !== 1);
    rotBtn?.classList.remove('hidden');
    dupBtn?.classList.remove('hidden');
  } else if (state.selectedWireId) {
    pill?.classList.remove('hidden');
    if (lbl) lbl.textContent = 'Wire';
    propsBtn?.classList.add('hidden');
    rotBtn?.classList.add('hidden');
    dupBtn?.classList.add('hidden');
  } else {
    pill?.classList.add('hidden');
  }
}

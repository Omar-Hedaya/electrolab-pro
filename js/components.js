// Rich Component Library (4 Tabs) with crisp SVG symbols, pin specs & defaults

export const LIBRARY_TABS = [
  { id: 'passive', labelAr: 'سلبية ومصادر' },
  { id: 'semiconductor', labelAr: 'أشباه موصلات' },
  { id: 'digital', labelAr: 'منطق رقمي' },
  { id: 'instrument', labelAr: 'أجهزة قياس' },
];

export const SCOPE_COLORS = ['#38bdf8', '#facc15', '#34d399', '#f472b6'];

export const COMPONENT_DEFS = {
  // ========== PASSIVE & SOURCES ==========
  v_dc: {
    type: 'v_dc',
    category: 'passive',
    refPrefix: 'V',
    nameEn: 'DC Voltage',
    nameAr: 'مصدر جهد مستمر',
    pins: [
      { id: '+', x: 0, y: -40, label: '+' },
      { id: '-', x: 0, y: 40, label: '−' },
    ],
    defaults: { voltage: 9 },
    props: [
      { key: 'voltage', label: 'Voltage (V)', type: 'number', step: 0.5, unit: 'V' },
    ],
    formatVal: (p) => `${p.voltage}V`,
    svg: () => `
      <line class="comp-stroke" x1="0" y1="-40" x2="0" y2="-20"/>
      <line class="comp-stroke" x1="0" y1="20" x2="0" y2="40"/>
      <circle class="comp-body" cx="0" cy="0" r="20"/>
      <path class="comp-stroke" d="M-5 -8h10M0 -13v10" stroke-width="1.8"/>
      <path class="comp-stroke" d="M-5 9h10" stroke-width="1.8"/>
    `,
  },

  i_dc: {
    type: 'i_dc',
    category: 'passive',
    refPrefix: 'I',
    nameEn: 'DC Current',
    nameAr: 'مصدر تيار مستمر',
    pins: [
      { id: '+', x: 0, y: -40, label: '↑' },
      { id: '-', x: 0, y: 40, label: '' },
    ],
    defaults: { current: 0.01 },
    props: [
      { key: 'current', label: 'Current (A)', type: 'number', step: 0.005, unit: 'A' },
    ],
    formatVal: (p) => `${(p.current * 1000).toFixed(1)}mA`,
    svg: () => `
      <line class="comp-stroke" x1="0" y1="-40" x2="0" y2="-20"/>
      <line class="comp-stroke" x1="0" y1="20" x2="0" y2="40"/>
      <circle class="comp-body" cx="0" cy="0" r="20"/>
      <line class="comp-stroke" x1="0" y1="11" x2="0" y2="-9"/>
      <polygon class="comp-fill" points="0,-13 -5,-5 5,-5"/>
    `,
  },

  v_ac: {
    type: 'v_ac',
    category: 'passive',
    refPrefix: 'VAC',
    nameEn: 'AC Sine',
    nameAr: 'مصدر جهد متردد',
    pins: [
      { id: '+', x: 0, y: -40, label: '+' },
      { id: '-', x: 0, y: 40, label: '−' },
    ],
    defaults: { amplitude: 10, frequency: 60, offset: 0, phase: 0 },
    props: [
      { key: 'amplitude', label: 'Amplitude Vp (V)', type: 'number', step: 0.5, unit: 'V' },
      { key: 'frequency', label: 'Frequency (Hz)', type: 'number', step: 10, unit: 'Hz' },
      { key: 'offset', label: 'DC Offset (V)', type: 'number', step: 0.5, unit: 'V' },
      { key: 'phase', label: 'Phase (deg)', type: 'number', step: 15, unit: '°' },
    ],
    formatVal: (p) => `${p.amplitude}V/${p.frequency}Hz`,
    svg: () => `
      <line class="comp-stroke" x1="0" y1="-40" x2="0" y2="-20"/>
      <line class="comp-stroke" x1="0" y1="20" x2="0" y2="40"/>
      <circle class="comp-body" cx="0" cy="0" r="20"/>
      <path class="comp-stroke" d="M-11 0 Q-5.5 -11 0 0 T11 0" stroke-width="2"/>
    `,
  },

  v_pulse: {
    type: 'v_pulse',
    category: 'passive',
    refPrefix: 'VP',
    nameEn: 'Pulse / Square',
    nameAr: 'مولد نبضات',
    pins: [
      { id: '+', x: 0, y: -40, label: '+' },
      { id: '-', x: 0, y: 40, label: '−' },
    ],
    defaults: { vHigh: 5, vLow: 0, frequency: 100, duty: 50 },
    props: [
      { key: 'vHigh', label: 'V High (V)', type: 'number', step: 0.5 },
      { key: 'vLow', label: 'V Low (V)', type: 'number', step: 0.5 },
      { key: 'frequency', label: 'Frequency (Hz)', type: 'number', step: 10 },
      { key: 'duty', label: 'Duty Cycle (%)', type: 'range', min: 5, max: 95, step: 5 },
    ],
    formatVal: (p) => `${p.vHigh}V/${p.frequency}Hz`,
    svg: () => `
      <line class="comp-stroke" x1="0" y1="-40" x2="0" y2="-20"/>
      <line class="comp-stroke" x1="0" y1="20" x2="0" y2="40"/>
      <circle class="comp-body" cx="0" cy="0" r="20"/>
      <path class="comp-stroke" d="M-11 6h4v-12h8v12h4v-12" stroke-width="1.8"/>
    `,
  },

  resistor: {
    type: 'resistor',
    category: 'passive',
    refPrefix: 'R',
    nameEn: 'Resistor',
    nameAr: 'مقاومة',
    pins: [
      { id: '1', x: -40, y: 0, label: '' },
      { id: '2', x: 40, y: 0, label: '' },
    ],
    defaults: { resistance: 1000 },
    props: [
      { key: 'resistance', label: 'Resistance (Ω)', type: 'number', step: 100, min: 0.1 },
    ],
    formatVal: (p) => formatShortR(p.resistance),
    svg: () => `
      <line class="comp-stroke" x1="-40" y1="0" x2="-22" y2="0"/>
      <line class="comp-stroke" x1="22" y1="0" x2="40" y2="0"/>
      <polyline class="comp-stroke" points="-22,0 -18,-8 -11,8 -4,-8 3,8 10,-8 17,8 22,0"/>
    `,
  },

  potentiometer: {
    type: 'potentiometer',
    category: 'passive',
    refPrefix: 'POT',
    nameEn: 'Potentiometer',
    nameAr: 'مقاومة متغيرة',
    pins: [
      { id: '1', x: -40, y: 0, label: '1' },
      { id: '2', x: 40, y: 0, label: '2' },
      { id: 'w', x: 0, y: -40, label: 'W' },
    ],
    defaults: { resistance: 10000, position: 50 },
    props: [
      { key: 'resistance', label: 'Total R (Ω)', type: 'number', step: 500, min: 10 },
      { key: 'position', label: 'Wiper Position (%)', type: 'range', min: 1, max: 99, step: 1 },
    ],
    formatVal: (p) => `${formatShortR(p.resistance)} (${p.position}%)`,
    svg: (p) => {
      const wx = -18 + ((p?.position ?? 50) / 100) * 36;
      return `
        <line class="comp-stroke" x1="-40" y1="0" x2="-22" y2="0"/>
        <line class="comp-stroke" x1="22" y1="0" x2="40" y2="0"/>
        <polyline class="comp-stroke" points="-22,0 -18,-8 -11,8 -4,-8 3,8 10,-8 17,8 22,0"/>
        <polyline class="comp-stroke" points="0,-40 0,-22 ${wx},-16"/>
        <polygon class="comp-fill" points="${wx},-9 ${wx - 4},-16 ${wx + 4},-16"/>
      `;
    },
  },

  capacitor: {
    type: 'capacitor',
    category: 'passive',
    refPrefix: 'C',
    nameEn: 'Capacitor',
    nameAr: 'مكثف',
    pins: [
      { id: '1', x: -40, y: 0, label: '' },
      { id: '2', x: 40, y: 0, label: '' },
    ],
    defaults: { capacitance: 100e-6 },
    props: [
      { key: 'capacitance', label: 'Capacitance (F)', type: 'number', step: 1e-6, min: 1e-12 },
    ],
    formatVal: (p) => formatShortCap(p.capacitance),
    svg: () => `
      <line class="comp-stroke" x1="-40" y1="0" x2="-5" y2="0"/>
      <line class="comp-stroke" x1="5" y1="0" x2="40" y2="0"/>
      <line class="comp-stroke" x1="-5" y1="-16" x2="-5" y2="16" stroke-width="2.6"/>
      <line class="comp-stroke" x1="5" y1="-16" x2="5" y2="16" stroke-width="2.6"/>
    `,
  },

  inductor: {
    type: 'inductor',
    category: 'passive',
    refPrefix: 'L',
    nameEn: 'Inductor',
    nameAr: 'ملف حث',
    pins: [
      { id: '1', x: -40, y: 0, label: '' },
      { id: '2', x: 40, y: 0, label: '' },
    ],
    defaults: { inductance: 10e-3 },
    props: [
      { key: 'inductance', label: 'Inductance (H)', type: 'number', step: 1e-3, min: 1e-9 },
    ],
    formatVal: (p) => formatShortInd(p.inductance),
    svg: () => `
      <line class="comp-stroke" x1="-40" y1="0" x2="-24" y2="0"/>
      <line class="comp-stroke" x1="24" y1="0" x2="40" y2="0"/>
      <path class="comp-stroke" d="M-24 0 a6 8 0 0 1 12 0 a6 8 0 0 1 12 0 a6 8 0 0 1 12 0 a6 8 0 0 1 12 0"/>
    `,
  },

  gnd: {
    type: 'gnd',
    category: 'passive',
    refPrefix: 'GND',
    nameEn: 'Ground',
    nameAr: 'أرضي',
    pins: [
      { id: '1', x: 0, y: -20, label: '' },
    ],
    defaults: {},
    props: [],
    formatVal: () => '0V',
    svg: () => `
      <line class="comp-stroke" x1="0" y1="-20" x2="0" y2="0"/>
      <line class="comp-stroke" x1="-16" y1="0" x2="16" y2="0" stroke-width="2.4"/>
      <line class="comp-stroke" x1="-10" y1="7" x2="10" y2="7" stroke-width="2.2"/>
      <line class="comp-stroke" x1="-4" y1="14" x2="4" y2="14" stroke-width="2"/>
    `,
  },

  switch: {
    type: 'switch',
    category: 'passive',
    refPrefix: 'SW',
    nameEn: 'Switch',
    nameAr: 'مفتاح',
    pins: [
      { id: '1', x: -40, y: 0, label: '' },
      { id: '2', x: 40, y: 0, label: '' },
    ],
    defaults: { closed: true },
    props: [
      { key: 'closed', label: 'Closed', type: 'checkbox' },
    ],
    interactive: true,
    formatVal: (p) => (p.closed ? 'ON' : 'OFF'),
    svg: (p) => `
      <line class="comp-stroke" x1="-40" y1="0" x2="-16" y2="0"/>
      <line class="comp-stroke" x1="16" y1="0" x2="40" y2="0"/>
      <circle class="comp-fill" cx="-16" cy="0" r="3"/>
      <circle class="comp-fill" cx="16" cy="0" r="3"/>
      <line class="comp-stroke" x1="-16" y1="0" x2="15" y2="${p?.closed ? '0' : '-13'}" stroke="${p?.closed ? '#22c55e' : '#f59e0b'}" stroke-width="2.5"/>
    `,
  },

  // ========== SEMICONDUCTORS ==========
  diode: {
    type: 'diode',
    category: 'semiconductor',
    refPrefix: 'D',
    nameEn: 'Diode',
    nameAr: 'ثنائي (دايود)',
    partNumber: '1N4007',
    pins: [
      { id: 'a', x: -40, y: 0, label: 'A' },
      { id: 'k', x: 40, y: 0, label: 'K' },
    ],
    defaults: { vf: 0.7 },
    props: [
      { key: 'vf', label: 'Forward Vf (V)', type: 'number', step: 0.1, min: 0.2, max: 3 },
    ],
    formatVal: (p) => `Vf=${p.vf}V`,
    svg: () => `
      <line class="comp-stroke" x1="-40" y1="0" x2="-12" y2="0"/>
      <line class="comp-stroke" x1="12" y1="0" x2="40" y2="0"/>
      <polygon class="comp-body" points="-12,-12 -12,12 12,0"/>
      <line class="comp-stroke" x1="12" y1="-12" x2="12" y2="12" stroke-width="2.6"/>
    `,
  },

  zener: {
    type: 'zener',
    category: 'semiconductor',
    refPrefix: 'DZ',
    nameEn: 'Zener Diode',
    nameAr: 'ثنائي زينر',
    pins: [
      { id: 'a', x: -40, y: 0, label: 'A' },
      { id: 'k', x: 40, y: 0, label: 'K' },
    ],
    defaults: { vz: 5.1, vf: 0.7 },
    props: [
      { key: 'vz', label: 'Zener Vz (V)', type: 'number', step: 0.1, min: 1.8, max: 30 },
    ],
    formatVal: (p) => `Vz=${p.vz}V`,
    svg: () => `
      <line class="comp-stroke" x1="-40" y1="0" x2="-12" y2="0"/>
      <line class="comp-stroke" x1="12" y1="0" x2="40" y2="0"/>
      <polygon class="comp-body" points="-12,-12 -12,12 12,0"/>
      <path class="comp-stroke" d="M6 -14 L12 -12 L12 12 L18 14" stroke-width="2.4"/>
    `,
  },

  led: {
    type: 'led',
    category: 'semiconductor',
    refPrefix: 'LED',
    nameEn: 'LED',
    nameAr: 'مصباح LED',
    pins: [
      { id: 'a', x: -40, y: 0, label: 'A' },
      { id: 'k', x: 40, y: 0, label: 'K' },
    ],
    defaults: { color: '#ef4444', vf: 1.9 },
    props: [
      { key: 'color', label: 'LED Color', type: 'select', options: ['#ef4444', '#22c55e', '#38bdf8', '#facc15', '#f97316'] },
      { key: 'vf', label: 'Forward Vf (V)', type: 'number', step: 0.1, min: 1.4, max: 3.6 },
    ],
    formatVal: (p) => `LED ${p.vf}V`,
    svg: (p, simInfo) => {
      const intensity = Math.max(0, Math.min(1, simInfo?.glow ?? 0));
      const col = p?.color || '#ef4444';
      const glowEl = intensity > 0.05
        ? `<circle cx="0" cy="0" r="${14 + intensity * 12}" fill="${col}" opacity="${(intensity * 0.55).toFixed(2)}" filter="url(#glow-led)"/>`
        : '';
      return `
        ${glowEl}
        <line class="comp-stroke" x1="-40" y1="0" x2="-12" y2="0"/>
        <line class="comp-stroke" x1="12" y1="0" x2="40" y2="0"/>
        <polygon points="-12,-12 -12,12 12,0" fill="${intensity > 0.08 ? col : 'var(--comp-fill)'}" stroke="${col}" stroke-width="2"/>
        <line class="comp-stroke" x1="12" y1="-12" x2="12" y2="12" stroke="${col}" stroke-width="2.4"/>
        <path class="comp-stroke" d="M2 -16 L9 -24 M9 -24 L5 -23 M9 -24 L8 -20" stroke="${col}" stroke-width="1.4"/>
        <path class="comp-stroke" d="M9 -13 L16 -21 M16 -21 L12 -20 M16 -21 L15 -17" stroke="${col}" stroke-width="1.4"/>
      `;
    },
  },

  npn: {
    type: 'npn',
    category: 'semiconductor',
    refPrefix: 'Q',
    nameEn: 'NPN BJT',
    nameAr: 'ترانزستور NPN',
    partNumber: '2N2222',
    pins: [
      { id: 'b', x: -40, y: 0, label: 'B' },
      { id: 'c', x: 20, y: -40, label: 'C' },
      { id: 'e', x: 20, y: 40, label: 'E' },
    ],
    defaults: { beta: 100 },
    props: [
      { key: 'beta', label: 'Gain (β)', type: 'number', step: 10, min: 10, max: 500 },
    ],
    formatVal: (p) => `β=${p.beta}`,
    svg: () => `
      <circle class="comp-body" cx="0" cy="0" r="22" opacity="0.9"/>
      <line class="comp-stroke" x1="-40" y1="0" x2="-8" y2="0"/>
      <line class="comp-stroke" x1="-8" y1="-13" x2="-8" y2="13" stroke-width="2.6"/>
      <polyline class="comp-stroke" points="-8,-6 20,-22 20,-40"/>
      <polyline class="comp-stroke" points="-8,6 20,22 20,40"/>
      <polygon class="comp-fill" points="16,19 7,18 11,11"/>
    `,
  },

  pnp: {
    type: 'pnp',
    category: 'semiconductor',
    refPrefix: 'Q',
    nameEn: 'PNP BJT',
    nameAr: 'ترانزستور PNP',
    pins: [
      { id: 'b', x: -40, y: 0, label: 'B' },
      { id: 'c', x: 20, y: 40, label: 'C' },
      { id: 'e', x: 20, y: -40, label: 'E' },
    ],
    defaults: { beta: 100 },
    props: [
      { key: 'beta', label: 'Gain (β)', type: 'number', step: 10, min: 10, max: 500 },
    ],
    formatVal: (p) => `β=${p.beta}`,
    svg: () => `
      <circle class="comp-body" cx="0" cy="0" r="22" opacity="0.9"/>
      <line class="comp-stroke" x1="-40" y1="0" x2="-8" y2="0"/>
      <line class="comp-stroke" x1="-8" y1="-13" x2="-8" y2="13" stroke-width="2.6"/>
      <polyline class="comp-stroke" points="-8,-6 20,-22 20,-40"/>
      <polyline class="comp-stroke" points="-8,6 20,22 20,40"/>
      <polygon class="comp-fill" points="-4,-8 6,-9 2,-16"/>
    `,
  },

  opamp: {
    type: 'opamp',
    category: 'semiconductor',
    refPrefix: 'U',
    nameEn: 'Op-Amp',
    nameAr: 'مكبر عمليات',
    partNumber: 'LM741',
    pins: [
      { id: '+', x: -40, y: -20, label: '+' },
      { id: '-', x: -40, y: 20, label: '−' },
      { id: 'out', x: 40, y: 0, label: 'O' },
    ],
    defaults: { gain: 10000, vSat: 12 },
    props: [
      { key: 'gain', label: 'Open-Loop Gain', type: 'number', step: 1000, min: 10 },
      { key: 'vSat', label: 'Rail ±Vsat (V)', type: 'number', step: 1, min: 3, max: 24 },
    ],
    formatVal: (p) => `±${p.vSat}V`,
    svg: () => `
      <line class="comp-stroke" x1="-40" y1="-20" x2="-22" y2="-20"/>
      <line class="comp-stroke" x1="-40" y1="20" x2="-22" y2="20"/>
      <line class="comp-stroke" x1="26" y1="0" x2="40" y2="0"/>
      <polygon class="comp-body" points="-22,-30 -22,30 26,0"/>
      <text x="-14" y="-13" fill="var(--comp-stroke)" font-size="12" font-family="monospace">+</text>
      <text x="-14" y="21" fill="var(--comp-stroke)" font-size="13" font-family="monospace">−</text>
    `,
  },

  // ========== DIGITAL LOGIC ==========
  logic_in: {
    type: 'logic_in',
    category: 'digital',
    refPrefix: 'IN',
    nameEn: 'Toggle Input',
    nameAr: 'مدخل منطقي',
    pins: [{ id: 'out', x: 40, y: 0, label: 'Q' }],
    defaults: { value: 0 },
    props: [{ key: 'value', label: 'Logic State (0/1)', type: 'checkbox' }],
    interactive: true,
    formatVal: (p) => (p.value ? '1' : '0'),
    svg: (p) => `
      <line class="comp-stroke" x1="18" y1="0" x2="40" y2="0"/>
      <rect x="-20" y="-16" width="38" height="32" rx="6" fill="${p?.value ? '#10b981' : '#1e293b'}" stroke="var(--comp-stroke)" stroke-width="2"/>
      <text x="-1" y="5" text-anchor="middle" fill="${p?.value ? '#022c22' : '#f8fafc'}" font-family="monospace" font-weight="700" font-size="15">${p?.value ? '1' : '0'}</text>
    `,
  },

  clock: {
    type: 'clock',
    category: 'digital',
    refPrefix: 'CLK',
    nameEn: 'Clock Gen',
    nameAr: 'مولد نبضة ساعة',
    pins: [{ id: 'out', x: 40, y: 0, label: 'CLK' }],
    defaults: { frequency: 2, value: 0 },
    props: [{ key: 'frequency', label: 'Frequency (Hz)', type: 'number', step: 0.5, min: 0.2, max: 20 }],
    formatVal: (p) => `${p.frequency}Hz`,
    svg: (p) => `
      <line class="comp-stroke" x1="18" y1="0" x2="40" y2="0"/>
      <rect x="-22" y="-16" width="40" height="32" rx="6" fill="${p?.value ? '#065f46' : 'var(--comp-fill)'}" stroke="#38bdf8" stroke-width="2"/>
      <path d="M-14 6h5v-12h7v12h7v-12" fill="none" stroke="${p?.value ? '#34d399' : '#38bdf8'}" stroke-width="2"/>
    `,
  },

  logic_probe: {
    type: 'logic_probe',
    category: 'digital',
    refPrefix: 'OUT',
    nameEn: 'Logic LED',
    nameAr: 'مؤشر منطقي',
    pins: [{ id: 'in', x: -40, y: 0, label: 'D' }],
    defaults: {},
    props: [],
    formatVal: () => '',
    svg: (_p, simInfo) => {
      const v = simInfo?.logicVal;
      const fill = v === 1 ? '#10b981' : v === 0 ? '#1e293b' : '#f59e0b';
      const txt = v === 1 ? '1' : v === 0 ? '0' : 'X';
      return `
        <line class="comp-stroke" x1="-40" y1="0" x2="-16" y2="0"/>
        ${v === 1 ? `<circle cx="2" cy="0" r="22" fill="#10b981" opacity="0.35" filter="url(#glow-led)"/>` : ''}
        <circle cx="2" cy="0" r="16" fill="${fill}" stroke="var(--comp-stroke)" stroke-width="2"/>
        <text x="2" y="5" text-anchor="middle" fill="${v === 1 ? '#022c22' : '#f8fafc'}" font-family="monospace" font-weight="700" font-size="14">${txt}</text>
      `;
    },
  },

  gate_and: makeGateDef('gate_and', 'AND', 'بوابة AND', ['a', 'b'], '74LS08', (label) => `
    <path class="comp-body" d="M-20 -22 H0 A22 22 0 0 1 0 22 H-20 Z"/>
    <text x="-4" y="4" text-anchor="middle" fill="var(--comp-label)" font-size="9" font-family="monospace" font-weight="700">${label}</text>
  `),
  gate_or: makeGateDef('gate_or', 'OR', 'بوابة OR', ['a', 'b'], '74LS32', () => `
    <path class="comp-body" d="M-24 -22 Q-12 0 -24 22 H-6 Q14 20 26 0 Q14 -20 -6 -22 Z"/>
    <text x="-1" y="4" text-anchor="middle" fill="var(--comp-label)" font-size="9" font-family="monospace" font-weight="700">OR</text>
  `),
  gate_not: {
    type: 'gate_not',
    category: 'digital',
    refPrefix: 'U',
    nameEn: 'NOT',
    nameAr: 'بوابة NOT',
    partNumber: '74LS04',
    pins: [
      { id: 'a', x: -40, y: 0, label: 'A' },
      { id: 'out', x: 40, y: 0, label: 'Y' },
    ],
    defaults: {},
    props: [],
    formatVal: () => 'NOT',
    svg: () => `
      <line class="comp-stroke" x1="-40" y1="0" x2="-18" y2="0"/>
      <line class="comp-stroke" x1="22" y1="0" x2="40" y2="0"/>
      <polygon class="comp-body" points="-18,-18 -18,18 14,0"/>
      <circle class="comp-body" cx="18" cy="0" r="4"/>
    `,
  },
  gate_nand: makeGateDef('gate_nand', 'NAND', 'بوابة NAND', ['a', 'b'], '74LS00', () => `
    <path class="comp-body" d="M-22 -22 H-4 A20 20 0 0 1 -4 22 H-22 Z"/>
    <circle class="comp-body" cx="20" cy="0" r="4"/>
    <text x="-6" y="4" text-anchor="middle" fill="var(--comp-label)" font-size="8" font-family="monospace" font-weight="700">NAND</text>
  `),
  gate_nor: makeGateDef('gate_nor', 'NOR', 'بوابة NOR', ['a', 'b'], '74LS02', () => `
    <path class="comp-body" d="M-24 -22 Q-12 0 -24 22 H-8 Q10 20 20 0 Q10 -20 -8 -22 Z"/>
    <circle class="comp-body" cx="24" cy="0" r="4"/>
    <text x="-4" y="4" text-anchor="middle" fill="var(--comp-label)" font-size="8" font-family="monospace" font-weight="700">NOR</text>
  `),
  gate_xor: makeGateDef('gate_xor', 'XOR', 'بوابة XOR', ['a', 'b'], '74LS86', () => `
    <path class="comp-stroke" d="M-28 -22 Q-16 0 -28 22"/>
    <path class="comp-body" d="M-22 -22 Q-10 0 -22 22 H-4 Q14 20 26 0 Q14 -20 -4 -22 Z"/>
    <text x="-1" y="4" text-anchor="middle" fill="var(--comp-label)" font-size="8.5" font-family="monospace" font-weight="700">XOR</text>
  `),
  gate_xnor: makeGateDef('gate_xnor', 'XNOR', 'بوابة XNOR', ['a', 'b'], '74LS266', () => `
    <path class="comp-stroke" d="M-28 -22 Q-16 0 -28 22"/>
    <path class="comp-body" d="M-22 -22 Q-10 0 -22 22 H-8 Q10 20 20 0 Q10 -20 -8 -22 Z"/>
    <circle class="comp-body" cx="24" cy="0" r="4"/>
    <text x="-4" y="4" text-anchor="middle" fill="var(--comp-label)" font-size="7.5" font-family="monospace" font-weight="700">XNOR</text>
  `),

  ff_d: {
    type: 'ff_d',
    category: 'digital',
    refPrefix: 'FF',
    nameEn: 'D Flip-Flop',
    nameAr: 'قلاب D',
    partNumber: '74LS74',
    pins: [
      { id: 'd', x: -40, y: -20, label: 'D' },
      { id: 'clk', x: -40, y: 20, label: 'CLK' },
      { id: 'q', x: 40, y: -20, label: 'Q' },
      { id: 'qn', x: 40, y: 20, label: 'Q̄' },
    ],
    defaults: {},
    props: [],
    formatVal: () => 'D-FF',
    svg: () => makeBoxICSvg('D-FF', ['D', '>'], ['Q', 'Q̄']),
  },

  ff_jk: {
    type: 'ff_jk',
    category: 'digital',
    refPrefix: 'FF',
    nameEn: 'JK Flip-Flop',
    nameAr: 'قلاب JK',
    partNumber: '74LS76',
    pins: [
      { id: 'j', x: -40, y: -20, label: 'J' },
      { id: 'clk', x: -40, y: 0, label: 'CLK' },
      { id: 'k', x: -40, y: 20, label: 'K' },
      { id: 'q', x: 40, y: -20, label: 'Q' },
      { id: 'qn', x: 40, y: 20, label: 'Q̄' },
    ],
    defaults: {},
    props: [],
    formatVal: () => 'JK-FF',
    svg: () => `
      <rect class="comp-body" x="-32" y="-36" width="64" height="72" rx="5"/>
      <line class="comp-stroke" x1="-40" y1="-20" x2="-32" y2="-20"/>
      <line class="comp-stroke" x1="-40" y1="0" x2="-32" y2="0"/>
      <line class="comp-stroke" x1="-40" y1="20" x2="-32" y2="20"/>
      <line class="comp-stroke" x1="32" y1="-20" x2="40" y2="-20"/>
      <line class="comp-stroke" x1="32" y1="20" x2="40" y2="20"/>
      <text x="-26" y="-17" fill="var(--comp-stroke)" font-size="8" font-family="monospace">J</text>
      <text x="-26" y="3" fill="var(--comp-stroke)" font-size="8" font-family="monospace">&gt;</text>
      <text x="-26" y="23" fill="var(--comp-stroke)" font-size="8" font-family="monospace">K</text>
      <text x="26" y="-17" text-anchor="end" fill="var(--comp-stroke)" font-size="8" font-family="monospace">Q</text>
      <text x="26" y="23" text-anchor="end" fill="var(--comp-stroke)" font-size="8" font-family="monospace">Q̄</text>
      <text x="0" y="3" text-anchor="middle" fill="var(--comp-label)" font-size="9" font-family="monospace" font-weight="700">JK</text>
    `,
  },

  ff_t: {
    type: 'ff_t',
    category: 'digital',
    refPrefix: 'FF',
    nameEn: 'T Flip-Flop',
    nameAr: 'قلاب T',
    pins: [
      { id: 't', x: -40, y: -20, label: 'T' },
      { id: 'clk', x: -40, y: 20, label: 'CLK' },
      { id: 'q', x: 40, y: -20, label: 'Q' },
      { id: 'qn', x: 40, y: 20, label: 'Q̄' },
    ],
    defaults: {},
    props: [],
    formatVal: () => 'T-FF',
    svg: () => makeBoxICSvg('T-FF', ['T', '>'], ['Q', 'Q̄']),
  },

  counter_4bit: {
    type: 'counter_4bit',
    category: 'digital',
    refPrefix: 'CNT',
    nameEn: '4-bit Counter',
    nameAr: 'عداد 4-بت',
    partNumber: '74LS93',
    pins: [
      { id: 'clk', x: -40, y: -20, label: 'CLK' },
      { id: 'rst', x: -40, y: 20, label: 'RST' },
      { id: 'q0', x: 40, y: -30, label: 'Q0' },
      { id: 'q1', x: 40, y: -10, label: 'Q1' },
      { id: 'q2', x: 40, y: 10, label: 'Q2' },
      { id: 'q3', x: 40, y: 30, label: 'Q3' },
    ],
    defaults: {},
    props: [],
    formatVal: (_p, s) => s?.count != null ? `=${s.count}` : '0-15',
    svg: () => `
      <rect class="comp-body" x="-34" y="-44" width="68" height="88" rx="5"/>
      <line class="comp-stroke" x1="-40" y1="-20" x2="-34" y2="-20"/>
      <line class="comp-stroke" x1="-40" y1="20" x2="-34" y2="20"/>
      <line class="comp-stroke" x1="34" y1="-30" x2="40" y2="-30"/>
      <line class="comp-stroke" x1="34" y1="-10" x2="40" y2="-10"/>
      <line class="comp-stroke" x1="34" y1="10" x2="40" y2="10"/>
      <line class="comp-stroke" x1="34" y1="30" x2="40" y2="30"/>
      <text x="-29" y="-17" fill="var(--comp-stroke)" font-size="7.2" font-family="monospace">CLK</text>
      <text x="-29" y="23" fill="var(--comp-stroke)" font-size="7.2" font-family="monospace">RST</text>
      <text x="29" y="-27" text-anchor="end" fill="var(--comp-stroke)" font-size="7.2" font-family="monospace">Q0</text>
      <text x="29" y="-7" text-anchor="end" fill="var(--comp-stroke)" font-size="7.2" font-family="monospace">Q1</text>
      <text x="29" y="13" text-anchor="end" fill="var(--comp-stroke)" font-size="7.2" font-family="monospace">Q2</text>
      <text x="29" y="33" text-anchor="end" fill="var(--comp-stroke)" font-size="7.2" font-family="monospace">Q3</text>
      <text x="-1" y="3" text-anchor="middle" fill="var(--comp-label)" font-size="8.2" font-family="monospace" font-weight="700">4BIT</text>
    `,
  },

  seven_seg: {
    type: 'seven_seg',
    category: 'digital',
    refPrefix: 'HEX',
    nameEn: '7-Segment',
    nameAr: 'شاشة 7 أجزاء',
    pins: [
      { id: 'd0', x: -40, y: -30, label: 'D0' },
      { id: 'd1', x: -40, y: -10, label: 'D1' },
      { id: 'd2', x: -40, y: 10, label: 'D2' },
      { id: 'd3', x: -40, y: 30, label: 'D3' },
    ],
    defaults: {},
    props: [],
    formatVal: () => 'HEX',
    svg: (_p, simInfo) => {
      const digit = simInfo?.hexVal ?? 0;
      const segs = SEVEN_SEG_MAP[digit & 15] || SEVEN_SEG_MAP[0];
      const on = '#ef4444';
      const off = '#1e293b';
      const c = (i) => segs[i] ? on : off;
      return `
        <rect x="-32" y="-44" width="64" height="88" rx="6" fill="#090d16" stroke="var(--comp-stroke)" stroke-width="2"/>
        <line class="comp-stroke" x1="-40" y1="-30" x2="-32" y2="-30"/>
        <line class="comp-stroke" x1="-40" y1="-10" x2="-32" y2="-10"/>
        <line class="comp-stroke" x1="-40" y1="10" x2="-32" y2="10"/>
        <line class="comp-stroke" x1="-40" y1="30" x2="-32" y2="30"/>
        <!-- 7 segments centered cleanly -->
        <line x1="-10" y1="-28" x2="10" y2="-28" stroke="${c(0)}" stroke-width="4.5" stroke-linecap="round"/>
        <line x1="12" y1="-24" x2="12" y2="-3" stroke="${c(1)}" stroke-width="4.5" stroke-linecap="round"/>
        <line x1="12" y1="3" x2="12" y2="24" stroke="${c(2)}" stroke-width="4.5" stroke-linecap="round"/>
        <line x1="-10" y1="28" x2="10" y2="28" stroke="${c(3)}" stroke-width="4.5" stroke-linecap="round"/>
        <line x1="-12" y1="3" x2="-12" y2="24" stroke="${c(4)}" stroke-width="4.5" stroke-linecap="round"/>
        <line x1="-12" y1="-24" x2="-12" y2="-3" stroke="${c(5)}" stroke-width="4.5" stroke-linecap="round"/>
        <line x1="-10" y1="0" x2="10" y2="0" stroke="${c(6)}" stroke-width="4.5" stroke-linecap="round"/>
      `;
    },
  },

  // ========== INSTRUMENTS ==========
  voltmeter: {
    type: 'voltmeter',
    category: 'instrument',
    refPrefix: 'VM',
    nameEn: 'Voltmeter',
    nameAr: 'فولتميتر',
    pins: [
      { id: '+', x: 0, y: -40, label: '+' },
      { id: '-', x: 0, y: 40, label: '−' },
    ],
    defaults: {},
    props: [],
    formatVal: (_p, simInfo) => simInfo?.reading ?? '0.00V',
    svg: (_p, simInfo) => `
      <line class="comp-stroke" x1="0" y1="-40" x2="0" y2="-24"/>
      <line class="comp-stroke" x1="0" y1="24" x2="0" y2="40"/>
      <circle cx="0" cy="0" r="24" fill="var(--comp-fill)" stroke="#38bdf8" stroke-width="2.2"/>
      ${simInfo?.reading
        ? `<text x="0" y="-7" text-anchor="middle" fill="#38bdf8" font-family="monospace" font-weight="700" font-size="9.5" opacity="0.85">V</text>
           <text x="0" y="9" text-anchor="middle" fill="#38bdf8" font-family="monospace" font-weight="700" font-size="9.5">${simInfo.reading}</text>`
        : `<text x="0" y="5" text-anchor="middle" fill="#38bdf8" font-family="monospace" font-weight="700" font-size="15">V</text>`
      }
    `,
  },

  ammeter: {
    type: 'ammeter',
    category: 'instrument',
    refPrefix: 'AM',
    nameEn: 'Ammeter',
    nameAr: 'أميتر',
    pins: [
      { id: '+', x: -40, y: 0, label: '+' },
      { id: '-', x: 40, y: 0, label: '−' },
    ],
    defaults: {},
    props: [],
    formatVal: (_p, simInfo) => simInfo?.reading ?? '0.00A',
    svg: () => `
      <line class="comp-stroke" x1="-40" y1="0" x2="-20" y2="0"/>
      <line class="comp-stroke" x1="20" y1="0" x2="40" y2="0"/>
      <circle cx="0" cy="0" r="20" fill="var(--comp-fill)" stroke="#22c55e" stroke-width="2.2"/>
      <text x="0" y="5" text-anchor="middle" fill="#22c55e" font-family="monospace" font-weight="700" font-size="14">A</text>
    `,
  },

  wattmeter: {
    type: 'wattmeter',
    category: 'instrument',
    refPrefix: 'WM',
    nameEn: 'Wattmeter',
    nameAr: 'واتميتر',
    pins: [
      { id: '1', x: -40, y: 0, label: 'I+' },
      { id: '2', x: 40, y: 0, label: 'I−' },
      { id: 'v', x: 0, y: 40, label: 'V−' },
    ],
    defaults: {},
    props: [],
    formatVal: (_p, simInfo) => simInfo?.reading ?? '0.00W',
    svg: () => `
      <line class="comp-stroke" x1="-40" y1="0" x2="-20" y2="0"/>
      <line class="comp-stroke" x1="20" y1="0" x2="40" y2="0"/>
      <line class="comp-stroke" x1="0" y1="20" x2="0" y2="40"/>
      <circle cx="0" cy="0" r="20" fill="var(--comp-fill)" stroke="#f59e0b" stroke-width="2.2"/>
      <text x="0" y="5" text-anchor="middle" fill="#f59e0b" font-family="monospace" font-weight="700" font-size="14">W</text>
    `,
  },

  scope_probe: {
    type: 'scope_probe',
    category: 'instrument',
    refPrefix: 'CH',
    nameEn: 'Scope Probe',
    nameAr: 'مجس راسم الإشارة',
    pins: [{ id: '1', x: 0, y: 20, label: 'IN' }],
    defaults: { channel: 1 },
    props: [
      { key: 'channel', label: 'Channel (1-4)', type: 'select', options: [1, 2, 3, 4] },
    ],
    formatVal: (p) => `CH${p.channel || 1}`,
    svg: (p) => {
      const ch = Math.max(1, Math.min(4, Number(p?.channel || 1)));
      const col = SCOPE_COLORS[ch - 1];
      return `
        <line x1="0" y1="20" x2="0" y2="4" stroke="${col}" stroke-width="2.4"/>
        <circle cx="0" cy="-6" r="11" fill="${col}" stroke="#0b1220" stroke-width="1.5"/>
        <text x="0" y="-2" text-anchor="middle" fill="#04101a" font-family="monospace" font-weight="700" font-size="9">CH${ch}</text>
      `;
    },
  },

  // ========== DEPENDENT SOURCES (Controlled) ==========
  vcvs: {
    type: 'vcvs',
    category: 'passive',
    refPrefix: 'E',
    nameEn: 'VCVS',
    nameAr: 'مصدر جهد تابع لجهد',
    pins: [
      { id: '+', x: 20, y: -40, label: '+' },
      { id: '-', x: 20, y: 40, label: '−' },
      { id: 'cp', x: -40, y: -20, label: '+c' },
      { id: 'cn', x: -40, y: 20, label: '−c' },
    ],
    defaults: { gain: 2 },
    props: [
      { key: 'gain', label: 'Gain μ (V/V)', type: 'number', step: 0.5 },
    ],
    formatVal: (p) => `μ=${p.gain}`,
    svg: () => `
      <line class="comp-stroke" x1="20" y1="-40" x2="20" y2="-20"/>
      <line class="comp-stroke" x1="20" y1="20" x2="20" y2="40"/>
      <polygon class="comp-body" points="20,-20 40,0 20,20 0,0"/>
      <path class="comp-stroke" d="M16 -6h8M20 -10v8" stroke-width="1.7"/>
      <path class="comp-stroke" d="M16 7h8" stroke-width="1.7"/>
      <line class="comp-stroke" x1="-40" y1="-20" x2="-20" y2="-20"/>
      <line class="comp-stroke" x1="-40" y1="20" x2="-20" y2="20"/>
      <line class="comp-stroke" x1="-20" y1="-20" x2="-20" y2="20" stroke-dasharray="3 2"/>
      <text x="-28" y="-12" fill="var(--comp-label)" font-size="8" font-family="monospace">+</text>
      <text x="-28" y="17" fill="var(--comp-label)" font-size="8" font-family="monospace">−</text>
      <line class="comp-stroke" x1="-18" y1="0" x2="0" y2="0" stroke-dasharray="2 2"/>
    `,
  },

  vccs: {
    type: 'vccs',
    category: 'passive',
    refPrefix: 'G',
    nameEn: 'VCCS',
    nameAr: 'مصدر تيار تابع لجهد',
    pins: [
      { id: '+', x: 20, y: -40, label: '↑' },
      { id: '-', x: 20, y: 40, label: '' },
      { id: 'cp', x: -40, y: -20, label: '+c' },
      { id: 'cn', x: -40, y: 20, label: '−c' },
    ],
    defaults: { gm: 0.01 },
    props: [
      { key: 'gm', label: 'Transconductance gm (S)', type: 'number', step: 0.005 },
    ],
    formatVal: (p) => `gm=${p.gm}S`,
    svg: () => `
      <line class="comp-stroke" x1="20" y1="-40" x2="20" y2="-20"/>
      <line class="comp-stroke" x1="20" y1="20" x2="20" y2="40"/>
      <polygon class="comp-body" points="20,-20 40,0 20,20 0,0"/>
      <line class="comp-stroke" x1="20" y1="10" x2="20" y2="-7"/>
      <polygon class="comp-fill" points="20,-12 15,-4 25,-4"/>
      <line class="comp-stroke" x1="-40" y1="-20" x2="-20" y2="-20"/>
      <line class="comp-stroke" x1="-40" y1="20" x2="-20" y2="20"/>
      <line class="comp-stroke" x1="-20" y1="-20" x2="-20" y2="20" stroke-dasharray="3 2"/>
      <text x="-28" y="-12" fill="var(--comp-label)" font-size="8" font-family="monospace">+</text>
      <text x="-28" y="17" fill="var(--comp-label)" font-size="8" font-family="monospace">−</text>
      <line class="comp-stroke" x1="-18" y1="0" x2="0" y2="0" stroke-dasharray="2 2"/>
    `,
  },

  ccvs: {
    type: 'ccvs',
    category: 'passive',
    refPrefix: 'H',
    nameEn: 'CCVS',
    nameAr: 'مصدر جهد تابع لتيار',
    pins: [
      { id: '+', x: 20, y: -40, label: '+' },
      { id: '-', x: 20, y: 40, label: '−' },
      { id: 'cp', x: -40, y: -20, label: 'Is+' },
      { id: 'cn', x: -40, y: 20, label: 'Is−' },
    ],
    defaults: { rm: 1000 },
    props: [
      { key: 'rm', label: 'Transresistance rm (Ω)', type: 'number', step: 100 },
    ],
    formatVal: (p) => `rm=${formatShortR(Number(p.rm) || 0)}`,
    svg: () => `
      <line class="comp-stroke" x1="20" y1="-40" x2="20" y2="-20"/>
      <line class="comp-stroke" x1="20" y1="20" x2="20" y2="40"/>
      <polygon class="comp-body" points="20,-20 40,0 20,20 0,0"/>
      <path class="comp-stroke" d="M16 -6h8M20 -10v8" stroke-width="1.7"/>
      <path class="comp-stroke" d="M16 7h8" stroke-width="1.7"/>
      <line class="comp-stroke" x1="-40" y1="-20" x2="-20" y2="-20"/>
      <line class="comp-stroke" x1="-40" y1="20" x2="-20" y2="20"/>
      <line class="comp-stroke" x1="-20" y1="-20" x2="-20" y2="20" stroke-width="2.4"/>
      <polygon class="comp-fill" points="-20,7 -24,-2 -16,-2"/>
      <line class="comp-stroke" x1="-18" y1="0" x2="0" y2="0" stroke-dasharray="2 2"/>
    `,
  },

  cccs: {
    type: 'cccs',
    category: 'passive',
    refPrefix: 'F',
    nameEn: 'CCCS',
    nameAr: 'مصدر تيار تابع لتيار',
    pins: [
      { id: '+', x: 20, y: -40, label: '↑' },
      { id: '-', x: 20, y: 40, label: '' },
      { id: 'cp', x: -40, y: -20, label: 'Is+' },
      { id: 'cn', x: -40, y: 20, label: 'Is−' },
    ],
    defaults: { alpha: 2 },
    props: [
      { key: 'alpha', label: 'Current Gain α (A/A)', type: 'number', step: 0.5 },
    ],
    formatVal: (p) => `α=${p.alpha}`,
    svg: () => `
      <line class="comp-stroke" x1="20" y1="-40" x2="20" y2="-20"/>
      <line class="comp-stroke" x1="20" y1="20" x2="20" y2="40"/>
      <polygon class="comp-body" points="20,-20 40,0 20,20 0,0"/>
      <line class="comp-stroke" x1="20" y1="10" x2="20" y2="-7"/>
      <polygon class="comp-fill" points="20,-12 15,-4 25,-4"/>
      <line class="comp-stroke" x1="-40" y1="-20" x2="-20" y2="-20"/>
      <line class="comp-stroke" x1="-40" y1="20" x2="-20" y2="20"/>
      <line class="comp-stroke" x1="-20" y1="-20" x2="-20" y2="20" stroke-width="2.4"/>
      <polygon class="comp-fill" points="-20,7 -24,-2 -16,-2"/>
      <line class="comp-stroke" x1="-18" y1="0" x2="0" y2="0" stroke-dasharray="2 2"/>
    `,
  },

  // ========== ADDITIONAL DIGITAL LOGIC ICs ==========
  shift_reg: {
    type: 'shift_reg',
    category: 'digital',
    refPrefix: 'SR',
    nameEn: 'Shift Register',
    nameAr: 'مسجل إزاحة 4-بت',
    partNumber: '74LS194',
    pins: [
      { id: 'din', x: -40, y: -20, label: 'DIN' },
      { id: 'clk', x: -40, y: 0, label: 'CLK' },
      { id: 'rst', x: -40, y: 20, label: 'RST' },
      { id: 'q0', x: 40, y: -30, label: 'Q0' },
      { id: 'q1', x: 40, y: -10, label: 'Q1' },
      { id: 'q2', x: 40, y: 10, label: 'Q2' },
      { id: 'q3', x: 40, y: 30, label: 'Q3' },
    ],
    defaults: {},
    props: [],
    formatVal: (_p, s) => s?.bits != null ? s.bits : 'SIPO',
    svg: () => `
      <rect class="comp-body" x="-34" y="-44" width="68" height="88" rx="5"/>
      <line class="comp-stroke" x1="-40" y1="-20" x2="-34" y2="-20"/>
      <line class="comp-stroke" x1="-40" y1="0" x2="-34" y2="0"/>
      <line class="comp-stroke" x1="-40" y1="20" x2="-34" y2="20"/>
      <line class="comp-stroke" x1="34" y1="-30" x2="40" y2="-30"/>
      <line class="comp-stroke" x1="34" y1="-10" x2="40" y2="-10"/>
      <line class="comp-stroke" x1="34" y1="10" x2="40" y2="10"/>
      <line class="comp-stroke" x1="34" y1="30" x2="40" y2="30"/>
      <text x="-29" y="-17" fill="var(--comp-stroke)" font-size="7" font-family="monospace">DIN</text>
      <text x="-29" y="3" fill="var(--comp-stroke)" font-size="7" font-family="monospace">CLK</text>
      <text x="-29" y="23" fill="var(--comp-stroke)" font-size="7" font-family="monospace">RST</text>
      <text x="29" y="-27" text-anchor="end" fill="var(--comp-stroke)" font-size="7" font-family="monospace">Q0</text>
      <text x="29" y="-7" text-anchor="end" fill="var(--comp-stroke)" font-size="7" font-family="monospace">Q1</text>
      <text x="29" y="13" text-anchor="end" fill="var(--comp-stroke)" font-size="7" font-family="monospace">Q2</text>
      <text x="29" y="33" text-anchor="end" fill="var(--comp-stroke)" font-size="7" font-family="monospace">Q3</text>
      <text x="0" y="3" text-anchor="middle" fill="var(--comp-label)" font-size="8" font-family="monospace" font-weight="700">SR4</text>
    `,
  },

  mux_4to1: {
    type: 'mux_4to1',
    category: 'digital',
    refPrefix: 'MUX',
    nameEn: 'MUX 4:1',
    nameAr: 'منتخب 4:1',
    partNumber: '74LS153',
    pins: [
      { id: 'd0', x: -40, y: -30, label: 'D0' },
      { id: 'd1', x: -40, y: -10, label: 'D1' },
      { id: 'd2', x: -40, y: 10, label: 'D2' },
      { id: 'd3', x: -40, y: 30, label: 'D3' },
      { id: 's0', x: -20, y: 60, label: 'S0' },
      { id: 's1', x: 20, y: 60, label: 'S1' },
      { id: 'out', x: 40, y: 0, label: 'Y' },
    ],
    defaults: {},
    props: [],
    formatVal: () => '4:1',
    svg: () => `
      <rect class="comp-body" x="-34" y="-44" width="68" height="88" rx="5"/>
      <line class="comp-stroke" x1="-40" y1="-30" x2="-34" y2="-30"/>
      <line class="comp-stroke" x1="-40" y1="-10" x2="-34" y2="-10"/>
      <line class="comp-stroke" x1="-40" y1="10" x2="-34" y2="10"/>
      <line class="comp-stroke" x1="-40" y1="30" x2="-34" y2="30"/>
      <line class="comp-stroke" x1="-20" y1="44" x2="-20" y2="60"/>
      <line class="comp-stroke" x1="20" y1="44" x2="20" y2="60"/>
      <line class="comp-stroke" x1="34" y1="0" x2="40" y2="0"/>
      <text x="-29" y="-27" fill="var(--comp-stroke)" font-size="7" font-family="monospace">D0</text>
      <text x="-29" y="-7" fill="var(--comp-stroke)" font-size="7" font-family="monospace">D1</text>
      <text x="-29" y="13" fill="var(--comp-stroke)" font-size="7" font-family="monospace">D2</text>
      <text x="-29" y="33" fill="var(--comp-stroke)" font-size="7" font-family="monospace">D3</text>
      <text x="-20" y="39" text-anchor="middle" fill="var(--comp-stroke)" font-size="7" font-family="monospace">S0</text>
      <text x="20" y="39" text-anchor="middle" fill="var(--comp-stroke)" font-size="7" font-family="monospace">S1</text>
      <text x="29" y="3" text-anchor="end" fill="var(--comp-stroke)" font-size="7.5" font-family="monospace">Y</text>
      <text x="0" y="3" text-anchor="middle" fill="var(--comp-label)" font-size="8.2" font-family="monospace" font-weight="700">MUX</text>
    `,
  },

  dec_2to4: {
    type: 'dec_2to4',
    category: 'digital',
    refPrefix: 'DEC',
    nameEn: 'Decoder 2:4',
    nameAr: 'فاك شفرة 2:4',
    partNumber: '74LS139',
    pins: [
      { id: 'a0', x: -40, y: -20, label: 'A0' },
      { id: 'a1', x: -40, y: 20, label: 'A1' },
      { id: 'y0', x: 40, y: -30, label: 'Y0' },
      { id: 'y1', x: 40, y: -10, label: 'Y1' },
      { id: 'y2', x: 40, y: 10, label: 'Y2' },
      { id: 'y3', x: 40, y: 30, label: 'Y3' },
    ],
    defaults: {},
    props: [],
    formatVal: () => '2:4',
    svg: () => `
      <rect class="comp-body" x="-34" y="-44" width="68" height="88" rx="5"/>
      <line class="comp-stroke" x1="-40" y1="-20" x2="-34" y2="-20"/>
      <line class="comp-stroke" x1="-40" y1="20" x2="-34" y2="20"/>
      <line class="comp-stroke" x1="34" y1="-30" x2="40" y2="-30"/>
      <line class="comp-stroke" x1="34" y1="-10" x2="40" y2="-10"/>
      <line class="comp-stroke" x1="34" y1="10" x2="40" y2="10"/>
      <line class="comp-stroke" x1="34" y1="30" x2="40" y2="30"/>
      <text x="-29" y="-17" fill="var(--comp-stroke)" font-size="7.2" font-family="monospace">A0</text>
      <text x="-29" y="23" fill="var(--comp-stroke)" font-size="7.2" font-family="monospace">A1</text>
      <text x="29" y="-27" text-anchor="end" fill="var(--comp-stroke)" font-size="7.2" font-family="monospace">Y0</text>
      <text x="29" y="-7" text-anchor="end" fill="var(--comp-stroke)" font-size="7.2" font-family="monospace">Y1</text>
      <text x="29" y="13" text-anchor="end" fill="var(--comp-stroke)" font-size="7.2" font-family="monospace">Y2</text>
      <text x="29" y="33" text-anchor="end" fill="var(--comp-stroke)" font-size="7.2" font-family="monospace">Y3</text>
      <text x="0" y="3" text-anchor="middle" fill="var(--comp-label)" font-size="8" font-family="monospace" font-weight="700">2:4</text>
    `,
  },

  dec_3to8: {
    type: 'dec_3to8',
    category: 'digital',
    refPrefix: 'DEC',
    nameEn: 'Decoder 3:8',
    nameAr: 'فاك شفرة 3:8',
    partNumber: '74LS138',
    pins: [
      { id: 'a0', x: -40, y: -20, label: 'A0' },
      { id: 'a1', x: -40, y: 0, label: 'A1' },
      { id: 'a2', x: -40, y: 20, label: 'A2' },
      { id: 'y0', x: 40, y: -70, label: 'Y0' },
      { id: 'y1', x: 40, y: -50, label: 'Y1' },
      { id: 'y2', x: 40, y: -30, label: 'Y2' },
      { id: 'y3', x: 40, y: -10, label: 'Y3' },
      { id: 'y4', x: 40, y: 10, label: 'Y4' },
      { id: 'y5', x: 40, y: 30, label: 'Y5' },
      { id: 'y6', x: 40, y: 50, label: 'Y6' },
      { id: 'y7', x: 40, y: 70, label: 'Y7' },
    ],
    defaults: {},
    props: [],
    formatVal: () => '3:8',
    svg: () => `
      <rect class="comp-body" x="-34" y="-82" width="68" height="164" rx="5"/>
      <line class="comp-stroke" x1="-40" y1="-20" x2="-34" y2="-20"/>
      <line class="comp-stroke" x1="-40" y1="0" x2="-34" y2="0"/>
      <line class="comp-stroke" x1="-40" y1="20" x2="-34" y2="20"/>
      ${[0,1,2,3,4,5,6,7].map((i) => {
        const y = -70 + i * 20;
        return `<line class="comp-stroke" x1="34" y1="${y}" x2="40" y2="${y}"/>
                <text x="29" y="${y + 3}" text-anchor="end" fill="var(--comp-stroke)" font-size="7" font-family="monospace">Y${i}</text>`;
      }).join('')}
      <text x="-29" y="-17" fill="var(--comp-stroke)" font-size="7.2" font-family="monospace">A0</text>
      <text x="-29" y="3" fill="var(--comp-stroke)" font-size="7.2" font-family="monospace">A1</text>
      <text x="-29" y="23" fill="var(--comp-stroke)" font-size="7.2" font-family="monospace">A2</text>
      <text x="0" y="3" text-anchor="middle" fill="var(--comp-label)" font-size="8.2" font-family="monospace" font-weight="700">3:8</text>
    `,
  },

  // ========== v1.2.0 NEW DIGITAL LOGIC ICs ==========
  half_adder: {
    type: 'half_adder',
    category: 'digital',
    refPrefix: 'HA',
    nameEn: 'Half Adder',
    nameAr: 'جامع نصفي 1-بت',
    pins: [
      { id: 'a', x: -40, y: -20, label: 'A' },
      { id: 'b', x: -40, y: 20, label: 'B' },
      { id: 's', x: 40, y: -20, label: 'S' },
      { id: 'c', x: 40, y: 20, label: 'C' },
    ],
    defaults: {},
    props: [],
    formatVal: () => 'HA',
    svg: () => makeBoxICSvg('HA', ['A', 'B'], ['S', 'C']),
  },

  full_adder: {
    type: 'full_adder',
    category: 'digital',
    refPrefix: 'FA',
    nameEn: 'Full Adder',
    nameAr: 'جامع كامل 1-بت',
    pins: [
      { id: 'a', x: -40, y: -20, label: 'A' },
      { id: 'b', x: -40, y: 0, label: 'B' },
      { id: 'cin', x: -40, y: 20, label: 'Ci' },
      { id: 's', x: 40, y: -20, label: 'S' },
      { id: 'cout', x: 40, y: 20, label: 'Co' },
    ],
    defaults: {},
    props: [],
    formatVal: () => 'FA',
    svg: () => `
      <rect class="comp-body" x="-32" y="-36" width="64" height="72" rx="5"/>
      <line class="comp-stroke" x1="-40" y1="-20" x2="-32" y2="-20"/>
      <line class="comp-stroke" x1="-40" y1="0" x2="-32" y2="0"/>
      <line class="comp-stroke" x1="-40" y1="20" x2="-32" y2="20"/>
      <line class="comp-stroke" x1="32" y1="-20" x2="40" y2="-20"/>
      <line class="comp-stroke" x1="32" y1="20" x2="40" y2="20"/>
      <text x="-27" y="-17" fill="var(--comp-stroke)" font-size="7.5" font-family="monospace">A</text>
      <text x="-27" y="3" fill="var(--comp-stroke)" font-size="7.5" font-family="monospace">B</text>
      <text x="-27" y="23" fill="var(--comp-stroke)" font-size="7.2" font-family="monospace">Ci</text>
      <text x="27" y="-17" text-anchor="end" fill="var(--comp-stroke)" font-size="7.5" font-family="monospace">S</text>
      <text x="27" y="23" text-anchor="end" fill="var(--comp-stroke)" font-size="7.2" font-family="monospace">Co</text>
      <text x="0" y="3" text-anchor="middle" fill="var(--comp-label)" font-size="8.5" font-family="monospace" font-weight="700">FA</text>
    `,
  },

  adder_4bit: {
    type: 'adder_4bit',
    category: 'digital',
    refPrefix: 'ADD',
    nameEn: '4-bit Adder',
    nameAr: 'جامع 4-بت',
    partNumber: '74LS83',
    pins: [
      { id: 'a0', x: -40, y: -80, label: 'A0' },
      { id: 'a1', x: -40, y: -60, label: 'A1' },
      { id: 'a2', x: -40, y: -40, label: 'A2' },
      { id: 'a3', x: -40, y: -20, label: 'A3' },
      { id: 'b0', x: -40, y: 0, label: 'B0' },
      { id: 'b1', x: -40, y: 20, label: 'B1' },
      { id: 'b2', x: -40, y: 40, label: 'B2' },
      { id: 'b3', x: -40, y: 60, label: 'B3' },
      { id: 'cin', x: -40, y: 80, label: 'Ci' },
      { id: 's0', x: 40, y: -40, label: 'S0' },
      { id: 's1', x: 40, y: -20, label: 'S1' },
      { id: 's2', x: 40, y: 0, label: 'S2' },
      { id: 's3', x: 40, y: 20, label: 'S3' },
      { id: 'cout', x: 40, y: 40, label: 'Co' },
    ],
    defaults: {},
    props: [],
    formatVal: () => '74LS83',
    svg: () => `
      <rect class="comp-body" x="-34" y="-92" width="68" height="184" rx="5"/>
      ${[-80,-60,-40,-20,0,20,40,60,80].map((y, i) => {
        const lbl = i < 4 ? `A${i}` : i < 8 ? `B${i-4}` : 'Ci';
        return `<line class="comp-stroke" x1="-40" y1="${y}" x2="-34" y2="${y}"/>
                <text x="-29" y="${y + 3}" fill="var(--comp-stroke)" font-size="6.8" font-family="monospace">${lbl}</text>`;
      }).join('')}
      ${[-40,-20,0,20,40].map((y, i) => {
        const lbl = i < 4 ? `S${i}` : 'Co';
        return `<line class="comp-stroke" x1="34" y1="${y}" x2="40" y2="${y}"/>
                <text x="29" y="${y + 3}" text-anchor="end" fill="var(--comp-stroke)" font-size="6.8" font-family="monospace">${lbl}</text>`;
      }).join('')}
      <text x="0" y="3" text-anchor="middle" fill="var(--comp-label)" font-size="8" font-family="monospace" font-weight="700">+4b</text>
    `,
  },

  comp_4bit: {
    type: 'comp_4bit',
    category: 'digital',
    refPrefix: 'CMP',
    nameEn: '4-bit Comparator',
    nameAr: 'مقارن 4-بت',
    partNumber: '74LS85',
    pins: [
      { id: 'a0', x: -40, y: -70, label: 'A0' },
      { id: 'a1', x: -40, y: -50, label: 'A1' },
      { id: 'a2', x: -40, y: -30, label: 'A2' },
      { id: 'a3', x: -40, y: -10, label: 'A3' },
      { id: 'b0', x: -40, y: 10, label: 'B0' },
      { id: 'b1', x: -40, y: 30, label: 'B1' },
      { id: 'b2', x: -40, y: 50, label: 'B2' },
      { id: 'b3', x: -40, y: 70, label: 'B3' },
      { id: 'agt', x: 40, y: -20, label: 'A>B' },
      { id: 'aeq', x: 40, y: 0, label: 'A=B' },
      { id: 'alt', x: 40, y: 20, label: 'A<B' },
    ],
    defaults: {},
    props: [],
    formatVal: () => '74LS85',
    svg: () => `
      <rect class="comp-body" x="-34" y="-82" width="68" height="164" rx="5"/>
      ${[-70,-50,-30,-10,10,30,50,70].map((y, i) => {
        const lbl = i < 4 ? `A${i}` : `B${i-4}`;
        return `<line class="comp-stroke" x1="-40" y1="${y}" x2="-34" y2="${y}"/>
                <text x="-29" y="${y + 3}" fill="var(--comp-stroke)" font-size="6.8" font-family="monospace">${lbl}</text>`;
      }).join('')}
      <line class="comp-stroke" x1="34" y1="-20" x2="40" y2="-20"/>
      <line class="comp-stroke" x1="34" y1="0" x2="40" y2="0"/>
      <line class="comp-stroke" x1="34" y1="20" x2="40" y2="20"/>
      <text x="29" y="-17" text-anchor="end" fill="var(--comp-stroke)" font-size="6.8" font-family="monospace">A&gt;B</text>
      <text x="29" y="3" text-anchor="end" fill="var(--comp-stroke)" font-size="6.8" font-family="monospace">A=B</text>
      <text x="29" y="23" text-anchor="end" fill="var(--comp-stroke)" font-size="6.8" font-family="monospace">A&lt;B</text>
      <text x="0" y="3" text-anchor="middle" fill="var(--comp-label)" font-size="7.5" font-family="monospace" font-weight="700">CMP</text>
    `,
  },

  bcd_7seg: {
    type: 'bcd_7seg',
    category: 'digital',
    refPrefix: 'BCD',
    nameEn: 'BCD to 7-Seg',
    nameAr: 'مفكك BCD إلى 7-Seg',
    partNumber: '74LS47',
    pins: [
      { id: 'd0', x: -40, y: -30, label: 'D0' },
      { id: 'd1', x: -40, y: -10, label: 'D1' },
      { id: 'd2', x: -40, y: 10, label: 'D2' },
      { id: 'd3', x: -40, y: 30, label: 'D3' },
      { id: 'a', x: 40, y: -60, label: 'a' },
      { id: 'b', x: 40, y: -40, label: 'b' },
      { id: 'c', x: 40, y: -20, label: 'c' },
      { id: 'd', x: 40, y: 0, label: 'd' },
      { id: 'e', x: 40, y: 20, label: 'e' },
      { id: 'f', x: 40, y: 40, label: 'f' },
      { id: 'g', x: 40, y: 60, label: 'g' },
    ],
    defaults: {},
    props: [],
    formatVal: () => '74LS47',
    svg: () => `
      <rect class="comp-body" x="-34" y="-72" width="68" height="144" rx="5"/>
      ${[-30,-10,10,30].map((y, i) => `
        <line class="comp-stroke" x1="-40" y1="${y}" x2="-34" y2="${y}"/>
        <text x="-29" y="${y + 3}" fill="var(--comp-stroke)" font-size="7" font-family="monospace">D${i}</text>
      `).join('')}
      ${['a','b','c','d','e','f','g'].map((lbl, i) => {
        const y = -60 + i * 20;
        return `<line class="comp-stroke" x1="34" y1="${y}" x2="40" y2="${y}"/>
                <text x="29" y="${y + 3}" text-anchor="end" fill="var(--comp-stroke)" font-size="7.2" font-family="monospace">${lbl}</text>`;
      }).join('')}
      <text x="0" y="3" text-anchor="middle" fill="var(--comp-label)" font-size="7.8" font-family="monospace" font-weight="700">BCD</text>
    `,
  },

  mux_8to1: {
    type: 'mux_8to1',
    category: 'digital',
    refPrefix: 'MUX',
    nameEn: 'MUX 8:1',
    nameAr: 'منتخب 8:1',
    partNumber: '74LS151',
    pins: [
      { id: 'd0', x: -40, y: -70, label: 'D0' },
      { id: 'd1', x: -40, y: -50, label: 'D1' },
      { id: 'd2', x: -40, y: -30, label: 'D2' },
      { id: 'd3', x: -40, y: -10, label: 'D3' },
      { id: 'd4', x: -40, y: 10, label: 'D4' },
      { id: 'd5', x: -40, y: 30, label: 'D5' },
      { id: 'd6', x: -40, y: 50, label: 'D6' },
      { id: 'd7', x: -40, y: 70, label: 'D7' },
      { id: 's0', x: -20, y: 100, label: 'S0' },
      { id: 's1', x: 0, y: 100, label: 'S1' },
      { id: 's2', x: 20, y: 100, label: 'S2' },
      { id: 'out', x: 40, y: 0, label: 'Y' },
    ],
    defaults: {},
    props: [],
    formatVal: () => '8:1',
    svg: () => `
      <rect class="comp-body" x="-34" y="-82" width="68" height="164" rx="5"/>
      ${[0,1,2,3,4,5,6,7].map((i) => {
        const y = -70 + i * 20;
        return `<line class="comp-stroke" x1="-40" y1="${y}" x2="-34" y2="${y}"/>
                <text x="-29" y="${y + 3}" fill="var(--comp-stroke)" font-size="6.8" font-family="monospace">D${i}</text>`;
      }).join('')}
      <line class="comp-stroke" x1="-20" y1="82" x2="-20" y2="100"/>
      <line class="comp-stroke" x1="0" y1="82" x2="0" y2="100"/>
      <line class="comp-stroke" x1="20" y1="82" x2="20" y2="100"/>
      <text x="-20" y="77" text-anchor="middle" fill="var(--comp-stroke)" font-size="6.5" font-family="monospace">S0</text>
      <text x="0" y="77" text-anchor="middle" fill="var(--comp-stroke)" font-size="6.5" font-family="monospace">S1</text>
      <text x="20" y="77" text-anchor="middle" fill="var(--comp-stroke)" font-size="6.5" font-family="monospace">S2</text>
      <line class="comp-stroke" x1="34" y1="0" x2="40" y2="0"/>
      <text x="29" y="3" text-anchor="end" fill="var(--comp-stroke)" font-size="7.5" font-family="monospace">Y</text>
      <text x="0" y="3" text-anchor="middle" fill="var(--comp-label)" font-size="8" font-family="monospace" font-weight="700">8:1</text>
    `,
  },

  enc_8to3: {
    type: 'enc_8to3',
    category: 'digital',
    refPrefix: 'ENC',
    nameEn: 'Encoder 8:3',
    nameAr: 'مشفر أولوية 8:3',
    partNumber: '74LS148',
    pins: [
      { id: 'd0', x: -40, y: -70, label: 'D0' },
      { id: 'd1', x: -40, y: -50, label: 'D1' },
      { id: 'd2', x: -40, y: -30, label: 'D2' },
      { id: 'd3', x: -40, y: -10, label: 'D3' },
      { id: 'd4', x: -40, y: 10, label: 'D4' },
      { id: 'd5', x: -40, y: 30, label: 'D5' },
      { id: 'd6', x: -40, y: 50, label: 'D6' },
      { id: 'd7', x: -40, y: 70, label: 'D7' },
      { id: 'a0', x: 40, y: -30, label: 'A0' },
      { id: 'a1', x: 40, y: -10, label: 'A1' },
      { id: 'a2', x: 40, y: 10, label: 'A2' },
      { id: 'gs', x: 40, y: 30, label: 'GS' },
    ],
    defaults: {},
    props: [],
    formatVal: () => '8:3',
    svg: () => `
      <rect class="comp-body" x="-34" y="-82" width="68" height="164" rx="5"/>
      ${[0,1,2,3,4,5,6,7].map((i) => {
        const y = -70 + i * 20;
        return `<line class="comp-stroke" x1="-40" y1="${y}" x2="-34" y2="${y}"/>
                <text x="-29" y="${y + 3}" fill="var(--comp-stroke)" font-size="6.8" font-family="monospace">D${i}</text>`;
      }).join('')}
      ${['A0','A1','A2','GS'].map((lbl, i) => {
        const y = -30 + i * 20;
        return `<line class="comp-stroke" x1="34" y1="${y}" x2="40" y2="${y}"/>
                <text x="29" y="${y + 3}" text-anchor="end" fill="var(--comp-stroke)" font-size="7" font-family="monospace">${lbl}</text>`;
      }).join('')}
      <text x="0" y="3" text-anchor="middle" fill="var(--comp-label)" font-size="7.8" font-family="monospace" font-weight="700">ENC</text>
    `,
  },

  counter_bcd: {
    type: 'counter_bcd',
    category: 'digital',
    refPrefix: 'CNT',
    nameEn: 'BCD Counter',
    nameAr: 'عداد عشري 0-9',
    partNumber: '74LS90',
    pins: [
      { id: 'clk', x: -40, y: -20, label: 'CLK' },
      { id: 'rst', x: -40, y: 20, label: 'RST' },
      { id: 'q0', x: 40, y: -30, label: 'Q0' },
      { id: 'q1', x: 40, y: -10, label: 'Q1' },
      { id: 'q2', x: 40, y: 10, label: 'Q2' },
      { id: 'q3', x: 40, y: 30, label: 'Q3' },
    ],
    defaults: {},
    props: [],
    formatVal: (_p, s) => s?.count != null ? `=${s.count}` : '0-9',
    svg: () => `
      <rect class="comp-body" x="-34" y="-44" width="68" height="88" rx="5"/>
      <line class="comp-stroke" x1="-40" y1="-20" x2="-34" y2="-20"/>
      <line class="comp-stroke" x1="-40" y1="20" x2="-34" y2="20"/>
      <line class="comp-stroke" x1="34" y1="-30" x2="40" y2="-30"/>
      <line class="comp-stroke" x1="34" y1="-10" x2="40" y2="-10"/>
      <line class="comp-stroke" x1="34" y1="10" x2="40" y2="10"/>
      <line class="comp-stroke" x1="34" y1="30" x2="40" y2="30"/>
      <text x="-29" y="-17" fill="var(--comp-stroke)" font-size="7.2" font-family="monospace">CLK</text>
      <text x="-29" y="23" fill="var(--comp-stroke)" font-size="7.2" font-family="monospace">RST</text>
      <text x="29" y="-27" text-anchor="end" fill="var(--comp-stroke)" font-size="7.2" font-family="monospace">Q0</text>
      <text x="29" y="-7" text-anchor="end" fill="var(--comp-stroke)" font-size="7.2" font-family="monospace">Q1</text>
      <text x="29" y="13" text-anchor="end" fill="var(--comp-stroke)" font-size="7.2" font-family="monospace">Q2</text>
      <text x="29" y="33" text-anchor="end" fill="var(--comp-stroke)" font-size="7.2" font-family="monospace">Q3</text>
      <text x="-1" y="3" text-anchor="middle" fill="var(--comp-label)" font-size="8" font-family="monospace" font-weight="700">BCD</text>
    `,
  },

  dip_switch4: {
    type: 'dip_switch4',
    category: 'digital',
    refPrefix: 'DIP',
    nameEn: '4-bit DIP SW',
    nameAr: 'مفتاح DIP رباعي',
    pins: [
      { id: 'q0', x: 40, y: -30, label: 'Q0' },
      { id: 'q1', x: 40, y: -10, label: 'Q1' },
      { id: 'q2', x: 40, y: 10, label: 'Q2' },
      { id: 'q3', x: 40, y: 30, label: 'Q3' },
    ],
    defaults: { b0: 0, b1: 0, b2: 0, b3: 0 },
    props: [
      { key: 'b0', label: 'Bit 0 (Q0)', type: 'checkbox' },
      { key: 'b1', label: 'Bit 1 (Q1)', type: 'checkbox' },
      { key: 'b2', label: 'Bit 2 (Q2)', type: 'checkbox' },
      { key: 'b3', label: 'Bit 3 (Q3)', type: 'checkbox' },
    ],
    formatVal: (p) => `${p.b3?1:0}${p.b2?1:0}${p.b1?1:0}${p.b0?1:0}`,
    svg: (p) => `
      <rect x="-28" y="-44" width="60" height="88" rx="5" fill="#1e293b" stroke="var(--comp-stroke)" stroke-width="2"/>
      ${[0,1,2,3].map((i) => {
        const y = -30 + i * 20;
        const on = Boolean(p?.[`b${i}`]);
        return `
          <line class="comp-stroke" x1="32" y1="${y}" x2="40" y2="${y}"/>
          <rect x="-20" y="${y - 6}" width="36" height="12" rx="2" fill="#0f172a" stroke="#475569" stroke-width="1"/>
          <rect x="${on ? '2' : '-18'}" y="${y - 4.5}" width="12" height="9" rx="1.5" fill="${on ? '#10b981' : '#94a3b8'}"/>
          <text x="26" y="${y + 3}" text-anchor="end" fill="#e2e8f0" font-size="6.8" font-family="monospace">${on?1:0}</text>
        `;
      }).join('')}
    `,
  },

  // ========== v1.2.0 ANALOG / POWER / ELECTROMECHANICAL ==========
  ne555: {
    type: 'ne555',
    category: 'semiconductor',
    refPrefix: 'IC',
    nameEn: 'NE555 Timer',
    nameAr: 'مؤقت NE555',
    partNumber: 'NE555',
    pins: [
      { id: 'vcc', x: 0, y: -60, label: 'VCC' },
      { id: 'gnd', x: 0, y: 60, label: 'GND' },
      { id: 'trig', x: -40, y: -20, label: 'TRG' },
      { id: 'thresh', x: -40, y: 0, label: 'THR' },
      { id: 'rst', x: -40, y: 20, label: 'RST' },
      { id: 'out', x: 40, y: -20, label: 'OUT' },
      { id: 'dis', x: 40, y: 20, label: 'DIS' },
    ],
    defaults: {},
    props: [],
    formatVal: () => '555',
    svg: () => `
      <rect class="comp-body" x="-34" y="-44" width="68" height="88" rx="5"/>
      <line class="comp-stroke" x1="0" y1="-60" x2="0" y2="-44"/>
      <line class="comp-stroke" x1="0" y1="44" x2="0" y2="60"/>
      <line class="comp-stroke" x1="-40" y1="-20" x2="-34" y2="-20"/>
      <line class="comp-stroke" x1="-40" y1="0" x2="-34" y2="0"/>
      <line class="comp-stroke" x1="-40" y1="20" x2="-34" y2="20"/>
      <line class="comp-stroke" x1="34" y1="-20" x2="40" y2="-20"/>
      <line class="comp-stroke" x1="34" y1="20" x2="40" y2="20"/>
      <text x="0" y="-33" text-anchor="middle" fill="var(--comp-stroke)" font-size="6.8" font-family="monospace">VCC</text>
      <text x="0" y="39" text-anchor="middle" fill="var(--comp-stroke)" font-size="6.8" font-family="monospace">GND</text>
      <text x="-29" y="-17" fill="var(--comp-stroke)" font-size="6.8" font-family="monospace">TRG</text>
      <text x="-29" y="3" fill="var(--comp-stroke)" font-size="6.8" font-family="monospace">THR</text>
      <text x="-29" y="23" fill="var(--comp-stroke)" font-size="6.8" font-family="monospace">RST</text>
      <text x="29" y="-17" text-anchor="end" fill="var(--comp-stroke)" font-size="6.8" font-family="monospace">OUT</text>
      <text x="29" y="23" text-anchor="end" fill="var(--comp-stroke)" font-size="6.8" font-family="monospace">DIS</text>
      <text x="0" y="3" text-anchor="middle" fill="var(--comp-label)" font-size="9" font-family="monospace" font-weight="700">555</text>
    `,
  },

  reg_7805: {
    type: 'reg_7805',
    category: 'semiconductor',
    refPrefix: 'REG',
    nameEn: 'LM7805 (5V)',
    nameAr: 'منظم جهد 5V',
    partNumber: 'LM7805',
    pins: [
      { id: 'in', x: -40, y: 0, label: 'IN' },
      { id: 'out', x: 40, y: 0, label: 'OUT' },
      { id: 'gnd', x: 0, y: 40, label: 'GND' },
    ],
    defaults: { vOut: 5 },
    props: [],
    formatVal: () => '5.0V',
    svg: () => makeRegSvg('7805'),
  },

  reg_7812: {
    type: 'reg_7812',
    category: 'semiconductor',
    refPrefix: 'REG',
    nameEn: 'LM7812 (12V)',
    nameAr: 'منظم جهد 12V',
    partNumber: 'LM7812',
    pins: [
      { id: 'in', x: -40, y: 0, label: 'IN' },
      { id: 'out', x: 40, y: 0, label: 'OUT' },
      { id: 'gnd', x: 0, y: 40, label: 'GND' },
    ],
    defaults: { vOut: 12 },
    props: [],
    formatVal: () => '12V',
    svg: () => makeRegSvg('7812'),
  },

  reg_lm317: {
    type: 'reg_lm317',
    category: 'semiconductor',
    refPrefix: 'REG',
    nameEn: 'LM317 (Adj)',
    nameAr: 'منظم متغير LM317',
    partNumber: 'LM317',
    pins: [
      { id: 'in', x: -40, y: 0, label: 'IN' },
      { id: 'out', x: 40, y: 0, label: 'OUT' },
      { id: 'adj', x: 0, y: 40, label: 'ADJ' },
    ],
    defaults: {},
    props: [],
    formatVal: () => 'ADJ',
    svg: () => makeRegSvg('LM317', 'ADJ'),
  },

  nmos: {
    type: 'nmos',
    category: 'semiconductor',
    refPrefix: 'M',
    nameEn: 'N-MOSFET',
    nameAr: 'ترانزستور N-MOS',
    partNumber: 'IRF540',
    pins: [
      { id: 'g', x: -40, y: 0, label: 'G' },
      { id: 'd', x: 20, y: -40, label: 'D' },
      { id: 's', x: 20, y: 40, label: 'S' },
    ],
    defaults: { vth: 2.0, k: 0.05 },
    props: [
      { key: 'vth', label: 'Threshold Vth (V)', type: 'number', step: 0.2, min: 0.5, max: 10 },
      { key: 'k', label: 'Gain k (A/V²)', type: 'number', step: 0.01, min: 0.001 },
    ],
    formatVal: (p) => `Vth=${p.vth}V`,
    svg: () => `
      <circle class="comp-body" cx="0" cy="0" r="22" opacity="0.88"/>
      <line class="comp-stroke" x1="-40" y1="0" x2="-10" y2="0"/>
      <line class="comp-stroke" x1="-10" y1="-12" x2="-10" y2="12" stroke-width="2.2"/>
      <line class="comp-stroke" x1="-4" y1="-12" x2="-4" y2="-6" stroke-width="2.2"/>
      <line class="comp-stroke" x1="-4" y1="-3" x2="-4" y2="3" stroke-width="2.2"/>
      <line class="comp-stroke" x1="-4" y1="6" x2="-4" y2="12" stroke-width="2.2"/>
      <polyline class="comp-stroke" points="-4,-9 20,-9 20,-40"/>
      <polyline class="comp-stroke" points="-4,9 20,9 20,40"/>
      <polyline class="comp-stroke" points="-4,0 20,0 20,9"/>
      <polygon class="comp-fill" points="-3,0 4,-3.5 4,3.5"/>
    `,
  },

  pmos: {
    type: 'pmos',
    category: 'semiconductor',
    refPrefix: 'M',
    nameEn: 'P-MOSFET',
    nameAr: 'ترانزستور P-MOS',
    partNumber: 'IRF9540',
    pins: [
      { id: 'g', x: -40, y: 0, label: 'G' },
      { id: 's', x: 20, y: -40, label: 'S' },
      { id: 'd', x: 20, y: 40, label: 'D' },
    ],
    defaults: { vth: 2.0, k: 0.05 },
    props: [
      { key: 'vth', label: 'Threshold Vth (V)', type: 'number', step: 0.2, min: 0.5, max: 10 },
      { key: 'k', label: 'Gain k (A/V²)', type: 'number', step: 0.01, min: 0.001 },
    ],
    formatVal: (p) => `Vth=${p.vth}V`,
    svg: () => `
      <circle class="comp-body" cx="0" cy="0" r="22" opacity="0.88"/>
      <line class="comp-stroke" x1="-40" y1="0" x2="-10" y2="0"/>
      <line class="comp-stroke" x1="-10" y1="-12" x2="-10" y2="12" stroke-width="2.2"/>
      <line class="comp-stroke" x1="-4" y1="-12" x2="-4" y2="-6" stroke-width="2.2"/>
      <line class="comp-stroke" x1="-4" y1="-3" x2="-4" y2="3" stroke-width="2.2"/>
      <line class="comp-stroke" x1="-4" y1="6" x2="-4" y2="12" stroke-width="2.2"/>
      <polyline class="comp-stroke" points="-4,-9 20,-9 20,-40"/>
      <polyline class="comp-stroke" points="-4,9 20,9 20,40"/>
      <polyline class="comp-stroke" points="-4,0 20,0 20,-9"/>
      <polygon class="comp-fill" points="5,0 -2,-3.5 -2,3.5"/>
    `,
  },

  bridge_rect: {
    type: 'bridge_rect',
    category: 'semiconductor',
    refPrefix: 'BR',
    nameEn: 'Bridge Rectifier',
    nameAr: 'قنطرة تقويم AC→DC',
    pins: [
      { id: 'ac1', x: -40, y: 0, label: '~' },
      { id: 'ac2', x: 40, y: 0, label: '~' },
      { id: 'p', x: 0, y: -40, label: '+' },
      { id: 'n', x: 0, y: 40, label: '−' },
    ],
    defaults: { vf: 0.7 },
    props: [
      { key: 'vf', label: 'Diode Vf (V)', type: 'number', step: 0.1, min: 0.2, max: 1.5 },
    ],
    formatVal: () => 'AC→DC',
    svg: () => `
      <line class="comp-stroke" x1="-40" y1="0" x2="-24" y2="0"/>
      <line class="comp-stroke" x1="24" y1="0" x2="40" y2="0"/>
      <line class="comp-stroke" x1="0" y1="-40" x2="0" y2="-24"/>
      <line class="comp-stroke" x1="0" y1="24" x2="0" y2="40"/>
      <polygon class="comp-body" points="0,-24 24,0 0,24 -24,0"/>
      <text x="0" y="-10" text-anchor="middle" fill="var(--comp-label)" font-size="9" font-family="monospace" font-weight="700">+</text>
      <text x="0" y="16" text-anchor="middle" fill="var(--comp-label)" font-size="9" font-family="monospace" font-weight="700">−</text>
      <text x="-13" y="3" text-anchor="middle" fill="var(--comp-stroke)" font-size="9" font-family="monospace">~</text>
      <text x="13" y="3" text-anchor="middle" fill="var(--comp-stroke)" font-size="9" font-family="monospace">~</text>
    `,
  },

  switch_spdt: {
    type: 'switch_spdt',
    category: 'passive',
    refPrefix: 'SW',
    nameEn: 'SPDT Switch',
    nameAr: 'مفتاح تحويل SPDT',
    pins: [
      { id: 'com', x: -40, y: 0, label: 'C' },
      { id: 'no', x: 40, y: -20, label: 'A' },
      { id: 'nc', x: 40, y: 20, label: 'B' },
    ],
    defaults: { position: 0 }, // 0 -> A (no), 1 -> B (nc)
    props: [{ key: 'position', label: 'Position (0=A, 1=B)', type: 'select', options: [0, 1] }],
    interactive: true,
    formatVal: (p) => (p.position ? 'POS B' : 'POS A'),
    svg: (p) => `
      <line class="comp-stroke" x1="-40" y1="0" x2="-16" y2="0"/>
      <line class="comp-stroke" x1="16" y1="-20" x2="40" y2="-20"/>
      <line class="comp-stroke" x1="16" y1="20" x2="40" y2="20"/>
      <circle class="comp-fill" cx="-16" cy="0" r="3"/>
      <circle class="comp-fill" cx="16" cy="-20" r="3"/>
      <circle class="comp-fill" cx="16" cy="20" r="3"/>
      <line x1="-16" y1="0" x2="15" y2="${p?.position ? '19' : '-19'}" stroke="#22c55e" stroke-width="2.6" stroke-linecap="round"/>
    `,
  },

  push_btn: {
    type: 'push_btn',
    category: 'passive',
    refPrefix: 'BTN',
    nameEn: 'Push Button',
    nameAr: 'زر ضغط لحظي',
    pins: [
      { id: '1', x: -40, y: 0, label: '' },
      { id: '2', x: 40, y: 0, label: '' },
    ],
    defaults: { closed: false },
    props: [{ key: 'closed', label: 'Pressed', type: 'checkbox' }],
    interactive: true,
    formatVal: (p) => (p.closed ? 'PUSH' : 'OPEN'),
    svg: (p) => `
      <line class="comp-stroke" x1="-40" y1="0" x2="-16" y2="0"/>
      <line class="comp-stroke" x1="16" y1="0" x2="40" y2="0"/>
      <circle class="comp-fill" cx="-16" cy="0" r="3"/>
      <circle class="comp-fill" cx="16" cy="0" r="3"/>
      <line x1="-18" y1="${p?.closed ? '-2' : '-11'}" x2="18" y2="${p?.closed ? '-2' : '-11'}" stroke="${p?.closed ? '#22c55e' : '#f59e0b'}" stroke-width="2.5"/>
      <line x1="0" y1="${p?.closed ? '-2' : '-11'}" x2="0" y2="${p?.closed ? '-14' : '-22'}" stroke="var(--comp-stroke)" stroke-width="2"/>
    `,
  },

  lamp: {
    type: 'lamp',
    category: 'passive',
    refPrefix: 'LMP',
    nameEn: 'DC Lamp',
    nameAr: 'مصباح كهربائي',
    pins: [
      { id: '1', x: -40, y: 0, label: '' },
      { id: '2', x: 40, y: 0, label: '' },
    ],
    defaults: { resistance: 100, ratedPower: 0.5 },
    props: [
      { key: 'resistance', label: 'Resistance (Ω)', type: 'number', step: 10, min: 1 },
      { key: 'ratedPower', label: 'Rated Power (W)', type: 'number', step: 0.1, min: 0.05 },
    ],
    formatVal: (p) => `${p.resistance}Ω`,
    svg: (_p, simInfo) => {
      const glow = Math.max(0, Math.min(1, simInfo?.glow ?? 0));
      return `
        ${glow > 0.05 ? `<circle cx="0" cy="0" r="${18 + glow * 14}" fill="#facc15" opacity="${(glow * 0.6).toFixed(2)}" filter="url(#glow-led)"/>` : ''}
        <line class="comp-stroke" x1="-40" y1="0" x2="-18" y2="0"/>
        <line class="comp-stroke" x1="18" y1="0" x2="40" y2="0"/>
        <circle cx="0" cy="0" r="18" fill="${glow > 0.1 ? '#fef08a' : 'var(--comp-fill)'}" fill-opacity="${glow > 0.1 ? (0.35 + glow * 0.55).toFixed(2) : 1}" stroke="${glow > 0.1 ? '#facc15' : 'var(--comp-stroke)'}" stroke-width="2"/>
        <path class="comp-stroke" d="M-11 -11 L11 11 M11 -11 L-11 11" stroke="${glow > 0.1 ? '#eab308' : 'var(--comp-stroke)'}" stroke-width="1.8"/>
      `;
    },
  },

  // ========== v1.3.0 NEW DIGITAL LOGIC ICs ==========
  ic_74ls161: {
    type: 'ic_74ls161',
    category: 'digital',
    refPrefix: 'CNT',
    nameEn: '74LS161 Counter',
    nameAr: 'عداد متزامن 4-بت',
    partNumber: '74LS161',
    pins: [
      { id: 'clk', x: -40, y: -70, label: 'CLK' },
      { id: 'clr', x: -40, y: -50, label: 'CLR' },
      { id: 'ld', x: -40, y: -30, label: 'LD' },
      { id: 'en', x: -40, y: -10, label: 'EN' },
      { id: 'd0', x: -40, y: 10, label: 'D0' },
      { id: 'd1', x: -40, y: 30, label: 'D1' },
      { id: 'd2', x: -40, y: 50, label: 'D2' },
      { id: 'd3', x: -40, y: 70, label: 'D3' },
      { id: 'q0', x: 40, y: -40, label: 'Q0' },
      { id: 'q1', x: 40, y: -20, label: 'Q1' },
      { id: 'q2', x: 40, y: 0, label: 'Q2' },
      { id: 'q3', x: 40, y: 20, label: 'Q3' },
      { id: 'rco', x: 40, y: 40, label: 'RCO' },
    ],
    defaults: {},
    props: [],
    formatVal: (_p, s) => s?.count != null ? `=${s.count}` : '0-15',
    svg: () => `
      <rect class="comp-body" x="-34" y="-82" width="68" height="164" rx="5"/>
      ${['CLK','CLR','LD','EN','D0','D1','D2','D3'].map((lbl, i) => {
        const y = -70 + i * 20;
        return `<line class="comp-stroke" x1="-40" y1="${y}" x2="-34" y2="${y}"/>
                <text x="-29" y="${y + 3}" fill="var(--comp-stroke)" font-size="6.8" font-family="monospace">${lbl}</text>`;
      }).join('')}
      ${['Q0','Q1','Q2','Q3','RCO'].map((lbl, i) => {
        const y = -40 + i * 20;
        return `<line class="comp-stroke" x1="34" y1="${y}" x2="40" y2="${y}"/>
                <text x="29" y="${y + 3}" text-anchor="end" fill="var(--comp-stroke)" font-size="6.6" font-family="monospace">${lbl}</text>`;
      }).join('')}
      <text x="0" y="3" text-anchor="middle" fill="var(--comp-label)" font-size="7.2" font-family="monospace" font-weight="700">161</text>
    `,
  },

  ic_74ls75: {
    type: 'ic_74ls75',
    category: 'digital',
    refPrefix: 'LCH',
    nameEn: '74LS75 D Latch',
    nameAr: 'ماسك D رباعي شفاف',
    partNumber: '74LS75',
    pins: [
      { id: 'd0', x: -40, y: -40, label: 'D0' },
      { id: 'd1', x: -40, y: -20, label: 'D1' },
      { id: 'd2', x: -40, y: 0, label: 'D2' },
      { id: 'd3', x: -40, y: 20, label: 'D3' },
      { id: 'en', x: -40, y: 40, label: 'E' },
      { id: 'q0', x: 40, y: -30, label: 'Q0' },
      { id: 'q1', x: 40, y: -10, label: 'Q1' },
      { id: 'q2', x: 40, y: 10, label: 'Q2' },
      { id: 'q3', x: 40, y: 30, label: 'Q3' },
    ],
    defaults: {},
    props: [],
    formatVal: () => '74LS75',
    svg: () => `
      <rect class="comp-body" x="-34" y="-54" width="68" height="108" rx="5"/>
      ${['D0','D1','D2','D3','E'].map((lbl, i) => {
        const y = -40 + i * 20;
        return `<line class="comp-stroke" x1="-40" y1="${y}" x2="-34" y2="${y}"/>
                <text x="-29" y="${y + 3}" fill="var(--comp-stroke)" font-size="7" font-family="monospace">${lbl}</text>`;
      }).join('')}
      ${['Q0','Q1','Q2','Q3'].map((lbl, i) => {
        const y = -30 + i * 20;
        return `<line class="comp-stroke" x1="34" y1="${y}" x2="40" y2="${y}"/>
                <text x="29" y="${y + 3}" text-anchor="end" fill="var(--comp-stroke)" font-size="7" font-family="monospace">${lbl}</text>`;
      }).join('')}
      <text x="0" y="3" text-anchor="middle" fill="var(--comp-label)" font-size="7.5" font-family="monospace" font-weight="700">L75</text>
    `,
  },

  ic_74ls155: {
    type: 'ic_74ls155',
    category: 'digital',
    refPrefix: 'DMX',
    nameEn: 'DEMUX 1:4',
    nameAr: 'موزع إشارة 1:4',
    partNumber: '74LS155',
    pins: [
      { id: 'd', x: -40, y: -20, label: 'D' },
      { id: 's0', x: -40, y: 0, label: 'S0' },
      { id: 's1', x: -40, y: 20, label: 'S1' },
      { id: 'y0', x: 40, y: -30, label: 'Y0' },
      { id: 'y1', x: 40, y: -10, label: 'Y1' },
      { id: 'y2', x: 40, y: 10, label: 'Y2' },
      { id: 'y3', x: 40, y: 30, label: 'Y3' },
    ],
    defaults: {},
    props: [],
    formatVal: () => '1:4',
    svg: () => `
      <rect class="comp-body" x="-34" y="-44" width="68" height="88" rx="5"/>
      <line class="comp-stroke" x1="-40" y1="-20" x2="-34" y2="-20"/>
      <line class="comp-stroke" x1="-40" y1="0" x2="-34" y2="0"/>
      <line class="comp-stroke" x1="-40" y1="20" x2="-34" y2="20"/>
      ${[0,1,2,3].map((i) => {
        const y = -30 + i * 20;
        return `<line class="comp-stroke" x1="34" y1="${y}" x2="40" y2="${y}"/>
                <text x="29" y="${y + 3}" text-anchor="end" fill="var(--comp-stroke)" font-size="7" font-family="monospace">Y${i}</text>`;
      }).join('')}
      <text x="-29" y="-17" fill="var(--comp-stroke)" font-size="7.2" font-family="monospace">D</text>
      <text x="-29" y="3" fill="var(--comp-stroke)" font-size="7" font-family="monospace">S0</text>
      <text x="-29" y="23" fill="var(--comp-stroke)" font-size="7" font-family="monospace">S1</text>
      <text x="0" y="3" text-anchor="middle" fill="var(--comp-label)" font-size="7.8" font-family="monospace" font-weight="700">1:4</text>
    `,
  },

  ic_tristate: {
    type: 'ic_tristate',
    category: 'digital',
    refPrefix: 'BUF',
    nameEn: 'Tri-State Buffer',
    nameAr: 'عازل ثلاثي الحالة',
    partNumber: '74LS125',
    pins: [
      { id: 'in', x: -40, y: 0, label: 'IN' },
      { id: 'en', x: 0, y: -40, label: 'EN' },
      { id: 'out', x: 40, y: 0, label: 'OUT' },
    ],
    defaults: {},
    props: [],
    formatVal: () => '3-ST',
    svg: () => `
      <line class="comp-stroke" x1="-40" y1="0" x2="-18" y2="0"/>
      <line class="comp-stroke" x1="18" y1="0" x2="40" y2="0"/>
      <line class="comp-stroke" x1="0" y1="-40" x2="0" y2="-9"/>
      <polygon class="comp-body" points="-18,-18 -18,18 18,0"/>
      <text x="-6" y="3" text-anchor="middle" fill="var(--comp-label)" font-size="6.8" font-family="monospace" font-weight="700">Z</text>
    `,
  },

  hex_keypad: {
    type: 'hex_keypad',
    category: 'digital',
    refPrefix: 'HEXIN',
    nameEn: 'Hex Keypad 0-F',
    nameAr: 'لوحة إدخال 0-F',
    pins: [
      { id: 'q0', x: 40, y: -30, label: 'Q0' },
      { id: 'q1', x: 40, y: -10, label: 'Q1' },
      { id: 'q2', x: 40, y: 10, label: 'Q2' },
      { id: 'q3', x: 40, y: 30, label: 'Q3' },
    ],
    defaults: { value: 0 },
    props: [
      { key: 'value', label: 'Hex Value (0-15)', type: 'select', options: [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15] },
    ],
    interactive: true,
    formatVal: (p) => `0x${((Number(p.value) || 0) & 15).toString(16).toUpperCase()}`,
    svg: (p) => {
      const v = (Number(p?.value) || 0) & 15;
      const hex = v.toString(16).toUpperCase();
      return `
        <rect x="-28" y="-44" width="60" height="88" rx="6" fill="#0f172a" stroke="#38bdf8" stroke-width="2"/>
        ${[0,1,2,3].map((i) => {
          const y = -30 + i * 20;
          const bit = (v >> i) & 1;
          return `<line class="comp-stroke" x1="32" y1="${y}" x2="40" y2="${y}"/>
                  <text x="27" y="${y + 3}" text-anchor="end" fill="${bit ? '#10b981' : '#94a3b8'}" font-size="6.8" font-family="monospace">Q${i}</text>`;
        }).join('')}
        <text x="-4" y="8" text-anchor="middle" fill="#38bdf8" font-size="22" font-family="monospace" font-weight="700">${hex}</text>
      `;
    },
  },

  // ========== v1.3.0 ANALOG, SENSORS & POWER ==========
  ldr: {
    type: 'ldr',
    category: 'passive',
    refPrefix: 'LDR',
    nameEn: 'LDR Sensor',
    nameAr: 'مقاومة ضوئية',
    pins: [
      { id: '1', x: -40, y: 0, label: '' },
      { id: '2', x: 40, y: 0, label: '' },
    ],
    defaults: { light: 50 },
    props: [
      { key: 'light', label: 'Light Level (%)', type: 'range', min: 0, max: 100, step: 1 },
    ],
    formatVal: (p) => {
      const l = Math.max(0, Math.min(100, Number(p.light) ?? 50));
      const r = Math.round(100000 * Math.pow(200 / 100000, l / 100));
      return `${formatShortR(r)} (${l}%)`;
    },
    svg: () => `
      <circle class="comp-body" cx="0" cy="0" r="19" opacity="0.9"/>
      <line class="comp-stroke" x1="-40" y1="0" x2="-16" y2="0"/>
      <line class="comp-stroke" x1="16" y1="0" x2="40" y2="0"/>
      <polyline class="comp-stroke" points="-16,0 -12,-6 -6,6 0,-6 6,6 12,-6 16,0"/>
      <path d="M-10 -26 L-3 -17 M-3 -17 L-8 -18 M-3 -17 L-3 -22" stroke="#facc15" stroke-width="1.5" fill="none"/>
      <path d="M0 -26 L7 -17 M7 -17 L2 -18 M7 -17 L7 -22" stroke="#facc15" stroke-width="1.5" fill="none"/>
    `,
  },

  ntc: {
    type: 'ntc',
    category: 'passive',
    refPrefix: 'NTC',
    nameEn: 'NTC Thermistor',
    nameAr: 'مقاومة حرارية NTC',
    pins: [
      { id: '1', x: -40, y: 0, label: '' },
      { id: '2', x: 40, y: 0, label: '' },
    ],
    defaults: { temp: 25 },
    props: [
      { key: 'temp', label: 'Temperature (°C)', type: 'range', min: -20, max: 120, step: 1 },
    ],
    formatVal: (p) => {
      const tc = Number(p.temp) ?? 25;
      const tK = tc + 273.15;
      const r = Math.round(10000 * Math.exp(3950 * (1 / tK - 1 / 298.15)));
      return `${formatShortR(r)} (${tc}°C)`;
    },
    svg: () => `
      <line class="comp-stroke" x1="-40" y1="0" x2="-20" y2="0"/>
      <line class="comp-stroke" x1="20" y1="0" x2="40" y2="0"/>
      <rect class="comp-body" x="-20" y="-8" width="40" height="16" rx="2"/>
      <path stroke="#f97316" stroke-width="1.8" fill="none" d="M-24 12 L-16 12 L16 -12 L24 -12"/>
    `,
  },

  relay_spdt: {
    type: 'relay_spdt',
    category: 'passive',
    refPrefix: 'RLY',
    nameEn: 'SPDT Relay',
    nameAr: 'مرحل كهرومغناطيسي',
    pins: [
      { id: 'c1', x: -40, y: -20, label: 'L+' },
      { id: 'c2', x: -40, y: 20, label: 'L−' },
      { id: 'com', x: 40, y: 20, label: 'COM' },
      { id: 'no', x: 40, y: -20, label: 'NO' },
      { id: 'nc', x: 40, y: 0, label: 'NC' },
    ],
    defaults: { coilR: 100, tripCurrent: 0.02 },
    props: [
      { key: 'coilR', label: 'Coil Resistance (Ω)', type: 'number', step: 10, min: 10 },
      { key: 'tripCurrent', label: 'Trip Current (A)', type: 'number', step: 0.005, min: 0.001 },
    ],
    formatVal: (_p, s) => s?.energized ? 'ON (NO)' : 'OFF (NC)',
    svg: (_p, simInfo) => {
      const on = Boolean(simInfo?.energized);
      return `
        <rect class="comp-body" x="-30" y="-34" width="60" height="68" rx="4"/>
        <line class="comp-stroke" x1="-40" y1="-20" x2="-16" y2="-20"/>
        <line class="comp-stroke" x1="-40" y1="20" x2="-16" y2="20"/>
        <rect x="-22" y="-12" width="12" height="24" rx="2" fill="${on ? '#22c55e' : 'none'}" fill-opacity="0.35" stroke="${on ? '#22c55e' : 'var(--comp-stroke)'}" stroke-width="1.6"/>
        <line stroke="var(--text-muted)" stroke-width="1.2" stroke-dasharray="3 2" x1="-10" y1="0" x2="8" y2="0"/>
        <line class="comp-stroke" x1="20" y1="-20" x2="40" y2="-20"/>
        <line class="comp-stroke" x1="20" y1="0" x2="40" y2="0"/>
        <line class="comp-stroke" x1="20" y1="20" x2="40" y2="20"/>
        <circle class="comp-fill" cx="20" cy="20" r="2.5"/>
        <line x1="20" y1="20" x2="${on ? '18' : '20'}" y2="${on ? '-19' : '1'}" stroke="${on ? '#22c55e' : '#f59e0b'}" stroke-width="2.4" stroke-linecap="round"/>
      `;
    },
  },

  buzzer: {
    type: 'buzzer',
    category: 'passive',
    refPrefix: 'BZ',
    nameEn: 'DC Buzzer',
    nameAr: 'جرس كهربائي',
    pins: [
      { id: '1', x: -40, y: 0, label: '+' },
      { id: '2', x: 40, y: 0, label: '−' },
    ],
    defaults: { resistance: 100, vThreshold: 3 },
    props: [
      { key: 'resistance', label: 'Resistance (Ω)', type: 'number', step: 10, min: 10 },
      { key: 'vThreshold', label: 'Threshold (V)', type: 'number', step: 0.5, min: 0.5 },
    ],
    formatVal: (_p, s) => s?.active ? '♪ ON' : 'OFF',
    svg: (_p, simInfo) => {
      const on = Boolean(simInfo?.active);
      return `
        <line class="comp-stroke" x1="-40" y1="0" x2="-16" y2="0"/>
        <line class="comp-stroke" x1="16" y1="0" x2="40" y2="0"/>
        <circle cx="0" cy="0" r="16" fill="${on ? '#0ea5e9' : 'var(--comp-fill)'}" fill-opacity="${on ? '0.3' : '1'}" stroke="${on ? '#38bdf8' : 'var(--comp-stroke)'}" stroke-width="2"/>
        <text x="0" y="5" text-anchor="middle" fill="${on ? '#38bdf8' : 'var(--comp-stroke)'}" font-size="13" font-family="monospace">♪</text>
        ${on ? `<path d="M18 -10 Q25 0 18 10 M22 -14 Q31 0 22 14" stroke="#38bdf8" stroke-width="1.6" fill="none"/>` : ''}
      `;
    },
  },

  fuse: {
    type: 'fuse',
    category: 'passive',
    refPrefix: 'F',
    nameEn: 'Fuse',
    nameAr: 'مصهر حماية (فيوز)',
    pins: [
      { id: '1', x: -40, y: 0, label: '' },
      { id: '2', x: 40, y: 0, label: '' },
    ],
    defaults: { maxCurrent: 0.1 },
    props: [
      { key: 'maxCurrent', label: 'Max Current (A)', type: 'number', step: 0.05, min: 0.01 },
    ],
    formatVal: (p, s) => s?.blown ? 'BLOWN!' : `${(Number(p.maxCurrent) * 1000).toFixed(0)}mA`,
    svg: (_p, simInfo) => {
      const blown = Boolean(simInfo?.blown);
      return `
        <line class="comp-stroke" x1="-40" y1="0" x2="-20" y2="0"/>
        <line class="comp-stroke" x1="20" y1="0" x2="40" y2="0"/>
        <rect class="comp-body" x="-20" y="-9" width="40" height="18" rx="3" stroke="${blown ? '#ef4444' : 'var(--comp-stroke)'}"/>
        ${blown
          ? `<path d="M-20 0 L-5 0 M5 0 L20 0" stroke="#ef4444" stroke-width="2" fill="none"/>
             <path d="M-4 -4 L4 4 M4 -4 L-4 4" stroke="#ef4444" stroke-width="1.8"/>`
          : `<path class="comp-stroke" d="M-20 0 Q-10 -8 0 0 T20 0" stroke-width="1.8"/>`
        }
      `;
    },
  },

  transformer: {
    type: 'transformer',
    category: 'passive',
    refPrefix: 'T',
    nameEn: 'Transformer',
    nameAr: 'محول كهربائي مثالي',
    pins: [
      { id: 'p1', x: -40, y: -20, label: 'P1' },
      { id: 'p2', x: -40, y: 20, label: 'P2' },
      { id: 's1', x: 40, y: -20, label: 'S1' },
      { id: 's2', x: 40, y: 20, label: 'S2' },
    ],
    defaults: { ratio: 10 },
    props: [
      { key: 'ratio', label: 'Turns Ratio N1:N2', type: 'number', step: 1, min: 0.1 },
    ],
    formatVal: (p) => `${p.ratio}:1`,
    svg: () => `
      <line class="comp-stroke" x1="-40" y1="-20" x2="-14" y2="-20"/>
      <line class="comp-stroke" x1="-40" y1="20" x2="-14" y2="20"/>
      <line class="comp-stroke" x1="14" y1="-20" x2="40" y2="-20"/>
      <line class="comp-stroke" x1="14" y1="20" x2="40" y2="20"/>
      <path class="comp-stroke" d="M-14 -20 a6 5 0 0 1 0 10 a6 5 0 0 1 0 10 a6 5 0 0 1 0 10 a6 5 0 0 1 0 10"/>
      <path class="comp-stroke" d="M14 -20 a6 5 0 0 0 0 10 a6 5 0 0 0 0 10 a6 5 0 0 0 0 10 a6 5 0 0 0 0 10"/>
      <line class="comp-stroke" x1="-2" y1="-24" x2="-2" y2="24" stroke-width="1.6"/>
      <line class="comp-stroke" x1="2" y1="-24" x2="2" y2="24" stroke-width="1.6"/>
    `,
  },

  comp_lm393: {
    type: 'comp_lm393',
    category: 'semiconductor',
    refPrefix: 'U',
    nameEn: 'LM393 Comparator',
    nameAr: 'مقارن جهد LM393',
    partNumber: 'LM393',
    pins: [
      { id: '+', x: -40, y: -20, label: '+' },
      { id: '-', x: -40, y: 20, label: '−' },
      { id: 'out', x: 40, y: 0, label: 'O' },
    ],
    defaults: { vHigh: 5 },
    props: [
      { key: 'vHigh', label: 'Output High (V)', type: 'number', step: 0.5, min: 1, max: 24 },
    ],
    formatVal: (p) => `0/${p.vHigh}V`,
    svg: () => `
      <line class="comp-stroke" x1="-40" y1="-20" x2="-22" y2="-20"/>
      <line class="comp-stroke" x1="-40" y1="20" x2="-22" y2="20"/>
      <line class="comp-stroke" x1="26" y1="0" x2="40" y2="0"/>
      <polygon class="comp-body" points="-22,-30 -22,30 26,0"/>
      <text x="-15" y="-13" fill="var(--comp-stroke)" font-size="11" font-family="monospace">+</text>
      <text x="-15" y="21" fill="var(--comp-stroke)" font-size="12" font-family="monospace">−</text>
      <path class="comp-stroke" d="M-2 5 h5 v-10 h5" stroke-width="1.6"/>
    `,
  },

  // Internal lightweight wire T-junction node (hidden from library)
  junction: {
    type: 'junction',
    category: 'internal',
    refPrefix: 'J',
    nameEn: 'Junction',
    nameAr: 'نقطة توصيل',
    pins: [{ id: '1', x: 0, y: 0, label: '' }],
    defaults: {},
    props: [],
    formatVal: () => '',
    svg: () => `<circle cx="0" cy="0" r="3.5" fill="var(--wire-default)"/>`,
  },
};

function makeRegSvg(title, thirdLabel = 'GND') {
  return `
    <rect class="comp-body" x="-30" y="-20" width="60" height="44" rx="5"/>
    <line class="comp-stroke" x1="-40" y1="0" x2="-30" y2="0"/>
    <line class="comp-stroke" x1="30" y1="0" x2="40" y2="0"/>
    <line class="comp-stroke" x1="0" y1="24" x2="0" y2="40"/>
    <text x="-25" y="3" fill="var(--comp-stroke)" font-size="6.8" font-family="monospace">IN</text>
    <text x="25" y="3" text-anchor="end" fill="var(--comp-stroke)" font-size="6.8" font-family="monospace">OUT</text>
    <text x="0" y="19" text-anchor="middle" fill="var(--comp-stroke)" font-size="6.5" font-family="monospace">${thirdLabel}</text>
    <text x="0" y="-6" text-anchor="middle" fill="var(--comp-label)" font-size="7.8" font-family="monospace" font-weight="700">${title}</text>
  `;
}

function makeGateDef(type, nameEn, nameAr, inputIds, partNumber, shapeFn) {
  return {
    type,
    category: 'digital',
    refPrefix: 'U',
    nameEn,
    nameAr,
    ...(partNumber ? { partNumber } : {}),
    pins: [
      { id: inputIds[0], x: -40, y: -20, label: 'A' },
      { id: inputIds[1], x: -40, y: 20, label: 'B' },
      { id: 'out', x: 40, y: 0, label: 'Y' },
    ],
    defaults: {},
    props: [],
    formatVal: () => nameEn,
    svg: () => `
      <line class="comp-stroke" x1="-40" y1="-20" x2="-20" y2="-20"/>
      <line class="comp-stroke" x1="-40" y1="20" x2="-20" y2="20"/>
      <line class="comp-stroke" x1="22" y1="0" x2="40" y2="0"/>
      ${shapeFn(nameEn)}
    `,
  };
}

function makeBoxICSvg(title, leftLabels, rightLabels) {
  return `
    <rect class="comp-body" x="-32" y="-36" width="64" height="72" rx="5"/>
    <line class="comp-stroke" x1="-40" y1="-20" x2="-32" y2="-20"/>
    <line class="comp-stroke" x1="-40" y1="20" x2="-32" y2="20"/>
    <line class="comp-stroke" x1="32" y1="-20" x2="40" y2="-20"/>
    <line class="comp-stroke" x1="32" y1="20" x2="40" y2="20"/>
    <text x="-26" y="-17" fill="var(--comp-stroke)" font-size="8" font-family="monospace">${leftLabels[0]}</text>
    <text x="-26" y="23" fill="var(--comp-stroke)" font-size="8" font-family="monospace">${leftLabels[1]}</text>
    <text x="26" y="-17" text-anchor="end" fill="var(--comp-stroke)" font-size="8" font-family="monospace">${rightLabels[0]}</text>
    <text x="26" y="23" text-anchor="end" fill="var(--comp-stroke)" font-size="8" font-family="monospace">${rightLabels[1]}</text>
    <text x="0" y="3" text-anchor="middle" fill="var(--comp-label)" font-size="8.5" font-family="monospace" font-weight="700">${title}</text>
  `;
}

const SEVEN_SEG_MAP = [
  [1,1,1,1,1,1,0], // 0
  [0,1,1,0,0,0,0], // 1
  [1,1,0,1,1,0,1], // 2
  [1,1,1,1,0,0,1], // 3
  [0,1,1,0,0,1,1], // 4
  [1,0,1,1,0,1,1], // 5
  [1,0,1,1,1,1,1], // 6
  [1,1,1,0,0,0,0], // 7
  [1,1,1,1,1,1,1], // 8
  [1,1,1,1,0,1,1], // 9
  [1,1,1,0,1,1,1], // A
  [0,0,1,1,1,1,1], // b
  [1,0,0,1,1,1,0], // C
  [0,1,1,1,1,0,1], // d
  [1,0,0,1,1,1,1], // E
  [1,0,0,0,1,1,1], // F
];

function formatShortR(r) {
  if (r >= 1e6) return `${(r / 1e6).toFixed(r % 1e6 === 0 ? 0 : 1)}MΩ`;
  if (r >= 1e3) return `${(r / 1e3).toFixed(r % 1e3 === 0 ? 0 : 1)}kΩ`;
  return `${r}Ω`;
}

function formatShortCap(c) {
  if (c >= 1e-3) return `${(c * 1e3).toFixed(1)}mF`;
  if (c >= 1e-6) return `${(c * 1e6).toFixed(c * 1e6 >= 10 ? 0 : 1)}µF`;
  if (c >= 1e-9) return `${(c * 1e9).toFixed(0)}nF`;
  return `${(c * 1e12).toFixed(0)}pF`;
}

function formatShortInd(l) {
  if (l >= 1) return `${l}H`;
  if (l >= 1e-3) return `${(l * 1e3).toFixed(1)}mH`;
  return `${(l * 1e6).toFixed(0)}µH`;
}

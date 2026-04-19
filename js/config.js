// ── Block Coding ▸ config.js ──────────────────────────────────────────────

const CATEGORY_COLORS = {
  events:    '#FFAB19',
  motion:    '#4C97FF',
  looks:     '#9966FF',
  control:   '#FF8C00',
  variables: '#FF6680',
  operators: '#59C059',
  input:     '#5CB1D6',
  functions: '#FF8C1A',
};

const CATEGORIES = [
  { id: 'events',    label: 'Events',    icon: '⚡' },
  { id: 'motion',    label: 'Motion',    icon: '🚀' },
  { id: 'looks',     label: 'Looks',     icon: '✨' },
  { id: 'control',   label: 'Control',   icon: '🔁' },
  { id: 'variables', label: 'Variables', icon: '📦' },
  { id: 'operators', label: 'Operators', icon: '➕' },
  { id: 'input',     label: 'Input',     icon: '💬' },
  { id: 'functions', label: 'Functions', icon: '🧩' },
];

// shape: 'hat' | 'stack' | 'c-block' | 'reporter' | 'boolean'
// inputs: [{ id, type:'number'|'text'|'menu', default, options? }]
const BLOCK_DEFS = {
  // ── EVENTS ──────────────────────────────
  event_whenflagclicked:  { category:'events', label:'When 🚩 clicked', shape:'hat', inputs:[] },
  event_whenkeypressed:   { category:'events', label:'When [KEY] key pressed', shape:'hat',
    inputs:[{ id:'KEY', type:'menu', default:'space',
      options:['space','up arrow','down arrow','left arrow','right arrow','any'] }] },
  event_whenspriteclicked:{ category:'events', label:'When sprite clicked', shape:'hat', inputs:[] },

  // ── MOTION ──────────────────────────────
  motion_movesteps:     { category:'motion', label:'Move [STEPS] steps', shape:'stack',
    inputs:[{ id:'STEPS', type:'number', default:'10' }] },
  motion_turnright:     { category:'motion', label:'Turn ↻ [DEGREES]°', shape:'stack',
    inputs:[{ id:'DEGREES', type:'number', default:'15' }] },
  motion_turnleft:      { category:'motion', label:'Turn ↺ [DEGREES]°', shape:'stack',
    inputs:[{ id:'DEGREES', type:'number', default:'15' }] },
  motion_gotoxy:        { category:'motion', label:'Go to x:[X] y:[Y]', shape:'stack',
    inputs:[{ id:'X', type:'number', default:'0' },{ id:'Y', type:'number', default:'0' }] },
  motion_setx:          { category:'motion', label:'Set x to [X]', shape:'stack',
    inputs:[{ id:'X', type:'number', default:'0' }] },
  motion_sety:          { category:'motion', label:'Set y to [Y]', shape:'stack',
    inputs:[{ id:'Y', type:'number', default:'0' }] },
  motion_bounceifonedge:{ category:'motion', label:'If on edge, bounce', shape:'stack', inputs:[] },
  motion_setdirection:  { category:'motion', label:'Point in direction [DIR]°', shape:'stack',
    inputs:[{ id:'DIR', type:'number', default:'90' }] },
  motion_glide:         { category:'motion', label:'Glide [SECS]s to x:[X] y:[Y]', shape:'stack',
    inputs:[{ id:'SECS', type:'number', default:'1' },{ id:'X', type:'number', default:'0' },{ id:'Y', type:'number', default:'0' }] },

  // ── LOOKS ───────────────────────────────
  looks_sayforsecs:         { category:'looks', label:'Say [MSG] for [SECS] secs', shape:'stack',
    inputs:[{ id:'MSG', type:'text', default:'Hello!' },{ id:'SECS', type:'number', default:'2' }] },
  looks_say:                { category:'looks', label:'Say [MSG]', shape:'stack',
    inputs:[{ id:'MSG', type:'text', default:'Hello!' }] },
  looks_show:               { category:'looks', label:'Show', shape:'stack', inputs:[] },
  looks_hide:               { category:'looks', label:'Hide', shape:'stack', inputs:[] },
  looks_setsizeto:          { category:'looks', label:'Set size to [SIZE] %', shape:'stack',
    inputs:[{ id:'SIZE', type:'number', default:'100' }] },
  looks_changesizeby:       { category:'looks', label:'Change size by [AMOUNT]', shape:'stack',
    inputs:[{ id:'AMOUNT', type:'number', default:'10' }] },
  looks_changecoloreffectby:{ category:'looks', label:'Change color by [AMOUNT]', shape:'stack',
    inputs:[{ id:'AMOUNT', type:'number', default:'25' }] },

  // ── CONTROL ─────────────────────────────
  control_wait:    { category:'control', label:'Wait [DURATION] secs', shape:'stack',
    inputs:[{ id:'DURATION', type:'number', default:'1' }] },
  control_repeat:  { category:'control', label:'Repeat [TIMES] times', shape:'c-block',
    inputs:[{ id:'TIMES', type:'number', default:'10' }] },
  control_forever: { category:'control', label:'Forever', shape:'c-block', inputs:[] },
  control_if:      { category:'control', label:'If [CONDITION] then', shape:'c-block',
    inputs:[{ id:'CONDITION', type:'text', default:'true' }] },
  control_stopall: { category:'control', label:'Stop all', shape:'stack', inputs:[] },
  control_waituntil:{ category:'control', label:'Wait until [CONDITION]', shape:'stack',
    inputs:[{ id:'CONDITION', type:'text', default:'true' }] },

  // ── VARIABLES ───────────────────────────
  data_setvariableto:   { category:'variables', label:'Set [VAR] to [VALUE]', shape:'stack',
    inputs:[{ id:'VAR', type:'text', default:'score' },{ id:'VALUE', type:'text', default:'0' }] },
  data_changevariableby:{ category:'variables', label:'Change [VAR] by [VALUE]', shape:'stack',
    inputs:[{ id:'VAR', type:'text', default:'score' },{ id:'VALUE', type:'number', default:'1' }] },
  data_showvariable:    { category:'variables', label:'Show variable [VAR]', shape:'stack',
    inputs:[{ id:'VAR', type:'text', default:'score' }] },

  // ── OPERATORS ───────────────────────────
  operator_add:      { category:'operators', label:'[A] + [B]', shape:'reporter',
    inputs:[{ id:'A', type:'number', default:'' },{ id:'B', type:'number', default:'' }] },
  operator_subtract: { category:'operators', label:'[A] - [B]', shape:'reporter',
    inputs:[{ id:'A', type:'number', default:'' },{ id:'B', type:'number', default:'' }] },
  operator_multiply: { category:'operators', label:'[A] × [B]', shape:'reporter',
    inputs:[{ id:'A', type:'number', default:'' },{ id:'B', type:'number', default:'' }] },
  operator_divide:   { category:'operators', label:'[A] ÷ [B]', shape:'reporter',
    inputs:[{ id:'A', type:'number', default:'' },{ id:'B', type:'number', default:'1' }] },
  operator_random:   { category:'operators', label:'Random [FROM] to [TO]', shape:'reporter',
    inputs:[{ id:'FROM', type:'number', default:'1' },{ id:'TO', type:'number', default:'10' }] },
  operator_lt:       { category:'operators', label:'[A] < [B]', shape:'boolean',
    inputs:[{ id:'A', type:'text', default:'' },{ id:'B', type:'text', default:'50' }] },
  operator_gt:       { category:'operators', label:'[A] > [B]', shape:'boolean',
    inputs:[{ id:'A', type:'text', default:'' },{ id:'B', type:'text', default:'50' }] },
  operator_equals:   { category:'operators', label:'[A] = [B]', shape:'boolean',
    inputs:[{ id:'A', type:'text', default:'' },{ id:'B', type:'text', default:'' }] },
  operator_and:      { category:'operators', label:'[A] and [B]', shape:'boolean',
    inputs:[{ id:'A', type:'text', default:'true' },{ id:'B', type:'text', default:'true' }] },
  operator_not:      { category:'operators', label:'not [A]', shape:'boolean',
    inputs:[{ id:'A', type:'text', default:'true' }] },

  // ── INPUT ───────────────────────────────
  input_askandwait: { category:'input', label:'Ask [QUESTION] and wait', shape:'stack',
    inputs:[{ id:'QUESTION', type:'text', default:'What is your name?' }] },
  input_answer:     { category:'input', label:'answer', shape:'reporter', inputs:[] },

  // ── FUNCTIONS ───────────────────────────
  procedures_definition: { category:'functions', label:'Define [NAME]', shape:'hat',
    inputs:[{ id:'NAME', type:'text', default:'myFunction' }] },
  procedures_call:       { category:'functions', label:'Call [NAME]', shape:'stack',
    inputs:[{ id:'NAME', type:'text', default:'myFunction' }] },
};

// ── Helpers ──────────────────────────────────────────────────────────────────

function getBlockDef(type) { return BLOCK_DEFS[type] || null; }

function parseLabelParts(label, inputs) {
  return label.split(/(\[[A-Z_]+\])/)
    .map(t => {
      const m = t.match(/^\[([A-Z_]+)\]$/);
      return m ? { type:'input', key:m[1], value:String(inputs[m[1]] ?? '') }
               : (t ? { type:'text', value:t } : null);
    })
    .filter(Boolean);
}

function shadeHex(hex, factor) {
  if (!hex || hex[0] !== '#') return hex;
  const r = parseInt(hex.slice(1,3),16);
  const g = parseInt(hex.slice(3,5),16);
  const b = parseInt(hex.slice(5,7),16);
  return `rgb(${~~(r*factor)},${~~(g*factor)},${~~(b*factor)})`;
}

function genId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2,6);
}

// EXAMPLES
const EXAMPLES = {
  'Bounce forever': {
    blocks: {
      'e1':{ id:'e1', type:'event_whenflagclicked', inputs:{}, next:'e2', substack:null },
      'e2':{ id:'e2', type:'control_forever',       inputs:{}, next:null, substack:'e3' },
      'e3':{ id:'e3', type:'motion_movesteps',       inputs:{ STEPS:'5' }, next:'e4', substack:null },
      'e4':{ id:'e4', type:'motion_bounceifonedge',  inputs:{}, next:null, substack:null },
    },
    positions:{ 'e1':{ x:50, y:50 } },
  },
  'Say Hello': {
    blocks: {
      'h1':{ id:'h1', type:'event_whenflagclicked', inputs:{}, next:'h2', substack:null },
      'h2':{ id:'h2', type:'looks_sayforsecs', inputs:{ MSG:'Hello, World! 👋', SECS:'2' }, next:'h3', substack:null },
      'h3':{ id:'h3', type:'looks_sayforsecs', inputs:{ MSG:'I love coding! 🎉', SECS:'2' }, next:null, substack:null },
    },
    positions:{ 'h1':{ x:50, y:50 } },
  },
  'Count to 10': {
    blocks: {
      'c1':{ id:'c1', type:'event_whenflagclicked',  inputs:{}, next:'c2', substack:null },
      'c2':{ id:'c2', type:'data_setvariableto',     inputs:{ VAR:'count', VALUE:'0' }, next:'c3', substack:null },
      'c3':{ id:'c3', type:'control_repeat',         inputs:{ TIMES:'10' }, next:null, substack:'c4' },
      'c4':{ id:'c4', type:'data_changevariableby',  inputs:{ VAR:'count', VALUE:'1' }, next:'c5', substack:null },
      'c5':{ id:'c5', type:'control_wait',           inputs:{ DURATION:'0.3' }, next:null, substack:null },
    },
    positions:{ 'c1':{ x:50, y:50 } },
  },
  'Spin Dance': {
    blocks: {
      's1':{ id:'s1', type:'event_whenflagclicked',       inputs:{}, next:'s2', substack:null },
      's2':{ id:'s2', type:'control_forever',              inputs:{}, next:null, substack:'s3' },
      's3':{ id:'s3', type:'motion_turnright',             inputs:{ DEGREES:'10' }, next:'s4', substack:null },
      's4':{ id:'s4', type:'looks_changecoloreffectby',    inputs:{ AMOUNT:'15' }, next:'s5', substack:null },
      's5':{ id:'s5', type:'control_wait',                 inputs:{ DURATION:'0.04' }, next:null, substack:null },
    },
    positions:{ 's1':{ x:50, y:50 } },
  },
  'Patrol': {
    blocks: {
      'p1':{ id:'p1', type:'event_whenflagclicked', inputs:{}, next:'p2', substack:null },
      'p2':{ id:'p2', type:'motion_setdirection',   inputs:{ DIR:'90' }, next:'p3', substack:null },
      'p3':{ id:'p3', type:'control_forever',        inputs:{}, next:null, substack:'p4' },
      'p4':{ id:'p4', type:'motion_movesteps',       inputs:{ STEPS:'3' }, next:'p5', substack:null },
      'p5':{ id:'p5', type:'motion_bounceifonedge',  inputs:{}, next:'p6', substack:null },
      'p6':{ id:'p6', type:'control_wait',           inputs:{ DURATION:'0.02' }, next:null, substack:null },
    },
    positions:{ 'p1':{ x:50, y:50 } },
  },
};

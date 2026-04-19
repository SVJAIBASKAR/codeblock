// ── Block Coding ▸ App.jsx ───────────────────────────────────────────────────
const { useState, useEffect, useRef, useCallback } = React;

// ── Layout constants ─────────────────────────────────────────────────────────
const BLOCK_H   = 38;   // px, block body height
const BUMP_H    = 7;    // px, connector bump
const STEP      = BLOCK_H + BUMP_H; // 45 px per chain step
const C_INDENT  = 28;
const C_BODY_MIN= 50;
const C_FOOT_H  = 22;
const C_FOOT_STEP = C_FOOT_H + BUMP_H;
const SNAP_R    = 32;   // snap radius px

// ── Chain geometry helpers ────────────────────────────────────────────────────
function chainHeight(blockId, blocks) {
  if (!blockId || !blocks[blockId]) return 0;
  const b   = blocks[blockId];
  const def = getBlockDef(b.type);
  let h = STEP;
  if (def?.shape === 'c-block') {
    const bodyH = Math.max(C_BODY_MIN, chainHeight(b.substack, blocks));
    h = STEP + bodyH + C_FOOT_STEP;
  }
  return h + chainHeight(b.next, blocks);
}

function getSnapTargets(blocks, positions) {
  const targets = [];
  function walk(blockId, x, y) {
    if (!blockId || !blocks[blockId]) return 0;
    const b   = blocks[blockId];
    const def = getBlockDef(b.type);
    let h = STEP;
    if (def?.shape === 'c-block') {
      const innerH = walk(b.substack, x + C_INDENT, y + STEP);
      const bodyH  = Math.max(C_BODY_MIN, innerH);
      h = STEP + bodyH + C_FOOT_STEP;
      if (!b.substack) targets.push({ blockId, x: x + C_INDENT, y: y + STEP, type:'substack' });
    }
    if (!b.next) targets.push({ blockId, x, y: y + h, type:'next' });
    return h + walk(b.next, x, y + h);
  }
  for (const [id, pos] of Object.entries(positions)) {
    if (blocks[id]) walk(id, pos.x, pos.y);
  }
  return targets;
}

function detachBlock(blockId, blocks) {
  const nb = { ...blocks };
  for (const id of Object.keys(nb)) {
    const b = nb[id];
    if (b.next === blockId)     nb[id] = { ...b, next: null };
    if (b.substack === blockId) nb[id] = { ...b, substack: null };
  }
  return nb;
}

function isDescendant(ancestorId, targetId, blocks) {
  const seen = new Set();
  function check(id) {
    if (!id || seen.has(id)) return false;
    seen.add(id);
    const b = blocks[id];
    if (!b) return false;
    if (b.next === targetId || b.substack === targetId) return true;
    return check(b.next) || check(b.substack);
  }
  return check(ancestorId);
}

// ── Execution Engine ──────────────────────────────────────────────────────────
class Engine {
  constructor(getBlocks, setSprite, getVariables, setVariables, onHighlight, onStop) {
    this.getBlocks    = getBlocks;
    this.setSprite    = setSprite;
    this.getVariables = getVariables;
    this.setVariables = setVariables;
    this.onHighlight  = onHighlight;
    this.onStop       = onStop;
    this.running      = false;
    this.answer       = '';
  }
  stop() { this.running = false; }

  async run() {
    this.running = true;
    const hats = Object.values(this.getBlocks()).filter(b => b.type === 'event_whenflagclicked');
    if (!hats.length) { this.running = false; this.onStop(); return; }
    await Promise.all(hats.map(b => this.execStack(b.next)));
    if (this.running) { this.running = false; this.onStop(); }
  }

  async execStack(id) {
    let cur = id;
    while (cur && this.running) {
      await this.execBlock(cur);
      cur = this.getBlocks()[cur]?.next || null;
    }
  }

  async execBlock(id) {
    if (!this.running || !id) return;
    this.onHighlight(id);
    const blocks = this.getBlocks();
    const b = blocks[id];
    if (!b) return;
    const gn = k => parseFloat(b.inputs[k] ?? '0') || 0;
    const gs = k => String(b.inputs[k] ?? '');
    const ss = fn => this.setSprite(fn);
    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

    switch (b.type) {
      case 'motion_movesteps': {
        const steps = gn('STEPS');
        ss(s => {
          const rad = (s.dir - 90) * Math.PI / 180;
          return { ...s, x: clamp(s.x + Math.cos(rad)*steps, -225, 225), y: clamp(s.y + Math.sin(rad)*steps, -165, 165) };
        });
        await this.frame(); break;
      }
      case 'motion_turnright':  ss(s=>({...s,dir:(s.dir+gn('DEGREES'))%360})); break;
      case 'motion_turnleft':   ss(s=>({...s,dir:((s.dir-gn('DEGREES'))%360+360)%360})); break;
      case 'motion_gotoxy':     ss(s=>({...s,x:gn('X'),y:gn('Y')})); await this.frame(); break;
      case 'motion_setx':       ss(s=>({...s,x:gn('X')})); break;
      case 'motion_sety':       ss(s=>({...s,y:gn('Y')})); break;
      case 'motion_setdirection': ss(s=>({...s,dir:gn('DIR')})); break;
      case 'motion_bounceifonedge': ss(s=>{
        let d = s.dir;
        if (s.x>=220||s.x<=-220) d=(180-d+360)%360;
        if (s.y>=160||s.y<=-160) d=(-d+360)%360;
        return {...s,dir:d};
      }); break;
      case 'motion_glide': {
        const secs=gn('SECS'), tx=gn('X'), ty=gn('Y');
        const start = performance.now();
        let sx,sy;
        ss(s=>{sx=s.x;sy=s.y;return s;});
        await new Promise(r=>{
          const tick = ()=>{
            if(!this.running){r();return;}
            const t=Math.min(1,(performance.now()-start)/(secs*1000));
            ss(s=>({...s,x:sx+(tx-sx)*t,y:sy+(ty-sy)*t}));
            if(t<1) requestAnimationFrame(tick); else r();
          };
          requestAnimationFrame(tick);
        });
        break;
      }
      case 'looks_say':     ss(s=>({...s,saying:gs('MSG')})); break;
      case 'looks_sayforsecs': {
        ss(s=>({...s,saying:gs('MSG')}));
        await this.wait(gn('SECS')*1000);
        ss(s=>({...s,saying:''})); break;
      }
      case 'looks_show':  ss(s=>({...s,visible:true}));  break;
      case 'looks_hide':  ss(s=>({...s,visible:false})); break;
      case 'looks_setsizeto':    ss(s=>({...s,size:gn('SIZE')/100})); break;
      case 'looks_changesizeby': ss(s=>({...s,size:Math.max(0.1,(s.size||1)+gn('AMOUNT')/100)})); break;
      case 'looks_changecoloreffectby': ss(s=>({...s,hue:((s.hue||0)+gn('AMOUNT'))%360})); break;

      case 'control_wait': await this.wait(gn('DURATION')*1000); break;
      case 'control_repeat': {
        const n=Math.floor(gn('TIMES'));
        for(let i=0;i<n&&this.running;i++) await this.execStack(b.substack);
        break;
      }
      case 'control_forever':
        while(this.running){ await this.execStack(b.substack); await this.frame(); }
        return;
      case 'control_if': {
        let ok=false;
        try{ ok=!!eval(gs('CONDITION')); }catch(e){ ok=gs('CONDITION')==='true'; }
        if(ok) await this.execStack(b.substack);
        break;
      }
      case 'control_waituntil': {
        while(this.running){
          let ok=false;
          try{ ok=!!eval(gs('CONDITION')); }catch(e){ ok=gs('CONDITION')==='true'; }
          if(ok) break;
          await this.wait(50);
        }
        break;
      }
      case 'control_stopall': this.stop(); return;

      case 'data_setvariableto':   this.setVariables(v=>({...v,[gs('VAR')]:gs('VALUE')})); break;
      case 'data_changevariableby':
        this.setVariables(v=>({...v,[gs('VAR')]:String((parseFloat(v[gs('VAR')])||0)+gn('VALUE'))})); break;

      case 'input_askandwait':
        this.answer = window.prompt(gs('QUESTION')||'?') || ''; break;

      case 'procedures_call': {
        const name=gs('NAME');
        const fn=Object.values(this.getBlocks()).find(x=>x.type==='procedures_definition'&&x.inputs['NAME']===name);
        if(fn) await this.execStack(fn.next);
        break;
      }
    }
  }

  wait(ms){ return new Promise(r=>setTimeout(r,Math.max(0,ms))); }
  frame() { return new Promise(r=>requestAnimationFrame(r)); }
}

// ── Canvas drawing ────────────────────────────────────────────────────────────
function drawScene(canvas, sprite, variables) {
  const W=480, H=360;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0,0,W,H);

  // Background gradient
  const bg = ctx.createLinearGradient(0,0,0,H);
  bg.addColorStop(0,'#e8f4ff'); bg.addColorStop(1,'#f0e8ff');
  ctx.fillStyle=bg; ctx.fillRect(0,0,W,H);

  // Subtle grid
  ctx.strokeStyle='rgba(150,150,200,0.15)'; ctx.lineWidth=1;
  for(let x=0;x<=W;x+=40){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();}
  for(let y=0;y<=H;y+=40){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}

  if(!sprite.visible) return;
  const cx=W/2+sprite.x, cy=H/2-sprite.y;
  const sz=(sprite.size||1)*38;

  ctx.save();
  ctx.translate(cx,cy);
  ctx.rotate((sprite.dir-90)*Math.PI/180);
  if(sprite.hue) ctx.filter=`hue-rotate(${sprite.hue}deg)`;
  drawCat(ctx, sz);
  ctx.restore();

  if(sprite.saying) drawBubble(ctx, cx, cy-sz*0.9, sprite.saying);

  // Variable monitors
  let vy=8;
  for(const [name,val] of Object.entries(variables)){
    ctx.font='bold 12px Nunito, sans-serif';
    const label=`${name}: ${val}`;
    const tw=ctx.measureText(label).width;
    ctx.fillStyle='rgba(80,80,120,0.82)';
    roundRect(ctx,8,vy,tw+16,24,6); ctx.fill();
    ctx.fillStyle='#fff';
    ctx.textBaseline='middle'; ctx.textAlign='left';
    ctx.fillText(label,16,vy+12);
    vy+=30;
  }
}

function drawCat(ctx, s) {
  // Body
  ctx.fillStyle='#FF7043';
  ctx.beginPath(); ctx.ellipse(0,s*.22,s*.36,s*.3,0,0,Math.PI*2); ctx.fill();
  // Head
  ctx.beginPath(); ctx.arc(0,-s*.16,s*.28,0,Math.PI*2); ctx.fill();
  // Ears
  ctx.beginPath();
  ctx.moveTo(-s*.16,-s*.38); ctx.lineTo(-s*.26,-s*.56); ctx.lineTo(-s*.06,-s*.4); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(s*.16,-s*.38);  ctx.lineTo(s*.26,-s*.56);  ctx.lineTo(s*.06,-s*.4);  ctx.fill();
  // Inner ears
  ctx.fillStyle='#FF8A65';
  ctx.beginPath();
  ctx.moveTo(-s*.15,-s*.4);  ctx.lineTo(-s*.22,-s*.52); ctx.lineTo(-s*.09,-s*.42); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(s*.15,-s*.4);   ctx.lineTo(s*.22,-s*.52);  ctx.lineTo(s*.09,-s*.42);  ctx.fill();
  // Face
  ctx.fillStyle='#FFCCBC';
  ctx.beginPath(); ctx.ellipse(0,-s*.13,s*.16,s*.13,0,0,Math.PI*2); ctx.fill();
  // Eyes
  ctx.fillStyle='#333';
  ctx.beginPath(); ctx.arc(-s*.09,-s*.19,s*.045,0,Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.arc(s*.09,-s*.19,s*.045,0,Math.PI*2);  ctx.fill();
  ctx.fillStyle='white';
  ctx.beginPath(); ctx.arc(-s*.075,-s*.205,s*.016,0,Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.arc(s*.105,-s*.205,s*.016,0,Math.PI*2); ctx.fill();
  // Nose
  ctx.fillStyle='#E91E63';
  ctx.beginPath(); ctx.arc(0,-s*.1,s*.026,0,Math.PI*2); ctx.fill();
  // Smile
  ctx.strokeStyle='#555'; ctx.lineWidth=s*.025; ctx.lineCap='round';
  ctx.beginPath(); ctx.arc(0,-s*.065,s*.06,.15,Math.PI-.15); ctx.stroke();
  // Whiskers
  ctx.strokeStyle='rgba(100,60,40,.5)'; ctx.lineWidth=s*.012;
  [[-1,1],[1,-1],[-1,-1],[1,1]].forEach(([sx,ang],i)=>{
    ctx.beginPath();
    ctx.moveTo(sx*s*.04,-s*.09);
    ctx.lineTo(sx*(s*.18+i%2*s*.04),-s*.09+ang*s*.03);
    ctx.stroke();
  });
  // Tail
  ctx.strokeStyle='#FF7043'; ctx.lineWidth=s*.09; ctx.lineCap='round';
  ctx.beginPath();
  ctx.moveTo(s*.28,s*.35);
  ctx.bezierCurveTo(s*.55,s*.1,s*.65,-s*.08,s*.45,-s*.18);
  ctx.stroke();
  // Legs
  ctx.fillStyle='#FF7043';
  ctx.beginPath(); roundRect(ctx,-s*.3,s*.42,s*.16,s*.22,s*.05); ctx.fill();
  ctx.beginPath(); roundRect(ctx,s*.14,s*.42,s*.16,s*.22,s*.05); ctx.fill();
}

function drawBubble(ctx, x, y, text) {
  ctx.font='bold 13px Nunito, sans-serif';
  const lines = text.length>20 ? [text.slice(0,20), text.slice(20)] : [text];
  const maxW  = Math.max(...lines.map(l=>ctx.measureText(l).width));
  const bw=maxW+20, bh=lines.length*18+14;
  const bx=x-bw/2, by=y-bh-12;
  ctx.fillStyle='white'; ctx.strokeStyle='#ccc'; ctx.lineWidth=1.5;
  ctx.beginPath(); roundRect(ctx,bx,by,bw,bh,8); ctx.fill(); ctx.stroke();
  // tail
  ctx.beginPath(); ctx.moveTo(x-5,by+bh); ctx.lineTo(x,by+bh+12); ctx.lineTo(x+5,by+bh);
  ctx.fillStyle='white'; ctx.fill(); ctx.strokeStyle='#ccc'; ctx.stroke();
  ctx.fillStyle='#333'; ctx.textAlign='center'; ctx.textBaseline='middle';
  lines.forEach((l,i)=>ctx.fillText(l, x, by+10+i*18+9));
}

function roundRect(ctx,x,y,w,h,r){
  ctx.beginPath();
  ctx.moveTo(x+r,y); ctx.lineTo(x+w-r,y); ctx.arcTo(x+w,y,x+w,y+r,r);
  ctx.lineTo(x+w,y+h-r); ctx.arcTo(x+w,y+h,x+w-r,y+h,r);
  ctx.lineTo(x+r,y+h); ctx.arcTo(x,y+h,x,y+h-r,r);
  ctx.lineTo(x,y+r); ctx.arcTo(x,y,x+r,y,r); ctx.closePath();
}

// ── Block component ───────────────────────────────────────────────────────────
function Block({ block, isActive, onMouseDown, onInputChange, dimmed, noBump }) {
  const def   = getBlockDef(block.type);
  if (!def) return null;
  const color = CATEGORY_COLORS[def.category];
  const dark  = shadeHex(color, .72);
  const parts = parseLabelParts(def.label, block.inputs);

  const shape  = def.shape;
  const isHat  = shape === 'hat';
  const isBool = shape === 'boolean';
  const isRep  = shape === 'reporter';
  const hasNotch = shape === 'stack' || shape === 'c-block';

  let borderRadius;
  if (isHat)       borderRadius = '18px 18px 5px 5px';
  else if (isBool) borderRadius = '20px';
  else if (isRep)  borderRadius = '20px';
  else             borderRadius = '5px';

  const cls = [
    'bc-block',
    hasNotch  ? 'bc-notch'  : '',
    noBump    ? 'bc-nobump' : '',
    isActive  ? 'bc-active' : '',
    dimmed    ? 'bc-dimmed' : '',
  ].filter(Boolean).join(' ');

  return (
    <div
      className={cls}
      style={{
        '--bc': color, '--bd': dark,
        borderRadius,
        ...(isBool ? { clipPath: 'polygon(12px 0%,calc(100% - 12px) 0%,100% 50%,calc(100% - 12px) 100%,12px 100%,0% 50%)' } : {}),
      }}
      onMouseDown={e => { e.stopPropagation(); onMouseDown && onMouseDown(e, block.id); }}
    >
      {parts.map((p,i) =>
        p.type === 'text' ? <span key={i} className="bc-txt">{p.value}</span> : (
          <input
            key={i}
            className={`bc-inp${String(p.value).length > 5 ? ' bc-inp-wide' : ''}`}
            value={p.value}
            onChange={e => onInputChange(block.id, p.key, e.target.value)}
            onMouseDown={e => e.stopPropagation()}
            onClick={e => e.stopPropagation()}
          />
        )
      )}
    </div>
  );
}

// ── Block stack (recursive) ───────────────────────────────────────────────────
function BlockStack({ blockId, blocks, activeId, onMouseDown, onInputChange, draggingId }) {
  if (!blockId || !blocks[blockId]) return null;
  const block = blocks[blockId];
  const def   = getBlockDef(block.type);
  const color = CATEGORY_COLORS[def?.category];
  const dark  = shadeHex(color, .72);
  const isC   = def?.shape === 'c-block';

  return (
    <div className="bc-stack-item">
      <Block
        block={block}
        isActive={activeId === blockId}
        onMouseDown={onMouseDown}
        onInputChange={onInputChange}
        dimmed={draggingId === blockId}
        noBump={isC}
      />
      {isC && (
        <div className="bc-c-wrap" style={{ '--bc':color,'--bd':dark }}>
          <div className="bc-c-body">
            {block.substack
              ? <BlockStack blockId={block.substack} blocks={blocks} activeId={activeId}
                  onMouseDown={onMouseDown} onInputChange={onInputChange} draggingId={draggingId} />
              : <div className="bc-c-empty" />
            }
          </div>
          <div className="bc-c-foot" />
        </div>
      )}
      {block.next && (
        <BlockStack blockId={block.next} blocks={blocks} activeId={activeId}
          onMouseDown={onMouseDown} onInputChange={onInputChange} draggingId={draggingId} />
      )}
    </div>
  );
}

// ── Ghost block (follows cursor during drag) ──────────────────────────────────
function GhostBlock({ drag, blocks }) {
  if (!drag) return null;
  const type  = drag.type === 'palette' ? drag.blockType : blocks[drag.id]?.type;
  const def   = getBlockDef(type);
  if (!def) return null;
  const color = CATEGORY_COLORS[def.category];
  const dark  = shadeHex(color,.72);
  const inputs= drag.type === 'palette' ? drag.defaultInputs : (blocks[drag.id]?.inputs || {});
  const parts = parseLabelParts(def.label, inputs);

  return (
    <div className="bc-ghost" style={{ left: drag.gx, top: drag.gy }}>
      <div className="bc-block" style={{
        '--bc':color,'--bd':dark,
        borderRadius: def.shape==='hat'?'18px 18px 5px 5px':'5px',
        opacity:.88, transform:'rotate(2deg)',
        boxShadow:'0 8px 24px rgba(0,0,0,.25)',
      }}>
        {parts.map((p,i) =>
          p.type==='text' ? <span key={i} className="bc-txt">{p.value}</span>
                          : <span key={i} className="bc-inp-prev">{p.value||'_'}</span>
        )}
      </div>
    </div>
  );
}

// ── Palette ───────────────────────────────────────────────────────────────────
function Palette({ onStartDrag }) {
  const [cat, setCat]   = useState('events');
  const [q,   setQ]     = useState('');

  const filtered = q
    ? Object.entries(BLOCK_DEFS).filter(([,d])=>d.label.toLowerCase().includes(q.toLowerCase()))
    : Object.entries(BLOCK_DEFS).filter(([,d])=>d.category===cat);

  return (
    <aside className="bc-palette">
      <div className="bc-palette-top">
        <input className="bc-search" placeholder="🔍 Search blocks…" value={q}
          onChange={e=>setQ(e.target.value)} />
      </div>
      {!q && (
        <div className="bc-cats">
          {CATEGORIES.map(c=>(
            <button key={c.id}
              className={`bc-cat${cat===c.id?' bc-cat-on':''}`}
              style={{ '--cc': CATEGORY_COLORS[c.id] }}
              onClick={()=>setCat(c.id)}>
              <span>{c.icon}</span><span>{c.label}</span>
            </button>
          ))}
        </div>
      )}
      <div className="bc-pblocks">
        {filtered.map(([type,def])=>{
          const color = CATEGORY_COLORS[def.category];
          const dark  = shadeHex(color,.72);
          const defInputs = Object.fromEntries(def.inputs.map(i=>[i.id,i.default]));
          const parts = parseLabelParts(def.label, defInputs);
          return (
            <div key={type}
              className={`bc-pblock bc-pblock-${def.shape}`}
              style={{ '--bc':color,'--bd':dark }}
              onMouseDown={e=>{ e.preventDefault(); onStartDrag(e, type, def, defInputs); }}>
              {parts.map((p,i)=>
                p.type==='text'
                  ? <span key={i} className="bc-txt">{p.value}</span>
                  : <span key={i} className="bc-inp-prev">{p.value||'_'}</span>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
}

// ── Stage ─────────────────────────────────────────────────────────────────────
function Stage({ sprite, variables }) {
  const canvasRef = useRef(null);
  useEffect(()=>{ if(canvasRef.current) drawScene(canvasRef.current, sprite, variables); }, [sprite, variables]);
  return (
    <div className="bc-stage">
      <div className="bc-stage-label">Stage  <span className="bc-coords">x:{Math.round(sprite.x)} y:{Math.round(sprite.y)} dir:{Math.round(sprite.dir)}°</span></div>
      <canvas ref={canvasRef} width={480} height={360} className="bc-canvas" />
    </div>
  );
}

// ── App ───────────────────────────────────────────────────────────────────────
function App() {
  const [blocks,    setBlocks]    = useState({});
  const [positions, setPositions] = useState({});
  const [sprite,    setSprite]    = useState({ x:0, y:0, dir:90, visible:true, size:1, hue:0, saying:'' });
  const [variables, setVariables] = useState({});
  const [running,   setRunning]   = useState(false);
  const [activeId,  setActiveId]  = useState(null);
  const [drag,      setDrag]      = useState(null);
  const [undoStack, setUndoStack] = useState([]);
  const [showEx,    setShowEx]    = useState(false);

  const blocksRef    = useRef(blocks);
  const positionsRef = useRef(positions);
  const variablesRef = useRef(variables);
  const workspaceRef = useRef(null);
  const engineRef    = useRef(null);
  const dragRef      = useRef(null);

  useEffect(()=>{ blocksRef.current    = blocks;    },[blocks]);
  useEffect(()=>{ positionsRef.current = positions; },[positions]);
  useEffect(()=>{ variablesRef.current = variables; },[variables]);

  // ── Persist ──────────────────────────────────────────────────────────────
  useEffect(()=>{
    try{
      const s = localStorage.getItem('bc_project');
      if(s){ const d=JSON.parse(s); setBlocks(d.blocks||{}); setPositions(d.positions||{}); }
    }catch(e){}
  },[]);
  useEffect(()=>{
    try{ localStorage.setItem('bc_project', JSON.stringify({blocks,positions})); }catch(e){}
  },[blocks,positions]);

  // ── Undo ─────────────────────────────────────────────────────────────────
  const pushUndo = useCallback(()=>{
    setUndoStack(s=>[...s.slice(-25),{blocks:blocksRef.current,positions:positionsRef.current}]);
  },[]);

  const undo = useCallback(()=>{
    setUndoStack(s=>{
      if(!s.length) return s;
      const prev=s[s.length-1];
      setBlocks(prev.blocks); setPositions(prev.positions);
      return s.slice(0,-1);
    });
  },[]);

  // ── Input change ─────────────────────────────────────────────────────────
  const handleInputChange = useCallback((blockId, key, val)=>{
    setBlocks(b=>({ ...b, [blockId]:{ ...b[blockId], inputs:{ ...b[blockId].inputs, [key]:val } } }));
  },[]);

  // ── Drag ─────────────────────────────────────────────────────────────────
  const startDragPalette = useCallback((e, blockType, def, defaultInputs)=>{
    const d = { type:'palette', blockType, defaultInputs, gx:e.clientX-60, gy:e.clientY-19 };
    dragRef.current = d; setDrag(d);
  },[]);

  const startDragBlock = useCallback((e, blockId)=>{
    pushUndo();
    // Detach from parent
    const nb = detachBlock(blockId, blocksRef.current);
    // Position the detached block where the mouse started
    const wsRect = workspaceRef.current?.getBoundingClientRect();
    const pos = positionsRef.current[blockId] || { x: e.clientX - (wsRect?.left||0) - 60, y: e.clientY - (wsRect?.top||0) - 19 };
    const offX = e.clientX - (wsRect?.left||0) - pos.x;
    const offY = e.clientY - (wsRect?.top||0) - pos.y;
    setBlocks(nb);
    setPositions(p=>({ ...p, [blockId]: pos }));
    const d = { type:'block', id:blockId, offX, offY, gx: pos.x, gy: pos.y };
    dragRef.current = d; setDrag(d);
  },[pushUndo]);

  // Global mouse handlers
  useEffect(()=>{
    const onMove = (e)=>{
      const d = dragRef.current;
      if(!d) return;
      const wsRect = workspaceRef.current?.getBoundingClientRect();
      const wx = e.clientX - (wsRect?.left||0);
      const wy = e.clientY - (wsRect?.top||0);
      const gx = wx - (d.type==='palette' ? 60 : d.offX);
      const gy = wy - (d.type==='palette' ? 19 : d.offY);
      dragRef.current = { ...d, gx, gy, wx, wy };
      setDrag(prev => prev ? { ...prev, gx, gy } : null);

      // Live-move workspace block
      if(d.type==='block'){
        const newX = wx - d.offX, newY = wy - d.offY;
        setPositions(p=>({ ...p, [d.id]:{ x:newX, y:newY } }));
      }
    };

    const onUp = (e)=>{
      const d = dragRef.current;
      if(!d){ return; }
      dragRef.current = null;
      setDrag(null);

      const wsRect = workspaceRef.current?.getBoundingClientRect();
      const wx = (d.gx !== undefined ? d.gx : e.clientX-(wsRect?.left||0)-60);
      const wy = (d.gy !== undefined ? d.gy : e.clientY-(wsRect?.top||0)-19);

      const dropX = d.type==='block' ? (e.clientX-(wsRect?.left||0)-d.offX) : wx;
      const dropY = d.type==='block' ? (e.clientY-(wsRect?.top||0)-d.offY)  : wy;

      // Find snap
      const targets = getSnapTargets(blocksRef.current, positionsRef.current);
      let best=null, bestDist=SNAP_R;
      for(const t of targets){
        const dx=dropX-t.x, dy=dropY-t.y;
        const dist=Math.sqrt(dx*dx+dy*dy);
        if(dist<bestDist){ bestDist=dist; best=t; }
      }

      if(d.type==='palette'){
        const newId = genId();
        const nb = { id:newId, type:d.blockType, inputs:{...d.defaultInputs}, next:null, substack:null };
        if(best){
          setBlocks(b=>({ ...b, [newId]:nb, [best.blockId]:{ ...b[best.blockId], [best.type]:newId } }));
          setPositions(p=>{ const np={...p}; delete np[newId]; return np; });
        } else {
          setBlocks(b=>({ ...b, [newId]:nb }));
          setPositions(p=>({ ...p, [newId]:{ x:dropX, y:dropY } }));
        }
      } else {
        const id=d.id;
        if(best && best.blockId!==id && !isDescendant(id,best.blockId,blocksRef.current)){
          setBlocks(b=>({ ...b, [best.blockId]:{ ...b[best.blockId], [best.type]:id } }));
          setPositions(p=>{ const np={...p}; delete np[id]; return np; });
        } else {
          setPositions(p=>({ ...p, [id]:{ x:dropX, y:dropY } }));
        }
      }
    };

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup',   onUp);
    return ()=>{
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup',   onUp);
    };
  },[]);

  // ── Run / Stop ────────────────────────────────────────────────────────────
  const handleRun = useCallback(()=>{
    if(running) return;
    setRunning(true);
    setActiveId(null);
    const eng = new Engine(
      ()=>blocksRef.current,
      setSprite,
      ()=>variablesRef.current,
      setVariables,
      id=>setActiveId(id),
      ()=>{ setRunning(false); setActiveId(null); }
    );
    engineRef.current = eng;
    eng.run();
  },[running]);

  const handleStop = useCallback(()=>{
    engineRef.current?.stop();
    setRunning(false); setActiveId(null);
  },[]);

  const handleReset = useCallback(()=>{
    handleStop();
    setSprite({ x:0, y:0, dir:90, visible:true, size:1, hue:0, saying:'' });
    setVariables({});
  },[handleStop]);

  // ── Examples ─────────────────────────────────────────────────────────────
  const loadExample = name => {
    const ex = EXAMPLES[name];
    if(!ex) return;
    pushUndo();
    setBlocks(ex.blocks);
    setPositions(ex.positions);
    setShowEx(false);
    handleReset();
  };

  // ── Root block ids ────────────────────────────────────────────────────────
  const childIds = new Set();
  Object.values(blocks).forEach(b=>{ if(b.next) childIds.add(b.next); if(b.substack) childIds.add(b.substack); });
  const rootIds = Object.keys(blocks).filter(id=>!childIds.has(id)&&positions[id]);

  const isEmpty = Object.keys(blocks).length === 0;

  return (
    <div className="bc-app" onContextMenu={e=>e.preventDefault()}>
      {/* ── Header ── */}
      <header className="bc-header">
        <div className="bc-logo">
          <span>🧩</span><span>BlockCode</span>
        </div>
        <div className="bc-header-btns">
          <button className={`bc-btn-run${running?' bc-btn-stop':''}`}
            onClick={running?handleStop:handleRun}>
            {running ? '⏹  Stop' : '▶  Run'}
          </button>
          <button className="bc-btn-icon" title="Reset" onClick={handleReset}>↺</button>
          <button className="bc-btn-icon" title="Undo" onClick={undo} disabled={!undoStack.length}>↩</button>
          <div style={{position:'relative'}}>
            <button className="bc-btn-icon" onClick={()=>setShowEx(s=>!s)}>📋 Examples</button>
            {showEx&&(
              <div className="bc-ex-drop">
                {Object.keys(EXAMPLES).map(n=>(
                  <button key={n} className="bc-ex-item" onClick={()=>loadExample(n)}>{n}</button>
                ))}
              </div>
            )}
          </div>
          <button className="bc-btn-icon" title="Clear workspace" onClick={()=>{ pushUndo(); setBlocks({}); setPositions({}); }}>🗑</button>
        </div>
      </header>

      {/* ── Body ── */}
      <div className="bc-body">
        <Palette onStartDrag={startDragPalette} />

        {/* Workspace */}
        <main className="bc-workspace" ref={workspaceRef}
          onMouseDown={e=>{ if(e.target===workspaceRef.current||e.target.classList.contains('bc-workspace')) setShowEx(false); }}>
          {isEmpty && (
            <div className="bc-hint">
              <div style={{fontSize:52,marginBottom:8}}>🧩</div>
              <div style={{fontSize:16,fontWeight:700}}>Drag blocks here to build your program</div>
              <div style={{fontSize:13,marginTop:4,opacity:.7}}>Or load an example from the header →</div>
            </div>
          )}
          {rootIds.map(id=>(
            <div key={id} className="bc-ws-stack"
              style={{ left: positions[id]?.x, top: positions[id]?.y }}>
              <BlockStack
                blockId={id} blocks={blocks}
                activeId={activeId}
                onMouseDown={startDragBlock}
                onInputChange={handleInputChange}
                draggingId={drag?.type==='block'?drag.id:null}
              />
            </div>
          ))}
        </main>

        {/* Right panel */}
        <div className="bc-right">
          <Stage sprite={sprite} variables={variables} />
        </div>
      </div>

      {/* Ghost */}
      {drag && <GhostBlock drag={drag} blocks={blocks} />}
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);

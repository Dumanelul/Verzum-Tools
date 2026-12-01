/* ============ LAYOUT ENGINE (edit mode) ============ */
let EDIT=false;let LAY=load('dt_layout',{});
function saveLay(){save('dt_layout',LAY)}
function ensureDash(v){const sec=$('v-'+v);let d=sec.querySelector(':scope>.dash');
  if(!d){const eb=document.createElement('div');eb.className='edbar';d=document.createElement('div');d.className='dash';
    const hero=sec.querySelector(':scope>.hero');if(hero)hero.after(eb);else sec.prepend(eb);eb.after(d)}return d}
function cellBar(){return `<div class="cbar"><span class="grip">⠿</span><span class="ct-t"></span><span class="cbb"><button data-ed="left" title="◀">◀</button><button data-ed="right" title="▶">▶</button><button data-ed="nar">−</button><span class="cw"></span><button data-ed="wid">+</button><button data-ed="hide">✕</button></span></div><div class="rsz" title="↔"></div>`}
function ptitle(p){const t=p.dataset.title||(p.querySelector('.ph')&&p.querySelector('.ph').childNodes.length&&[...p.querySelector('.ph').childNodes].filter(n=>n.nodeType===3).map(n=>n.nodeValue).join('').trim())||'';return t||'Fereastră'}
function place(v,panels,keep){const d=ensureDash(v);const seen=new Set();
  panels.forEach(p=>{const k=p.dataset.k;seen.add(k);let c=d.querySelector(`:scope>.cell[data-k="${k}"]`);
    if(!c){c=document.createElement('div');c.className='cell';c.dataset.k=k;c.dataset.w=p.dataset.w||12;if(p.hasAttribute('data-static'))c.dataset.static=1;c.innerHTML=cellBar();d.appendChild(c)}
    const old=c.querySelector(':scope>[data-k]');if(old!==p){old?old.replaceWith(p):c.appendChild(p)}
    c.querySelector('.ct-t').textContent=ptitle(p)});
  if(!keep)d.querySelectorAll(':scope>.cell').forEach(c=>{if(!seen.has(c.dataset.k)&&!c.dataset.static)c.remove()});
  applyLayout(v)}
function mount(v,html){const st=document.createElement('div');st.innerHTML=html;const sec=$('v-'+v);
  const hero=st.querySelector('.hero');if(hero){const old=sec.querySelector(':scope>.hero');old?old.replaceWith(hero):sec.prepend(hero)}
  place(v,[...st.querySelectorAll('[data-k]')].filter(p=>!p.parentElement.closest('[data-k]')))}
function cells(v){const d=$('v-'+v).querySelector(':scope>.dash');return d?[...d.children]:[]}
function orderedKeys(v){return cells(v).sort((a,b)=>(+a.style.order)-(+b.style.order)).map(c=>c.dataset.k)}
function applyLayout(v){const L=LAY[v]||{},o=L.o||[],hid=L.h||[];
  cells(v).forEach((c,i)=>{const k=c.dataset.k,oi=o.indexOf(k);c.style.order=oi<0?100+i:oi;
    const w=(L.w&&L.w[k])||+c.dataset.w;c.dataset.cw=w;c.querySelector('.cw').textContent=w+'/12';c.classList.toggle('hid',hid.includes(k));if(!c._ro){c._ro=1;RO.observe(c)}});
  renderEdbar(v);pack(v)}
const GAP=16;
function pack(v){const sec=$('v-'+v);const d=sec&&sec.querySelector(':scope>.dash');if(!d||!d.clientWidth)return;
  const W=d.clientWidth,one=W<760,cw=(W+GAP)/12,H=new Array(12).fill(0);
  cells(v).filter(c=>!c.classList.contains('hid')).sort((a,b)=>(+a.style.order)-(+b.style.order)).forEach(c=>{
    const w=one?12:Math.min(12,+c.dataset.cw||12),px=Math.round(w*cw-GAP)+'px';if(c.style.width!==px)c.style.width=px;
    let best=0,bt=Infinity;for(let s=0;s<=12-w;s++){const top=Math.max(...H.slice(s,s+w));if(top<bt-2){bt=top;best=s}}
    c.style.transform=`translate(${Math.round(best*cw)}px,${Math.round(bt)}px)`;const h=c.offsetHeight;for(let s=best;s<best+w;s++)H[s]=bt+h+GAP});
  d.style.height=Math.max(0,Math.max(...H)-GAP)+'px'}
let PQ=0;function schedPack(){if(PQ)return;PQ=requestAnimationFrame(()=>{PQ=0;pack(cur())})}
const RO=new ResizeObserver(schedPack);addEventListener('resize',schedPack);if(document.fonts)document.fonts.ready.then(schedPack);
function lay(v){return LAY[v]=LAY[v]||{o:[],w:{},h:[]}}
function setOrder(v,keys){lay(v).o=keys;applyLayout(v);saveLay()}
function edAct(v,k,a){const L=lay(v);let keys=orderedKeys(v);const i=keys.indexOf(k);
  if(a==='left'||a==='right'){const vis=keys.filter(x=>!(L.h||[]).includes(x));const vi=vis.indexOf(k),j=a==='left'?vi-1:vi+1;if(j<0||j>=vis.length)return;
    const other=vis[j];const a1=keys.indexOf(k),b1=keys.indexOf(other);[keys[a1],keys[b1]]=[keys[b1],keys[a1]];setOrder(v,keys);return}
  if(a==='nar'||a==='wid'){const c=cells(v).find(c=>c.dataset.k===k);L.w=L.w||{};L.w[k]=Math.max(3,Math.min(12,(+c.dataset.cw)+(a==='wid'?1:-1)));applyLayout(v);saveLay();return}
  if(a==='hide'){L.h=L.h||[];if(!L.h.includes(k))L.h.push(k);if(!L.o.length)L.o=keys;applyLayout(v);saveLay()}}
function renderEdbar(v){const eb=$('v-'+v).querySelector(':scope>.edbar');if(!eb)return;
  if(!EDIT){eb.innerHTML='';return}const L=LAY[v]||{};const hid=L.h||[];
  const names=k=>{const c=cells(v).find(c=>c.dataset.k===k);return c?c.querySelector('.ct-t').textContent:k};
  eb.innerHTML=`<div class="edinfo"><b>Mod editare</b><span>Trage de bara aurie ca să muți o fereastră, de marginea din dreapta ca s-o lățești. Ferestrele nu se suprapun niciodată.</span></div>
  <div class="row">${hid.length?`<span class="note" style="margin:0">Ferestre ascunse:</span>${hid.map(k=>`<button class="tab" data-edshow="${k}">+ ${esc(names(k))}</button>`).join('')}`:''}
  <button class="btn w sm" data-edreset="1">Resetează pagina</button><button class="btn sm" id="edDone">Gata</button></div>`}
function setEdit(on){EDIT=on;document.body.classList.toggle('edit',on);$('edBtn').classList.toggle('on',on);renderEdbar(cur())}
let DR=null;
document.addEventListener('pointerdown',e=>{if(!EDIT)return;const v=cur();
  const r=e.target.closest('.rsz');if(r){const c=r.parentElement,d=c.parentElement;DR={m:'rs',c,v,x0:e.clientX,w0:+c.dataset.cw,cw:(d.clientWidth+GAP)/12};c.classList.add('rsing');e.preventDefault();return}
  const g=e.target.closest('.cbar');if(g&&!e.target.closest('button')){const c=g.parentElement;DR={m:'mv',c,v};c.classList.add('drag');document.body.classList.add('dragging');e.preventDefault()}});
document.addEventListener('pointermove',e=>{if(!DR)return;if(DR.m==='mv'){if(e.clientY<70)scrollBy(0,-18);else if(e.clientY>innerHeight-70)scrollBy(0,18)}
  if(DR.m==='rs'){const w=Math.max(3,Math.min(12,Math.round(DR.w0+(e.clientX-DR.x0)/DR.cw)));if(w!==+DR.c.dataset.cw){const L=lay(DR.v);L.w[DR.c.dataset.k]=w;applyLayout(DR.v)}return}
  const el=document.elementFromPoint(e.clientX,e.clientY);const t=el&&el.closest('.cell');
  if(!t||t===DR.c||t.parentElement!==DR.c.parentElement)return;
  const keys=orderedKeys(DR.v),k=DR.c.dataset.k,tk=t.dataset.k;const r=t.getBoundingClientRect();const after=e.clientX>r.left+r.width/2;
  const nk=keys.filter(x=>x!==k);let idx=nk.indexOf(tk)+(after?1:0);nk.splice(idx,0,k);
  if(nk.join()!==keys.join()&&Date.now()-(DR.t||0)>220){DR.t=Date.now();lay(DR.v).o=nk;applyLayout(DR.v)}});
document.addEventListener('pointerup',()=>{if(!DR)return;DR.c.classList.remove('drag','rsing');document.body.classList.remove('dragging');if(DR.m==='mv'&&!lay(DR.v).o.length)lay(DR.v).o=orderedKeys(DR.v);saveLay();DR=null});
document.addEventListener('click',e=>{const t=e.target.closest('[data-ed],[data-edshow],[data-edreset],#edBtn,#edDone');if(!t)return;const v=cur();
  if(t.id==='edBtn')setEdit(!EDIT);else if(t.id==='edDone')setEdit(false);
  else if(t.dataset.ed){const c=t.closest('.cell');edAct(v,c.dataset.k,t.dataset.ed)}
  else if(t.dataset.edshow){const L=lay(v);L.h=L.h.filter(x=>x!==t.dataset.edshow);applyLayout(v);saveLay()}
  else if(t.dataset.edreset){delete LAY[v];saveLay();applyLayout(v)}});


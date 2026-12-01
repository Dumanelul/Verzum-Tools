/* storage */
function load(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}}
function save(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
let PRICES=load('dt_prices',load('vz_prices',{}));
let PLAN=load('dt_plan',[]);
const S=Object.assign({cls:'all',cat:'all',q:'',sel:null,from:0,to:9,evo:false,evoOnly:false,fails:{},
  gq:100,kc:'warrior',ki:0,ka:0,kb:20,kf:{},kg:{},kcc:false,kex:false,kz:0,pi:0,pa2:0,pb2:40,pfN:0,pfM:0,pcc:false,pex:false,pmode:'buy', pa:1,pb:105,pta:1,ptb:6,pf:{},psk:0,psa:0,psb:10, ma:1,mb:30,msk:0,msa:0,msb:10, cos:[]},load('dt_state',{}));
S.q='';
function ss(){const o=Object.assign({},S);delete o.q;save('dt_state',o)}
/* format */
function fmt(n){if(n==null||isNaN(n))return '–';const a=Math.abs(n),f=(x,s)=>(Math.round(x*100)/100).toLocaleString(LOC,{maximumFractionDigits:2})+s;
 if(a>=1e9)return f(n/1e9,'kkk');if(a>=1e6)return f(n/1e6,'kk');if(a>=1e3)return f(n/1e3,'k');return f(n,'')}
const full=n=>Math.round(n).toLocaleString(LOC);
const qn=n=>Number.isInteger(n)?n.toLocaleString(LOC):(Math.round(n*10)/10).toLocaleString(LOC);
function parseY(s){s=String(s).trim().toLowerCase().replace(/\s/g,'');if(!s)return null;const m=s.match(/^([\d.,]+)(k*)$/);if(!m)return null;
 let n=m[2]?m[1].replace(',','.'):m[1].replace(/[.,]/g,'');const v=parseFloat(n);return isNaN(v)?null:Math.round(v*Math.pow(1000,m[2].length))}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const img=id=>ICONS[id]?`<img src="${ICONS[id]}" alt="">`:'';
const pc=p=>p>=100?'p100':p>=70?'p70':p>=50?'p50':'plow';
const $=id=>document.getElementById(id);
function toast(t){const e=$('toast');e.textContent=t;e.classList.add('show');clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove('show'),1700)}
function addM(o,list,mult=1){list.forEach(([id,q])=>o[id]=(o[id]||0)+q*mult);return o}
function priceFor(id){if(PRICES[id]!=null)return PRICES[id];const estimate=window.communityPriceFor(id);return estimate?estimate.medianPrice:null}
function communityPriceUpdatedAt(value){
  const date=new Date(value);
  return Number.isNaN(date.getTime())?'':new Intl.DateTimeFormat(LOC,{dateStyle:'medium',timeStyle:'short'}).format(date)
}
function priceField(id,placeholder,inputId=''){
  const personal=PRICES[id],estimate=window.communityPriceFor(id),p=personal!=null?personal:estimate?estimate.medianPrice:null;
  const updatedAt=estimate?communityPriceUpdatedAt(estimate.updatedAt):'';
  const drifted=personal!=null&&estimate&&Math.abs(personal-estimate.medianPrice)/Math.max(personal,estimate.medianPrice)>=.2;
  return `<input ${inputId?`id="${esc(inputId)}"`:''} class="pin ${personal!=null?'set':estimate?'estimate':''}" data-pid="${esc(id)}" value="${p!=null?fmt(p):''}" placeholder="${esc(placeholder)}">
    ${estimate?`<div class="price-meta note"><span>${tx(estimate.isStale?'Ultima estimare comunitară validă':'Mediană comunitară')}</span>: ${fmt(estimate.medianPrice)} · ${qn(estimate.reportCount)} <span>raportări (ultimele 30 zile)</span>${updatedAt?` · <span>${tx('Ultima actualizare')}</span>: ${esc(updatedAt)}`:''}${estimate.isStale?` · <span>${tx('Estimare veche')}</span>`:''}</div>`:''}
    ${drifted?`<div class="price-diff"><span>Prețul salvat diferă mult de mediană.</span><button class="btn sm" data-price-update="${esc(id)}" data-price-value="${estimate.medianPrice}">Actualizează la mediană</button></div>`:''}`
}
function syncSavedPrice(id,price){
  if(!window.communityPriceSharingEnabled())return;
  window.syncCommunityPrices([[id,price]]).then(()=>window.refreshCommunityPrices()).catch(error=>{
    console.error('Could not share community price report.',error);
    toast('Preț salvat local; raportarea comunității a eșuat');
  });
}
function syncAllSavedPrices(){
  if(!window.communityPriceSharingEnabled())return;
  window.syncCommunityPrices(Object.entries(PRICES)).then(()=>window.refreshCommunityPrices()).catch(error=>{
    console.error('Could not share saved community price reports.',error);
    toast('Prețurile au fost importate local; raportarea comunității a eșuat');
  });
}
function mv(m){let v=0,miss=0;for(const id in m){const p=priceFor(id);if(p==null)miss++;else v+=p*m[id]}return {v,miss}}
function matIcons(list){return `<div class="mats">${list.map(([id,q])=>`<div class="mi" data-tt="<span data-nt>${esc(N(id))}</span> ×${q}">${img(id)}${q>1?`<span>${q}</span>`:''}</div>`).join('')||'<span class="note" style="margin:0">doar yang</span>'}</div>`}
function matTable(m){
  const ids=Object.keys(m).sort((a,b)=>(priceFor(b)||0)*m[b]-(priceFor(a)||0)*m[a]||m[b]-m[a]);
  if(!ids.length)return '<p class="note">Nu sunt necesare materiale.</p>';
  let h='<div class="tw"><table><tr><th>Material</th><th class="n">Cant.</th><th class="n">Preț/buc</th><th class="n">Total</th></tr>',t=0;
  ids.forEach(id=>{const p=priceFor(id),v=p!=null?p*m[id]:null;if(v)t+=v;
    h+=`<tr><td><div class="mrow"><div class="mi">${img(id)}</div><span data-nt>${esc(N(id))}</span></div></td><td class="n lv">${qn(m[id])}</td><td class="n">${priceField(id,'preț')}</td><td class="n">${v!=null?fmt(v):'<span class="miss">fără preț</span>'}</td></tr>`});
  return h+`<tr class="tot"><td colspan="3">Total materiale</td><td class="n">${fmt(t)}</td></tr></table></div>`}
function kpis(y,m,extra){const M=mv(m);return `<div class="kpis${extra?'':' k3'}">
  <div class="kpi"><div class="k">Yang</div><div class="v g">${fmt(y)}</div><div class="h">${full(y)}</div></div>
  <div class="kpi"><div class="k">Valoare materiale</div><div class="v">${fmt(M.v)}</div><div class="h">${M.miss?`<span class="miss">${M.miss} fără preț</span>`:'toate au preț'}</div></div>
  <div class="kpi"><div class="k">Cost total</div><div class="v g">${fmt(y+M.v)}</div><div class="h">yang + materiale</div></div>${extra||''}</div>`}
function lvOpts(a,b,sel,pre='+'){let h='';for(let i=a;i<=b;i++)h+=`<option value="${i}" ${i===sel?'selected':''}>${pre}${i}</option>`;return h}
function addPlan(t,s,ic,y,m){PLAN.push({t,s,ic,y,m});save('dt_plan',PLAN);$('pct').textContent=PLAN.length;toast('Adăugat în planificator')}
let CUR=null; // current calc snapshot for "add to plan"

/* ============ CRAFTING ============ */
function norm(s){return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'')}
function rFilters(){
  $('clsTabs').innerHTML=RACES.map(([k,n])=>`<span class="tab ${S.cls===k?'on':''}" data-cls="${k}">${CLS[k]?`<img src="${CLS[k]}" alt="">`:''}${n}</span>`).join('');
  $('catTabs').innerHTML=[['all','Toate']].concat(CATS).map(([k,n])=>`<span class="tab ${S.cat===k?'on':''}" data-cat="${k}">${n}</span>`).join('')}
function rTiles(){const q=norm(S.q);
  const L=DATA.items.filter(i=>(S.cat==='all'||i.c===S.cat)&&(S.cls==='all'||i.r.includes('all')||i.r.includes(S.cls))&&(!q||norm(i.n).includes(q)||norm(N(i.id)).includes(q)))
   .sort((a,b)=>CATS.findIndex(c=>c[0]===a.c)-CATS.findIndex(c=>c[0]===b.c)||a.lv-b.lv);
  let h='';CATS.forEach(([c,cn])=>{const g=L.filter(i=>i.c===c);if(!g.length)return;h+=`<div class="grp">${cn}</div>`;
    g.forEach(i=>{h+=`<div class="it ${S.sel===i.id?'on':''}" data-id="${i.id}"><div class="ic ${c==='weapons'||c==='armor'?'tall':''}">${img(i.id)}</div><div><div class="nm" data-nt>${esc(N(i.id))}</div><div class="mt">Nv. ${i.lv} · ${i.r.map(r=>RN[r]).join(', ')} · +${i.max}${i.evo?' · evoluție':''}</div></div></div>`})});
  $('tiles').innerHTML=h||'<div class="empty">Niciun item găsit.</div>'}
function cSteps(it){if(S.evoOnly&&it.evo)return [{idx:it.s.indexOf(it.evo),s:it.evo,l:'Evoluție',evo:1}];
  const o=[];for(let i=S.from;i<S.to;i++)o.push({idx:i,s:it.s[i],l:`+${i} → +${i+1}`});
  if(S.evo&&it.evo&&S.to===it.max)o.push({idx:it.s.indexOf(it.evo),s:it.evo,l:'Evoluție',evo:1});return o}
function rCraft(){
  const it=BYID[S.sel];if(!it)return;
  S.from=Math.min(Math.max(0,S.from),it.max-1);S.to=Math.min(Math.max(S.from+1,S.to),it.max);if(S.to!==it.max||!it.evo)S.evo=false;
  const rows=cSteps(it),m={};let y=0,ch=1,nf=0;
  rows.forEach(r=>{const f=r.s.pct>=100?0:(S.fails[r.idx]||0);r.f=f;r.att=1+f;nf+=f;y+=r.s.yang*r.att;addM(m,r.s.mats,r.att);ch*=r.s.pct/100;
    r.mv=mv(Object.fromEntries(r.s.mats.map(([a,b])=>[a,b]))).v*r.att});
  const evoN=it.evo?N(it.evo.to):'';
  const fb=r=>{if(r.s.pct>=100)return '<span class="badge">sigur</span>';let h='<span class="fails">';for(let k=0;k<=4;k++)h+=`<button class="${r.f===k?'on':''}" data-f="${r.idx}" data-fv="${k}">${k}</button>`;
    return h+`<input class="nb" type="number" min="0" data-fi="${r.idx}" value="${r.f>4?r.f:''}" placeholder="5+"></span>`};
  let h=`<div class="panel" data-k="calc" data-w="8" data-title="Calculator">
   <div class="ihead"><div class="big">${img(it.id)}</div><div><h2 data-nt>${esc(N(it.id))}</h2><span class="pill">Nivel ${it.lv}</span><span class="pill">${DATA.cats[it.c]}</span><span class="pill">${it.r.map(r=>RN[r]).join(', ')}</span></div></div>
   <div class="ctl"><label>De la<select id="cFrom" ${S.evoOnly?'disabled':''}>${lvOpts(0,it.max-1,S.from)}</select></label><label>Până la<select id="cTo" ${S.evoOnly?'disabled':''}>${lvOpts(S.from+1,it.max,S.to)}</select></label>
   ${it.evo?`${S.evoOnly?'':`<label class="chk"><input type="checkbox" id="cEvo" ${S.evo?'checked':''} ${S.to!==it.max?'disabled':''}> Evoluție → ${esc(evoN)}</label>`}<label class="chk"><input type="checkbox" id="cEvoOnly" ${S.evoOnly?'checked':''}> Doar evoluția</label>`:''}
   <span style="flex:1"></span><button class="btn" data-add="craft">+ Planificator</button></div>
   ${kpis(y,m,`<div class="kpi"><div class="k">Eșecuri luate în calcul</div><div class="v">${nf}</div><div class="h">șansă din prima: ${(ch*100).toLocaleString(LOC,{maximumFractionDigits:ch<.01?3:1})}%</div></div>`)}
   <div class="scen">Scenariu rapid (toți pașii nesiguri):${[0,1,2,3,4].map(k=>`<button class="tab" data-all="${k}">${k===0?'Fără eșec':k+' eșec'+(k>1?'uri':'')}</button>`).join('')}</div>
   <div class="tw" style="margin-top:10px"><table><tr><th>Pas</th><th class="n">Șansă</th><th>Materiale / încercare</th><th class="n">Yang</th><th>Eșecuri</th><th class="n">Cost pas</th></tr>`;
  rows.forEach(r=>{h+=`<tr><td class="lv">${r.l}${r.evo?`<div class="note" style="margin:0;font-family:var(--fb);font-weight:500">→ ${esc(evoN)}</div>`:''}</td><td class="n pct ${pc(r.s.pct)}">${r.s.pct}%</td><td>${matIcons(r.s.mats)}</td><td class="n">${fmt(r.s.yang)}</td><td>${fb(r)}</td><td class="n lv">${fmt(r.s.yang*r.att+r.mv)}</td></tr>`});
  h+=`<tr class="tot"><td colspan="5">Total (${rows.reduce((a,r)=>a+r.att,0)} încercări)</td><td class="n">${fmt(y+mv(m).v)}</td></tr></table></div>
   <p class="note"><b>Cum se calculează:</b> la fiecare eșec plătești din nou yang-ul și materialele pasului, iar itemul rămâne la nivelul la care era. <b>Pity:</b> wiki-ul Verzum nu dă un pity (reușită garantată) pentru fierar, de aceea alegi tu câte eșecuri să iei în calcul. Pity există doar la tipul petului (vezi calculatorul Pet).</p>
   </div><div class="panel" data-k="mats" data-w="8"><div class="ph">Materiale necesare</div>${matTable(m)}</div>`;
  mount('crafting',h);
  CUR={t:N(it.id),s:`${S.evoOnly?`Evoluție → ${evoN}`:`+${S.from} → +${S.to}${S.evo?' + evoluție':''}`}${nf?` · ${nf} eșecuri`:''}`,ic:it.id,y,m};
}

/* ============ GAYA ============ */
function rGaya(){
  const G=SYS.gaya,[a,b]=G.mats;const pa=priceFor(a[0]),pb=priceFor(b[0]);
  const per=G.yang+(pa||0)*a[1]+(pb||0)*b[1];const ok=pa!=null&&pb!=null;const n=Math.max(1,S.gq|0);
  const m=addM({},G.mats,n);
  const shopT=(list,ttl,k,note='')=>{let h=`<div class="panel" data-k="${k}" data-w="6"><div class="ph">${ttl}</div><div class="tw"><table><tr><th>Obiect</th><th class="n">Gaya</th><th class="n">Cost în yang</th><th class="n">Preț piață</th><th class="n">Profit</th></tr>`;
    list.forEach(([id,q,g])=>{const c=g*per,p=priceFor(id);const pr=p!=null?p*q-c:null;
      h+=`<tr><td><div class="mrow"><div class="mi">${img(id)}${q>1?`<span>${q}</span>`:''}</div><span data-nt>${esc(N(id))}</span>${q>1?` <span class="note" style="margin:0">x${q}</span>`:''}</div></td><td class="n lv">${g}</td><td class="n">${fmt(c)}</td><td class="n">${priceField(id,'/buc')}</td><td class="n">${pr==null?'–':`<span class="badge ${pr<0?'r':''}">${pr>=0?'+':''}${fmt(pr)}</span>`}</td></tr>`});
    return h+'</table></div>'+note+'</div>'};
  mount('gaya',`<div class="hero"><div class="kick">Piața Gaya</div><h1>Calculator Gaya</h1><p>1 Gaya = ${a[1]} × ${esc(N(a[0]))} + ${b[1]} × ${esc(N(b[0]))} + ${fmt(G.yang)} yang. Completează prețurile celor două materiale ca să vezi cât te costă un Gaya și ce merită cumpărat din magazin.</p></div>
  <div class="g2 mb"><div class="panel" data-k="make" data-w="7"><div class="ph">${UI.gaya?`<img src="${UI.gaya}" style="width:22px">`:''}Fabricare Gaya</div>
   <div class="ctl" style="margin-top:0"><label>Câți Gaya vrei<input class="inp" style="min-width:140px" type="number" min="1" id="gq" value="${n}"></label>
   <div class="price-control"><label for="gayaPriceA">Preț ${esc(N(a[0]))}</label>${priceField(a[0],'preț','gayaPriceA')}</div>
   <div class="price-control"><label for="gayaPriceB">Preț ${esc(N(b[0]))}</label>${priceField(b[0],'preț','gayaPriceB')}</div>
   <span style="flex:1"></span><button class="btn" data-add="gaya">+ Planificator</button></div>
   <div class="kpis"><div class="kpi"><div class="k">Cost / 1 Gaya</div><div class="v g">${fmt(per)}</div><div class="h">${ok?full(per)+' yang':'<span class="miss">completează prețurile</span>'}</div></div>
   <div class="kpi"><div class="k">Yang NPC total</div><div class="v">${fmt(G.yang*n)}</div><div class="h">${n} × ${fmt(G.yang)}</div></div>
   <div class="kpi"><div class="k">Cost total</div><div class="v g">${fmt(per*n)}</div><div class="h">pentru ${n} Gaya</div></div>
   <div class="kpi"><div class="k">Materiale</div><div class="v" style="font-size:20px">${qn(m[a[0]])} + ${qn(m[b[0]])}</div><div class="h">lucioase + bucăți</div></div></div>
   <p class="note">Poți face cel mult 999 de bucăți odată în fereastra pieței.</p></div>
   <div class="panel" data-k="mats" data-w="5"><div class="ph">Materiale pentru ${n} Gaya</div>${matTable(m)}</div></div>
  <div class="g2e">${shopT(G.perm,'Magazin permanent','perm')}${shopT(G.daily,'Magazin zilnic (oferta din wiki)','daily','<p class="note">Profit = preț piață − Gaya × cost/Gaya. Oferta zilnică se schimbă în fiecare zi; tabelul arată oferta salvată în wiki.</p>')}</div>`);
  CUR={t:`${n} Gaya`,s:'Fabricare Gaya',ic:a[0],y:G.yang*n,m};
}

/* ============ SKILLS (shared pet/mount) ============ */
function skillPanel(kind,sk,a,b){
  const list=SYS[kind].skills,s=list[sk];const m={};let y=0;
  for(let k=a;k<b;k++){addM(m,s.c[k]);y+=s.y[k]}
  let rows='';for(let k=0;k<10;k++){const inR=k>=a&&k<b;rows+=`<tr style="${inR?'':'opacity:.4'}"><td class="lv">${k===0?'Deblocare':'Nv. '+(k+1)}</td><td class="n pct p100">${s.v[k]}</td><td>${matIcons(s.c[k])}</td><td class="n">${fmt(s.y[k])}</td></tr>`}
  return {m,y,html:`<div class="panel" data-k="sk" data-w="12"><div class="ph">Abilități <small>nivel 0 = blocată</small></div>
  <div class="g2e" style="grid-template-columns:240px 1fr"><div>${list.map((x,i)=>`<div class="sk ${i===sk?'on':''}" data-sk="${kind}:${i}">${UI[x.img]?`<img src="${UI[x.img]}" alt="">`:''}<div><div class="t">${esc(x.n)}</div><div class="s">de la nivelul ${x.un} · max ${x.v[9]}</div></div></div>`).join('')}</div>
  <div><div class="ctl" style="margin-top:0"><label>De la<select data-sa="${kind}">${lvOpts(0,9,a,'Nv. ')}</select></label><label>Până la<select data-sb="${kind}">${lvOpts(a+1,10,b,'Nv. ')}</select></label><span style="flex:1"></span><button class="btn" data-add="${kind}sk">+ Planificator</button></div>
  ${kpis(y,m)}<div class="tw"><table><tr><th>Nivel</th><th class="n">Bonus</th><th>Materiale</th><th class="n">Yang</th></tr>${rows}</table></div>
  <div style="margin-top:14px">${matTable(m)}</div></div></div></div>`}}

/* ============ PET ============ */
function expPct(L){for(const [r,p] of SYS.pet.exp){const a=r.split(/\s*[–-]\s*/).map(Number);if(L>=a[0]&&L<=(a[1]||a[0]))return parseFloat(p.replace(',','.'))}return 100}
function rangeQ(tab,L){for(const [lo,hi,id,q] of tab)if(L>=lo&&L<=hi)return [id,q];return null}
function rPet(){
  const P=SYS.pet;S.pa=Math.max(1,Math.min(104,S.pa));S.pb=Math.max(S.pa+1,Math.min(105,S.pb));
  const m={};let y=0,met=0;const ev=[];
  for(let L=S.pa;L<S.pb;L++){met+=100/expPct(L);if(L>=41){const r=rangeQ(P.snack,L);if(r)addM(m,[r])}
    const e=P.evo.find(e=>e.lv===L);if(e){addM(m,e.m);y+=e.y;ev.push(e)}}
  // type
  S.pta=Math.max(1,Math.min(5,S.pta));S.ptb=Math.max(S.pta+1,Math.min(6,S.ptb));
  const tm={};let tr='',gMin=0,gMax=0;
  for(let i=S.pta-1;i<S.ptb-1;i++){const t=P.types[i];const f=Math.min(S.pf[i]||0,t.p);addM(tm,[[t.g,1+f]]);gMin++;gMax+=1+t.p;
    let fb='<span class="badge">garantat</span>';if(t.p){fb='<span class="fails">';for(let k=0;k<=t.p;k++)fb+=`<button class="${f===k?'on':''}" data-pf="${i}" data-fv="${k}">${k}</button>`;fb+='</span>'}
    tr+=`<tr><td class="lv">Tip ${t.s}</td><td>${matIcons([[t.g,1]])}</td><td class="n">${t.p?`după ${t.p} eșecuri`:'–'}</td><td>${fb}</td><td class="n lv">${1+f}</td></tr>`}
  const sp=skillPanel('pet',S.psk,S.psa,S.psb);
  mount('pet',`<div class="hero"><div class="kick">Sistemul de peți</div><h1>Calculator Pet</h1><p>Nivel (1–105), tipul petului cu pity din wiki și abilitățile. Fiecare bloc se poate trimite separat în planificator.</p></div>
  <div class="g2 mb"><div class="panel" data-k="lvl" data-w="7"><div class="ph">Nivel & evoluție</div>
   <div class="ctl" style="margin-top:0"><label>De la nivelul<select id="pa">${lvOpts(1,104,S.pa,'')}</select></label><label>Până la<select id="pb">${lvOpts(S.pa+1,105,S.pb,'')}</select></label><span style="flex:1"></span><button class="btn" data-add="petlv">+ Planificator</button></div>
   ${kpis(y,m,`<div class="kpi"><div class="k">Metine (aprox.)</div><div class="v">${full(met)}</div><div class="h">pentru EXP, cu petul invocat</div></div>`)}
   <div class="tw"><table><tr><th>Evoluție</th><th>Materiale</th><th class="n">Yang</th></tr>${P.evo.map(e=>`<tr style="${ev.includes(e)?'':'opacity:.4'}"><td class="lv">La nivelul ${e.lv}</td><td>${matIcons(e.m)}</td><td class="n">${fmt(e.y)}</td></tr>`).join('')}</table></div>
   <p class="note">Biscuiții încep de la nivelul 41: ${P.snack.map(([lo,hi,id,q])=>`${lo}–${hi}: ${q} × ${esc(N(id))}`).join(' · ')}.</p></div>
   <div class="panel" data-k="lvlm" data-w="5"><div class="ph">Materiale nivel</div>${matTable(m)}</div></div>
  <div class="g2 mb"><div class="panel" data-k="type" data-w="7"><div class="ph">Tipul petului <small>cu pity</small></div>
   <div class="ctl" style="margin-top:0"><label>De la tipul<select id="pta">${lvOpts(1,5,S.pta,'')}</select></label><label>Până la<select id="ptb">${lvOpts(S.pta+1,6,S.ptb,'')}</select></label><span style="flex:1"></span><button class="btn" data-add="pettype">+ Planificator</button></div>
   <div class="kpis k3"><div class="kpi"><div class="k">Globuri (alegerea ta)</div><div class="v g">${Object.values(tm).reduce((a,b)=>a+b,0)}</div><div class="h">după eșecurile alese</div></div><div class="kpi"><div class="k">Cel mai bun caz</div><div class="v">${gMin}</div><div class="h">fără niciun eșec</div></div><div class="kpi"><div class="k">Cel mai rău caz (pity)</div><div class="v">${gMax}</div><div class="h">reușită garantată</div></div></div>
   <div class="tw"><table><tr><th>Pas</th><th>Glob</th><th class="n">Pity</th><th>Eșecuri</th><th class="n">Globuri</th></tr>${tr}</table></div>
   <p class="note">Fiecare încercare consumă un glob. Eșecurile se adună, iar când ajungi la numărul din coloana „Pity”, următoarea încercare reușește sigur.</p></div>
   <div class="panel" data-k="typem" data-w="5"><div class="ph">Globuri necesare</div>${matTable(tm)}</div></div>
  ${sp.html}`);
  CUR={petlv:{t:'Pet nivel',s:`Nv. ${S.pa} → ${S.pb}`,ic:'55001',y,m},pettype:{t:'Pet tip',s:`Tip ${S.pta} → ${S.ptb}`,ic:'70077',y:0,m:tm},petsk:{t:'Pet: '+P.skills[S.psk].n,s:`Nv. ${S.psa} → ${S.psb}`,ic:'100098',y:sp.y,m:sp.m}};
}

/* ============ MOUNT ============ */
function rMount(){
  const M=SYS.mount;S.ma=Math.max(1,Math.min(29,S.ma));S.mb=Math.max(S.ma+1,Math.min(30,S.mb));
  const m={};let y=0;const ev=[];
  for(let L=S.ma;L<S.mb;L++){const r=rangeQ(M.med,L);if(r)addM(m,[r]);const e=M.evo.find(e=>e.lv===L);if(e){addM(m,e.m);y+=e.y;ev.push(e)}}
  const sp=skillPanel('mount',S.msk,S.msa,S.msb);
  const c=M.coll;
  mount('mount',`<div class="hero"><div class="kick">Sistemul de Mount</div><h1>Calculator Mount</h1><p>Medalii și evoluții pentru nivelurile 1–30, plus costul abilităților de mount.</p></div>
  <div class="g2 mb"><div class="panel" data-k="lvl" data-w="7"><div class="ph">Nivel & evoluție</div>
   <div class="ctl" style="margin-top:0"><label>De la nivelul<select id="ma">${lvOpts(1,29,S.ma,'')}</select></label><label>Până la<select id="mb">${lvOpts(S.ma+1,30,S.mb,'')}</select></label><span style="flex:1"></span><button class="btn" data-add="mountlv">+ Planificator</button></div>
   ${kpis(y,m,`<div class="kpi"><div class="k">Evoluții</div><div class="v">${ev.length}</div><div class="h">din ${M.evo.length} (nv. ${M.evo.map(e=>e.lv).join(', ')})</div></div>`)}
   <div class="tw"><table><tr><th>Evoluție</th><th>Materiale</th><th class="n">Yang</th><th>Deblochează</th></tr>${M.evo.map((e,i)=>`<tr style="${ev.includes(e)?'':'opacity:.4'}"><td class="lv">La nivelul ${e.lv}</td><td>${matIcons(e.m)}</td><td class="n">${fmt(e.y)}</td><td class="note" style="margin:0">${M.bon[i]?esc(M.bon[i][1])+' '+esc(M.bon[i][2]):''}</td></tr>`).join('')}</table></div>
   <p class="note">Medalii pe nivel: ${M.med.map(([lo,hi,id,q])=>`${lo}–${hi}: ${q} × ${esc(N(id))}`).join(' · ')}.</p></div>
   <div class="panel" data-k="lvlm" data-w="5"><div class="ph">Materiale nivel</div>${matTable(m)}
   <div class="ph" style="margin-top:18px">Bonus colecție aspecte</div><div class="tw"><table><tr>${c[0].map(x=>`<th>${esc(x)}</th>`).join('')}</tr>${c.slice(1).map(r=>`<tr>${r.map((x,i)=>`<td class="${i?'n':'lv'}">${esc(x)}</td>`).join('')}</tr>`).join('')}</table></div></div></div>
  ${sp.html}`);
  CUR={mountlv:{t:'Mount nivel',s:`Nv. ${S.ma} → ${S.mb}`,ic:'50050',y,m},mountsk:{t:'Mount: '+M.skills[S.msk].n,s:`Nv. ${S.msa} → ${S.msb}`,ic:'100098',y:sp.y,m:sp.m}};
}

/* ============ COSTUME PET ============ */
function rCostume(){
  const A=SYS.pet.asp;const m={};let y=0;
  S.cos=S.cos.filter(i=>i<A.length);S.cos.forEach(i=>{addM(m,A[i].m);y+=A[i].y});
  mount('costume',`<div class="hero"><div class="kick">Aspecte de pet</div><h1>Costume pet</h1><p>Bifează costumele pe care vrei să le deblochezi. Bonusul fiecăruia e pasiv și rămâne pe personaj pentru totdeauna, chiar dacă nu îl porți.</p></div>
  <div class="panel" data-k="sum" data-w="12" data-title="Rezumat"><div class="bar" style="margin:0"><div class="row"><button class="btn w sm" data-cosall="1">Selectează tot</button><button class="btn w sm" data-cosall="0">Golește</button><span class="note" style="margin:0">${S.cos.length} din ${A.length} selectate</span></div><button class="btn" data-add="cos">+ Planificator</button></div>
  ${kpis(y,m,`<div class="kpi"><div class="k">Bonusuri</div><div class="v" style="font-size:15px;line-height:1.3">${S.cos.map(i=>esc(A[i].b)).join('<br>')||'–'}</div></div>`)}</div>
  <div class="g2"><div class="panel" data-k="cards" data-w="7" data-title="Costume pet"><div class="cards">${A.map((a,i)=>`<div class="cc ${S.cos.includes(i)?'on':''}" data-cos="${i}"><div class="ck">${S.cos.includes(i)?'✓':''}</div><h3 data-nt>${esc((NL[LANG]&&NL[LANG].a[i])||a.n)}</h3><div class="bn">${esc(a.b)}</div>
   <div class="req">Omoară ${a.k} × <b data-nt>${esc((NL[LANG]&&NL[LANG].m[a.mid])||a.mob)}</b></div><div style="margin-top:8px">${matIcons(a.m)}</div><div class="yg">${fmt(a.y)} yang</div></div>`).join('')}</div></div>
  <div class="panel" data-k="tot" data-w="5"><div class="ph">Total pentru selecție</div>${matTable(m)}</div></div>`);
  CUR={t:'Costume pet',s:S.cos.map(i=>A[i].n).join(', ')||'nimic selectat',ic:'100043',y,m};
}

/* ============ PLANNER ============ */
function rPlan(){
  $('pct').textContent=PLAN.length;
  if(!PLAN.length){mount('planner','<div class="panel empty" data-k="empty" data-w="12" data-title="Planificator">Planificatorul e gol. Apasă „+ Planificator” în oricare calculator.</div>');return}
  const all={};let Y=0;
  let h='<div class="g2"><div class="panel" data-k="items" data-w="7"><div class="ph">Ce ai adăugat</div><div class="tw"><table><tr><th>Ce</th><th class="n">Yang</th><th class="n">Total</th><th></th></tr>';
  PLAN.forEach((p,k)=>{Y+=p.y;addM(all,Object.entries(p.m));h+=`<tr><td><div class="mrow"><div class="mi">${img(p.ic)}</div><div><div class="lv">${esc(p.t)}</div><div class="note" style="margin:0">${esc(p.s)}</div></div></div></td><td class="n">${fmt(p.y)}</td><td class="n lv">${fmt(p.y+mv(p.m).v)}</td><td><button class="x" data-del="${k}">✕</button></td></tr>`});
  h+=`</table></div><div class="row" style="margin-top:12px"><button class="btn w sm" id="planClr">Golește</button><button class="btn w sm" id="planCopy">Copiază lista de materiale</button></div></div><div class="panel" data-k="mats" data-w="5"><div class="ph">Toate materialele</div>${kpis(Y,all)}${matTable(all)}</div></div>`;
  mount('planner',h);PLANM=all}

/* ============ PRICES ============ */
function priceGroups(){
  const up=new Set();DATA.items.forEach(i=>i.s.forEach(s=>s.mats.forEach(([id])=>up.add(id))));
  const pm=new Set();const P=SYS.pet,M=SYS.mount;
  [P.evo,M.evo].forEach(l=>l.forEach(e=>e.m.forEach(([id])=>pm.add(id))));[P.skills,M.skills].forEach(l=>l.forEach(s=>s.c.forEach(c=>c.forEach(([id])=>pm.add(id)))));
  P.types.forEach(t=>pm.add(t.g));P.snack.forEach(r=>pm.add(r[2]));M.med.forEach(r=>pm.add(r[2]));P.asp.forEach(a=>a.m.forEach(([id])=>pm.add(id)));
  const gy=new Set(SYS.gaya.mats.map(x=>x[0]));
  const only=(s,ex)=>[...s].filter(x=>!ex.some(e=>e.has(x)));
  return [['Upgrade iteme',[...up]],['Pet, mount & costume',only(pm,[up])],['Gaya',only(gy,[up,pm])]]}
function rPrices(){
  let h='<tr><th>Material</th><th class="n">Preț / buc</th></tr>';
  priceGroups().forEach(([g,ids])=>{h+=`<tr class="grp"><th colspan="2">${g}</th></tr>`;ids.sort((a,b)=>(NAMES[a]||'').localeCompare(NAMES[b]||'')).forEach(id=>{
    h+=`<tr><td><div class="mrow"><div class="mi">${img(id)}</div><span data-nt>${esc(N(id))}</span></div></td><td class="n">${priceField(id,'ex: 500k')}</td></tr>`})});
  $('ptab').innerHTML=h;$('pjson').value=JSON.stringify(Object.fromEntries(Object.entries(PRICES).map(([k,v])=>[NAMES[k]||k,v])));
  const share=$('communityShare');share.checked=!window.communityPriceSharingEnabled();share.disabled=false;
  $('communityStatus').textContent=window.communityPriceStatusText()}

/* ============ ROUTER ============ */
let PLANM={};
const VIEWS={crafting:()=>{rFilters();rTiles();rCraft()},gaya:rGaya,pet:rPet,mount:rMount,costume:rCostume,skills:rSkills,passive:rPas,planner:rPlan,prices:rPrices};
const cur=()=>{let v=(location.hash||'#crafting').slice(1);return VIEWS[v]?v:'crafting'};
function route(){const v=cur();setTimeout(schedPack,0);document.querySelectorAll('.view').forEach(e=>e.classList.toggle('on',e.id==='v-'+v));
  document.querySelectorAll('#nav a').forEach(a=>a.classList.toggle('on',a.dataset.v===v));VIEWS[v]();$('pct').textContent=PLAN.length}
function rerender(){const v=cur();if(v==='crafting')rCraft();else VIEWS[v]()}
let communityPriceRenderPending=false;
window.onCommunityPricesUpdated=()=>{
  const active=document.activeElement;
  if(active&&active.matches('input,textarea,select')){communityPriceRenderPending=true;return}
  communityPriceRenderPending=false;rerender()
};
window.addEventListener('hashchange',()=>{route();scrollTo(0,0)});
document.addEventListener('focusout',e=>{
  if(!communityPriceRenderPending||!e.target.matches('input,textarea,select'))return;
  setTimeout(()=>{
    const active=document.activeElement;
    if(communityPriceRenderPending&&(!active||!active.matches('input,textarea,select')))window.onCommunityPricesUpdated()
  },0)
});

/* ============ EVENTS ============ */
document.addEventListener('click',e=>{const t=e.target.closest('[data-cls],[data-cat],[data-id],[data-f],[data-all],[data-add],[data-del],[data-pf],[data-sk],[data-cos],[data-cosall],[data-price-update],#planClr,#planCopy,#pcopy,#pimp,#pclr');if(!t)return;const d=t.dataset;
  if(d.cls){S.cls=d.cls;rFilters();rTiles()}
  else if(d.cat){S.cat=d.cat;rFilters();rTiles()}
  else if(d.id){const it=BYID[d.id];if(S.sel!==it.id){S.sel=it.id;S.from=0;S.to=it.max;S.evo=false;S.evoOnly=false;S.fails={}}rTiles();rCraft();if(innerWidth<900){const c=document.querySelector('#v-crafting .cell[data-k=calc]');c&&c.scrollIntoView({behavior:'smooth'})}}
  else if(d.priceUpdate!=null){const p=Number(d.priceValue);if(!Number.isSafeInteger(p)||p<0){toast('Preț invalid');return}PRICES[d.priceUpdate]=p;save('dt_prices',PRICES);rerender();syncSavedPrice(d.priceUpdate,p)}
  else if(d.f!=null){S.fails[d.f]=+d.fv;rCraft()}
  else if(d.all!=null){const it=BYID[S.sel];cSteps(it).forEach(r=>S.fails[r.idx]=+d.all);rCraft()}
  else if(d.pf!=null){S.pf[d.pf]=+d.fv;rPet()}
  else if(d.sk){const [k,i]=d.sk.split(':');if(k==='pet'){S.psk=+i;S.psa=0;S.psb=10;rPet()}else{S.msk=+i;S.msa=0;S.msb=10;rMount()}}
  else if(d.cos!=null){const i=+d.cos,j=S.cos.indexOf(i);j<0?S.cos.push(i):S.cos.splice(j,1);rCostume()}
  else if(d.cosall!=null){S.cos=d.cosall==='1'?SYS.pet.asp.map((_,i)=>i):[];rCostume()}
  else if(d.add){const c=CUR&&(CUR[d.add]||(CUR.t?CUR:null));if(c)addPlan(c.t,c.s,c.ic,c.y,c.m)}
  else if(d.del!=null){PLAN.splice(+d.del,1);save('dt_plan',PLAN);rPlan()}
  else if(t.id==='planClr'){PLAN=[];save('dt_plan',PLAN);rPlan()}
  else if(t.id==='planCopy'){const m=PLANM||{};copy(Object.keys(m).map(id=>`${N(id)}: ${qn(m[id])}`).join('\n'))}
  else if(t.id==='pcopy')copy($('pjson').value);
  else if(t.id==='pimp'){try{const o=JSON.parse($('pjson').value),bn={};for(const k in NAMES)bn[NAMES[k]]=k;let n=0;for(const k in o){const id=NAMES[k]?k:bn[k],v=typeof o[k]==='number'?o[k]:parseY(o[k]);if(id&&v!=null){PRICES[id]=v;n++}}save('dt_prices',PRICES);rPrices();toast(n+' prețuri importate');syncAllSavedPrices()}catch(_){toast('Text invalid')}}
  else if(t.id==='pclr'){PRICES={};save('dt_prices',PRICES);rPrices();toast('Prețuri șterse');window.clearCommunityPriceReports().then(()=>window.refreshCommunityPrices()).catch(error=>{console.error('Could not remove cleared community price reports.',error);toast('Prețurile locale au fost șterse; rapoartele comunității nu au putut fi eliminate')})}
  ss()});
function copy(t){const f=()=>{const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();try{document.execCommand('copy');toast('Copiat!')}catch(_){toast('Copiază manual')}a.remove()};
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(()=>toast('Copiat!'),f);else f()}
document.addEventListener('input',e=>{const t=e.target;
  if(t.id==='q'){S.q=t.value;rTiles()}
  else if(t.dataset.fi!=null&&t.value!==''){S.fails[t.dataset.fi]=Math.max(0,parseInt(t.value)||0);const k=t.dataset.fi;rCraft();const n=document.querySelector(`[data-fi="${k}"]`);if(n){n.focus();try{n.setSelectionRange(9,9)}catch(_){}}ss()}});
document.addEventListener('change',e=>{const t=e.target,d=t.dataset,v=+t.value;
  if(t.id==='communityShare'){
    const enabled=!t.checked;t.disabled=true;
    window.setCommunityPriceSharing(enabled).then(()=>{
      t.checked=!window.communityPriceSharingEnabled();t.disabled=false;
      if(enabled&&window.communityPricesConfigured())return window.refreshCommunityPrices().then(rerender);
      rerender()
    }).catch(error=>{
      console.error('Could not update community price sharing preference.',error);
      t.checked=!window.communityPriceSharingEnabled();t.disabled=false;
      $('communityStatus').textContent=window.communityPriceStatusText();
    });
    return
  }
  const map={cFrom:()=>{S.from=v;if(S.to<=v)S.to=v+1},cTo:()=>S.to=v,cEvo:()=>S.evo=t.checked,cEvoOnly:()=>S.evoOnly=t.checked,gq:()=>S.gq=Math.max(1,v|0),pa:()=>S.pa=v,pb:()=>S.pb=v,pta:()=>S.pta=v,ptb:()=>S.ptb=v,ma:()=>S.ma=v,mb:()=>S.mb=v};
  if(map[t.id]){map[t.id]();rerender();ss()}
  else if(d.sa){if(d.sa==='pet'){S.psa=v;if(S.psb<=v)S.psb=v+1}else{S.msa=v;if(S.msb<=v)S.msb=v+1}rerender();ss()}
  else if(d.sb){if(d.sb==='pet')S.psb=v;else S.msb=v;rerender();ss()}
  else if(d.pid){const raw=t.value;const p=parseY(raw);if(raw.trim()===''){delete PRICES[d.pid];syncSavedPrice(d.pid,null)}else if(p==null){toast('Preț invalid');return}else{PRICES[d.pid]=p;syncSavedPrice(d.pid,p)}save('dt_prices',PRICES);toast('Preț salvat');rerender()}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset&&e.target.dataset.pid)e.target.blur()});
/* tooltip */
const tip=$('tip');document.addEventListener('mouseover',e=>{const t=e.target.closest('[data-tt]');if(!t){tip.style.display='none';return}tip.innerHTML=t.dataset.tt;tip.style.display='block'});
document.addEventListener('mousemove',e=>{if(tip.style.display==='block'){tip.style.left=Math.min(e.clientX+14,innerWidth-270)+'px';tip.style.top=(e.clientY+16)+'px'}});

/* ============ CLASS SKILLS ============ */
const LVK=['M1','M2','M3','M4','M5','M6','M7','M8','M9','M10','G1','G2','G3','G4','G5','G6','G7','G8','G9','G10','P'];
const CLSK=[['warrior','Războinic'],['ninja','Ninja'],['sura','Sura'],['shaman','Șaman']];
const LN=o=>o[LANG]||o.ro;
function hrs(h){const D={ro:'z',en:'d',hu:'n'}[LANG]||'z',H={ro:'h',en:'h',hu:'ó'}[LANG]||'h';const d=Math.floor(h/24),r=h%24;return ((d?d+' '+D+' ':'')+(r?r+' '+H:'')).trim()||'0 '+H}
function effTable(head,rows,labels){return `<div class="tw"><table class="eff"><tr><th></th>${head.map(x=>`<th class="n">${x}</th>`).join('')}</tr>${rows.map((r,i)=>`<tr><td data-nt class="lv" style="white-space:normal">${esc(labels?labels[i]:r[0])}</td>${r.slice(1).map(x=>`<td class="n">${esc(x)}</td>`).join('')}</tr>`).join('')}</table></div>`}
function chips(attr,idx,val,from,to){let h='<span class="fails">';for(let k=from;k<=to;k++)h+=`<button class="${val===k?'on':''}" ${attr}="${idx}" data-fv="${k}">${k}</button>`;return h+`<input class="nb" type="number" min="${from}" data-${attr.slice(5)}i="${idx}" value="${val>to?val:''}" placeholder="${to+1}+"></span>`}
function rSkills(){
  const C=SKD.SK[S.kc]?S.kc:'warrior';S.kc=C;const list=SKD.SK[C];S.ki=Math.max(0,Math.min(11,S.ki|0));const sk=list[S.ki];const key=`sb_${C}_${S.ki}`;
  S.ka=Math.max(0,Math.min(19,S.ka|0));S.kb=Math.max(S.ka+1,Math.min(20,S.kb|0));
  const m={};let reads=0,hM=0,hG=0,rows='';
  for(let i=S.ka;i<S.kb;i++){
    if(i<10){const req=i+1,f=S.kcc?0:(S.kf[i]||0),n=req+f;reads+=n;hM+=n*2;addM(m,[[key,n]]);
      rows+=`<tr><td class="lv">${LVK[i]} → ${LVK[i+1]}</td><td class="n">${req}</td><td>${S.kcc?'<span class="badge">Citit Concentrat</span>':chips('data-kf',i,f,0,4)}</td><td class="n lv">${n}</td><td>${matIcons([[key,n]])}</td></tr>`}
    else{const n=Math.max(1,S.kg[i]||1);reads+=n;hG+=n*4;addM(m,[['50513',n]]);
      rows+=`<tr><td class="lv">${LVK[i]} → ${LVK[i+1]}</td><td class="n">1</td><td>${chips('data-kg',i,n,1,5)}</td><td class="n lv">${n}</td><td>${matIcons([['50513',n]])}</td></tr>`}}
  if(S.kcc)addM(m,[['71094',reads]]);if(S.kex&&reads>1)addM(m,[['71001',reads-1]]);if(S.kz>0)addM(m,[['70102',S.kz|0]]);
  const books=m[key]||0,stones=m['50513']||0;
  const html=`<div class="hero"><div class="kick">Abilitățile clasei</div><h1>Calculator skill-uri</h1><p>Alege clasa și skill-ul, apoi intervalul (M1 → P). Vezi câte cărți și Pietre ale Sufletului îți trebuie, plus timpul de așteptare dintre citiri.</p></div>
  <div class="panel" data-k="pick" data-w="4"><div class="ph">Alege skill-ul</div>
   <div class="tabs">${CLSK.map(([k,n])=>`<span class="tab ${S.kc===k?'on':''}" data-kc="${k}">${CLS[k]?`<img src="${CLS[k]}" alt="">`:''}${n}</span>`).join('')}</div>
   <div class="tabs" style="margin:10px 0 12px">${[0,1].map(g=>`<span class="tab ${(S.ki<6?0:1)===g?'on':''}" data-kgp="${g}">Grupa ${g+1}</span>`).join('')}</div>
   ${list.slice((S.ki<6?0:6),(S.ki<6?6:12)).map((x,j)=>{const i=(S.ki<6?0:6)+j;return `<div class="sk ${i===S.ki?'on':''}" data-ki="${i}">${img('sk_'+C+'_'+i)}<div><div class="t" data-nt>${esc(LN(x.n))}</div></div></div>`}).join('')}</div>
  <div class="panel" data-k="calc" data-w="8" data-title="Calculator"><div class="ph">${img('sk_'+C+'_'+S.ki)}<span data-nt>${esc(LN(sk.n))}</span></div>
   <div class="ctl" style="margin-top:0"><label>De la<select id="kA">${LVK.slice(0,20).map((l,i)=>`<option value="${i}" ${i===S.ka?'selected':''}>${l}</option>`).join('')}</select></label>
   <label>Până la<select id="kB">${LVK.map((l,i)=>i>S.ka?`<option value="${i}" ${i===S.kb?'selected':''}>${l}</option>`:'').join('')}</select></label>
   <label class="chk"><input type="checkbox" id="kCC" ${S.kcc?'checked':''}> Citit Concentrat la fiecare citire</label>
   <label class="chk"><input type="checkbox" id="kEX" ${S.kex?'checked':''}> Pergamentul Exorcizării (fără așteptare)</label>
   <label>Boabe Zen<input class="pin" style="width:80px" type="number" min="0" id="kZ" value="${S.kz||0}"></label>
   <span style="flex:1"></span><button class="btn" data-add="skill">+ Planificator</button></div>
   ${kpis(0,m,`<div class="kpi"><div class="k">Cărți / Pietre</div><div class="v">${books} / ${stones}</div><div class="h">${reads} citiri în total</div></div>`)}
   <div class="note" style="margin:-4px 0 10px">${S.kex?'Cu Pergamentul Exorcizării nu aștepți între citiri.':`Timp de așteptare (fără Pergament): <b>${hrs(hM+hG)}</b>`}</div>
   <div class="tw"><table><tr><th>Nivel</th><th class="n">Citiri reușite</th><th>Eșecuri / Pietre folosite</th><th class="n">Citiri</th><th>Consum</th></tr>${rows}</table></div>
   <p class="note"><b>Maestru (M):</b> la M1 trebuie 1 citire reușită, la M2 două … la M10 zece (din wiki). Alegi câte citiri ratate iei în calcul; cu Citit Concentrat fiecare citire contează sigur. <b>Mare maestru (G):</b> fiecare nivel cere o avansare reușită cu Piatra Sufletului; alegi câte pietre ai folosit sau estimezi. Wiki-ul nu dă șansele exacte.</p></div>
  <div class="panel" data-k="eff" data-w="7"><div class="ph">Efectele skill-ului</div>${effTable(['1','5','10','15','M1','M6','G1','G6','P'],sk.t,LANG==='ro'?null:sk.l[LANG])}<p class="note">Valori din wiki pentru nivelul 120 cu 200 la statusul principal.</p></div>
  <div class="panel" data-k="mats" data-w="5"><div class="ph">Materiale necesare</div>${matTable(m)}</div>`;
  mount('skills',html);
  CUR={skill:{t:LN(sk.n),s:`${LVK[S.ka]} → ${LVK[S.kb]}`,ic:'sk_'+C+'_'+S.ki,y:0,m}};
}

/* ============ PASSIVE SKILLS ============ */
const PLV=i=>i<20?(i===0?'0':String(i)):i<30?'M'+(i-19):i<40?'G'+(i-29):'P';
const HREC={pages:(id,n)=>[['100010',75*n]],n25:(id,n)=>[[id==='50350'?'71094':'71001',n],['100010',25*n]],cit:(id,n)=>[[id==='50350'?'71094':'71001',n],['100042',n]]};
function helpC(id,n){if(!n)return [];if((id==='50350'||id==='50351')&&S.phx&&S.phx!=='buy')return HREC[S.phx](id,n);return [[id,n]]}
const RECIPE={M:[['100006',1],['100010',35]],G:[['100007',1],['100010',50],['71001',1],['71094',1]],P:[['100008',1],['100010',75],['50513',1],['70102',5]]};
function rPas(){
  const P=SKD.PAS;S.pi=Math.max(0,Math.min(3,S.pi|0));const p=P[S.pi];
  S.pa2=Math.max(0,Math.min(39,S.pa2|0));S.pb2=Math.max(S.pa2+1,Math.min(40,S.pb2|0));
  const g={N:{r:0,f:S.pcc?0:(S.pfN|0),b:p.b[0],gr:'M',h:2,lab:'Normal'},M:{r:0,f:S.pcc?0:(S.pfM|0),b:p.b[1],gr:'G',h:2,lab:'Maestru'},G:{r:0,f:0,b:p.b[2],gr:'P',h:4,lab:'Mare maestru'}};
  for(let i=S.pa2;i<S.pb2;i++){if(i<20)g.N.r+=1;else if(i<30)g.M.r+=i-19;else g.G.r+=10+(i-29)}
  const m={};let reads=0,hrsT=0,rows='';
  ['N','M','G'].forEach(k=>{const x=g[k];if(!x.r)return;const n=x.r+x.f;reads+=n;hrsT+=n*x.h;
    const cons=S.pmode==='craft'?RECIPE[x.gr].map(([id,q])=>[id,q*n]):[[x.b,n]];addM(m,cons);
    rows+=`<tr><td class="lv">${x.lab}</td><td class="n">${x.r}</td><td>${k==='G'?'<span class="badge">Citit Concentrat (Pasiv) obligatoriu</span>':S.pcc?`<span class="badge" data-nt>${esc(N(p.cc))}</span>`:`<input class="pin" style="width:80px" type="number" min="0" id="pF${k}" value="${x.f}">`}</td><td class="n lv">${n}</td><td>${matIcons(cons)}</td></tr>`});
  const nm=(g.N.r+g.N.f)+(g.M.r+g.M.f),gN=g.G.r;const ccN=(S.pcc?nm:0)+gN,exN=S.pex&&reads>1?reads-1:0;
  const hc=[...helpC(p.cc,ccN),...helpC(p.ex,exN)];addM(m,hc);
  if(ccN||exN)rows+=`<tr><td class="lv">Ajutătoare</td><td class="n"></td><td><div class="mats">${ccN?`<div class="mi">${img(p.cc)}<span>${ccN}</span></div>`:''}${exN?`<div class="mi">${img(p.ex)}<span>${exN}</span></div>`:''}</div></td><td class="n"></td><td>${matIcons(hc)}</td></tr>`;
  const opts=(a,b,sel)=>{let h='';for(let i=a;i<=b;i++)h+=`<option value="${i}" ${i===sel?'selected':''}>${PLV(i)}</option>`;return h};
  const html=`<div class="hero"><div class="kick">Abilități pasive</div><h1>Calculator pasive</h1><p>Conducere, Războinic curajos, Războinicul zeului dragon și Campionul temnițelor: câte cărți și obiecte ajutătoare îți trebuie de la un nivel la altul.</p></div>
  <div class="panel" data-k="pick" data-w="4"><div class="ph">Alege abilitatea</div>
   ${P.map((x,i)=>`<div class="sk ${i===S.pi?'on':''}" data-pi="${i}">${img(x.ic)}<div><div class="t" data-nt>${esc(LN(x.n))}</div><div class="s" data-nt>${esc(N(x.b[0]))}</div></div></div>`).join('')}
   <p class="note">Cărțile se fac în Magazinul de abilități (clic dreapta pe Pagina Cărţii Abilităţii) din Carte de Abilitate Pasivă (M/G/P) + pagini.</p></div>
  <div class="panel" data-k="calc" data-w="8" data-title="Calculator"><div class="ph">${img(p.ic)}<span data-nt>${esc(LN(p.n))}</span></div>
   <div class="ctl" style="margin-top:0"><label>De la<select id="pA">${opts(0,39,S.pa2)}</select></label><label>Până la<select id="pB">${opts(S.pa2+1,40,S.pb2)}</select></label>
   <label>Cărți<span class="seg2"><button class="${S.pmode!=='craft'?'on':''}" data-pmode="buy">Le cumpăr</button><button class="${S.pmode==='craft'?'on':''}" data-pmode="craft">Le fac</button></span></label>
   ${p.cc==='50350'?`<label>Ajutătoare (Pasiv)<select id="pHX">${[['buy','Le cumpăr'],['pages','75 pagini'],['n25','Normal + 25 pagini'],['cit','Normal + Citrin']].map(([k,l])=>`<option value="${k}" ${(S.phx||'buy')===k?'selected':''}>${l}</option>`).join('')}</select></label>`:''}
   <label class="chk"><input type="checkbox" id="pCC" ${S.pcc?'checked':''}> Citit Concentrat la fiecare citire</label>
   <label class="chk"><input type="checkbox" id="pEX" ${S.pex?'checked':''}> Pergament (fără așteptare)</label>
   <span style="flex:1"></span><button class="btn" data-add="pas">+ Planificator</button></div>
   ${kpis(0,m,`<div class="kpi"><div class="k">Citiri</div><div class="v">${reads}</div><div class="h">${S.pex?'fără așteptare':'așteptare: '+hrs(hrsT)}</div></div>`)}
   <div class="tw"><table><tr><th>Grad</th><th class="n">Citiri reușite</th><th>Eșecuri</th><th class="n">Citiri</th><th>Consum</th></tr>${rows}</table></div>
   <p class="note"><b>Din wiki:</b> la gradul normal o citire reușită = un nivel; de la Maestru, citirile necesare cresc cu unu pe nivel (M1 = 1 … M10 = 10). Am continuat la fel și la G (G1 = 11 … G10 = 20), iar de la G în sus fiecare citire cere Citit Concentrat (Pasiv). Așteptare: 2 ore, la Mare maestru 4 ore. <b>Ajutătoare:</b> Conducere folosește Citit Concentrat / Pergamentul Exorcizării normale; celelalte trei folosesc variantele (Pasiv), care se fac din 75 de pagini, din varianta normală + 25 de pagini sau din varianta normală + Piatră Prețioasă de Citrin.</p></div>
  <div class="panel" data-k="eff" data-w="7"><div class="ph">Bonusuri</div>${p.t.map(t=>(t.cap?`<div class="lv" style="margin:6px 0" data-nt>${esc(LN(t.cap))}</div>`:'')+effTable(t.h,t.r,LANG==='ro'?null:t.l[LANG])).join('')}</div>
  <div class="panel" data-k="mats" data-w="5"><div class="ph">Materiale necesare</div>${matTable(m)}</div>`;
  mount('passive',html);
  CUR={pas:{t:LN(p.n),s:`${PLV(S.pa2)} → ${PLV(S.pb2)}`,ic:p.ic,y:0,m}};
}
document.addEventListener('click',e=>{const t=e.target.closest('[data-kc],[data-kgp],[data-ki],[data-kf],[data-kg],[data-pi],[data-pmode]');if(!t)return;const d=t.dataset;
  if(d.kc){S.kc=d.kc;S.ki=S.ki<6?0:6}else if(d.kgp!=null){S.ki=+d.kgp*6}else if(d.ki!=null){S.ki=+d.ki}
  else if(d.kf!=null){S.kf[d.kf]=+d.fv}else if(d.kg!=null){S.kg[d.kg]=+d.fv}
  else if(d.pi!=null){S.pi=+d.pi}else if(d.pmode){S.pmode=d.pmode}
  rerender();ss()});
document.addEventListener('change',e=>{const t=e.target,v=+t.value;const M={kA:()=>{S.ka=v;if(S.kb<=v)S.kb=v+1},kB:()=>S.kb=v,kCC:()=>S.kcc=t.checked,kEX:()=>S.kex=t.checked,kZ:()=>S.kz=Math.max(0,v|0),
  pA:()=>{S.pa2=v;if(S.pb2<=v)S.pb2=v+1},pB:()=>S.pb2=v,pCC:()=>S.pcc=t.checked,pEX:()=>S.pex=t.checked,pFN:()=>S.pfN=Math.max(0,v|0),pHX:()=>S.phx=t.value,pFM:()=>S.pfM=Math.max(0,v|0)};
  if(M[t.id]){M[t.id]();rerender();ss()}
  else if(t.dataset.kfi!=null&&t.value!==''){S.kf[t.dataset.kfi]=Math.max(0,v|0);rerender();ss()}
  else if(t.dataset.kgi!=null&&t.value!==''){S.kg[t.dataset.kgi]=Math.max(1,v|0);rerender();ss()}});


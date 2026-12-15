/* ===================== АВТОПИЛОТ К ЭКЗАМЕНАМ ===================== */
/* Интервальное повторение (Лейтнер), «тренировка дня», отсчёт до экзаменов, карта Кипра, путь к A2, пробный экзамен недели. */
const PILOT_START = "2026-12-15";
const SR_DAYS = [0,1,3,7,14,30];
const EXAMS = [
 {id:"cy", t:"Кипр", full:"Экзамен «Знание Кипра»", ico:"🏛️", def:"2027-03-06", mock:"cyexam", reg:["2027-01-11","2027-01-18"], fee:"20 €"},
 {id:"gr", t:"Греческий A2", full:"Экзамен по греческому A2", ico:"🇬🇷", def:"2027-05-11", mock:"exam", reg:["2027-02-01","2027-03-14"], fee:"90 €"}
];
function examDate(e){ const v=lsGet("greek-xdate-"+e.id,e.def); return /^\d{4}-\d{2}-\d{2}$/.test(v)?v:e.def; }
function daysTo(id){ const e=EXAMS.find(x=>x.id===id); return Math.round((new Date(examDate(e)+"T09:00:00")-new Date(dayKey(Date.now())+"T09:00:00"))/864e5); }
function srState(A=attempts){
  const m=new Map();
  A.slice().sort((a,b)=>a.at-b.at).forEach(a=>{
    (a.right||[]).forEach(id=>{ const s=m.get(id)||{box:0,last:0,n:0}; s.box=Math.min(5,s.box+1); s.last=a.at; s.n++; m.set(id,s); });
    (a.wrong||[]).forEach(id=>{ const s=m.get(id)||{box:0,last:0,n:0}; s.box=0; s.last=a.at; s.n++; m.set(id,s); });
  });
  return m;
}
const srDueAt = s => s.last + (s.box ? SR_DAYS[s.box]*864e5 - 4*3600e3 : 10*60e3);
function poolTopics(pool){
  if(pool==="cy") return CY_TOPICS.filter(t=>t.q.length);
  const rank=t=>t.st==="done"?0:t.st==="now"?0:TRAINER_TIDS.includes(t.id)?1:2;
  return TOPICS.filter(t=>(t.lvl==="A1"||t.lvl==="A2")&&t.q.length&&!t.ai).sort((a,b)=>rank(a)-rank(b)||(mastery(a.id)??-1)-(mastery(b.id)??-1));
}
function cyShare(){ const d=daysTo("cy"); return d<0?0:d<=21?.75:.5; }
function pilotItems(n){
  const sr=srState(), now=Date.now(), quiet=typeof quietOn==="function"&&quietOn();
  const want={cy:Math.round(n*cyShare())}; want.gr=n-want.cy;
  const out=[];
  for(const pool of ["cy","gr"]){
    if(!want[pool]) continue;
    const T=poolTopics(pool), ok=id=>!(quiet&&getQ(id).q.startsWith("say:"));
    const ids=T.flatMap(t=>t.q.map((_,i)=>qid(t.id,i))).filter(ok);
    const due=shuffle(ids.filter(id=>sr.has(id)&&srDueAt(sr.get(id))<=now)).sort((a,b)=>sr.get(a).box-sr.get(b).box);
    const nRev=Math.min(due.length, Math.max(1,Math.ceil(want[pool]*.6)));
    const take=due.slice(0,nRev);
    // новые — по порядку внутри темы, темы по кругу (сначала пройденные с учителем)
    const queues=T.map(t=>t.q.map((_,i)=>qid(t.id,i)).filter(id=>!sr.has(id)&&ok(id))).filter(q=>q.length);
    const top=pool==="gr"?queues.slice(0,6):queues; let k=hashStr(dayKey(now)+pool)%Math.max(1,top.length);
    while(take.length<want[pool]&&top.some(q=>q.length)){ const q=top[k%top.length]; if(q.length) take.push(q.shift()); k++; }
    for(const id of due.slice(nRev)){ if(take.length>=want[pool]) break; take.push(id); }
    if(take.length<want[pool]) shuffle(ids.filter(id=>!take.includes(id))).slice(0,want[pool]-take.length).forEach(id=>take.push(id));
    out.push(...take);
  }
  return shuffle(out).map(getQ).filter(Boolean);
}
const itemScore = s => s?[.25,.55,.8,.92,1,1][s.box]:0;
function readiness(pool, sr=srState()){
  const T=poolTopics(pool);
  if(pool==="cy"){ const ids=T.flatMap(t=>t.q.map((_,i)=>qid(t.id,i))); return Math.round(100*ids.reduce((x,id)=>x+itemScore(sr.get(id)),0)/ids.length); }
  let w=0,sc=0; T.filter(t=>!TRAINER_TIDS.includes(t.id)).forEach(t=>{ const c=t.q.reduce((x,_,i)=>x+itemScore(sr.get(qid(t.id,i))),0)/t.q.length; sc+=c*(t.w||1); w+=(t.w||1); });
  return Math.round(.5*100*sc/Math.max(1,w) + .5*levelCalc().a2);
}
function paceInfo(pool, r){
  const left=daysTo(pool), total=Math.max(1,Math.round((new Date(examDate(EXAMS.find(e=>e.id===pool))+"T09:00:00")-new Date(PILOT_START+"T09:00:00"))/864e5));
  const expect=Math.round(80*Math.min(1,Math.max(0,1-left/total)));
  return {left,expect,behind:r+5<expect};
}
function pillsToday(){ const b=EXAMS.filter(e=>daysTo(e.id)>=0).some(e=>paceInfo(e.id,readiness(e.id)).behind); return b?2:1; }
function pillsDone(){ const today=dayKey(Date.now()); return attempts.filter(a=>a.drill==="micro"&&dayKey(a.at)===today).map(a=>a.s).filter((v,i,arr)=>arr.indexOf(v)===i).length; }
function plQ(n){ const a=n%10,b=n%100; return a===1&&b!==11?"вопрос":a>=2&&a<=4&&(b<12||b>14)?"вопроса":"вопросов"; }

/* --- Панель автопилота (верх «Кампании») --- */
function regHTML(e){
  if(!e.reg||examDate(e)!==e.def) return "";
  const today=dayKey(Date.now()), [a,b]=e.reg, f=d=>new Date(d+"T12:00:00").toLocaleDateString("ru-RU",{day:"numeric",month:"short"});
  if(today>b) return "";
  const dd=Math.round((new Date(a+"T12:00:00")-new Date(today+"T12:00:00"))/864e5), left=Math.round((new Date(b+"T12:00:00")-new Date(today+"T12:00:00"))/864e5);
  return today>=a?`<div class="xreg on">📝 Запись открыта! До ${f(b)} (${left===0?"последний день":"осталось "+left+" "+plDays(left)}) · ${e.fee}</div>`
    :`<div class="xreg">📝 Запись: ${f(a)} – ${f(b)} · через ${dd} ${plDays(dd)} · ${e.fee}</div>`;
}
function pilotHTML(){
  const sr=srState();
  const cards=EXAMS.map(e=>{
    const d=daysTo(e.id), r=readiness(e.id,sr), p=paceInfo(e.id,r), past=d<0;
    return `<div class="xcd ${past?"past":""}">
      <div class="xh"><span class="xi">${e.ico}</span><span><b>${e.t}</b><button class="linkbtn xdate" data-xdate="${e.id}">${new Date(examDate(e)+"T12:00:00").toLocaleDateString("ru-RU",{day:"numeric",month:"long"})} ✎</button></span><span class="xd num">${past?"✓":d}<i>${past?"сдан?":plDays(d)}</i></span></div>
      <div class="xr"><div class="xbar"><i style="width:${r}%;background:${r>=70?"var(--teal)":r>=p.expect?"var(--gold)":"var(--ember)"}"></i><s style="left:${p.expect}%" title="Где нужно быть сегодня"></s></div><b class="num">${r}%</b></div>
      ${regHTML(e)}
      <div class="xs note">${past?"Дата прошла — поменяй, если экзамен перенесли":r>=70?"Готов! Поддерживай ежедневными тренировками":p.behind?`⚠️ Отстаёшь: сегодня надо быть на ${p.expect}%`:`📈 В графике (план на сегодня — ${p.expect}%)`}</div>
    </div>`;}).join("");
  const need=pillsToday(), done=pillsDone();
  return `<div class="pilot">
    <div class="xcds">${cards}</div>
    ${nextHTML()}
    <p class="note pnorm">${done>=need?`✅ Норма на сегодня выполнена (тренировок: ${done} из ${need}). Всё остальное — бонус.`:`Норма на сегодня: <b>${need} ${need===1?"тренировка":"тренировки"}</b> по 5 вопросов (сделано ${done}). Приложение само решает, что повторить и что выучить.`}</p>
  </div>`;
}

/* --- Карта «Захвати Кипр» --- */
const CY_OUTLINE=[[32.27, 35.1], [32.33, 35.05], [32.42, 35.035], [32.49, 35.08], [32.56, 35.16], [32.66, 35.185], [32.78, 35.19], [32.88, 35.185], [32.94, 35.25], [32.91, 35.33], [32.93, 35.4], [33.05, 35.36], [33.2, 35.345], [33.33, 35.34], [33.52, 35.35], [33.72, 35.38], [33.92, 35.42], [34.1, 35.48], [34.28, 35.555], [34.45, 35.63], [34.59, 35.695], [34.5, 35.61], [34.33, 35.52], [34.15, 35.43], [34.0, 35.36], [33.95, 35.28], [33.93, 35.19], [33.97, 35.08], [34.06, 34.99], [33.99, 34.975], [33.87, 34.96], [33.74, 34.94], [33.64, 34.91], [33.62, 34.83], [33.5, 34.79], [33.35, 34.73], [33.2, 34.69], [33.06, 34.67], [33.0, 34.63], [32.96, 34.575], [32.9, 34.6], [32.84, 34.655], [32.74, 34.65], [32.62, 34.665], [32.5, 34.705], [32.42, 34.75], [32.37, 34.83], [32.31, 34.92], [32.28, 35.01]];
const CY_REG=[["cystate","Λευκωσία","Государство",33.36,35.17],["cyhist","Σαλαμίνα","История",33.90,35.18],["cygeo","Τρόοδος","География",32.88,34.94],["cyfest","Λάρνακα","Праздники",33.63,34.92],["cyculture","Πάφος","Культура",32.42,34.77]];
const mapXY=(lon,lat)=>[((lon-32.2)*165).toFixed(1),((35.75-lat)*200).toFixed(1)];
function regionState(tid,sr){ const t=topicById(tid), c=t.q.reduce((x,_,i)=>x+itemScore(sr.get(qid(tid,i))),0)/t.q.length; return {c:Math.round(100*c),won:c>=.8}; }
function cyMapHTML(){
  const sr=srState(), st=CY_REG.map(r=>({r,...regionState(r[0],sr)})), won=st.filter(x=>x.won).length;
  const P=CY_OUTLINE.map(p=>mapXY(...p).map(Number)), n=P.length, f=v=>v.toFixed(1);
  let path=`M${f(P[0][0])},${f(P[0][1])}`;
  for(let i=0;i<n;i++){ const p0=P[(i-1+n)%n],p1=P[i],p2=P[(i+1)%n],p3=P[(i+2)%n];
    path+=`C${f(p1[0]+(p2[0]-p0[0])/6)},${f(p1[1]+(p2[1]-p0[1])/6)} ${f(p2[0]-(p3[0]-p1[0])/6)},${f(p2[1]-(p3[1]-p1[1])/6)} ${f(p2[0])},${f(p2[1])}`; }
  path+="Z";
  return `<div class="cymap">
    <div class="panel-title"><h3>Захвати Кипр</h3><div class="orn"></div></div>
    <p class="note" style="margin:0;text-align:center">Регион твой, когда знаешь 80% его вопросов. Захвачено: <b>${won} из ${CY_REG.length}</b></p>
    <svg viewBox="0 0 400 262" role="img" aria-label="Карта Кипра">
      <defs><linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#BFD3DA"/><stop offset="1" stop-color="#9FBCC6"/></linearGradient></defs>
      <rect width="400" height="262" fill="url(#sea)" rx="4"/>
      <path d="${path}" fill="#8C7559" opacity=".25" transform="translate(2 3)"/><path d="${path}" fill="#EDE2CB" stroke="#8C7559" stroke-width="1.4" stroke-linejoin="round"/>
      ${st.map(({r,c,won})=>{ const [x,y]=mapXY(r[3],r[4]); const col=won?"#22394A":c>0?"#C1602B":"#9D8A71";
        return `<g class="reg" data-reg="${r[0]}" tabindex="0" role="button" aria-label="${r[2]}: ${c}%"><circle cx="${x}" cy="${y}" r="17" fill="${col}" opacity=".18"/><circle cx="${x}" cy="${y}" r="11" fill="#fff" stroke="${col}" stroke-width="2.5"/>
          <circle cx="${x}" cy="${y}" r="11" fill="none" stroke="${col}" stroke-width="2.5" stroke-dasharray="${(69.1*c/100).toFixed(1)} 69.1" transform="rotate(-90 ${x} ${y})" opacity=".9"/>
          <text x="${x}" y="${+y+4}" text-anchor="middle" font-size="11">${won?"🚩":c>0?"⚔️":"·"}</text>
          <text x="${x}" y="${+y+29}" text-anchor="middle" class="rl">${r[1]}</text><text x="${x}" y="${+y+40}" text-anchor="middle" class="rp">${r[2]} · ${c}%</text></g>`; }).join("")}
    </svg>
    <p class="note" style="margin:0;text-align:center">Нажми на регион, чтобы штурмовать его вопросы</p>
  </div>`;
}

/* --- Путь к A2 --- */
function odysseyHTML(){
  const lv=levelCalc(), pos=Math.min(100,Math.round(100*lv.a2/75));
  const ports=["A1.1","A1.2","A1+","A2.1","A2"];
  return `<div class="odys">
    <div class="panel-title"><h3>Путь к A2</h3><div class="orn"></div></div>
    <div class="otrack"><div class="oline"><i style="width:${pos}%"></i></div>
      ${ports.map((p,i)=>`<span class="op ${i<=lv.idx?"on":""}" style="left:${i*25}%"><b>${p}</b></span>`).join("")}
      <span class="ship" style="left:${pos}%">⛵</span></div>
    <p class="note" style="margin:0;text-align:center">Сейчас ты в порту <b>${lv.band}</b>. До A2 — ${Math.max(0,75-lv.a2)} пунктов мастерства. Каждая тренировка двигает кораблик.</p>
  </div>`;
}

/* --- Пробный экзамен недели --- */
function weekStartTs(off=0){ const d=new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate()-((d.getDay()+6)%7)-7*off); return +d; }
function bossKind(){ return daysTo("cy")>=0?"cyexam":"exam"; }
function bossBest(kind){ const a=weekStartTs(); return Math.max(0,...sessions().filter(s=>s.mode===kind&&s.at>=a&&s.total>=10).map(s=>Math.round(100*s.correct/s.total))); }
function bossWins(S){ const w=new Set(); S.filter(s=>(s.mode==="exam"||s.mode==="cyexam")&&s.total>=10&&s.correct/s.total>=.7).forEach(s=>{ const d=new Date(s.at); d.setHours(0,0,0,0); d.setDate(d.getDate()-((d.getDay()+6)%7)); w.add(s.mode+dayKey(+d)); }); return w.size; }
function bossHTML(){
  const kind=bossKind(), best=bossBest(kind), dead=best>=70, prog=Math.min(100,Math.round(100*best/70));
  const name=kind==="cyexam"?"по Кипру":"по греческому A2";
  const daysLeft=7-((new Date().getDay()+6)%7);
  return `<div class="boss ${dead?"dead":""}">
    <div class="bh"><span class="bi">${dead?"🏆":"📝"}</span><span><b>Пробный экзамен недели</b><i>${dead?`Сдан на ${best}% — следующий в понедельник`:`Экзамен ${name} · зачёт от 70% · осталось ${daysLeft} ${plDays(daysLeft)}`}</i></span></div>
    <div class="hp"><i style="width:${prog}%"></i><span class="num">${best?`Лучший результат: ${best}% из нужных 70%`:"На этой неделе ещё не сдавал"}</span></div>
    <div class="bf"><span class="note">Награда за зачёт: +150 XP</span>
      ${dead?"":`<button class="btn em" data-boss="${kind}">Сдать пробный экзамен</button>`}</div>
  </div>`;
}
function pilotExtraHTML(){ return `<div class="pgrid">${cyMapHTML()}<div class="pcol">${bossHTML()}${odysseyHTML()}</div></div>`; }

document.addEventListener("click",e=>{
  const r=e.target.closest("[data-reg]"); if(r) return startQuiz("topic",r.dataset.reg);
  const b=e.target.closest("[data-boss]"); if(b) return startQuiz(b.dataset.boss);
  const x=e.target.closest("[data-xdate]"); if(x){
    const ex=EXAMS.find(z=>z.id===x.dataset.xdate), cur=examDate(ex);
    const inp=document.createElement("input"); inp.type="date"; inp.value=cur; inp.className="xdin";
    x.replaceWith(inp); try{ inp.showPicker&&inp.showPicker(); }catch(err){} inp.focus();
    inp.addEventListener("change",()=>{ if(/^\d{4}-\d{2}-\d{2}$/.test(inp.value)){ lsSet("greek-xdate-"+ex.id,inp.value); renderAll(); } });
    inp.addEventListener("blur",()=>setTimeout(()=>{ if(document.body.contains(inp)) renderAll(); },300));
  }
});
document.addEventListener("keydown",e=>{ if((e.key==="Enter"||e.key===" ")&&e.target.closest&&e.target.closest("[data-reg]")){ e.preventDefault(); startQuiz("topic",e.target.closest("[data-reg]").dataset.reg); } });

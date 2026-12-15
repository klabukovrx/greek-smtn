/* ===================== ТРЕНАЖЁРЫ: ИНТЕРФЕЙС ===================== */
const TRAINER_TIDS = ["nouns","vforms","nforms"];
const TYPES_OF = () => ({nouns:NTYPE, vforms:VTYPE, nforms:CTYPE});
function typeIdx(tid,types){ return TYPES_OF()[tid].map((t,i)=>types.includes(t)?i:-1).filter(i=>i>=0); }
function drillPick(tid,types,n){
  const idx=typeIdx(tid,types), mist=new Set(mistakeIds());
  const wrong=shuffle(idx.filter(i=>mist.has(qid(tid,i)))).slice(0,Math.floor(n/3));
  const rest=shuffle(idx.filter(i=>!wrong.includes(i))).slice(0,n-wrong.length);
  return shuffle([...wrong,...rest]).map(i=>getQ(qid(tid,i))).filter(Boolean);
}
const DRILLS = {
 "n-pic":{t:"Картинка → слово",g:"🖼️",d:"Видишь картинку — выбираешь греческое слово",tid:"nouns",ty:["pic"]},
 "n-ear":{t:"Слово на слух",g:"🔊",d:"Слушаешь слово — выбираешь картинку",tid:"nouns",ty:["ear"]},
 "n-mean":{t:"Что значит слово",g:"Λ",d:"Греческое слово → перевод",tid:"nouns",ty:["mean"]},
 "n-art":{t:"Артикль: ο, η, το",g:"ο·η·το",d:"Запоминаем род вместе со словом",tid:"nouns",ty:["art"]},
 "n-mix":{t:"Микс",g:"✦",d:"Все техники вперемешку",tid:"nouns",ty:["pic","ear","mean","art"]},
 "v-id":{t:"Узнай форму",g:"?",d:"έγραψα → прошедшее · я",tid:"vforms",ty:["id"]},
 "v-lem":{t:"Найди глагол",g:"←",d:"είδαμε → βλέπω",tid:"vforms",ty:["lem"]},
 "v-build":{t:"Поставь в форму",g:"→",d:"βλέπω → прошедшее, εμείς",tid:"vforms",ty:["build"]},
 "v-ctx":{t:"Время по подсказке",g:"⏱",d:"Χθες / Κάθε μέρα / Αύριο ___",tid:"vforms",ty:["ctx"]},
 "v-odd":{t:"Найди лишнее",g:"≠",d:"Какая форма не из этого времени или лица",tid:"vforms",ty:["odd"]},
 "blitz":{t:"Молния · 60 секунд",g:"⚡",d:"Сколько форм узнаешь за минуту?"},
 "c-id":{t:"Узнай падеж",g:"Π",d:"του φίλου → родительный · ед. ч.",tid:"nforms",ty:["id"]},
 "c-build":{t:"Поставь в падеж",g:"___",d:"Περιμένω ___ (ο φίλος)",tid:"nforms",ty:["build"]},
 "c-gen":{t:"Какой род",g:"♂♀",d:"των πόλεων → женский",tid:"nforms",ty:["gen"]}
};
function drillItems(key){
  if(key==="micro") return {title:"Тренировка дня",items:pilotItems(5)};
  if(key==="warm"){
    const w=[...shuffle(mistakeIds()).slice(0,2).map(getQ)];
    shuffle(QUEST_TOPICS).slice(0,2).forEach(id=>{ const t=topicById(id); if(t&&t.q.length) w.push(getQ(pick(id,1)[0])); });
    w.push(...drillPick("nouns",["pic","ear"],2),...drillPick("vforms",["id","ctx","lem"],2),...drillPick("nforms",["id","build"],1));
    const weak=TOPICS.filter(t=>t.q.length&&t.st!=="next"&&!TRAINER_TIDS.includes(t.id)&&t.lvl!=="CY").sort((a,b)=>(mastery(a.id)??-1)-(mastery(b.id)??-1))[0];
    if(weak) pick(weak.id,2).forEach(id=>w.push(getQ(id)));
    const seen=new Set(); return {title:"Разминка · 3 минуты",items:shuffle(w.filter(it=>it&&!seen.has(it.id)&&seen.add(it.id))).slice(0,10)};
  }
  const d=DRILLS[key]; return {title:d.t,items:drillPick(d.tid,d.ty,10)};
}
function blitzItems(){ return shuffle([...drillPick("vforms",["id","lem","build"],50),...drillPick("nforms",["id"],15)]).map(it=>({...it,opts:it.opts.slice(0,3)})); }
function blitzBest(){ return Math.max(0,...sessions().filter(s=>s.mode==="blitz").map(s=>s.correct)); }
function drillStat(key){
  if(key==="blitz"){ const b=blitzBest(); return b?"рекорд "+b:"—"; }
  const L=attempts.filter(a=>a.drill===key).sort((a,b)=>b.at-a.at).slice(0,3);
  const c=L.reduce((s,a)=>s+a.correct,0), t=L.reduce((s,a)=>s+a.total,0);
  return t?Math.round(100*c/t)+"%":"—";
}
/* --- Молния --- */
function blitzStart(){ Q.end=Date.now()+60000; clearInterval(Q.tick); Q.tick=setInterval(blitzTick,200); }
function blitzTick(){
  if(!Q||Q.kind!=="blitz"||Q.done){ if(Q) clearInterval(Q.tick); return; }
  const left=Math.max(0,Math.ceil((Q.end-Date.now())/1000)), el=document.getElementById("btimer");
  if(el){ el.textContent=left+" с"; el.classList.toggle("low",left<=10); }
  if(left<=0) blitzFinish();
}
function blitzNext(){ if(!Q||Q.kind!=="blitz"||Q.done) return; if(Q.i+1<Q.items.length){ Q.i++; drawQ(); } else blitzFinish(); }
function blitzFinish(){
  if(!Q||Q.done) return; clearInterval(Q.tick);
  const n=Q.answers[Q.i]!==undefined?Q.i+1:Q.i;
  if(!n){ closeQuiz(); return; }
  Q.items=Q.items.slice(0,n); Q.answers=Q.answers.slice(0,n); finishQuiz();
}

/* --- Хабы тренажёров --- */
const HUBS = {
 words:{t:"Слова в картинках",sub:()=>`${NOUNS.length} существительных из быта. Учи слово сразу с артиклем — так запоминается род.`,groups:[["Техники",["n-pic","n-ear","n-mean","n-art","n-mix"]]]},
 verbs:{t:"Глаголы и падежи",sub:()=>"Цель — узнавать форму за секунду: какое время, какое лицо, от какого глагола; какой падеж и род у существительного.",groups:[["Глаголы",["v-id","v-lem","v-build","v-ctx","v-odd","blitz"]],["Существительные",["c-id","c-build","c-gen"]]]}
};
const RULES_HTML = `<div class="rules">
 <div><b>Прошедшее</b> — окончания <i>-α, -ες, -ε, -αμε, -ατε, -αν</i>: έγραψα, είδαμε.</div>
 <div><b>Будущее</b> — всегда <i>θα</i> + форма: θα γράψω, θα δούμε.</div>
 <div><b>Настоящее</b> — <i>-ω, -εις, -ει, -ουμε, -ετε, -ουν</i> или <i>-άω, -άς, -άει…</i></div>
 <div><b>Основа прошедшего / будущего</b>: -ζω → -σα (αγοράζω → αγόρασα), -φω/-βω/-πω → -ψα (γράφω → έγραψα), -γω/-κω/-χω → -ξα (ανοίγω → άνοιξα), -άω → -ησα (μιλάω → μίλησα).</div>
 <div><b>Приращение έ-</b> — только под ударением: έγραψα, но γράψαμε.</div>
 <div><b>Падеж по артиклю</b>: ο / του / τον · η / της / τη(ν) · το / του / το; мн.: οι / των / τους · οι / των / τις · τα / των / τα.</div></div>`;
function verbTable(vb){
  return `<details class="vt"><summary><b lang="el">${vb.v}</b> — ${esc(vb.ru)}</summary><table><thead><tr><th></th><th>настоящее</th><th>прошедшее</th><th>будущее</th></tr></thead><tbody>${PERS_GR.map((pg,p)=>`<tr><th>${pg}</th><td>${vb.pres[p]}</td><td>${vb.past[p]}</td><td>θα ${vb.fut[p]}</td></tr>`).join("")}</tbody></table></details>`;
}
function nounTable(n){
  const c=nCells(n);
  return `<details class="vt"><summary><b lang="el">${c[0]}</b> — ${esc(n[7])} · ${GEN_RU[n[6]]} род</summary><table><thead><tr><th></th><th>ед. ч.</th><th>мн. ч.</th></tr></thead><tbody>${["им.","род.","вин."].map((l,k)=>`<tr><th>${l}</th><td>${c[k]}</td><td>${c[k+3]}</td></tr>`).join("")}</tbody></table></details>`;
}
function openHub(k){ Q={kind:"hub",hub:k}; openOverlay(); drawHub(); }
function drawHub(){
  const H=HUBS[Q.hub];
  const m=Q.hub==="words"?[["Слова",mastery("nouns")]]:[["Глаголы",mastery("vforms")],["Падежи",mastery("nforms")]];
  document.getElementById("quizIn").innerHTML=`
    <div class="qtop"><div><div class="eyebrow">Тренажёр</div><div class="t">${H.t}</div></div>
      <div class="meta">${m.map(([l,v])=>`<span>${l}: <b class="num" style="color:${pctColor(v)}">${v===null?"—":v+"%"}</b></span>`).join("")}</div></div>
    <p class="note" style="margin:0">${H.sub()} Вопросы, где ты ошибался, возвращаются чаще.</p>
    ${H.groups.map(([name,keys])=>`<div><div class="panel-title"><h3>${name}</h3><div class="orn"></div></div>
      <div class="drills">${keys.map(k=>{const d=DRILLS[k]; return `<button class="drill" data-p="drill" data-d="${k}"><span class="g">${d.g}</span><span class="dt"><b>${d.t}</b><span>${esc(d.d)}</span></span><em class="num">${drillStat(k)}</em></button>`;}).join("")}</div></div>`).join("")}
    ${Q.hub==="verbs"?`<div><div class="panel-title"><h3>Шпаргалка</h3><div class="orn"></div></div>${RULES_HTML}
      <details class="more"><summary>Таблицы ${VERBS.length} глаголов</summary><div class="vts">${VERBS.map(verbTable).join("")}</div></details>
      <details class="more"><summary>Таблицы склонения существительных</summary><div class="vts">${NDECL.map(nounTable).join("")}</div></details></div>`
    :`<div><div class="panel-title"><h3>Словарик</h3><div class="orn"></div></div>
      <details class="more"><summary>Все ${NOUNS.length} слов — нажми на слово, чтобы услышать</summary><div class="dict">${NOUNS.map(n=>`<button class="dw" data-p="say" data-t="${esc(n[1])}"><span>${n[0]}</span><b lang="el">${esc(n[1])}</b><i>${esc(n[2])}</i></button>`).join("")}</div></details></div>`}
    <div class="qfoot"><button class="btn pa" data-q="close"><kbd>Esc</kbd> Выйти</button><button class="btn em" data-p="drill" data-d="${Q.hub==="words"?"n-mix":"blitz"}">${Q.hub==="words"?"Быстрый старт":"⚡ Молния"}</button></div>`;
}

/* --- Переписки --- */
function chatBest(i){ const L=attempts.filter(a=>a.topic==="chat"&&a.sc===i); return L.length?Math.max(...L.map(a=>Math.round(100*a.correct/a.total))):null; }
function startChat(i){ Q={kind:"chat",phase:"pick",start:Date.now()}; openOverlay(); if(i!==undefined) beginChat(i); else drawChat(); }
function beginChat(i){
  const sc=CHATS[i];
  Q={kind:"chat",phase:"run",ci:i,sc,step:0,msgs:[{who:"p",el:sc.steps[0].p,ru:sc.steps[0].r}],first:0,miss:new Set(),bad:new Set(),log:[],fb:null,typing:false,start:Date.now(),order:shuffle(sc.steps[0].o.map((_,k)=>k))};
  drawChat();
}
function chatPick(k){
  if(!Q||Q.phase!=="run"||Q.typing) return;
  const st=Q.sc.steps[Q.step];
  if(k!==0){
    if(!Q.miss.has(Q.step)) Q.log.push({p:st.p,you:st.o[k][0],ok:st.o[0][0],why:st.o[k][1]});
    Q.miss.add(Q.step); Q.bad.add(k); Q.fb=st.o[k][1]; haptic(false); return drawChat();
  }
  if(!Q.miss.has(Q.step)) Q.first++;
  haptic(true); Q.msgs.push({who:"me",el:st.o[0][0]}); Q.fb=null; Q.bad=new Set(); Q.step++;
  const last=Q.step>=Q.sc.steps.length;
  Q.typing=true; drawChat();
  setTimeout(()=>{
    if(!Q||Q.kind!=="chat") return;
    Q.typing=false;
    if(last){ Q.msgs.push({who:"p",el:Q.sc.bye[0],ru:Q.sc.bye[1]}); return endChat(); }
    const nx=Q.sc.steps[Q.step]; Q.msgs.push({who:"p",el:nx.p,ru:nx.r}); Q.order=shuffle(nx.o.map((_,j)=>j)); drawChat();
  },650);
}
async function endChat(){
  Q.phase="end"; const N=Q.sc.steps.length, now=Date.now();
  const res=await commit([{topic:"chat",correct:Q.first,total:N,wrong:[],right:[],at:now,s:now,dur:now-Q.start,mode:"chat",sc:Q.ci}]);
  Q.res=res; Q.done=true; drawChat();
  if(Store.mode!=="db") renderAll();
}
function chatAI(){
  if(!AI.ready) return;
  const sc=Q.sc; startSpeak(); Q.sc={t:sc.t,d:sc.d,role:sc.role}; Q.phase="chat"; Q.msgs=[]; aiTurn();
}
function drawChat(){
  const W=document.getElementById("quizIn");
  if(Q.phase==="pick"){
    W.innerHTML=`<div class="qtop"><div><div class="eyebrow">Тренажёр</div><div class="t">Переписки</div></div></div>
      <p class="note" style="margin:0">Собеседник пишет тебе по-гречески — выбирай ответ. Ошибёшься — увидишь объяснение и попробуешь снова. Нажми 🔊 — услышишь фразу, RU — перевод.</p>
      <div class="scen">${CHATS.map((s,i)=>{const b=chatBest(i); return `<button class="sc-card" data-p="c-sc" data-i="${i}"><b>${s.ico} ${esc(s.t)}</b><span>${esc(s.d)}</span><span class="scb">${b===null?"ещё не пройдено":"лучший результат: "+b+"%"}</span></button>`;}).join("")}</div>
      <div class="qfoot"><button class="btn pa" data-q="close"><kbd>Esc</kbd> Выйти</button><span></span></div>`;
    return;
  }
  const N=Q.sc.steps.length, st=Q.sc.steps[Q.step];
  W.innerHTML=`<div class="qtop"><div><div class="eyebrow">Переписка · ${esc(Q.sc.t)}</div><div class="t">${Q.sc.ico} ${esc(Q.sc.name)}</div></div><div class="meta"><span class="num">${Math.min(Q.step,N)} / ${N}</span></div></div>
    <div class="msgr" id="chat">${Q.msgs.map((m,i)=>m.who==="p"?`<div class="mb p"><div lang="el">${esc(m.el)}</div>
        <div class="mt"><button class="linkbtn" data-p="say" data-t="${esc(m.el)}" aria-label="Озвучить">🔊</button><button class="linkbtn" data-p="c-ru" data-i="${i}">RU</button></div>${m.showRu?`<div class="ru">${esc(m.ru)}</div>`:""}</div>`
      :`<div class="mb me" lang="el">${esc(m.el)}</div>`).join("")}${Q.typing?`<div class="mb p typing"><i></i><i></i><i></i></div>`:""}</div>
    ${Q.phase==="run"&&!Q.typing?`${Q.fb?`<div class="cfb">✗ ${esc(Q.fb)}</div>`:`<div class="note" style="text-align:center">Выбери ответ</div>`}
      <div class="replies">${Q.order.map(k=>`<button class="rep ${Q.bad.has(k)?"bad":""}" data-p="c-opt" data-k="${k}" ${Q.bad.has(k)?"disabled":""} lang="el">${esc(st.o[k][0])}</button>`).join("")}</div>`:""}
    ${Q.phase==="end"?`<div class="res-hero"><div class="caps" style="color:${Q.first===N?"var(--teal)":"var(--gold)"}">${Q.first===N?"Τέλεια!":"Μπράβο!"}</div>
      <div class="sub">С первого раза: <b class="num">${Q.first} из ${N}</b> · +${Q.res.gained} XP</div></div>${Q.res.html}
      ${Q.log.length?`<div><div class="panel-title"><h3>Разбор</h3><div class="orn"></div></div><div class="mist">${Q.log.map(x=>`<div class="m"><div class="note">${esc(x.p)}</div><div class="a">Ты: <span class="bad">${esc(x.you)}</span></div><div class="a">Лучше: <span class="ok">${esc(x.ok)}</span></div><div class="note">${esc(x.why)}</div></div>`).join("")}</div></div>`:""}
      <div class="qfoot"><button class="btn pa" data-p="c-list">Другая ситуация</button><div style="display:flex;gap:10px;flex-wrap:wrap">${AI.ready?`<button class="btn" data-p="c-ai">Свободно с ИИ</button>`:""}<button class="btn em" data-p="c-again">Ещё раз</button></div></div>`
    :`<div class="qfoot"><button class="btn pa" data-q="close"><kbd>Esc</kbd> Выйти</button><button class="btn pa" data-p="c-list">Все ситуации</button></div>`}`;
  const ch=document.getElementById("chat"); if(ch) ch.scrollTop=ch.scrollHeight;
  if(Q.phase==="end") document.getElementById("quiz").scrollTop=0;
}


/* --- Удержание: сундук, заморозки, вехи, возвращение, «закончи начатое», следующий шаг --- */
function milesList(){ return [3,7,14,30,50,100,200,365]; }
function chestReward(day){ const r=hashStr("chest:"+day)%100; return r<55?20:r<82?40:r<95?80:200; }
function hookXP(S,sk){
  const days=new Set(S.map(s=>dayKey(s.at)));
  return [...days].reduce((x,k)=>x+chestReward(k),0) + bossWins(S)*150 + sk.comeback.size*100 + milesList().filter(m=>m<=sk.best).reduce((x,m)=>x+m*10,0);
}
function hookBanners(before,after,tk,firstToday,dqNow){
  let html="", hidden=0, party=false;
  const B=before.streak, A=after.streak;
  if(A.comeback.has(tk)&&!B.comeback.has(tk)){ html+=`<div class="streakup">💪 С возвращением! +100 XP бонус</div>`; party=true; }
  milesList().filter(m=>m>B.best&&m<=A.best).forEach(m=>{ html+=`<div class="streakup gold">🏆 Веха: ${m} ${plDays(m)} подряд! +${m*10} XP</div>`; party=true; });
  if(A.freezes>B.freezes) html+=`<div class="streakup ice">❄️ Получена заморозка серии (${A.freezes}/2) — спасёт серию, если пропустишь день</div>`;
  if(firstToday){ hidden=chestReward(tk); html+=`<button class="chest" data-chest="${hidden}"><span class="ci">🎁</span><span><b>Сундук дня</b><i>Нажми, чтобы открыть</i></span></button>`; }
  if(dqNow){ party=true; const t=new Date(); t.setDate(t.getDate()+1); const nx=dailyTasks(dayKey(+t)).map(id=>DQ_DEF[id].t.toLowerCase());
    html+=`<p class="note tease">Завтра: новый сундук 🎁 и задания — ${esc(nx.slice(1).join(", "))}.</p>`; }
  if(party) setTimeout(confetti,350);
  return {html,hidden};
}
function confetti(){
  const c=document.createElement("div"), col=["#C1602B","#B88E2B","#22394A","#3E6B4C","#E8A15F","#7FB3D5"];
  c.className="confetti"; c.setAttribute("aria-hidden","true");
  c.innerHTML=[...Array(46)].map((_,i)=>`<i style="left:${(Math.random()*100).toFixed(1)}%;background:${col[i%col.length]};animation-delay:${(Math.random()*.35).toFixed(2)}s;animation-duration:${(1.3+Math.random()*1.1).toFixed(2)}s;width:${6+Math.round(Math.random()*6)}px"></i>`).join("");
  document.body.appendChild(c); setTimeout(()=>c.remove(),3000);
}
function openChest(b){
  const v=+b.dataset.chest; b.disabled=true; b.classList.add("open");
  b.innerHTML=`<span class="ci">${v>=200?"💎":"✨"}</span><span><b>+${v} XP${v>=200?" — ДЖЕКПОТ!":v>=80?" — редкий сундук!":""}</b><i>Завтра будет новый сундук</i></span>`;
  haptic(true); confetti();
}
const RES_KINDS=["topic","drill","diag","mistakes","unit","exam","cyexam"];
function saveResume(){
  if(!Q||!RES_KINDS.includes(Q.kind)||Q.items.some(it=>it.gen||!getQ(it.id))) return;
  lsSet("greek-resume",{kind:Q.kind,title:Q.title,ids:Q.items.map(it=>it.id),ans:Q.answers,topicId:Q.topicId,unitId:Q.unitId,drill:Q.drill,xp:Q.xp,at:Date.now()});
}
function getResume(){ const r=lsGet("greek-resume",null); return r&&r.ids&&Date.now()-r.at<3*864e5?r:null; }
function resumeQuiz(){
  const r=getResume(); if(!r) return false;
  const items=r.ids.map(getQ); lsSet("greek-resume",null);
  if(items.some(x=>!x)) return false;
  Q={kind:r.kind,title:r.title,items:items.map(it=>({...it,order:shuffle(it.opts.map((o,i)=>i))})),i:Math.min(r.ans.length,items.length-1),answers:r.ans,
     topicId:r.topicId,unitId:r.unitId,drill:r.drill,start:Date.now(),combo:0,bestCombo:0,xp:r.xp||0,spoken:-1,reveal:false};
  openOverlay(); drawQ(); return true;
}
function weekPts(S,off){
  const d=new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate()-((d.getDay()+6)%7)-7*off); const a=+d, b=a+7*864e5;
  return S.filter(s=>s.at>=a&&s.at<b).reduce((x,s)=>x+s.correct*10+15,0);
}
function raceHTML(S){
  const now=weekPts(S,0), prev=weekPts(S,1), max=Math.max(now,prev,1);
  const msg=prev===0?(now?"Первая неделя в зачёте — так держать!":"Набери очки на этой неделе — это твой первый забег."):now>prev?`Ты уже обогнал себя прошлого на ${now-prev} очков 🎉`:`Ещё ${prev-now+1} очков — и ты обгонишь себя прошлого.`;
  return `<div class="race"><div class="rr"><span>Эта неделя</span><div class="rb"><i style="width:${100*now/max}%"></i></div><b class="num">${now}</b></div>
    <div class="rr prev"><span>Прошлая</span><div class="rb"><i style="width:${100*prev/max}%"></i></div><b class="num">${prev}</b></div><p class="note">${msg}</p></div>`;
}
function nextStep(){
  const r=getResume();
  if(r){ const left=r.ids.length-r.ans.length; return {t:left>0?`Закончить «${r.title}»`:`Итоги «${r.title}»`, d:left>0?`осталось ${left} из ${r.ids.length} — начатое бросать жалко`:"все ответы даны — забери XP", go:resumeQuiz}; }
  const st=ST||stats(), today=dayKey(Date.now()), dq=dailyStatus(st.S,today), studied=st.S.some(s=>dayKey(s.at)===today);
  if(!studied) return {t:"Тренировка дня · 5 вопросов",d:st.streak.cur?`2 минуты — спасти серию ${st.streak.cur} ${plDays(st.streak.cur)} и открыть сундук 🎁`:"2 минуты — и сундук дня твой 🎁",go:()=>startQuiz("drill","micro")};
  const pd=pillsDone(), pn=pillsToday();
  if(pd<pn) return {t:"Ещё одна тренировка",d:`норма сегодня — ${pn}: ты немного отстаёшь от плана к экзамену`,go:()=>startQuiz("drill","micro")};
  const t=dq.tasks.find(x=>!x.ok);
  if(t) return {t:t.t,d:`задание дня ${dq.tasks.filter(x=>x.ok).length}/${dq.tasks.length} · +50 XP за все`,go:()=>runTask(t.go)};
  return {t:"Ещё тренировка",d:"норма выполнена — это уже бонус к готовности",go:()=>startQuiz("drill","micro")};
}
function nextHTML(){ const n=nextStep(); return `<button class="nextcta" data-next><span class="pl">▶</span><span><b>${esc(n.t)}</b><i>${esc(n.d)}</i></span></button>`; }
let mainBtnBound=false;
function updateMainBtn(){
  try{
    if(ENV!=="tg"||!TG.MainButton) return;
    if(!mainBtnBound){ TG.MainButton.onClick(()=>{ if(Q) return; closeVeil(); nextStep().go(); }); mainBtnBound=true; }
    if(Q){ TG.MainButton.hide(); return; }
    TG.MainButton.setParams({text:("▶ "+nextStep().t).slice(0,60),color:"#C1602B",text_color:"#FFFFFF"}); TG.MainButton.show();
  }catch(e){}
}
document.addEventListener("click",e=>{
  const c=e.target.closest("[data-chest]"); if(c&&!c.disabled) return openChest(c);
  const n=e.target.closest("[data-next]"); if(n){ closeVeil(); return nextStep().go(); }
});

/* --- Ударный режим и задания дня --- */
const DQ_NEW = "2026-12-15";
const DQ_DEF = {
 any:{t:"Пройти любое испытание",max:1,cur:d=>d.length,go:"warm"},
 c20:{t:"Дать 20 верных ответов",max:20,cur:d=>d.reduce((x,s)=>x+s.correct,0),go:"warm"},
 quest:{t:"Испытание по текущему квесту",max:1,cur:d=>d.some(s=>QUEST_TOPICS.some(q=>s.topics.has(q)))?1:0,go:"quest"},
 chat:{t:"Пройти одну переписку",max:1,cur:d=>d.filter(s=>s.mode==="chat").length,go:"chat"},
 words:{t:"Слова в картинках: 1 тренировка",max:1,cur:d=>d.filter(s=>s.topics.has("nouns")).length,go:"words"},
 verbs:{t:"Глаголы или падежи: 1 тренировка",max:1,cur:d=>d.filter(s=>s.topics.has("vforms")||s.topics.has("nforms")).length,go:"verbs"},
 blitz:{t:"Молния: 12 верных за минуту",max:12,cur:d=>Math.max(0,...d.filter(s=>s.mode==="blitz").map(s=>s.correct)),go:"blitz"}
};
function dailyTasks(key){
  if(key<DQ_NEW) return ["any","c20","quest"];
  const pool=["quest","chat","words","verbs","blitz"], r=rng(hashStr(key));
  const a=pool.splice(Math.floor(r()*pool.length),1)[0], b=pool.splice(Math.floor(r()*pool.length),1)[0];
  return ["c20",a,b];
}
function dailyStatus(S,key){
  const day=S.filter(s=>dayKey(s.at)===key);
  const tasks=dailyTasks(key).map(id=>{ const D=DQ_DEF[id], c=Math.min(D.max,D.cur(day)); return {id,t:D.t,max:D.max,cur:c,ok:c>=D.max,go:D.go}; });
  return {tasks,cor:day.reduce((x,s)=>x+s.correct,0),done:tasks.every(t=>t.ok)};
}
function runTask(go){
  if(go==="warm") startQuiz("drill","warm");
  else if(go==="quest") runKey("KeyX");
  else if(go==="chat") startChat();
  else if(go==="words"||go==="verbs") openHub(go);
  else if(go==="blitz") startQuiz("blitz");
}
function tasksHTML(dq,btn){
  return dq.tasks.map(t=>`<div class="obj" ${btn&&!t.ok?`data-task="${t.go}" style="cursor:pointer"`:""}><span class="chk ${t.ok?"on":""}"></span><span>${esc(t.t)}</span><span class="v num">${t.ok?"✓":t.cur+"/"+t.max}</span></div>`).join("");
}
const DAYS_RU=["Вс","Пн","Вт","Ср","Чт","Пт","Сб"];
function plDays(n){ const a=n%10,b=n%100; return a===1&&b!==11?"день":a>=2&&a<=4&&(b<12||b>14)?"дня":"дней"; }
function streakLine(){ const s=ST||stats(), dq=dailyStatus(s.S,dayKey(Date.now())); return `${s.streak.cur} ${plDays(s.streak.cur)} подряд · задания ${dq.tasks.filter(t=>t.ok).length}/${dq.tasks.length}`; }
function showStreak(){
  const st=stats(), S=st.S, now=Date.now(), today=dayKey(now), dq=dailyStatus(S,today);
  const days=new Set(S.map(s=>dayKey(s.at))), studied=days.has(today), cur=st.streak.cur, best=st.streak.best;
  const last=S.length?S[S.length-1].at:null;
  const gap=last?Math.round((new Date(today+"T12:00:00")-new Date(dayKey(last)+"T12:00:00"))/864e5):null;
  let head, msg, mood;
  if(studied){ mood="ok"; head=`Серия продлена: ${cur} ${plDays(cur)}`; msg=dq.done?"Задание дня выполнено. Отличный день — возвращайся завтра, чтобы не прервать серию.":"Осталось закрыть задание дня — это ещё +50 XP."; }
  else if(cur>0){ mood="risk"; head=`Серия ${cur} ${plDays(cur)} сгорит в полночь`; msg="Одной короткой разминки (3 минуты) хватит, чтобы её сохранить."; }
  else if(gap){ mood="lost"; head=gap>1?`Тебя не было ${gap} ${plDays(gap)}`:"Серия прервалась"; msg=`Ничего страшного — начни новую серию сегодня${gap>=3?" и получи <b>+100 XP бонус возвращения</b>":""}. Рекорд: ${best} ${plDays(best)}.`; }
  else { mood="new"; head="Начни серию"; msg="Занимайся каждый день хотя бы 3 минуты — серия и лавры растут с каждым днём."; }
  const goal=[3,7,14,30,50,100,200,365].find(g=>g>cur);
  const week=[...Array(7)].map((_,k)=>{ const d=new Date(); d.setDate(d.getDate()-6+k); const key=dayKey(+d); return `<div class="wd ${days.has(key)?"on":""} ${key===today?"today":""}"><i>${days.has(key)?"🔥":st.streak.frozen.has(key)?"❄️":""}</i><span>${DAYS_RU[d.getDay()]}</span></div>`; }).join("");
  const v=document.getElementById("veil");
  v.innerHTML=`<div class="spop ${mood}" role="dialog" aria-label="Ударный режим">
    <button class="x" data-close aria-label="Закрыть">×</button>
    <div class="sflame"><span class="fl">🔥</span><b class="num">${cur}</b><i>${plDays(cur)} подряд</i></div>
    <h3>${head}</h3><p>${msg}</p>
    ${st.streak.frozen.has(yKey())&&!studied?`<p class="note sfz">❄️ Вчера серию спасла заморозка. Сегодня — твоя очередь.</p>`:""}
    ${nextHTML()}
    ${!studied?`<p class="note sfz">🎁 Сундук дня ещё закрыт — открывается после первой тренировки</p>`:""}
    <div class="week">${week}</div>
    ${goal?`<div class="sgoal"><span>До цели <b>${goal} ${plDays(goal)}</b></span><span class="num">${goal-cur} ${plDays(goal-cur)}</span></div><div class="pbar"><i style="width:${100*cur/goal}%"></i></div>`:""}
    <div class="sfrz"><span>❄️ Заморозки: <b>${st.streak.freezes}/2</b></span><span class="note">+1 за каждые 5 дней занятий · спасают серию при пропуске</span></div>
    <div class="panel-title" style="margin-top:14px"><h3 style="font-size:20px">${Remind.on&&LEAGUE?"Гонка недели":"Гонка с собой"}</h3><div class="orn"></div></div>
    ${Remind.on&&LEAGUE?leagueBox():raceHTML(S)+leagueBox()}
    <div class="panel-title" style="margin-top:14px"><h3 style="font-size:20px">Задание дня · +50 XP</h3><div class="orn"></div></div>
    <div class="objs">${tasksHTML(dq,true)}</div>
    <div class="sbtns"><button class="btn pa" data-p="warm">Разминка · 10 вопросов</button><button class="btn pa" data-close>Позже</button></div>
    ${remindHTML()}
    <p class="note" style="text-align:center;margin:6px 0 0">Рекорд серии: ${best} ${plDays(best)} · нажми на задание, чтобы начать</p>
  </div>`;
  v.hidden=false; tgBack();
}
/* --- Напоминания в Telegram (через воркер) --- */
const Remind = {
  get can(){ return ENV==="tg" && !!CONFIG.aiUrl; },
  get on(){ return this.can && lsGet("greek-social-ok",false)===true; },
  mark(ok){ const was=this.on; lsSet("greek-social-ok",ok); if(was!==this.on&&!Q){ renderAll(); if(!document.getElementById("veil").hidden&&document.querySelector(".spop")) showStreak(); } },
  get hour(){ return lsGet("greek-remind-hour",20); },
  state(){
    const st=stats(), S=st.S, today=dayKey(Date.now()), dq=dailyStatus(S,today);
    return { tz:(Intl.DateTimeFormat().resolvedOptions().timeZone||"Asia/Nicosia"), hour:this.hour,
      last:S.length?dayKey(S[S.length-1].at):"", streak:st.streak.cur, best:st.streak.best, freezes:st.streak.freezes,
      week:mondayKey(), pts:weekPts(S,0),
      doneDay:dq.done?today:"", left:dq.tasks.filter(t=>!t.ok).map(t=>"• "+t.t+" ("+t.cur+"/"+t.max+")").join("\n") };
  },
  async send(kind,extra){
    const r=await fetch(CONFIG.aiUrl,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({kind,initData:TG.initData,state:this.state(),...(extra||{})})});
    const d=await r.json().catch(()=>null);
    if(r.status===400||r.status===501){ if(kind==="remind") this.mark(false); }
    if(!r.ok) throw new Error((d&&d.error)||("HTTP "+r.status));
    if(d&&"league" in d) setLeague(d.league);
    if(!this.on) this.mark(true);
    return d;
  },
  sync(){
    if(!this.can) return;
    const sp=String((TG.initDataUnsafe&&TG.initDataUnsafe.start_param)||"").toUpperCase();
    if(/^[A-HJ-NP-Z2-9]{6}$/.test(sp)&&lsGet("greek-lg-sp","")!==sp&&!(LEAGUE&&LEAGUE.code===sp)){ lsSet("greek-lg-sp",sp); return this.send("league_join",{code:sp}).then(()=>confetti()).catch(()=>this.send("remind").catch(()=>{})); }
    this.send("remind").catch(()=>{});
  }
};
/* --- Лига друзей --- */
const BOT_NAME="Greeksmtnbot";
let LEAGUE=lsGet("greek-league",undefined);
function mondayKey(){ const d=new Date(); d.setDate(d.getDate()-((d.getDay()+6)%7)); return dayKey(+d); }
function setLeague(l){ LEAGUE=l||null; lsSet("greek-league",LEAGUE); document.querySelectorAll("[data-league-box]").forEach(el=>el.innerHTML=leagueInner()); }
function leagueBox(){ return Remind.on?`<div class="lgbox" data-league-box>${leagueInner()}</div>`:""; }
function leagueInner(){
  if(LEAGUE===undefined) return `<p class="note">🏁 Загружаю лигу друзей…</p>`;
  if(!LEAGUE) return `<div class="lgh"><b>🏁 Лига друзей</b><span class="note">Соревнуйся с друзьями: кто наберёт больше очков за неделю. Бот сообщит, если тебя обгонят.</span></div>
    <div class="lgbtns"><button class="btn em" data-lg="create">Создать лигу</button><button class="btn pa" data-lg="showjoin">У меня есть код</button></div>
    <div class="lgjoin" hidden><input maxlength="6" placeholder="КОД" autocapitalize="characters" autocomplete="off" aria-label="Код лиги"><button class="btn" data-lg="join">Вступить</button></div><p class="note lgmsg"></p>`;
  const M=LEAGUE.members||[], md=i=>["🥇","🥈","🥉"][i]||(i+1)+".";
  const me=M.findIndex(m=>m.me), lead=M[0];
  const msg=M.length<2?"Пока ты один — позови друга, иначе соревноваться не с кем.":me===0?(M[1].pts===lead.pts?"Ничья! Один верный ответ — и ты впереди.":`Ты лидер! Отрыв — ${lead.pts-M[1].pts} очков.`):`До ${esc(lead.name)} — ${lead.pts-M[me].pts+1} очков. Это ${Math.ceil((lead.pts-M[me].pts+1)/10)} верных ответов.`;
  return `<div class="lgh"><b>🏁 Лига недели</b><span class="note">код <b class="num">${esc(LEAGUE.code)}</b> · обнуляется в понедельник</span></div>
    <div class="lgrows">${M.map((m,i)=>`<div class="lgr ${m.me?"me":""}"><span class="pl">${md(i)}</span><span class="nm">${esc(m.name)}${m.me?" · ты":""}</span><span class="lgs">🔥${m.streak}${m.today?" <i title='Занимался сегодня'>✓</i>":""}</span><b class="num">${m.pts}</b></div>`).join("")}</div>
    <p class="note lgnote">${msg}</p>
    <div class="lgbtns"><button class="btn em" data-lg="invite">Позвать друга</button><button class="linkbtn" data-lg="leave">Выйти из лиги</button></div><p class="note lgmsg"></p>`;
}
async function leagueAct(b){
  const box=b.closest("[data-league-box]"), msg=box&&box.querySelector(".lgmsg"), say=t=>{ if(msg) msg.textContent=t; };
  const a=b.dataset.lg;
  try{
    if(a==="showjoin"){ const j=box.querySelector(".lgjoin"); j.hidden=false; j.querySelector("input").focus(); return; }
    if(a==="create"){ say("Создаю…"); await Remind.send("league_create"); return; }
    if(a==="join"){ const code=box.querySelector(".lgjoin input").value.trim(); say("Вступаю…"); await Remind.send("league_join",{code}); confetti(); return; }
    if(a==="invite"){
      const url=`https://t.me/${BOT_NAME}?startapp=${LEAGUE.code}`, text=`Давай соревноваться в греческом! 🇬🇷 Открой бота и вступи в мою лигу — код ${LEAGUE.code}`;
      try{ navigator.clipboard.writeText(LEAGUE.code).catch(()=>{}); }catch(e){}
      if(TG&&TG.openTelegramLink) TG.openTelegramLink("https://t.me/share/url?url="+encodeURIComponent(url)+"&text="+encodeURIComponent(text));
      say("Код "+LEAGUE.code+" скопирован. Друг открывает бота → кнопка приложения → «У меня есть код»."); return;
    }
    if(a==="leave"){
      const go=()=>Remind.send("league_leave").catch(e=>say("Не получилось: "+e.message));
      if(TG&&TG.showConfirm) TG.showConfirm("Выйти из лиги? Твои очки останутся, но друзья перестанут тебя видеть.",ok=>{ if(ok) go(); }); else if(confirm("Выйти из лиги?")) go();
      return;
    }
  }catch(e){ say("Не получилось: "+e.message); }
}
document.addEventListener("click",e=>{ const b=e.target.closest("[data-lg]"); if(b) leagueAct(b); });
function remindHTML(){
  if(!Remind.on) return "";
  const h=Remind.hour;
  return `<div class="rmd"><span>🔔 Напоминание в Telegram</span>
    <select id="rmdHour" aria-label="Время напоминания"><option value="-1" ${h<0?"selected":""}>выкл</option>${[...Array(16)].map((_,k)=>k+7).map(x=>`<option value="${x}" ${x===h?"selected":""}>${x}:00</option>`).join("")}</select>
    <button class="linkbtn" data-rmd="test">Проверить</button></div><p class="note rmdmsg" id="rmdMsg"></p>`;
}
async function remindTest(){
  const m=document.getElementById("rmdMsg"); if(m) m.textContent="Отправляю…";
  try{ await Remind.send("remind_test"); if(m) m.textContent="Готово — бот прислал сообщение в чат."; }
  catch(e){ if(m) m.textContent="Не получилось: "+e.message; }
}
function yKey(){ const d=new Date(); d.setDate(d.getDate()-1); return dayKey(+d); }
function maybeStreakPopup(){
  if(Q||!document.getElementById("veil").hidden) return;
  const today=dayKey(Date.now()), st=stats(), done=dailyStatus(st.S,today).done;
  if(done&&lsGet("greek-streak-seen","")===today) return;
  lsSet("greek-streak-seen",today); showStreak();
}
const TRAINERS = [
 {k:"streak",g:"🔥",t:"Ударный режим",d:()=>streakLine()},
 {k:"chat",g:"💬",t:"Переписки",d:()=>"Бариста, такси, коллега, магазин…"},
 {k:"words",g:"🖼️",t:"Слова в картинках",d:()=>NOUNS.length+" существительных"},
 {k:"verbs",g:"Ρ",t:"Глаголы и падежи",d:()=>"Узнай форму за секунду · ⚡ Молния"}
];
function trainersHTML(){ return `<div class="trainers">${TRAINERS.map(x=>`<button class="trn" data-trainer="${x.k}"><span class="g">${x.g}</span><span class="tt"><b>${x.t}</b><span>${esc(x.d())}</span></span></button>`).join("")}</div>`; }
function openTrainer(k){ if(k==="streak") return showStreak(); if(k==="chat") return startChat(); openHub(k); }

/* --- События --- */
document.getElementById("quiz").addEventListener("click",e=>{
  const b=e.target.closest("[data-p]"); if(!b||!Q) return;
  const a=b.dataset.p;
  if(a==="drill"){ const k=b.dataset.d; return k==="blitz"?startQuiz("blitz"):startQuiz("drill",k); }
  if(a==="say") return say(b.dataset.t);
  if(a==="c-sc") return beginChat(+b.dataset.i);
  if(a==="c-opt") return chatPick(+b.dataset.k);
  if(a==="c-ru"){ const m=Q.msgs[+b.dataset.i]; if(m){ m.showRu=!m.showRu; drawChat(); } return; }
  if(a==="c-list"){ Q={kind:"chat",phase:"pick"}; return drawChat(); }
  if(a==="c-again") return beginChat(Q.ci);
  if(a==="c-ai") return chatAI();
  if(a==="hub") return openHub(b.dataset.h);
});
document.getElementById("veil").addEventListener("change",e=>{
  if(e.target.id!=="rmdHour") return;
  lsSet("greek-remind-hour",+e.target.value); remindTest();
});
document.getElementById("veil").addEventListener("click",e=>{
  if(e.target.closest("[data-rmd]")) return remindTest();
  const b=e.target.closest("[data-p],[data-task]"); if(!b) return;
  closeVeil();
  if(b.dataset.task) return runTask(b.dataset.task);
  if(b.dataset.p==="warm") startQuiz("drill","warm");
});
document.addEventListener("click",e=>{
  if(e.target.closest("#quiz,#veil")) return;
  const t=e.target.closest("[data-trainer]"); if(t) return openTrainer(t.dataset.trainer);
  const k=e.target.closest("[data-task]"); if(k) return runTask(k.dataset.task);
});

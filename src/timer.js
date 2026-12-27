/* ===================== Счётчик времени в приложении ===================== */
/* Считается только активное время: вкладка видна и было действие (касание, клавиша, прокрутка)
   за последние 2 минуты. Хранится по дням: {"2026-12-27": секунды}. В Telegram копия в CloudStorage. */
const TM_KEY = "greek-time", TM_DING = "greek-time-ding", TM_MUTE = "greek-time-mute", TM_IDLE = 120;
const TM_MARKS = [600, 1800];
const TM = { d: lsGet(TM_KEY, {}), last: Date.now(), act: Date.now(), dirty: 0, ac: null };

function tmDay(t){ const d=new Date(t); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); }
function tmFmt(s){ s=Math.floor(s||0); const h=Math.floor(s/3600), m=Math.floor(s%3600/60);
  return h ? `${h} ч ${String(m).padStart(2,"0")} мин` : m ? `${m} мин` : `${s%60} с`; }
function tmSum(from){ let x=0; for(const k in TM.d) if(k>=from) x+=TM.d[k]||0; return x; }
function tmTotals(){
  const now=new Date(), today=tmDay(now);
  const wd=(now.getDay()+6)%7, mon=new Date(now.getFullYear(),now.getMonth(),now.getDate()-wd);
  return { day:TM.d[today]||0, week:tmSum(tmDay(mon)), month:tmSum(tmDay(new Date(now.getFullYear(),now.getMonth(),1))), today };
}
function tmLast7(){ const out=[]; for(let i=6;i>=0;i--){ const d=new Date(); d.setDate(d.getDate()-i); const k=tmDay(d); out.push({k, s:TM.d[k]||0, wd:d.toLocaleDateString("ru-RU",{weekday:"short"})}); } return out; }

function tmSave(cloud){
  // храним не больше 400 дней
  const keys=Object.keys(TM.d).sort(); while(keys.length>400) delete TM.d[keys.shift()];
  lsSet(TM_KEY, TM.d);
  if(cloud && ENV==="tg" && TG.CloudStorage && TG.isVersionAtLeast && TG.isVersionAtLeast("6.9")){
    try{ const recent={}; Object.keys(TM.d).sort().slice(-120).forEach(k=>recent[k]=TM.d[k]); TG.CloudStorage.setItem("tm", JSON.stringify(recent), ()=>{}); }catch(e){}
  }
}
function tmLoadCloud(){
  if(!(ENV==="tg" && TG.CloudStorage && TG.isVersionAtLeast && TG.isVersionAtLeast("6.9"))) return;
  try{ TG.CloudStorage.getItem("tm",(e,v)=>{ if(e||!v) return; try{ const r=JSON.parse(v); for(const k in r) TM.d[k]=Math.max(TM.d[k]||0, +r[k]||0); tmSave(false); tmPaint(); }catch(_){} }); }catch(e){}
}

/* звук: короткий «колокольчик» через Web Audio, без файлов */
function tmAudio(){ try{ if(!TM.ac){ const A=window.AudioContext||window.webkitAudioContext; if(A) TM.ac=new A(); } if(TM.ac && TM.ac.state==="suspended") TM.ac.resume(); }catch(e){} return TM.ac; }
function tmChime(n){
  const ac=tmAudio(); if(!ac) return;
  const notes=n>=3?[659.25,783.99,1046.5]:[783.99,1046.5];
  notes.forEach((f,i)=>{ const t=ac.currentTime+i*.22, o=ac.createOscillator(), g=ac.createGain();
    o.type="sine"; o.frequency.value=f; g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(.28,t+.02); g.gain.exponentialRampToValueAtTime(.001,t+.9);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t+.95); });
}
function tmToast(txt){
  const el=document.createElement("div"); el.className="ttoast"; el.textContent=txt; document.body.appendChild(el);
  setTimeout(()=>el.classList.add("out"),3600); setTimeout(()=>el.remove(),4200);
}
function tmMark(sec){
  const mins=sec/60;
  if(!lsGet(TM_MUTE,false)) tmChime(sec>=1800?3:2);
  try{ if(TG&&TG.HapticFeedback) TG.HapticFeedback.notificationOccurred("success"); }catch(e){}
  tmToast(sec>=1800 ? `🔔 ${mins} минут сегодня! Отличная тренировка — можно и отдохнуть.` : `🔔 ${mins} минут сегодня. Так держать!`);
}
function tmCheckMarks(t){
  const ding=lsGet(TM_DING,{}); const done=ding[t.today]||[];
  for(const m of TM_MARKS) if(t.day>=m && !done.includes(m)){ done.push(m); ding[t.today]=done; lsSet(TM_DING,{[t.today]:done}); tmMark(m); }
}

function tmTick(){
  const now=Date.now(), dt=Math.min((now-TM.last)/1000, 5); TM.last=now;
  if(document.visibilityState!=="visible" || (now-TM.act)/1000>TM_IDLE) return;
  const k=tmDay(now); TM.d[k]=(TM.d[k]||0)+dt; TM.dirty+=dt;
  if(TM.dirty>=60){ TM.dirty=0; tmSave(true); } else if(Math.floor(TM.d[k])%10===0) tmSave(false);
  const t=tmTotals(); tmCheckMarks(t);
  if(Math.floor(TM.d[k])%5===0) tmPaint(t);
}

function timeHTML(){
  const t=tmTotals(), days=tmLast7(), mx=Math.max(1800,...days.map(x=>x.s));
  const next=TM_MARKS.find(m=>t.day<m), mute=lsGet(TM_MUTE,false);
  return `<div class="tbox" id="tbox">
    <div class="th"><b>⏱ Время в приложении</b>
      <button class="linkbtn tmute" data-tmute aria-label="${mute?"Включить":"Выключить"} звуковые отметки">${mute?"🔕 звук выкл.":"🔔 звук вкл."}</button></div>
    <div class="tstats">
      <div><span>Сегодня</span><b class="num" id="t-day">${tmFmt(t.day)}</b></div>
      <div><span>Неделя</span><b class="num">${tmFmt(t.week)}</b></div>
      <div><span>Месяц</span><b class="num">${tmFmt(t.month)}</b></div>
    </div>
    <div class="tbars" aria-label="Последние 7 дней">${days.map(d=>`<div class="tb ${d.k===t.today?"on":""}" title="${d.k}: ${tmFmt(d.s)}"><i style="height:${Math.max(3,Math.round(100*d.s/mx))}%"></i><span>${d.wd}</span></div>`).join("")}</div>
    <p class="note tnext">${next?`Следующая звуковая отметка — ${next/60} минут, осталось ${tmFmt(next-t.day)}`:"Обе отметки на сегодня пройдены: 10 и 30 минут ✅"}</p>
  </div>`;
}
function tmPaint(t){ const el=document.getElementById("tbox"); if(el) el.outerHTML=timeHTML(); }

(function tmStart(){
  const poke=()=>{ TM.act=Date.now(); if(TM.ac&&TM.ac.state==="suspended") TM.ac.resume().catch(()=>{}); };
  ["pointerdown","keydown","touchstart","wheel","scroll"].forEach(ev=>window.addEventListener(ev,poke,{passive:true,capture:true}));
  window.addEventListener("pointerdown",()=>tmAudio(),{once:true,capture:true});
  document.addEventListener("visibilitychange",()=>{ TM.last=Date.now(); if(document.visibilityState==="visible") TM.act=Date.now(); else tmSave(true); });
  window.addEventListener("pagehide",()=>tmSave(true));
  document.addEventListener("click",e=>{ const b=e.target.closest("[data-tmute]"); if(!b) return; lsSet(TM_MUTE,!lsGet(TM_MUTE,false)); if(!lsGet(TM_MUTE,false)) tmChime(2); tmPaint(); });
  setInterval(tmTick,1000);
  setTimeout(tmLoadCloud,800);
})();

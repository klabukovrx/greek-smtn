/*@@DATA@@*/
/*@@ACH@@*/
/*@@PDATA@@*/

/* ===================== ENVIRONMENT ===================== */
const CONFIG = window.APP_CONFIG || {};
const TG = (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData) ? window.Telegram.WebApp : null;
const ENV = TG ? "tg" : (window.claude && window.claude.use) ? "artifact" : "web";

/* ===================== GAME MODEL ===================== */
const TOK = {
  verbs:["είμαι","-ω","-μαι","θα","να","!","-σα","-α","-θηκα","θα -ω","να δω","μην"],
  cases:["ο","τον","ε!","του","-ων"],
  words:["ο η το","οι","μου","με σε","-ος","δικός","πιο","-ως","μου το","στο","κάθε","-άκι"],
  syn:["αρέσει","μην","ποιος","αν","όταν","που","1η"],
  lex:["γεια","ένα","μαμά","ώρα","ταξίδι","σπίτι","υγεία","ψώνια","ταβέρνα","καιρός","δουλειά","δρόμος","γιορτή","τηλ.","αβγ","ΕΛΤΑ","χρόνια!"],
  skills:["άκου","διάβασε","γράψε","μίλα","A2"],
  culture:["1960","Βουλή","Όλυμπος","Πάσχα","χαλλούμι","ΚΥ"]
};
[["verbs","είδα;"],["cases","των"],["lex","🍞"],["skills","💬"]].forEach(([b,t])=>{ TOK[b][ACH.find(x=>x.id===b).nodes.length-1]=t; });
const BRANCH_META = [
  {id:"verbs", gr:"ΡΗΜΑΤΑ", ru:"Глаголы", g:"Ρ", pal:["#2F4C61","#C1602B","#E8B27A"]},
  {id:"cases", gr:"ΠΤΩΣΕΙΣ", ru:"Падежи", g:"Π", pal:["#6E9CB8","#D9C7A4","#C49B6E"]},
  {id:"words", gr:"ΛΕΞΕΙΣ", ru:"Слова", g:"Λ", pal:["#55623E","#B9A56E","#E3D3AA"]},
  {id:"syn", gr:"ΣΥΝΤΑΞΗ", ru:"Синтаксис", g:"Σ", pal:["#1C2738","#3D5068","#8A97A6"]},
  {id:"lex", gr:"ΛΕΞΙΛΟΓΙΟ", ru:"Лексика", g:"Ω", pal:["#8E4A2E","#C98A5C","#EBCFA6"]},
  {id:"skills", gr:"ΔΕΞΙΟΤΗΤΕΣ", ru:"Навыки речи", g:"Δ", pal:["#3A2E4F","#8A5A7A","#D9B8B0"], open:true},
  {id:"culture", gr:"ΚΥΠΡΟΣ", ru:"Культура Кипра", g:"Κ", pal:["#1F4E5A","#B98A3A","#EAD9A8"], open:true}
];
const BRANCHES = BRANCH_META.map(b=>{ const a=ACH.find(x=>x.id===b.id); return {...b, nodes:a.nodes.map((n,k)=>({t:n[0], taught:n[1]===1, topic:n[2], when:n[3], desc:n[4], tok:(TOK[b.id]||[])[k]||"", k}))}; });
const TOPIC_BRANCH = {};
BRANCHES.forEach(b=>b.nodes.forEach(n=>{ if(n.topic && !TOPIC_BRANCH[n.topic]) TOPIC_BRANCH[n.topic]=b.id; }));
TOPIC_BRANCH.exam="skills"; TOPIC_BRANCH.cyexam="culture";
const PHRASE = {eimai:"Είμαι από τη Ρωσία.",present:"Μιλάω λίγα ελληνικά.",passive:"Κοιμάμαι νωρίς.",future:"Αύριο θα πάμε στη θάλασσα.",na:"Θέλω να μάθω ελληνικά.",imper:"Έλα! Πες μου!",aorist:"Χθες είδα μια ταινία.",impf:"Παλιά έμενα στη Μόσχα.",cases:"Βλέπω τον φίλο μου.",voc:"Γεια σου, Γιάννη!",gen:"Το σπίτι της Μαρίας.",pron:"Αυτό είναι δικό μου.",adj:"Ένα μεγάλο, όμορφο σπίτι.",likes:"Μου αρέσει η θάλασσα.",an:"Αν έρθεις, θα πάμε.",num:"Χίλια πεντακόσια ευρώ.",vocab:"Το σπίτι μου βρίσκεται στο κέντρο.",
  paor:"Χθες κοιμήθηκα νωρίς.",fcont:"Από αύριο θα τρέχω κάθε πρωί.",aspect:"Θέλω να σε δω αύριο.",negimp:"Μην ανησυχείς!",comp:"Η Λεμεσός είναι πιο μεγάλη.",adv:"Ευτυχώς ήρθες γρήγορα.",pron2:"Σου το δίνω.",decl:"Το σπίτι των φίλων μου.",prep:"Πάω στη δουλειά με το λεωφορείο.",conj:"Ενώ έτρωγα, χτύπησε το τηλέφωνο.",rel:"Ο φίλος που μένει στη Λεμεσό.",time:"Μένω στην Κύπρο εδώ και δύο χρόνια.",
  health:"Με πονάει το κεφάλι μου.",shop:"Μπορώ να το δοκιμάσω;",food:"Τον λογαριασμό, παρακαλώ.",weather:"Σήμερα κάνει πολλή ζέστη.",work:"Δουλεύω σε μια εταιρεία.",city:"Στρίψτε αριστερά στο φανάρι.",free:"Χρόνια πολλά!",comm:"Με εκτίμηση,",
  listen:"Άκου προσεκτικά…",read:"ΚΛΕΙΣΤΟ ΛΟΓΩ ΑΡΓΙΑΣ",write:"Αγαπητή Ελένη,",speak:"Καλημέρα! Τι θα θέλατε;",exam:"Καλή επιτυχία!",
  cyhist:"1 Οκτωβρίου 1960",cystate:"Βουλή των Αντιπροσώπων",cygeo:"Όλυμπος, 1952 μ.",cyfest:"Καλό Πάσχα!",cyculture:"Χαλλούμι και κουμανταρία",cyexam:"Καλή επιτυχία!",abc:"Α, β, γ… ω",quant:"Θέλεις κάτι;",bank:"Στη σειρά σας, παρακαλώ!",dimin:"Ένα ουζάκι στην ταβερνούλα.",wish:"Χρόνια πολλά!"};
const QUEST_TOPICS = ["aorist","shop","work"];
const LESSON_N = LESSONS.filter(l=>l[0]!=="П").length;
const LANG_TOPICS = TOPICS.filter(t=>t.lvl!=="CY");
const CY_TOPICS = TOPICS.filter(t=>t.lvl==="CY");
const QUIZ_TOPICS = TOPICS.filter(t=>t.q.length);

let attempts=[], sample=null;
const LS_KEY="greek-a2-attempts";
function lsGet(k,d){ try{const v=localStorage.getItem(k); return v?JSON.parse(v):d;}catch(e){return d;} }
function lsSet(k,v){ try{localStorage.setItem(k,JSON.stringify(v));}catch(e){} }
attempts = lsGet(LS_KEY,[]);
const esc = s => String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function greekNum(n){ const u=["","α","β","γ","δ","ε","ϛ","ζ","η","θ"], t=["","ι","κ","λ","μ","ν","ξ","ο","π","ϟ"]; return t[Math.floor(n/10)%10]+u[n%10]+"ʹ"; }
const dayKey = ts => { const d=new Date(ts); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); };
const topicById = id => TOPICS.find(t=>t.id===id);

function mastery(tid, A=attempts){
  if(tid==="exam"||tid==="cyexam") return examBest(tid,A);
  const list=A.filter(a=>a.topic===tid).sort((a,b)=>b.at-a.at).slice(0,3);
  if(!list.length) return null;
  const c=list.reduce((s,a)=>s+a.correct,0), t=list.reduce((s,a)=>s+a.total,0);
  return t?Math.round(100*c/t):null;
}
function mastTot(tid,A=attempts){ return A.filter(a=>a.topic===tid).sort((a,b)=>b.at-a.at).slice(0,3).reduce((s,a)=>s+a.total,0); }
function examBest(mode,A=attempts){ const S=sessions(A).filter(s=>s.mode===mode&&s.total>=10); return S.length?Math.max(...S.map(s=>Math.round(100*s.correct/s.total))):null; }
function proven(tid,A=attempts){
  if(tid==="exam"||tid==="cyexam") return (examBest(tid,A)??0)>=70;
  return (mastery(tid,A)??0)>=80 && mastTot(tid,A)>=5;
}
function levelCalc(A=attempts){
  let wA1=0,sA1=0,wAll=0,sAll=0,tested=0;
  LANG_TOPICS.forEach(t=>{ const m=mastery(t.id,A); if(m!==null) tested++; const v=(m??0)*t.w; if(t.lvl==="A1"){wA1+=t.w;sA1+=v;} wAll+=t.w; sAll+=v; });
  const a1=Math.round(sA1/wA1), a2=Math.round(sAll/wAll);
  const idx = a2<20?0:a2<38?1:a2<55?2:a2<75?3:4;
  return {a1,a2,idx,band:["A1.1","A1.2","A1+","A2.1","A2"][idx],tested};
}
function cultureCalc(A=attempts){
  const ms=CY_TOPICS.map(t=>mastery(t.id,A));
  return {pct:Math.round(ms.reduce((s,m)=>s+(m??0),0)/CY_TOPICS.length), tested:ms.filter(m=>m!==null).length};
}
function sessions(A=attempts){
  const m=new Map();
  A.forEach(a=>{ const k=a.s??a.at; const s=m.get(k)||{s:k,at:a.at,mode:a.mode,correct:0,total:0,dur:a.dur||null,topics:new Set()};
    s.correct+=a.correct; s.total+=a.total; s.at=Math.min(s.at,a.at); s.topics.add(a.topic); if(a.dur) s.dur=a.dur; m.set(k,s); });
  return [...m.values()].sort((a,b)=>a.at-b.at);
}
function streaks(S){
  const act=new Set(S.map(s=>dayKey(s.at))), days=[...act].sort();
  const r={cur:0,best:0,days:days.length,freezes:0,frozen:new Set(),comeback:new Set()};
  if(!days.length) return r;
  const today=dayKey(Date.now()); let run=0, stock=0, n=0, gap=0;
  for(const d=new Date(days[0]+"T12:00:00"); dayKey(+d)<=today; d.setDate(d.getDate()+1)){
    const k=dayKey(+d);
    if(act.has(k)){ if(run===0&&gap>=3&&n>0) r.comeback.add(k); gap=0; run++; n++; if(n%5===0) stock=Math.min(2,stock+1); if(run>r.best) r.best=run; }
    else if(k!==today){ gap++; if(run>0&&stock>0){ stock--; r.frozen.add(k); } else run=0; }
  }
  r.cur=run; r.freezes=stock; return r;
}
function skillState(b,n,A=attempts){
  if(n.topic && proven(n.topic,A)) return "master";
  if(n.taught || b.open) return "ready";
  const firstOpen=b.nodes.findIndex(x=>!x.taught);
  return n.k===firstOpen?"next":"lock";
}
function stats(A=attempts){
  const S=sessions(A);
  const correct=S.reduce((x,s)=>x+s.correct,0), total=S.reduce((x,s)=>x+s.total,0);
  const perfect=S.filter(s=>s.total>=8 && s.correct===s.total).length;
  const dailyDays=[...new Set(S.map(s=>dayKey(s.at)))].filter(k=>dailyStatus(S,k).done).length;
  let xp=LESSON_N*25 + correct*10 + S.length*15 + perfect*40 + dailyDays*50;
  let skills=0, skillsAll=0, ready=0;
  BRANCHES.forEach(b=>b.nodes.forEach(n=>{ skillsAll++; const st=skillState(b,n,A); if(st==="master") skills++; if(st==="ready"||st==="next") ready++; }));
  xp += skills*30;
  const sk=streaks(S); xp += hookXP(S,sk);
  let L=1, rest=xp, need=200;
  while(rest>=need){ rest-=need; L++; need=200+100*(L-1); }
  const RANKS=[[1,"Ξένος","Чужестранец"],[4,"Μαθητής","Ученик"],[7,"Ταξιδιώτης","Путник"],[10,"Πολίτης","Гражданин"],[13,"Ρήτορας","Оратор"],[16,"Φιλόσοφος","Философ"]];
  const rank=RANKS.filter(r=>L>=r[0]).pop();
  return {S,correct,total,acc: total?Math.round(100*correct/total):null, perfect, dailyDays, xp, L, rest, need, rank, skills, skillsAll, ready, streak:streaks(S), level:levelCalc(A), culture:cultureCalc(A)};
}
function achievements(A=attempts){
  const st=stats(A), S=st.S, lv=st.level;
  const has=m=>S.some(s=>s.mode===m);
  const cnt=m=>S.filter(s=>s.mode===m).length;
  const hour=h=>S.some(s=>h(new Date(s.at).getHours()));
  const fast=S.some(s=>s.total>=10 && s.dur && s.dur<60000);
  const p=t=>proven(t,A)?1:0;
  const a2tested=TOPICS.filter(t=>t.lvl==="A2"&&mastery(t.id,A)!==null).length, a2all=TOPICS.filter(t=>t.lvl==="A2").length;
  const D=[
   ["l1","Πρώτο βήμα","Первый урок с преподавателем","bronze",LESSON_N,1],
   ["l10","Δεκάδα","10 уроков","bronze",LESSON_N,10],
   ["l25","Εικοσιπεντάδα","25 уроков","silver",LESSON_N,25],
   ["l40","Σαράντα","40 уроков","silver",LESSON_N,40],
   ["l60","Εξήντα","60 уроков","gold",LESSON_N,60],
   ["t1","Πρώτη δοκιμασία","Пройди первое испытание","bronze",S.length,1],
   ["t10","Αθλητής","10 испытаний","silver",S.length,10],
   ["t50","Μαραθώνιος","50 испытаний","gold",S.length,50],
   ["p1","Τέλειο","100% в испытании от 8 вопросов","silver",st.perfect,1],
   ["p5","Αλάνθαστος","5 испытаний на 100%","gold",st.perfect,5],
   ["c100","Εκατό","100 верных ответов","bronze",st.correct,100],
   ["c500","Πεντακόσια","500 верных ответов","silver",st.correct,500],
   ["c1000","Χίλια","1000 верных ответов","gold",st.correct,1000],
   ["diag","Διάγνωση","Пройди диагностику","bronze",has("diag")?1:0,1],
   ["mist","Διόρθωση","Пройди «Работу над ошибками»","bronze",has("mistakes")?1:0,1],
   ["orac","Μαντείο των Δελφών","Ответь на вопросы оракула (ИИ)","silver",has("gen")?1:0,1],
   ["s3","Τρεις μέρες","Серия: 3 дня подряд","bronze",st.streak.best,3],
   ["s7","Εβδομάδα","Серия: 7 дней подряд","silver",st.streak.best,7],
   ["s30","Ένας μήνας","Серия: 30 дней подряд","gold",st.streak.best,30],
   ["dq","Καθήκον","Выполни задание дня","bronze",st.dailyDays,1],
   ["dq7","Πειθαρχία","7 выполненных заданий дня","gold",st.dailyDays,7],
   ["sk5","Πέντε δεξιότητες","Освой 5 навыков","silver",st.skills,5],
   ["sk25","Είκοσι πέντε δεξιότητες","Освой 25 навыков","gold",st.skills,25],
   ["aor","Κύριος του χρόνου","Аорист: испытание ≥ 80%","silver",p("aorist"),1],
   ["cas","Τέσσερις πτώσεις","Все 4 падежа: испытания ≥ 80%","gold",p("cases")+p("voc")+p("gen"),3],
   ["a2t","Εξερευνητής","Пройди испытания по всем темам A2","silver",a2tested,a2all],
   ["lis","Ακροατής","Аудирование ≥ 80%","silver",p("listen"),1],
   ["rd","Αναγνώστης","Чтение ≥ 80%","silver",p("read"),1],
   ["wr","Συγγραφέας","Письмо: оценка ИИ ≥ 80","silver",p("write"),1],
   ["sp3","Συνομιλητής","Проведи 3 диалога с ИИ","bronze",cnt("speak"),3],
   ["exA2","Έτοιμος για A2","Пробный экзамен A2 ≥ 70%","gold",p("exam"),1],
   ["a1","Επίπεδο Α1","Владение материалом A1 ≥ 80%","gold",lv.a1,80],
   ["half","Μισός δρόμος","Путь к A2 ≥ 50%","gold",lv.a2,50],
   ["cy1","Ιστορικός","История Кипра ≥ 80%","bronze",p("cyhist"),1],
   ["cyall","Γνώστης της Κύπρου","Все 5 разделов культуры ≥ 80%","gold",CY_TOPICS.filter(t=>proven(t.id,A)).length,5],
   ["cyex","Πολιτισμός","Пробный экзамен по культуре ≥ 70%","gold",p("cyexam"),1],
   ["owl","Η κουκουβάγια της Αθηνάς","Испытание после 23:00","bronze",hour(h=>h>=23||h<4)?1:0,1],
   ["fast","Ερμής","10 вопросов быстрее минуты","silver",fast?1:0,1],
   ["back","Επιστροφή","Вернись после перерыва","bronze",st.streak.comeback.size,1],
   ["frz","Χειμώνας","Серию спасла заморозка","silver",st.streak.frozen.size,1],
   ["cyall","Κατακτητής","Захвати все 5 регионов Кипра","gold",CY_REG.filter(r=>regionState(r[0],srState(A)).won).length,5],
   ["boss1","Δοκιμή","Сдай пробный экзамен недели на 70%","silver",bossWins(S),1],
   ["chat3","Κουβέντα","Пройди 3 переписки","bronze",cnt("chat"),3],
   ["chatall","Ντόπιος","Все переписки без единой ошибки","gold",CHATS.filter((c,i)=>A.some(a=>a.topic==="chat"&&a.sc===i&&a.correct===a.total)).length,CHATS.length],
   ["blz","Αστραπή","Молния: 20 верных за минуту","silver",Math.max(0,...S.filter(s=>s.mode==="blitz").map(s=>s.correct)),20],
   ["nouns","Λεξικό","Слова в картинках ≥ 80%","silver",p("nouns"),1],
   ["vf","Ρήματα","Глаголы: узнай форму ≥ 80%","silver",p("vforms"),1],
   ["nf","Πτώσεις και γένη","Род и падеж ≥ 80%","silver",p("nforms"),1]
  ];
  return D.map(([id,gr,ru,tier,cur,max])=>({id,gr,ru,tier,cur:Math.min(cur,max),max,got:cur>=max}));
}

/* ===================== ART ===================== */
const TEMPLE = `<svg class="temple" viewBox="0 0 400 96" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><g fill="rgba(20,14,10,.55)"><path d="M0 96 V78 Q60 66 120 74 T260 70 T400 76 V96Z"/><g transform="translate(232 18)"><path d="M0 22 L60 2 L120 22Z"/><rect x="-2" y="22" width="124" height="6"/>${[0,1,2,3,4,5].map(i=>`<rect x="${4+i*21}" y="30" width="9" height="40"/>`).join("")}<rect x="-6" y="70" width="132" height="5"/><rect x="-10" y="75" width="140" height="5"/></g></g></svg>`;
function art(tid, phrase){
  const b=BRANCHES.find(x=>x.id===(TOPIC_BRANCH[tid]||"verbs"));
  const [c1,c2,c3]=b.pal;
  return `<div class="art" style="background:linear-gradient(180deg,${c1} 0%,${c2} 62%,${c3} 100%)"><div class="phr">${esc(phrase??PHRASE[tid]??"")}</div><div class="glyph">${b.g}</div>${TEMPLE}</div>`;
}
const ICON = {
  scroll:`<svg viewBox="0 0 24 24" fill="none" stroke="#5A4632" stroke-width="1.6"><path d="M6 4h11a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H8"/><path d="M6 4a2 2 0 0 0-2 2v1h4V6a2 2 0 0 0-2-2z" fill="#C9A06B"/><path d="M8 20a2 2 0 0 1-2-2V7"/><path d="M10 9h6M10 12h6M10 15h4"/></svg>`,
  laurel:`<svg viewBox="0 0 24 24" fill="none" stroke="#3E6B4C" stroke-width="1.6"><path d="M12 21c-5-2-8-6-8-12"/><path d="M12 21c5-2 8-6 8-12"/><g fill="#7FA36B" stroke="none"><ellipse cx="5" cy="9" rx="1.6" ry="2.6" transform="rotate(-20 5 9)"/><ellipse cx="6" cy="13.5" rx="1.6" ry="2.6" transform="rotate(-45 6 13.5)"/><ellipse cx="9" cy="17.5" rx="1.6" ry="2.6" transform="rotate(-65 9 17.5)"/><ellipse cx="19" cy="9" rx="1.6" ry="2.6" transform="rotate(20 19 9)"/><ellipse cx="18" cy="13.5" rx="1.6" ry="2.6" transform="rotate(45 18 13.5)"/><ellipse cx="15" cy="17.5" rx="1.6" ry="2.6" transform="rotate(65 15 17.5)"/></g></svg>`,
  flame:`<svg viewBox="0 0 24 24"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-3-1-6 1-9z" fill="#D9772F" stroke="#7A3414" stroke-width="1.2"/><path d="M12 13c1 1.5 3 2.4 3 4.4a3 3 0 0 1-6 0c0-1.4 1-2.4 3-4.4z" fill="#F4C26B"/></svg>`,
  coin:`<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="#D8B356" stroke="#7A5A12" stroke-width="1.4"/><circle cx="12" cy="12" r="6.3" fill="none" stroke="#8C6A16" stroke-width="1"/><text x="12" y="16" text-anchor="middle" font-family="EB Garamond,serif" font-size="10" font-weight="700" fill="#5A4210">Ξ</text></svg>`,
  lock:`<svg class="lk" viewBox="0 0 24 24" fill="currentColor"><path d="M7 10V7a5 5 0 0 1 10 0v3h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2 0h6V7a3 3 0 0 0-6 0z"/></svg>`,
  star:`<svg class="badge" viewBox="0 0 22 22"><path d="M11 1 L21 11 L11 21 L1 11Z" fill="#B88E2B" stroke="#F5EFE4" stroke-width="1.5"/><path d="M11 6.5l1.4 2.9 3.1.4-2.3 2.1.6 3.1-2.8-1.5-2.8 1.5.6-3.1-2.3-2.1 3.1-.4z" fill="#FFF4D6"/></svg>`,
  play:`<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>`,
  mic:`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>`
};

/* ===================== SPEECH ===================== */
let elVoice=null;
function pickVoice(){ try{ const v=speechSynthesis.getVoices(); elVoice=v.find(x=>/^el(-|_|$)/i.test(x.lang))||null; }catch(e){} }
const TTS = "speechSynthesis" in window;
if(TTS){ pickVoice(); try{ speechSynthesis.addEventListener("voiceschanged",pickVoice); }catch(e){} }
function say(text,rate=.9){ if(!TTS) return; try{ speechSynthesis.cancel(); const u=new SpeechSynthesisUtterance(text); u.lang="el-GR"; if(elVoice) u.voice=elVoice; u.rate=rate; speechSynthesis.speak(u);}catch(e){} }
const SR = window.SpeechRecognition || window.webkitSpeechRecognition || null;

/* ===================== AI ===================== */
const AI = {
  get ready(){ return ENV==="artifact" ? !!sample : !!CONFIG.aiUrl; },
  async json(kind, prompt){
    if(ENV==="artifact"){ if(!sample) throw new Error("no ai"); return await sample.json(prompt,{modelTier:"default"}); }
    if(!CONFIG.aiUrl) throw new Error("no ai");
    const r=await fetch(CONFIG.aiUrl,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({kind,prompt,initData:TG?TG.initData:""})});
    const data=await r.json().catch(()=>null);
    if(!r.ok) throw new Error((data&&data.error)||("HTTP "+r.status));
    return data;
  }
};
const AI_HINT = () => ENV==="artifact" ? "ИИ недоступен в этом просмотре" : "ИИ не настроен: укажите адрес прокси в config.js";

/* ===================== STORAGE ===================== */
const Store = {
  mode:"local", db:null, chunks:[],
  async init(onData){
    if(ENV==="artifact"){
      try{
        const d=await claude.use("db"); if(!d) return;
        let first=true;
        d.collection("attempts").onSnapshot(snap=>{
          this.db=d; this.mode="db";
          const remote=snap.docs.map(x=>x.data()).filter(Boolean);
          if(first){ first=false; const local=lsGet(LS_KEY,[]); if(local.length){ local.forEach(a=>{ if(!remote.some(r=>r.at===a.at&&r.topic===a.topic)) d.collection("attempts").add(a).catch(()=>{}); }); lsSet(LS_KEY,[]); } }
          onData(remote);
        },()=>{});
      }catch(e){}
      return;
    }
    if(ENV==="tg" && TG.CloudStorage && TG.isVersionAtLeast && TG.isVersionAtLeast("6.9")){
      try{
        const cs=TG.CloudStorage;
        const keys=(await new Promise((res,rej)=>cs.getKeys((e,k)=>e?rej(e):res(k||[])))).filter(k=>/^att_\d+$/.test(k)).sort((a,b)=>+a.slice(4)-+b.slice(4));
        const vals=keys.length?await new Promise((res,rej)=>cs.getItems(keys,(e,v)=>e?rej(e):res(v||{}))):{};
        this.chunks=keys.map(k=>{ try{return JSON.parse(vals[k]||"[]");}catch(e){return [];} });
        this.mode="cloud";
        let all=this.chunks.flat();
        const local=lsGet(LS_KEY,[]);
        const missing=local.filter(a=>!all.some(r=>r.at===a.at&&r.topic===a.topic));
        for(const a of missing) await this.cloudAdd(a);
        all=this.chunks.flat(); lsSet(LS_KEY,all); onData(all);
      }catch(e){ this.mode="local"; }
    }
  },
  async cloudAdd(r){
    const cs=TG.CloudStorage;
    let i=this.chunks.length-1;
    if(i<0 || JSON.stringify([...this.chunks[i],r]).length>4000){ this.chunks.push([]); i++; }
    this.chunks[i].push(r);
    await new Promise(res=>cs.setItem("att_"+i,JSON.stringify(this.chunks[i]),()=>res()));
  },
  async add(r){
    if(this.mode==="db"){ try{ await this.db.collection("attempts").add(r); return; }catch(e){} }
    attempts.push(r); lsSet(LS_KEY,attempts);
    if(this.mode==="cloud"){ try{ await this.cloudAdd(r); }catch(e){} }
  },
  label(){ return {db:"в артефакте claude.ai", cloud:"в облаке Telegram (привязано к вашему аккаунту)", local:"в этом браузере"}[this.mode]; }
};

/* ===================== RENDER ===================== */
let ST = null;
function renderHud(){
  ST = stats();
  document.getElementById("res").innerHTML = `
    <div class="pill" title="Опыт">${ICON.coin}<b class="num">${ST.xp}</b><span>XP</span></div>
    <div class="pill" title="Уроков пройдено">${ICON.scroll}<b class="num">${LESSON_N}</b><span>уроков</span></div>
    <div class="pill" title="Навыков освоено">${ICON.laurel}<b class="num">${ST.skills}</b><span>лавров</span></div>
    <div class="pill" title="Ударный режим" data-trainer="streak" style="cursor:pointer">${ICON.flame}<b class="num">${ST.streak.cur}</b><span>дн. подряд</span></div>`;
  document.getElementById("rankMini").innerHTML = `<div><div class="t">${ST.rank[1]}</div><div class="s">${ST.rank[2]} · уровень ${ST.L}</div></div><div class="dia" style="width:52px;height:52px"><b>${ST.L}</b></div>`;
}
function pctColor(m){ return m===null?"var(--muted)":m>=80?"var(--teal)":m>=55?"var(--gold)":"var(--bad)"; }
function renderCamp(){
  const s=ST, lv=s.level, cu=s.culture, today=dayKey(Date.now()), dq=dailyStatus(s.S,today);
  const qt = QUEST_TOPICS.map(id=>({t:topicById(id), m:mastery(id)}));
  const questDone = qt.filter(x=>(x.m??0)>=80).length;
  const weakest = TOPICS.filter(t=>t.st!=="next" && t.q.length).map(t=>({t,m:mastery(t.id)})).sort((a,b)=>(a.m??-1)-(b.m??-1)).slice(0,4);
  const mi=mistakeIds().length;
  const exA=examBest("exam"), exC=examBest("cyexam");
  document.getElementById("s-camp").innerHTML = `
  ${pilotHTML()}
  ${timeHTML()}
  ${pilotExtraHTML()}
  <div class="grid2">
    <div class="frame"><div class="in">
      <div class="player">
        <svg class="sky" viewBox="0 0 400 330" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="#F2E6CC">${Array.from({length:40},(_,i)=>`<circle cx="${(i*97)%400}" cy="${(i*53)%200}" r="${i%5?0.7:1.3}" opacity="${0.25+((i*7)%10)/20}"/>`).join("")}</g><g stroke="#C9B48D" stroke-width=".6" opacity=".35" fill="none"><circle cx="200" cy="140" r="96"/><circle cx="200" cy="140" r="122" stroke-dasharray="2 5"/></g></svg>
        <div class="dia emblem"><b>${s.L}</b><i>LVL</i></div>
        <div><div class="rk">${s.rank[1]}</div><div class="rkru">${s.rank[2]}</div></div>
        <div class="xp"><div class="track"><i style="width:${100*s.rest/s.need}%"></i></div>
          <div class="lbl num"><span>${s.rest} / ${s.need} XP</span><span>до уровня ${s.L+1}</span></div></div>
      </div>
      <div class="bar">
        <button class="keyact" data-key="KeyD"><kbd>D</kbd><span>Диагностика</span></button>
        <button class="keyact" data-key="KeyR" ${mi?"":"disabled"}><kbd>R</kbd><span>Ошибки${mi?` · ${mi}`:""}</span></button>
        <span class="num" style="color:#B9A888">Всего опыта: ${s.xp} XP</span>
      </div>
    </div></div>

    <div class="quest">
      <div class="eyebrow">Текущий квест · уроки 43–52</div>
      <h1>Αόριστος <span class="muted" style="font-weight:500">и рождественские покупки</span></h1>
      <div class="orn l"></div>
      <p>Что ты делал вчера? Έγραψα, άνοιξα, έκλεισα, ρώτησα — аорист по правилам основы (-ψα, -ξα, -σα). Плюс универмаг из главы 7 ΚΛΙΚ («Τι νούμερο φοράτε;», το ταμείο δεξιά από την είσοδο) профессии (νηπιαγωγός, σπουδάζω → σπούδασα) зимняя одежда («Πόσο κάνουν αυτές οι μπότες;») и греческий киоск: «Τα περίπτερα πουλάνε τσίχλες, εφημερίδες, εισιτήρια» — плюс «Πρέπει να ψωνίσεις χωρίς εμένα». Сдай три испытания на 80% и выше, чтобы закрыть квест и получить лавры.</p>
      <div class="objs">${qt.map(x=>`<div class="obj"><span class="chk ${(x.m??0)>=80?"on":""}"></span><span>${esc(x.t.t)}</span><span class="v num">${x.m===null?"—":x.m+"%"}</span></div>`).join("")}
        <div class="obj"><span></span><span class="muted">Награда</span><span class="v ember">+90 XP · 3 лавра</span></div></div>
      <div class="actions">
        <button class="btn em" data-key="KeyX"><kbd>X</kbd> Испытание квеста</button>
        <button class="btn pa" data-tab-go="skills"><kbd>␣</kbd> Древо навыков</button>
      </div>
      <div class="note">Квест выполнен: ${questDone} из 3</div>
      ${(()=>{const u=KLIK.find(x=>x.st==="now"); return u?`<button class="linkbtn klik-now" data-tab-go="codex">Учебник ΚΛΙΚ ${u.b}: глава ${u.u} из ${KLIK.filter(x=>x.b===u.b&&x.u).length} · «${esc(u.gr)}»</button>`:"";})()}
    </div>
  </div>

  ${trainersHTML()}
  ${leagueBox()}

  <div class="grid3">
    <div>
      <div class="panel-title"><h3>Задание дня</h3><div class="orn"></div></div>
      <p class="note" style="margin:0 0 4px">Новые задания каждый день · нажми, чтобы начать</p>
      <div class="objs">
        ${tasksHTML(dq,true)}
        <div class="obj"><span></span><span class="muted">Награда</span><span class="v ember">${dq.done?"получено · +50 XP":"+50 XP"}</span></div>
      </div>
    </div>
    <div>
      <div class="panel-title"><h3>Характеристики</h3><div class="orn"></div></div>
      <div class="stats">
        <div class="st"><span>Точность ответов</span><b class="num">${s.acc===null?"—":s.acc+"%"}</b></div>
        <div class="st"><span>Испытаний пройдено</span><b class="num">${s.S.length}</b></div>
        <div class="st"><span>Верных ответов</span><b class="num">${s.correct}</b></div>
        <div class="st"><span>Навыков освоено</span><b class="num">${s.skills} / ${s.skillsAll}</b></div>
        <div class="st"><span>Лучшая серия</span><b class="num">${s.streak.best} дн.</b></div>
        <div class="st"><span>Занятий с учителем</span><b class="num">${LESSONS.length} <i class="serif" style="color:var(--gold);font-weight:400">${greekNum(LESSONS.length)}</i></b></div>
      </div>
    </div>
    <div>
      <div class="panel-title"><h3>Слабые места</h3><div class="orn"></div></div>
      <div class="stats">${weakest.map(x=>`<div class="st" style="cursor:pointer" data-test="${x.t.id}"><span>${esc(x.t.t)}</span><b class="num" style="color:${pctColor(x.m)}">${x.m===null?"—":x.m+"%"}</b></div>`).join("")}</div>
      <p class="note" style="margin:8px 0 0">Нажми на строку, чтобы начать испытание.</p>
    </div>
  </div>

  <div>
    <div class="panel-title"><h3>Уровень владения языком</h3><div class="orn"></div></div>
    <div class="scale">${["A1.1","A1.2","A1+","A2.1","A2"].map((b,i)=>`<div class="sc ${lv.tested&&i<lv.idx?"on":""} ${lv.tested&&i===lv.idx?"cur":""}"><div class="dia d"></div><b>${b}</b></div>`).join("")}</div>
    <p class="note" style="text-align:center;margin:12px 0 0">${lv.tested?`По испытаниям: материал A1 — <b class="num">${lv.a1}%</b>, путь к A2 — <b class="num">${lv.a2}%</b>. Учтено ${lv.tested} из ${LANG_TOPICS.length} разделов.`:"Пройди диагностику [D], чтобы определить уровень."}</p>
  </div>

  <div>
    <div class="panel-title"><h3>Готовность к экзаменам</h3><div class="orn"></div></div>
    <div class="exams">
      <div class="exr"><div class="exh"><b>Язык A2</b><span class="num">${lv.a2}%</span></div><div class="pbar"><i style="width:${lv.a2}%"></i></div>
        <div class="note">Все темы A2 + аудирование, чтение, письмо, говорение. Пробный экзамен: ${exA===null?"не сдавался":`<b class="num" style="color:${exA>=70?"var(--teal)":"var(--bad)"}">${exA}%</b>`} · порог 70%</div>
        <div><button class="btn em" data-run="exam">Пробный экзамен A2</button></div></div>
      <div class="exr"><div class="exh"><b>Культура Кипра</b><span class="num">${cu.pct}%</span></div><div class="pbar"><i style="width:${cu.pct}%;background:linear-gradient(90deg,#1F4E5A,#B98A3A)"></i></div>
        <div class="note">История, государство, география, праздники, культура (${cu.tested} из ${CY_TOPICS.length} разделов). Пробный экзамен: ${exC===null?"не сдавался":`<b class="num" style="color:${exC>=70?"var(--teal)":"var(--bad)"}">${exC}%</b>`} · порог 70%</div>
        <div><button class="btn" data-run="cyexam">Пробный экзамен по культуре</button></div></div>
    </div>
  </div>`;
}
const MOBILE = () => window.matchMedia("(max-width:700px)").matches;
let skillBranch = lsGet("greek-skill-branch","verbs");
function renderSkills(){
  const STEP=120, mob=MOBILE();
  if(!BRANCHES.some(b=>b.id===skillBranch)) skillBranch="verbs";
  const chips = mob ? `<div class="bchips" role="tablist" aria-label="Ветки">${BRANCHES.map(b=>{const got=b.nodes.filter(n=>skillState(b,n)==="master").length;return `<button role="tab" data-branch="${b.id}" aria-selected="${b.id===skillBranch}"><b>${b.g}</b><span>${b.ru}</span><i class="num">${got}/${b.nodes.length}</i></button>`;}).join("")}</div>` : "";
  const cols = BRANCHES.filter(b=>!mob||b.id===skillBranch).map(b=>{
    const states=b.nodes.map(n=>skillState(b,n));
    const got=states.filter(x=>x==="master").length;
    const H=b.nodes.length*STEP+14;
    const xs=b.nodes.map((n,k)=> k%2? 66 : 34);
    const ys=b.nodes.map((n,k)=> 46+k*STEP);
    let lines="";
    for(let k=1;k<b.nodes.length;k++){
      const on = states[k-1]!=="lock" && states[k]!=="lock";
      const mx=(xs[k-1]+xs[k])/2, my=(ys[k-1]+ys[k])/2;
      lines+=`<line x1="${xs[k-1]}%" y1="${ys[k-1]}" x2="${xs[k]}%" y2="${ys[k]}" stroke="${on?"#6E5C47":"#B4A288"}" stroke-width="${on?1.4:1}" ${on?"":'stroke-dasharray="3 4"'}/><circle cx="${mx}%" cy="${my}" r="2.5" fill="${on?"#6E5C47":"#B4A288"}"/>`;
    }
    return `<div class="col">
      <div class="head"><span class="g">${b.gr}</span><span class="r">${b.ru}</span>
        <svg class="crest" viewBox="0 0 120 26" aria-hidden="true"><path d="M2 4 H118 L60 24Z" fill="none" stroke="#9D8A71" stroke-width="1"/><path d="M20 4 L60 18 L100 4" fill="none" stroke="#9D8A71" stroke-width=".7"/></svg>
        <span class="c num">${got} / ${b.nodes.length}</span></div>
      <div class="nodes" style="height:${H}px">
        <svg class="links" aria-hidden="true">${lines}</svg>
        ${b.nodes.map((n,k)=>{ const st=states[k]; return `<button class="node ${st}" data-skill="${b.id}:${k}" style="position:absolute;left:calc(${xs[k]}% - 38px);top:${ys[k]-38}px" aria-label="${esc(n.t)}">
          <span class="ring"></span><span class="disc">${st==="lock"?ICON.lock:`<span class="tok ${n.tok.length>5?"s":""}">${esc(n.tok)}</span>`}</span>${st==="master"?ICON.star:""}
          <span class="lbl">${esc(n.t)}</span></button>`;}).join("")}
      </div></div>`;
  }).join("");
  document.getElementById("s-skills").innerHTML = `
    <div class="h-sec" style="align-items:center;text-align:center"><div class="eyebrow">Древо навыков · всё для A2 и экзамена по культуре</div><h2>Семь школ греческого</h2>
      <p class="note" style="margin:0;max-width:66ch">Урок открывает навык. Освоить его — сдать испытание на 80% и выше (минимум 5 вопросов). Навыки речи и культура открыты сразу: тренируйся с первого дня.</p></div>
    <div class="legend"><span><i style="background:#1C3142"></i>Освоен</span><span><i style="background:#EFE5D3;box-shadow:0 0 0 1.5px #463A2D"></i>Открыт</span><span><i style="background:#E5C6A2;box-shadow:0 0 0 1.5px #C1602B"></i>Изучается сейчас</span><span><i style="background:#7D6650"></i>Ещё не на уроках</span></div>
    ${chips}<div class="tree-wrap"><div class="tree ${mob?"one":""}">${cols}</div></div>
    <div class="skp"><div class="dia big"><b class="num">${ST.ready}</b></div><div class="caps">Навыков к освоению</div><div class="note">Открыты, но ещё не подтверждены испытанием</div></div>`;
}
let trialFilter = lsGet("greek-trial-filter","all");
const FILTERS=[["all","Все"],["quest","Квест"],["weak","Подтянуть"],["A1","A1"],["A2","A2"],["skill","Речь"],["CY","Культура"]];
function trialCard(t){
  const m=mastery(t.id); const cls=m===null?"none":m>=80?"good":m>=55?"mid":"low";
  const needAI=!!t.ai, aiOK=AI.ready;
  const meta = t.ai==="write" ? "Задание как на экзамене · проверяет ИИ" : t.ai==="speak" ? "Диалог с ИИ в живой ситуации" : t.run==="chat" ? `${CHATS.length} ситуаций в мессенджере · без ИИ` : t.id==="listen" ? `${t.q.length} фраз на слух` : `${esc(t.from)} · ${t.q.length} вопросов`;
  return `<div class="tcard" data-test="${t.id}" tabindex="0" role="button" aria-label="Испытание: ${esc(t.t)}">
    ${art(t.id)}
    <div class="body"><h3>${esc(t.t)}</h3><div class="orn"></div>
      <p>${meta} · ${t.lvl==="CY"?"Кипр":t.lvl}</p>
      <div class="foot"><span class="mast ${cls} num">${m===null?"Не пройдено":m+"%"+(m>=80?" · освоено":"")}</span><span class="reward">до +${needAI?115:10*Math.min(10,t.q.length)+55} XP</span></div>
      <div class="foot">${!needAI&&aiOK&&t.q.length&&!t.trainer?`<button class="btn gh" data-gen="${t.id}">Оракул: новые вопросы</button>`:needAI&&!aiOK?`<span class="note" style="color:#C9B99C">${AI_HINT()}</span>`:"<span></span>"}<button class="btn em" data-test="${t.id}" ${needAI&&!aiOK?"disabled":""}>Начать</button></div>
    </div></div>`;
}
function renderTrials(){
  const list = TOPICS.filter(t=> trialFilter==="all" || (trialFilter==="weak" ? t.st!=="next" && (mastery(t.id)??0)<80 : trialFilter==="quest" ? QUEST_TOPICS.includes(t.id) : trialFilter==="skill" ? t.skill : t.lvl===trialFilter && !t.skill));
  const mi = mistakeIds().length;
  document.getElementById("s-trials").innerHTML = `
    ${trainersHTML()}
    <div class="banners">
      <div class="tcard banner"><div class="body"><div class="dia"><b>Δ</b></div><div class="bt">
        <h3>Диагностика</h3><p>24 вопроса из всех разделов языка. Определяет уровень A1.1 → A2.</p><div class="reward">до +390 XP</div>
        <div><button class="btn em" data-key="KeyD"><kbd>D</kbd> Начать</button></div></div></div></div>
      <div class="tcard banner"><div class="body"><div class="dia"><b>Ε</b></div><div class="bt">
        <h3>Работа над ошибками</h3><p>${mi?`${mi} вопросов, где ты ошибся. Ответь верно — и они уйдут из списка.`:"Ошибок пока нет. Они появятся после испытаний."}</p><div class="reward">до +${Math.min(mi,15)*10+15} XP</div>
        <div><button class="btn" data-key="KeyR" ${mi?"":"disabled"}><kbd>R</kbd> Начать</button></div></div></div></div>
      <div class="tcard banner"><div class="body"><div class="dia"><b>A2</b></div><div class="bt">
        <h3>Пробный экзамен A2</h3><p>30 вопросов: аудирование, чтение, грамматика, лексика. Порог — 70%.</p><div class="reward">до +355 XP · лавр</div>
        <div><button class="btn em" data-run="exam">Начать</button></div></div></div></div>
      <div class="tcard banner"><div class="body"><div class="dia"><b>Κ</b></div><div class="bt">
        <h3>Экзамен по культуре</h3><p>20 вопросов о Кипре: история, государство, география, праздники, культура. Порог — 70%.</p><div class="reward">до +255 XP · лавр</div>
        <div><button class="btn" data-run="cyexam">Начать</button></div></div></div></div>
    </div>
    <div class="filter" role="group" aria-label="Фильтр">${FILTERS.map(([k,l])=>`<button data-filter="${k}" aria-pressed="${trialFilter===k}">${l}</button>`).join("")}</div>
    <div class="grid3">${list.map(trialCard).join("")}</div>`;
}
function renderAch(){
  const A=achievements(), got=A.filter(a=>a.got).length;
  const order={gold:0,silver:1,bronze:2};
  const sorted=[...A].sort((a,b)=>(b.got-a.got)||(order[a.tier]-order[b.tier]));
  document.getElementById("s-ach").innerHTML = `
    <div class="ach-sum"><div class="h-sec"><div class="eyebrow">Зал славы</div><h2>Ачивки</h2></div><div class="n num">${got} получено <span>из ${A.length}</span></div></div>
    <div class="pbar"><i style="width:${100*got/A.length}%"></i></div>
    <div class="achs">${sorted.map(a=>achHTML(a)).join("")}</div>`;
}
function achHTML(a){
  return `<div class="ach ${a.got?a.tier:"off"}"><div class="dia"><b>${esc(a.gr[0])}</b></div><div style="min-width:0">
    <div class="tier">${{bronze:"Бронза",silver:"Серебро",gold:"Золото"}[a.tier]}${a.got?"":" · закрыто"}</div>
    <div class="nm">${esc(a.gr)}</div><div class="ru">${esc(a.ru)}</div>
    ${a.max>1&&!a.got?`<div class="mini"><i style="width:${100*a.cur/a.max}%"></i></div><div class="note num">${a.cur} / ${a.max}</div>`:""}</div></div>`;
}
function unitMastery(u){ const ms=u.topics.map(id=>mastery(id)).filter(m=>m!==null); return ms.length?Math.round(ms.reduce((s,m)=>s+m,0)/ms.length):null; }
function klikHTML(book){
  return KLIK.map((u,i)=>[u,i]).filter(([u])=>u.b===book).map(([u,i])=>{ const m=unitMastery(u);
    const st=u.st==="done"?"пройдена":u.st==="now"?"сейчас":"впереди";
    return `<button class="unit ${u.st}" data-unit="${i}"><span class="un num">${u.u||"·"}</span><span class="ut"><b>${esc(u.gr)}</b><span>${esc(u.ru)}</span>
      <span class="ubar"><i style="width:${m??0}%;background:${pctColor(m)}"></i></span></span><span class="us"><em>${st}</em><b class="num" style="color:${pctColor(m)}">${m===null?"—":m+"%"}</b></span></button>`; }).join("");
}
function renderCodex(){
  document.getElementById("s-codex").innerHTML = `
    <div class="grid2">
      <div>
        <div class="panel-title"><h3>Хроника уроков</h3><div class="orn"></div></div>
        <div class="chron">${LESSONS.slice().reverse().slice(0,6).map(l=>`<div class="lesson"><b>${l[0]==="П"?"Пробный":"Урок "+l[0]}${l[0]==="П"?"":`<i>${greekNum(l[0])}</i>`}</b><span class="t">${esc(l[2])}</span><span class="d">${new Date(l[1]+"T12:00:00").toLocaleDateString("ru-RU",{day:"numeric",month:"short"})}</span></div>`).join("")}</div>
        ${LESSONS.length>6?`<details class="more"><summary>Все уроки (${LESSONS.length})</summary><div class="chron">${LESSONS.slice().reverse().slice(6).map(l=>`<div class="lesson"><b>${l[0]==="П"?"Пробный":"Урок "+l[0]}${l[0]==="П"?"":`<i>${greekNum(l[0])}</i>`}</b><span class="t">${esc(l[2])}</span><span class="d">${new Date(l[1]+"T12:00:00").toLocaleDateString("ru-RU",{day:"numeric",month:"short"})}</span></div>`).join("")}</div></details>`:""}
      </div>
      <div style="display:flex;flex-direction:column;gap:30px">
        <div><div class="panel-title"><h3>Учебник ΚΛΙΚ Α1</h3><div class="orn"></div></div>
          <p class="note" style="margin:0 0 10px">Глава подсвечена по урокам; процент — средний результат испытаний по её темам. Нажми на главу — 12 вопросов по ней.</p>
          <div class="units">${klikHTML("A1")}</div></div>
        <div><div class="panel-title"><h3>Учебник ΚΛΙΚ Α2</h3><div class="orn"></div></div>
          <div class="units">${klikHTML("A2")}</div></div>
        <div><div class="panel-title"><h3>Что нужно для A2</h3><div class="orn"></div></div>
          <div class="stats">
            <div class="st"><span>Грамматика и лексика</span><b class="num">${TOPICS.filter(t=>!t.skill&&t.lvl!=="CY").length} тем</b></div>
            <div class="st"><span>Аудирование и чтение</span><b>тесты по формату</b></div>
            <div class="st"><span>Письмо (40–80 слов)</span><b>проверка ИИ</b></div>
            <div class="st"><span>Говорение</span><b>диалоги с ИИ</b></div>
            <div class="st"><span>Культура Кипра</span><b class="num">${CY_TOPICS.length} разделов</b></div>
          </div></div>
        <div><div class="panel-title"><h3>Как растёт опыт</h3><div class="orn"></div></div>
          <div class="stats">
            <div class="st"><span>Урок с преподавателем</span><b>+25 XP</b></div>
            <div class="st"><span>Верный ответ</span><b>+10 XP</b></div>
            <div class="st"><span>Пройденное испытание</span><b>+15 XP</b></div>
            <div class="st"><span>Испытание на 100%</span><b>+40 XP</b></div>
            <div class="st"><span>Освоенный навык (лавр)</span><b>+30 XP</b></div>
            <div class="st"><span>Задание дня</span><b>+50 XP</b></div>
          </div></div>
        <div><div class="panel-title"><h3>Ранги</h3><div class="orn"></div></div>
          <div class="stats">${[["1","Ξένος","Чужестранец"],["4","Μαθητής","Ученик"],["7","Ταξιδιώτης","Путник"],["10","Πολίτης","Гражданин"],["13","Ρήτορας","Оратор"],["16","Φιλόσοφος","Философ"]].map(r=>`<div class="st"><span><b class="serif" style="font-size:18px">${r[1]}</b> · ${r[2]}</span><b class="num" style="${ST.rank[1]===r[1]?"color:var(--ember)":""}">ур. ${r[0]}+</b></div>`).join("")}</div></div>
        <div><div class="panel-title"><h3>Перенос прогресса</h3><div class="orn"></div></div>
          <p class="note" style="margin:0 0 8px">Прогресс хранится ${Store.label()}. Чтобы перенести его между claude.ai и Telegram, скопируй код здесь и вставь его в другой версии.</p>
          <textarea id="xfer" class="xfer" rows="4" placeholder="Вставь сюда код прогресса…"></textarea>
          <div class="actions" style="margin-top:8px"><button class="btn pa" id="xExport">Скопировать мой прогресс</button><button class="btn" id="xImport">Загрузить из поля</button></div>
          <p class="note" id="xMsg"></p></div>
        <p class="note">Источник: Google Календарь и папка уроков на Google Диске (по 29 декабря 2026).</p>
      </div>
    </div>`;
}
try{ window.matchMedia("(max-width:700px)").addEventListener("change",()=>{ if(ST) renderSkills(); }); }catch(e){}
function renderAll(){ renderHud(); renderCamp(); renderSkills(); renderTrials(); renderAch(); renderCodex(); updateMainBtn(); }

/* ===================== SKILL MODAL ===================== */
function openSkill(id){
  const [bid,k]=id.split(":"); const b=BRANCHES.find(x=>x.id===bid); const n=b.nodes[+k]; const st=skillState(b,n);
  const m=n.topic?mastery(n.topic):null;
  const isExam=n.topic==="exam"||n.topic==="cyexam";
  const tname=n.topic&&!isExam?topicById(n.topic).t:"";
  const tid=n.topic||Object.keys(TOPIC_BRANCH).find(x=>TOPIC_BRANCH[x]===bid);
  const v=document.getElementById("veil");
  const req = st==="master" ? `Освоено · ${isExam?"экзамен":"испытание"} ${m}%` : isExam ? `Условие: пробный экзамен ≥ 70%${m!==null?` · лучший результат ${m}%`:""}` : `Условие: испытание «${esc(tname)}» ≥ 80%${m!==null?` · сейчас ${m}%`:""}`;
  v.innerHTML = `<div class="tcard kcard" role="dialog" aria-modal="true" aria-label="${esc(n.t)}">
    <button class="x" data-close aria-label="Закрыть">×</button>
    ${art(tid,n.desc)}
    <div class="body">
      <h3>${esc(n.t)}</h3>
      <p>${esc(b.gr)} · ${esc(n.when)}</p>
      <div class="orn"></div>
      <div class="req">${req}</div>
      ${st==="lock"?`<p>Навык ещё не пройден на уроках — можно попробовать пробное испытание.</p>`:""}
      <div class="foot"><button class="btn em" data-test="${n.topic}"><kbd>A</kbd> ${st==="master"?"Повторить":"Пройти испытание"}</button><button class="btn gh" data-close>Назад</button></div>
    </div></div>`;
  v.hidden=false; v.dataset.topic=n.topic||"";
  v.querySelector(".btn")?.focus();
  tgBack();
}
function closeVeil(){ const v=document.getElementById("veil"); v.hidden=true; v.innerHTML=""; tgBack(); }
document.getElementById("veil").addEventListener("click",e=>{
  if(e.target.id==="veil"||e.target.closest("[data-close]")) return closeVeil();
  const t=e.target.closest("[data-test]"); if(t){ closeVeil(); launch(t.dataset.test); }
});

/* ===================== LAUNCH ===================== */
function launch(tid){
  if(tid==="exam"||tid==="cyexam") return startQuiz(tid);
  const t=topicById(tid); if(!t) return;
  if(t.ai==="write") return startWrite();
  if(t.ai==="speak") return startSpeak();
  if(t.run==="chat") return startChat();
  startQuiz("topic",tid);
}

/* ===================== QUIZ ===================== */
function qid(tid,i){return tid+":"+i;}
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function getQ(id){const [tid,i]=id.split(":");const t=topicById(tid);if(!t)return null;const q=t.q[+i];return q?{id,tid,q:q[0],opts:q[1],ex:q[2]}:null;}
const qText = it => it.q.startsWith("say:") ? "На слух: «"+it.q.slice(4)+"»" : it.q.startsWith("pic:") ? "Картинка "+it.q.slice(4) : it.q.replace("\n"," ");
function mistakeIds(){
  const last={};
  attempts.slice().sort((a,b)=>a.at-b.at).forEach(a=>{(a.wrong||[]).forEach(w=>last[w]=a.at);(a.right||[]).forEach(r=>{if(last[r]!==undefined&&last[r]<a.at)delete last[r];});});
  return Object.keys(last).filter(id=>getQ(id));
}
function pick(tid,n){ const t=topicById(tid); return shuffle(t.q.map((_,i)=>qid(tid,i))).slice(0,n); }
let Q=null;
function openOverlay(){ closeVeil(); try{ if(ENV==="tg"&&TG.MainButton) TG.MainButton.hide(); }catch(e){} document.getElementById("quiz").hidden=false; document.body.style.overflow="hidden"; document.getElementById("quiz").scrollTop=0; tgBack(); }
function startQuiz(kind,arg){
  let items=[],title="";
  if(kind==="topic"){const t=topicById(arg);title=t.t;items=pick(t.id,10).map(getQ);}
  else if(kind==="diag"){title="Диагностика";QUIZ_TOPICS.filter(t=>t.lvl!=="CY").forEach(t=>{const n=t.st==="next"?1:(t.w>=1.5?2:1);pick(t.id,n).forEach(id=>items.push(getQ(id)));});items=shuffle(items).slice(0,24);}
  else if(kind==="exam"){title="Пробный экзамен A2";pick("listen",6).forEach(id=>items.push(getQ(id)));pick("read",6).forEach(id=>items.push(getQ(id)));
    shuffle(QUIZ_TOPICS.filter(t=>t.lvl!=="CY"&&!t.skill)).slice(0,18).forEach(t=>pick(t.id,1).forEach(id=>items.push(getQ(id))));}
  else if(kind==="cyexam"){title="Пробный экзамен по культуре Кипра";CY_TOPICS.forEach(t=>pick(t.id,4).forEach(id=>items.push(getQ(id))));items=shuffle(items);}
  else if(kind==="mistakes"){title="Работа над ошибками";items=shuffle(mistakeIds()).slice(0,15).map(getQ);}
  else if(kind==="gen"){title=arg.title;items=arg.items;}
  else if(kind==="drill"){const d=drillItems(arg);title=d.title;items=d.items;}
  else if(kind==="blitz"){title="⚡ Молния · 60 секунд";items=blitzItems();}
  else if(kind==="unit"){const u=KLIK[arg];title="ΚΛΙΚ "+u.b+" · "+(u.u?"глава "+u.u:"вводная")+" · "+u.gr;const ts=u.topics.filter(id=>(topicById(id)||{q:[]}).q.length);const per=Math.max(2,Math.ceil(12/ts.length));ts.forEach(id=>pick(id,per).forEach(x=>items.push(getQ(x))));items=shuffle(items).slice(0,12);}
  items=items.filter(Boolean).map(it=>({...it,order:shuffle(it.opts.map((o,i)=>i))}));
  if(quietOn()){ const f=items.filter(it=>!it.q.startsWith("say:")); if(f.length) items=f; }
  if(!items.length) return;
  Q={kind,title,items,i:0,answers:[],topicId:kind==="topic"?arg:(kind==="gen"?arg.tid:null),unitId:kind==="unit"?arg:null,drill:kind==="drill"?arg:null,start:Date.now(),combo:0,bestCombo:0,xp:0,spoken:-1,reveal:false};
  openOverlay(); if(kind==="blitz") blitzStart(); drawQ();
}
const quietOn=()=>+lsGet("greek-quiet",0)>Date.now();
function skipListen(){
  try{ if(TTS) speechSynthesis.cancel(); }catch(e){}
  lsSet("greek-quiet",Date.now()+3600e3);
  Q.items=Q.items.slice(0,Q.i).concat(Q.items.slice(Q.i).filter(it=>!it.q.startsWith("say:")));
  Q.reveal=false;
  if(Q.i<Q.items.length){ drawQ(); document.getElementById("quiz").scrollTop=0; }
  else if(Q.i>0) finishQuiz(); else closeQuiz();
}
function answer(oi){
  if(!Q||Q.answers[Q.i]!==undefined) return;
  Q.answers[Q.i]=oi;
  saveResume();
  if(oi===0){Q.combo++;Q.bestCombo=Math.max(Q.bestCombo,Q.combo);Q.xp+=10;} else Q.combo=0;
  haptic(oi===0);
  drawQ();
  if(Q.kind==="blitz") setTimeout(blitzNext, oi===0?350:1100);
}
function drawQ(){
  const it=Q.items[Q.i], ans=Q.answers[Q.i], N=Q.items.length, p=100*(Q.i+(ans!==undefined?1:0))/N;
  const isListen=it.q.startsWith("say:"), isPic=it.q.startsWith("pic:"), text=isListen?it.q.slice(4):isPic?it.q.slice(4):it.q;
  const split=!isListen&&!isPic&&TRAINER_TIDS.includes(it.tid)&&text.includes("\n"), lines=text.split("\n");
  const long=!isListen && (text.length>90 || text.includes("\n"));
  document.getElementById("quizIn").innerHTML=`
    <div class="qtop"><div><div class="eyebrow">Испытание</div><div class="t">${esc(Q.title)}</div></div>
      <div class="meta">${Q.kind==="blitz"?`<span class="btimer num" id="btimer">${Math.max(0,Math.ceil((Q.end-Date.now())/1000))} с</span>`:""}<span class="num">${Q.i+1}${Q.kind==="blitz"?"":" / "+N}</span>${Q.combo>=2?`<span class="combo num">Серия ×${Q.combo}</span>`:""}<span class="xpgain num">+${Q.xp} XP</span></div></div>
    <div class="qprog"><i style="width:${p}%"></i><s style="left:${p}%"></s></div>
    ${quietOn()&&Q.kind!=="blitz"?`<p class="note" style="margin:0">🔇 Задания на слух скрыты на час. <button class="linkbtn" data-q="unmute">Вернуть звук</button></p>`:""}
    ${Q.kind!=="topic"?`<div class="topicname">${esc((topicById(it.tid)||{}).t||"")}</div>`:""}
    ${isListen?`<div class="listen"><div class="lbtns"><button class="btn em big" data-q="play">${ICON.play} Прослушать</button><button class="btn pa" data-q="slow">Медленнее</button></div>
      ${ans===undefined?`<button class="linkbtn" data-q="skip">🔇 Не могу слушать — пропустить</button>`:""}
      ${ans!==undefined||Q.reveal?`<div class="qq">${esc(text)}</div>`:`<div class="qq muted">Что вы услышали?</div>`}
      ${!TTS||!elVoice?`<p class="note">${TTS?"Греческий голос не найден в системе — фразу прочитает голос по умолчанию. Добавьте греческий язык в настройках озвучки телефона.":"Браузер не умеет озвучивать текст."} <button class="linkbtn" data-q="reveal">Показать текст</button></p>`:""}</div>`
    :isPic?`<div class="qpic">${text}</div><div class="qprompt">Что это?</div>`
    :split?(lines[1].startsWith("(")?`<div class="qq" lang="el">${esc(lines[0])}</div><div class="qhint" lang="el">${esc(lines.slice(1).join(" "))}</div>`:`<div class="qprompt">${esc(lines[0])}</div><div class="qq qbig" lang="el">${esc(lines.slice(1).join(" "))}</div>`)
    :`<div class="qq ${long?"long":""}">${esc(text)}</div>`}
    <div class="opts">${it.order.map((oi,k)=>{let c="";if(ans!==undefined){if(oi===0)c="right";else if(oi===ans)c="wrong";else c="dim";}
      return `<button class="opt ${c}" data-opt="${oi}" ${ans!==undefined?"disabled":""}><kbd>${k+1}</kbd><span>${esc(it.opts[oi])}</span></button>`;}).join("")}</div>
    ${ans!==undefined?`<div class="expl"><div class="orn"></div><div class="v" style="color:${ans===0?"var(--teal)":ans===-1?"var(--gold)":"var(--bad)"}">${ans===0?"Σωστά! +10 XP":ans===-1?"Запомни: "+esc(it.opts[0]):"Λάθος · верно: "+esc(it.opts[0])}</div><p>${esc(it.ex||"")}</p><div class="orn"></div></div>`:""}
    <div class="qfoot"><button class="btn pa" data-q="close"><kbd>Esc</kbd> Выйти</button>
      ${Q.kind==="blitz"?`<span class="note">Верно: ${Q.answers.filter(a=>a===0).length} · рекорд ${blitzBest()}</span>`:ans!==undefined?`<button class="btn em" data-q="next" id="nextBtn"><kbd>↵</kbd> ${Q.i+1<N?"Дальше":"Итоги"}</button>`:`<button class="btn pa" data-q="idk">🤷 Не знаю</button>`}</div>`;
  if(isListen && Q.spoken!==Q.i){ Q.spoken=Q.i; setTimeout(()=>say(text),250); }
  if(ans!==undefined&&Q.kind!=="blitz") document.getElementById("nextBtn").focus({preventScroll:true});
}
async function commit(recs){
  const before=stats(), achBefore=new Set(achievements().filter(a=>a.got).map(a=>a.id));
  const merged=[...attempts.filter(a=>!recs.some(r=>r.s===a.s&&r.topic===a.topic)),...recs];
  const after=stats(merged), achAfter=achievements(merged).filter(a=>a.got&&!achBefore.has(a.id));
  for(const r of recs) await Store.add(r);
  setTimeout(()=>Remind.sync(),0);
  const tk=dayKey(Date.now()), firstToday=!before.S.some(s=>dayKey(s.at)===tk), dqNow=!dailyStatus(before.S,tk).done&&dailyStatus(after.S,tk).done;
  const hk=hookBanners(before,after,tk,firstToday,dqNow);
  return {gained:after.xp-before.xp-hk.hidden, html:`
    ${hk.html}
    ${firstToday?`<div class="streakup">🔥 Серия: ${after.streak.cur} ${plDays(after.streak.cur)} подряд${after.streak.cur>1?" — так держать!":" — начало положено!"}</div>`:""}
    ${dqNow?`<div class="streakup gold">★ Задание дня выполнено · +50 XP</div>`:""}
    ${after.L>before.L?`<div class="lvlup">Новый уровень ${after.L}${after.rank[1]!==before.rank[1]?" · "+after.rank[1]:""}</div>`:""}
    ${achAfter.length?`<div><div class="panel-title"><h3>Новые ачивки</h3><div class="orn"></div></div><div class="newach">${achAfter.map(a=>achHTML(a)).join("")}</div></div>`:""}`};
}
async function finishQuiz(){
  const per={};
  Q.items.forEach((it,i)=>{const p=per[it.tid] ||= {correct:0,total:0,wrong:[],right:[]};p.total++;if(Q.answers[i]===0){p.correct++;if(!it.gen)p.right.push(it.id);}else if(!it.gen)p.wrong.push(it.id);});
  const now=Date.now(), dur=now-Q.start;
  const recs=Object.entries(per).map(([topic,p],k)=>({topic,...p,at:now+k,s:now,dur,mode:Q.kind,...(Q.drill?{drill:Q.drill}:{})}));
  const bestBefore=Q.kind==="blitz"?blitzBest():0;
  lsSet("greek-resume",null);
  const res=await commit(recs);
  const correct=Q.answers.filter(a=>a===0).length, N=Q.items.length, pct=Math.round(100*correct/N);
  const isExam=Q.kind==="exam"||Q.kind==="cyexam", pass=isExam?70:80;
  const wrong=Q.items.map((it,i)=>({it,a:Q.answers[i]})).filter(x=>x.a!==0);
  const micro=Q.drill==="micro";
  const verdict=micro?(correct===N?"Идеально! День засчитан, серия сохранена.":"День засчитан, серия сохранена. Ошибки вернутся в следующих вопросах — так и запоминается."):Q.kind==="blitz"?(correct>bestBefore?`Новый рекорд: ${correct} верных за минуту!`:`${correct} верных за минуту. Рекорд — ${bestBefore}.`):isExam?(pct>=70?"Экзамен сдан бы. Так держать — и закрепляй слабые темы.":"Пока ниже порога 70%. Разбери ошибки и потренируй слабые разделы."):pct>=80?"Испытание пройдено. Навык подтверждён.":pct>=55?"Неплохо. Повтори ошибки через пару дней.":"Испытание не пройдено. Открой конспект урока и попробуй снова.";
  document.getElementById("quizIn").innerHTML=`
    <div class="res-hero">
      <div class="eyebrow">${esc(Q.title)}</div>
      <div class="caps" style="color:${micro||pct>=pass?"var(--teal)":pct>=55?"var(--gold)":"var(--bad)"}">${micro?"Μπράβο!":pct>=pass?"Νίκη":pct>=55?"Σχεδόν":"Ξανά"}</div>
      <div class="pct num">${pct}%</div>
      <div class="sub">${verdict}</div>
    </div>
    <div class="orn"></div>
    <div class="gains">
      <div><b class="num">${correct}/${N}</b><span>верно</span></div>
      <div><b class="num" style="color:var(--teal)">+${res.gained}</b><span>опыта</span></div>
      <div><b class="num">×${Q.bestCombo}</b><span>лучшая серия</span></div>
      <div><b class="num">${Math.round(dur/1000)} с</b><span>время</span></div>
    </div>
    ${res.html}
    ${wrong.length?`<div><div class="panel-title"><h3>Ошибки</h3><div class="orn"></div></div><div class="mist">${wrong.map(x=>`<div class="m"><div class="q">${esc(qText(x.it))}</div><div class="a">Твой ответ: <span class="bad">${x.a===-1?"не знаю":esc(x.it.opts[x.a])}</span> · верно: <span class="ok">${esc(x.it.opts[0])}</span></div><div class="note">${esc(x.it.ex||"")}</div></div>`).join("")}</div></div>`:""}
    <div class="qfoot"><button class="btn pa" data-q="close"><kbd>Esc</kbd> В меню</button><div style="display:flex;gap:10px;flex-wrap:wrap">${mistakeIds().length?`<button class="btn" data-q="mist"><kbd>R</kbd> Ошибки</button>`:""}<button class="btn em" data-q="again"><kbd>↵</kbd> ${Q.drill==="micro"?"Ещё тренировка":"Ещё раз"}</button></div></div>`;
  Q.done=true;
  document.getElementById("quiz").scrollTop=0;
  if(Store.mode!=="db") renderAll();
}
function closeQuiz(){ if(Q&&Q.tick) clearInterval(Q.tick); try{ if(TTS) speechSynthesis.cancel(); }catch(e){} if(Q&&Q.rec) try{Q.rec.abort();}catch(e){} document.getElementById("quiz").hidden=true;document.body.style.overflow="";Q=null;renderAll();tgBack(); }
function again(){const k=Q.kind,t=Q.topicId,uid=Q.unitId,dr=Q.drill;closeQuiz();if(k==="topic"||(k==="gen"&&t))launch(t);else if(k==="write")startWrite();else if(k==="speak")startSpeak();else if(k==="unit")startQuiz("unit",uid);else if(k==="drill")startQuiz("drill",dr);else startQuiz(k);}
document.getElementById("quiz").addEventListener("click",e=>{
  const o=e.target.closest("[data-opt]"); if(o) return answer(+o.dataset.opt);
  const b=e.target.closest("[data-q]"); if(!b) return;
  const a=b.dataset.q;
  if(a==="close") closeQuiz();
  else if(a==="next"){ if(Q.i+1<Q.items.length){Q.i++;Q.reveal=false;drawQ();document.getElementById("quiz").scrollTop=0;} else finishQuiz(); }
  else if(a==="again") again();
  else if(a==="mist"){ closeQuiz(); startQuiz("mistakes"); }
  else if(a==="play"){ say(Q.items[Q.i].q.slice(4)); }
  else if(a==="slow"){ say(Q.items[Q.i].q.slice(4),.65); }
  else if(a==="reveal"){ Q.reveal=true; drawQ(); }
  else if(a==="skip"){ skipListen(); }
  else if(a==="idk"){ answer(-1); }
  else if(a==="unmute"){ lsSet("greek-quiet",0); drawQ(); }
  else if(a==="w-new"){ Q.task=nextTask(Q.task); drawWrite(); }
  else if(a==="w-send"){ gradeWrite(); }
  else if(a==="sc"){ beginDialog(+b.dataset.i); }
  else if(a==="d-send"){ sendDialog(); }
  else if(a==="d-end"){ gradeDialog(); }
  else if(a==="d-say"){ say(b.dataset.t); }
  else if(a==="d-mic"){ micDialog(b); }
});

/* ===================== WRITING (AI) ===================== */
const WRITE_TASKS = [
  "Напишите e-mail другу (60–80 слов): вы переехали в новую квартиру. Опишите её и пригласите друга в гости.",
  "Напишите записку соседу (40–60 слов): вы уезжаете на неделю. Попросите поливать цветы и забирать почту.",
  "Напишите письмо учительнице (50–70 слов): ваш ребёнок заболел и три дня не придёт в школу.",
  "Опишите свой обычный будний день (60–80 слов).",
  "Напишите другу, как прошли ваши выходные (60–80 слов). Используйте прошедшее время.",
  "Ответьте на объявление о сдаче квартиры (60–80 слов): представьтесь и задайте три вопроса.",
  "Напишите приглашение на день рождения (40–60 слов): когда, где, что взять с собой.",
  "Напишите короткий отзыв о таверне, где вы ужинали (60–80 слов).",
  "Напишите другу о своих планах на лето (60–80 слов). Используйте будущее время.",
  "Напишите письмо в языковую школу (60–80 слов): спросите о курсах, расписании и цене."
];
function nextTask(cur){ const rest=WRITE_TASKS.filter(t=>t!==cur); return rest[Math.floor(Math.random()*rest.length)]; }
function startWrite(){
  Q={kind:"write",title:"Письмо",task:nextTask(),phase:"edit",text:"",start:Date.now(),topicId:"write"};
  openOverlay(); drawWrite();
}
const words = s => (s.trim().match(/[\p{L}\d]+/gu)||[]).length;
function drawWrite(){
  const W=document.getElementById("quizIn");
  if(Q.phase==="done"){ return; }
  const busy=Q.phase==="wait";
  W.innerHTML=`
    <div class="qtop"><div><div class="eyebrow">Испытание · письмо</div><div class="t">Письменное задание A2</div></div><div class="meta"><span class="num" id="wc">${words(Q.text)} слов</span></div></div>
    <div class="taskcard"><div class="eyebrow">Задание</div><div class="task">${esc(Q.task)}</div><div class="note">Пиши по-гречески. Ошибки — это нормально: ИИ исправит текст и объяснит каждую ошибку.</div></div>
    <textarea id="wtxt" class="wtxt" rows="9" lang="el" placeholder="Γεια σου…" ${busy?"disabled":""}>${esc(Q.text)}</textarea>
    <div class="qfoot"><div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn pa" data-q="close"><kbd>Esc</kbd> Выйти</button><button class="btn pa" data-q="w-new" ${busy?"disabled":""}>Другое задание</button></div>
      <button class="btn em" data-q="w-send" id="wsend" ${busy||words(Q.text)<15?"disabled":""}>${busy?"Проверяю…":"Сдать на проверку"}</button></div>
    ${Q.err?`<p class="note" style="color:var(--bad)">${esc(Q.err)}</p>`:""}`;
  const ta=document.getElementById("wtxt");
  ta.addEventListener("input",()=>{ Q.text=ta.value; const n=words(Q.text); document.getElementById("wc").textContent=n+" слов"; document.getElementById("wsend").disabled=n<15; });
  if(!busy) ta.focus({preventScroll:true});
}
async function gradeWrite(){
  if(!AI.ready){ Q.err=AI_HINT(); return drawWrite(); }
  Q.phase="wait"; Q.err=""; drawWrite();
  const prompt=`Ты экзаменатор по новогреческому языку (экзамен A2, Κέντρο Ελληνικής Γλώσσας). Русскоязычный ученик выполнил письменное задание.
Задание: «${Q.task}»
Текст ученика:
"""
${Q.text}
"""
Оцени текст по критериям A2: выполнение задания, лексика, грамматика, орфография и ударения, связность. Будь доброжелателен, но точен.
Ответь только JSON-объектом:
{"score": целое 0–100, "level": "A1" | "A2" | "B1", "corrected": "полностью исправленный текст на греческом", "errors": [{"wrong":"фрагмент с ошибкой","right":"как правильно","why":"короткое объяснение по-русски"}], "good": "что получилось хорошо (по-русски, 1 фраза)", "tip": "главный совет (по-русски, 1–2 фразы)"}
Не больше 8 ошибок, самые важные.`;
  try{
    const r=await AI.json("grade_write",prompt);
    const score=Math.max(0,Math.min(100,Math.round(+r.score||0)));
    const now=Date.now();
    const res=await commit([{topic:"write",correct:Math.round(score/10),total:10,wrong:[],right:[],at:now,s:now,dur:now-Q.start,mode:"write"}]);
    Q.phase="done"; Q.done=true;
    document.getElementById("quizIn").innerHTML=`
      <div class="res-hero"><div class="eyebrow">Письмо · ${esc(r.level||"")}</div>
        <div class="caps" style="color:${score>=80?"var(--teal)":score>=55?"var(--gold)":"var(--bad)"}">${score>=80?"Νίκη":score>=55?"Σχεδόν":"Ξανά"}</div>
        <div class="pct num">${score}</div><div class="sub">${esc(r.good||"")}</div></div>
      <div class="orn"></div>
      <div class="gains"><div><b class="num">${words(Q.text)}</b><span>слов</span></div><div><b class="num" style="color:var(--teal)">+${res.gained}</b><span>опыта</span></div><div><b class="num">${(r.errors||[]).length}</b><span>ошибок</span></div></div>
      ${res.html}
      <div><div class="panel-title"><h3>Исправленный текст</h3><div class="orn"></div></div><div class="corrected" lang="el">${esc(r.corrected||"")}</div></div>
      ${(r.errors||[]).length?`<div><div class="panel-title"><h3>Разбор ошибок</h3><div class="orn"></div></div><div class="mist">${r.errors.map(x=>`<div class="m"><div class="a"><span class="bad">${esc(x.wrong)}</span> → <span class="ok">${esc(x.right)}</span></div><div class="note">${esc(x.why)}</div></div>`).join("")}</div></div>`:""}
      ${r.tip?`<div class="taskcard"><div class="eyebrow">Совет</div><div>${esc(r.tip)}</div></div>`:""}
      <div class="qfoot"><button class="btn pa" data-q="close"><kbd>Esc</kbd> В меню</button><button class="btn em" data-q="again"><kbd>↵</kbd> Новое задание</button></div>`;
    document.getElementById("quiz").scrollTop=0;
    if(Store.mode!=="db") renderAll();
  }catch(e){ Q.phase="edit"; Q.err="Не удалось проверить: "+(e&&e.message||"ошибка")+". Попробуй ещё раз."; drawWrite(); }
}

/* ===================== SPEAKING / DIALOG (AI) ===================== */
const SCENARIOS = [
  {t:"Знакомство",d:"Новый сосед расспрашивает о тебе: откуда ты, чем занимаешься, семья, хобби.",role:"дружелюбный сосед-киприот по имени Андреас"},
  {t:"Магазин одежды",d:"Ты покупаешь куртку: размер, цвет, цена, примерка.",role:"продавщица в магазине одежды в Лимассоле"},
  {t:"У врача",d:"Опиши симптомы, ответь на вопросы и договорись о лечении.",role:"семейный врач"},
  {t:"Как пройти",d:"Ты в Ларнаке и ищешь почту и остановку автобуса.",role:"прохожий на улице Ларнаки"},
  {t:"В таверне",d:"Закажи еду и напитки, спроси о блюдах, попроси счёт.",role:"официант в кипрской таверне"},
  {t:"Аренда квартиры",d:"Звонишь по объявлению: цена, комнаты, район, когда посмотреть.",role:"хозяйка квартиры, разговор по телефону"},
  {t:"Планы на выходные",d:"Договорись с другом о встрече: куда, когда, во сколько.",role:"твой друг Костас"},
  {t:"Как прошли выходные",d:"Расскажи коллеге, что ты делал в прошлые выходные. Тренируй аорист.",role:"коллега на работе в понедельник утром"}
];
function startSpeak(){
  Q={kind:"speak",title:"Говорение",phase:"pick",msgs:[],start:Date.now(),topicId:"speak"};
  openOverlay(); drawSpeak();
}
function drawSpeak(){
  const W=document.getElementById("quizIn");
  if(Q.phase==="pick"){
    W.innerHTML=`<div class="qtop"><div><div class="eyebrow">Испытание · говорение</div><div class="t">Выбери ситуацию</div></div></div>
      <p class="note" style="margin:0">Собеседник говорит по-гречески простыми фразами уровня A2. Отвечай письменно${SR?" или голосом":""}. После 4–8 реплик нажми «Завершить» — ИИ оценит диалог и покажет, как сказать лучше.</p>
      <div class="scen">${SCENARIOS.map((s,i)=>`<button class="sc-card" data-q="sc" data-i="${i}"><b>${esc(s.t)}</b><span>${esc(s.d)}</span></button>`).join("")}</div>
      <div class="qfoot"><button class="btn pa" data-q="close"><kbd>Esc</kbd> Выйти</button><span></span></div>`;
    return;
  }
  const mine=Q.msgs.filter(m=>m.who==="me").length;
  W.innerHTML=`<div class="qtop"><div><div class="eyebrow">Говорение · ${esc(Q.sc.t)}</div><div class="t">${esc(Q.sc.d)}</div></div><div class="meta"><span class="num">${mine} / 8 реплик</span></div></div>
    <div class="chat" id="chat">${Q.msgs.map(m=>m.who==="ai"?`<div class="bub ai"><div lang="el">${esc(m.el)}</div>
        <div class="bub-tools"><button class="linkbtn" data-q="d-say" data-t="${esc(m.el)}">${ICON.play} Озвучить</button><details><summary>Перевод</summary>${esc(m.ru||"")}</details>${m.hint?`<details><summary>Подсказка</summary>${esc(m.hint)}</details>`:""}</div></div>`
      :`<div class="bub me" lang="el">${esc(m.el)}</div>`).join("")}${Q.phase==="wait"?`<div class="bub ai typing">…</div>`:""}</div>
    ${Q.err?`<p class="note" style="color:var(--bad)">${esc(Q.err)}</p>`:""}
    <div class="dinput"><input id="dtxt" lang="el" autocomplete="off" placeholder="Твой ответ по-гречески…" ${Q.phase!=="chat"?"disabled":""}>${SR?`<button class="btn pa" data-q="d-mic" title="Сказать голосом" ${Q.phase!=="chat"?"disabled":""}>${ICON.mic}</button>`:""}<button class="btn em" data-q="d-send" ${Q.phase!=="chat"?"disabled":""}>Ответить</button></div>
    <div class="qfoot"><button class="btn pa" data-q="close"><kbd>Esc</kbd> Выйти</button><button class="btn" data-q="d-end" ${mine<3||Q.phase!=="chat"?"disabled":""}>${Q.phase==="grading"?"Оцениваю…":"Завершить и оценить"}</button></div>`;
  const inp=document.getElementById("dtxt");
  inp.addEventListener("keydown",e=>{ if(e.key==="Enter"){ e.preventDefault(); sendDialog(); } });
  const ch=document.getElementById("chat"); ch.scrollTop=ch.scrollHeight;
  if(Q.phase==="chat") inp.focus({preventScroll:true});
}
const transcript = () => Q.msgs.map(m=>(m.who==="ai"?"Собеседник: ":"Ученик: ")+m.el).join("\n");
async function aiTurn(){
  Q.phase="wait"; Q.err=""; drawSpeak();
  const prompt=`Ты играешь роль: ${Q.sc.role}. Ситуация: ${Q.sc.d}
Собеседник — русскоязычный ученик, изучающий новогреческий на уровне A2. Говори только по-гречески, короткими простыми фразами (1–2 предложения, лексика A2), задавай по одному вопросу, чтобы ученик говорил. Не исправляй ошибки в ответе — просто продолжай естественно.
${Q.msgs.length?"Диалог до сих пор:\n"+transcript():"Начни разговор первым."}
Ответь только JSON-объектом: {"reply":"твоя реплика по-гречески","ru":"её перевод на русский","hint":"подсказка ученику по-русски: как можно ответить (1 фраза, с греческим примером)"}`;
  try{
    const r=await AI.json("dialog_turn",prompt);
    Q.msgs.push({who:"ai",el:String(r.reply||""),ru:String(r.ru||""),hint:String(r.hint||"")});
    Q.phase="chat"; drawSpeak(); say(String(r.reply||""));
  }catch(e){ Q.phase="chat"; Q.err="ИИ не ответил: "+(e&&e.message||"ошибка"); drawSpeak(); }
}
function beginDialog(i){
  if(!AI.ready){ Q.err=AI_HINT(); return; }
  Q.sc=SCENARIOS[i]; Q.phase="chat"; Q.msgs=[]; aiTurn();
}
function sendDialog(){
  if(!Q||Q.phase!=="chat") return;
  const inp=document.getElementById("dtxt"); const v=inp.value.trim(); if(!v) return;
  Q.msgs.push({who:"me",el:v});
  if(Q.msgs.filter(m=>m.who==="me").length>=8) return gradeDialog();
  aiTurn();
}
function micDialog(btn){
  if(!SR) return;
  try{
    const rec=new SR(); rec.lang="el-GR"; rec.interimResults=false; rec.maxAlternatives=1; Q.rec=rec;
    btn.classList.add("on");
    rec.onresult=e=>{ const t=e.results[0][0].transcript; const inp=document.getElementById("dtxt"); if(inp) inp.value=(inp.value?inp.value+" ":"")+t; };
    rec.onerror=e=>{ Q.err="Микрофон недоступен: "+(e.error||"ошибка")+". Можно отвечать текстом."; drawSpeak(); };
    rec.onend=()=>btn.classList.remove("on");
    rec.start();
  }catch(e){ Q.err="Распознавание речи недоступно. Отвечай текстом."; drawSpeak(); }
}
async function gradeDialog(){
  Q.phase="grading"; drawSpeak();
  const prompt=`Ты экзаменатор устной части экзамена по новогреческому A2. Ситуация: ${Q.sc.d}
Диалог (реплики ученика написаны им самим):
${transcript()}
Оцени только реплики ученика: выполнение коммуникативной задачи, грамматика, лексика, уместность. Будь доброжелателен.
Ответь только JSON-объектом: {"score": целое 0–100, "notes":[{"you":"реплика ученика","better":"как лучше сказать по-гречески","why":"короткое объяснение по-русски"}], "good":"что получилось (по-русски, 1 фраза)", "tip":"главный совет (по-русски, 1–2 фразы)"}
В notes — только реплики, которые стоит улучшить (до 6).`;
  try{
    const r=await AI.json("grade_dialog",prompt);
    const score=Math.max(0,Math.min(100,Math.round(+r.score||0)));
    const now=Date.now();
    const res=await commit([{topic:"speak",correct:Math.round(score/10),total:10,wrong:[],right:[],at:now,s:now,dur:now-Q.start,mode:"speak"}]);
    Q.phase="done"; Q.done=true;
    document.getElementById("quizIn").innerHTML=`
      <div class="res-hero"><div class="eyebrow">Говорение · ${esc(Q.sc.t)}</div>
        <div class="caps" style="color:${score>=80?"var(--teal)":score>=55?"var(--gold)":"var(--bad)"}">${score>=80?"Νίκη":score>=55?"Σχεδόν":"Ξανά"}</div>
        <div class="pct num">${score}</div><div class="sub">${esc(r.good||"")}</div></div>
      <div class="orn"></div>
      <div class="gains"><div><b class="num">${Q.msgs.filter(m=>m.who==="me").length}</b><span>реплик</span></div><div><b class="num" style="color:var(--teal)">+${res.gained}</b><span>опыта</span></div></div>
      ${res.html}
      ${(r.notes||[]).length?`<div><div class="panel-title"><h3>Как сказать лучше</h3><div class="orn"></div></div><div class="mist">${r.notes.map(x=>`<div class="m"><div class="a"><span class="bad">${esc(x.you)}</span> → <span class="ok">${esc(x.better)}</span></div><div class="note">${esc(x.why)}</div></div>`).join("")}</div></div>`:""}
      ${r.tip?`<div class="taskcard"><div class="eyebrow">Совет</div><div>${esc(r.tip)}</div></div>`:""}
      <div class="qfoot"><button class="btn pa" data-q="close"><kbd>Esc</kbd> В меню</button><button class="btn em" data-q="again"><kbd>↵</kbd> Новый диалог</button></div>`;
    document.getElementById("quiz").scrollTop=0;
    if(Store.mode!=="db") renderAll();
  }catch(e){ Q.phase="chat"; Q.err="Не удалось оценить: "+(e&&e.message||"ошибка"); drawSpeak(); }
}

/* ===================== ORACLE (AI quiz) ===================== */
async function genQuestions(tid,btn){
  const t=topicById(tid); if(!AI.ready||!t) return;
  const old=btn.textContent; btn.disabled=true; btn.textContent="Оракул думает…";
  const ex=t.q.slice(0,4).map(q=>({q:q[0],options:q[1],explain:q[2]}));
  const listen=tid==="listen";
  const prompt=`Ты преподаватель новогреческого для русскоязычного ученика уровня A1→A2${t.lvl==="CY"?" (готовится к экзамену по культуре Кипра)":""}. Тема: «${t.t}».
Составь 8 НОВЫХ тестовых вопросов с 4 вариантами. Первый вариант в options — всегда правильный, остальные три — правдоподобные ошибки; ровно один правильный. Современный греческий с ударениями. explain — одна короткая фраза по-русски.${listen?' Поле q начинай с "say:" и пиши после него греческую фразу для озвучки; options — варианты перевода на русский.':""} Не повторяй примеры.${t.lvl==="CY"?" Используй только достоверные, проверяемые факты.":""}
Примеры формата: ${JSON.stringify(ex)}
Ответь только JSON-объектом: {"items":[{"q":"...","options":["верный","...","...","..."],"explain":"..."}]}`;
  try{
    const r=await AI.json("quiz",prompt);
    const arr=Array.isArray(r)?r:(r&&r.items)||[];
    const items=arr.filter(x=>x&&x.q&&Array.isArray(x.options)&&x.options.length===4).slice(0,8)
      .map((x,i)=>({id:"gen:"+i,tid,q:String(x.q),opts:x.options.map(String),ex:String(x.explain||""),gen:true}));
    btn.textContent=old; btn.disabled=false;
    if(items.length) startQuiz("gen",{tid,title:t.t+" · оракул",items}); else btn.textContent="Оракул молчит";
  }catch(e){
    btn.textContent=e&&e.code==="not_granted"?"Нет доступа":"Ошибка, ещё раз";
    setTimeout(()=>{btn.textContent=old;btn.disabled=false;},2500);
  }
}

/* ===================== TRANSFER ===================== */
async function doExport(){
  const code=JSON.stringify({v:1,attempts});
  const ta=document.getElementById("xfer"); ta.value=code; ta.select();
  let ok=false; try{ await navigator.clipboard.writeText(code); ok=true; }catch(e){ try{ ok=document.execCommand("copy"); }catch(_){} }
  document.getElementById("xMsg").textContent=ok?`Скопировано: ${attempts.length} записей. Вставь код в другой версии.`:"Код в поле выше — выдели и скопируй его вручную.";
}
async function doImport(){
  const msg=document.getElementById("xMsg");
  try{
    const data=JSON.parse(document.getElementById("xfer").value.trim());
    const list=(Array.isArray(data)?data:data.attempts||[]).filter(a=>a&&a.topic&&typeof a.at==="number"&&typeof a.total==="number");
    const fresh=list.filter(a=>!attempts.some(r=>r.at===a.at&&r.topic===a.topic));
    for(const a of fresh) await Store.add(a);
    msg.textContent=`Загружено новых записей: ${fresh.length}.`;
    if(Store.mode!=="db") renderAll();
  }catch(e){ msg.textContent="Не получилось прочитать код. Проверь, что он скопирован целиком."; }
}

/* ===================== TELEGRAM ===================== */
function haptic(ok){ try{ if(TG&&TG.HapticFeedback) TG.HapticFeedback.notificationOccurred(ok?"success":"error"); }catch(e){} }
function tgBack(){
  if(!TG||!TG.BackButton) return;
  try{ const open=!document.getElementById("quiz").hidden||!document.getElementById("veil").hidden; open?TG.BackButton.show():TG.BackButton.hide(); }catch(e){}
}
function initTelegram(){
  try{
    TG.ready(); TG.expand();
    if(TG.isVersionAtLeast("6.1")){ TG.setHeaderColor("#E6DCCB"); TG.setBackgroundColor("#D8C7AC"); }
    if(TG.isVersionAtLeast("7.7")&&TG.disableVerticalSwipes) TG.disableVerticalSwipes();
    TG.BackButton.onClick(()=>{ if(!document.getElementById("quiz").hidden) closeQuiz(); else if(!document.getElementById("veil").hidden) closeVeil(); });
    document.documentElement.classList.add("tg");
  }catch(e){}
}

/*@@PRACTICE@@*/

/* ===================== NAV + KEYS ===================== */
const TABS=["camp","skills","trials","ach","codex"];
let cur=lsGet("greek-game-tab","camp"); if(!TABS.includes(cur)) cur="camp";
function showTab(name){
  cur=name;
  document.querySelectorAll(".tab").forEach(b=>b.setAttribute("aria-selected",b.dataset.tab===name));
  TABS.forEach(n=>document.getElementById("s-"+n).hidden=n!==name);
  lsSet("greek-game-tab",name);
  if(MOBILE()) window.scrollTo(0,0); else document.querySelector(`.tab[data-tab="${name}"]`)?.scrollIntoView({block:"nearest",inline:"center"});
}
function runKey(code){
  if(code==="KeyD") startQuiz("diag");
  else if(code==="KeyR"){ if(mistakeIds().length) startQuiz("mistakes"); }
  else if(code==="KeyX"){ const t=QUEST_TOPICS.map(id=>({id,m:mastery(id)??-1})).sort((a,b)=>a.m-b.m)[0]; startQuiz("topic",t.id); }
}
document.getElementById("tabs").addEventListener("click",e=>{const b=e.target.closest(".tab");if(b)showTab(b.dataset.tab);});
document.addEventListener("click",e=>{
  if(e.target.closest("#quiz,#veil")) return;
  if(e.target.closest("#xExport")) return doExport();
  if(e.target.closest("#xImport")) return doImport();
  const g=e.target.closest("[data-gen]"); if(g){ e.stopPropagation(); return genQuestions(g.dataset.gen,g); }
  const k=e.target.closest("[data-key]"); if(k) return runKey(k.dataset.key);
  const r=e.target.closest("[data-run]"); if(r) return startQuiz(r.dataset.run);
  const tg=e.target.closest("[data-tab-go]"); if(tg) return showTab(tg.dataset.tabGo);
  const br=e.target.closest("[data-branch]"); if(br){ skillBranch=br.dataset.branch; lsSet("greek-skill-branch",skillBranch); renderSkills(); document.querySelector('[data-branch="'+skillBranch+'"]')?.scrollIntoView({block:"nearest",inline:"center"}); return; }
  const un=e.target.closest("[data-unit]"); if(un) return startQuiz("unit",+un.dataset.unit);
  const sk=e.target.closest("[data-skill]"); if(sk) return openSkill(sk.dataset.skill);
  const f=e.target.closest("[data-filter]"); if(f){ trialFilter=f.dataset.filter; lsSet("greek-trial-filter",trialFilter); return renderTrials(); }
  const t=e.target.closest("[data-test]"); if(t && !t.querySelector("button[disabled][data-test]")) return launch(t.dataset.test);
});
document.addEventListener("keydown",e=>{
  if(e.metaKey||e.ctrlKey||e.altKey) return;
  if(Q){
    if(e.key==="Escape") return closeQuiz();
    if(Q.kind==="hub"||Q.kind==="chat"){ if(Q.done&&e.key==="Enter"){e.preventDefault();beginChat(Q.ci);} return; }
    if(Q.kind==="write"||Q.kind==="speak"){ if(Q.done&&e.key==="Enter"){e.preventDefault();again();} return; }
    if(Q.done){ if(e.key==="Enter"){e.preventDefault();again();} else if(e.code==="KeyR"&&mistakeIds().length){closeQuiz();startQuiz("mistakes");} return; }
    if(Q.answers[Q.i]===undefined && /^[1-4]$/.test(e.key)){ const oi=Q.items[Q.i].order[+e.key-1]; if(oi!==undefined) answer(oi); }
    else if(Q.answers[Q.i]!==undefined && e.key==="Enter" && Q.kind!=="blitz"){ e.preventDefault(); if(Q.i+1<Q.items.length){Q.i++;Q.reveal=false;drawQ();} else finishQuiz(); }
    return;
  }
  if(e.target.closest&&e.target.closest("textarea,input")) return;
  const v=document.getElementById("veil");
  if(!v.hidden){ if(e.key==="Escape") closeVeil(); else if(e.code==="KeyA"&&v.dataset.topic){ const t=v.dataset.topic; closeVeil(); launch(t); } return; }
  if(e.code==="KeyQ"){ showTab(TABS[(TABS.indexOf(cur)+TABS.length-1)%TABS.length]); }
  else if(e.code==="KeyE"){ showTab(TABS[(TABS.indexOf(cur)+1)%TABS.length]); }
  else if(e.code==="Space" && cur==="camp"){ e.preventDefault(); showTab("skills"); }
  else if(["KeyD","KeyR","KeyX"].includes(e.code)) runKey(e.code);
  else if(e.key==="Enter"){ const t=e.target.closest?.(".tcard[data-test]"); if(t) launch(t.dataset.test); }
});

async function initRuntime(){
  if(TG) initTelegram();
  if(ENV==="artifact"){ claude.use("sample").then(s=>{ sample=s; if(s&&!Q) renderAll(); }).catch(()=>{}); }
  await Store.init(list=>{ attempts=list; if(!Q) renderAll(); else if(Q.done) renderHud(); });
  if(!Q) renderAll();
  setTimeout(maybeStreakPopup, ENV==="artifact"?1500:350);
  setTimeout(()=>Remind.sync(),2000);
}
renderAll(); showTab(cur); initRuntime();

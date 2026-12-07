(function () {
  'use strict';
  const KEY='ev-strategic-ops-v1';
  let state;
  const clone=x=>JSON.parse(JSON.stringify(x));
  const avg=xs=>xs.length?xs.reduce((a,b)=>a+b,0)/xs.length:0;
  const clamp=n=>Math.max(0,Math.min(100,n));
  const byId=(collection,id)=>state[collection].find(x=>x.id===id);
  const person=id=>byId('people',id);
  const department=id=>byId('departments',id);
  const objective=id=>byId('objectives',id);
  const pillar=id=>byId('pillars',id);
  const user=()=>person(state.currentUser);
  const isOverdue=t=>t.status!=='completed'&&t.dueDate<EVData.day(0);
  const status=t=>isOverdue(t)?'overdue':t.status;
  // Planned work is the average task progress within each objective.
  const implementation=id=>avg(state.tasks.filter(t=>t.objective===id).map(t=>Number(t.progress)||0));
  // Outcomes compare the current value with the baseline-to-target span, including decreasing targets.
  const kpiAchievement=k=>k.pending?null:k.target===k.baseline?(k.current===k.target?100:0):clamp((k.current-k.baseline)/(k.target-k.baseline)*100);
  // Measures still waiting for an approved target are left out; an objective with none scored has no outcome yet.
  const outcome=id=>{const ks=state.kpis.filter(k=>k.objective===id&&!k.pending);return ks.length?avg(ks.map(kpiAchievement)):null;};
  const avgKnown=xs=>avg(xs.filter(x=>x!==null&&x!==undefined));
  const departmentMetrics=id=>{
    const os=state.objectives.filter(o=>o.department===id);
    return {implementation:avg(os.map(o=>implementation(o.id))),outcome:avgKnown(os.map(o=>outcome(o.id)))};
  };
  // Equal department weights prevent larger departments from dominating the institution score.
  const institutionMetrics=()=>({implementation:avg(state.departments.map(d=>departmentMetrics(d.id).implementation)),outcome:avg(state.departments.map(d=>departmentMetrics(d.id).outcome))});
  function syncSnapshots(){
    const week=EVData.monday();
    state.departments.forEach(d=>{
      const m=departmentMetrics(d.id), existing=state.snapshots.find(s=>s.department===d.id&&s.week===week);
      if(existing){existing.implementation=Number(m.implementation.toFixed(1));existing.outcome=Number(m.outcome.toFixed(1));}
      else state.snapshots.push({department:d.id,week,implementation:Number(m.implementation.toFixed(1)),outcome:Number(m.outcome.toFixed(1))});
      const ordered=state.snapshots.filter(s=>s.department===d.id).sort((a,b)=>a.week.localeCompare(b.week));
      if(ordered.length>8){const remove=new Set(ordered.slice(0,ordered.length-8));state.snapshots=state.snapshots.filter(s=>!remove.has(s));}
    });
  }
  function save(){syncSnapshots();(()=>{try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){}})();}
  function init(){
    try {const value=JSON.parse(localStorage.getItem(KEY));state=value&&value.version===5&&Array.isArray(value.tasks)?value:EVData.seed();}
    catch(_){state=EVData.seed();}
    migrate();save();return state;
  }
  function reset(){state=EVData.seed();migrate();save();}
  function setUser(id){if(person(id)){let had=false;try{had=!!(sessionStorage.getItem(SKEY)||localStorage.getItem(SKEY));}catch(_){}state.currentUser=id;save();if(had)keepSession(id);}}
  // Executives oversee several departments; the Treasurer / CFO reports straight to the President.
  const oversees=(p=user())=>p&&p.role==='executive'?(p.oversees||[]):[];
  const executiveOf=deptId=>person(department(deptId)?.executive)||null;
  const reportsTo=p=>p.role==='staff'?person(department(p.department)?.head):p.role==='head'?(executiveOf(p.department)||state.people.find(x=>x.role==='president')):p.role==='executive'?state.people.find(x=>x.role==='president'):null;
  const canSeeDepartment=id=>user().role==='president'||oversees().includes(id)||user().department===id;
  const visibleTasks=()=>state.tasks.filter(t=>user().role==='president'?person(t.owner)?.role==='head':user().role==='executive'?oversees().includes(objective(t.objective)?.department):user().role==='head'?objective(t.objective)?.department===user().department:t.owner===user().id);
  const canSeeTask=t=>visibleTasks().some(x=>x.id===t.id);
  const canEditTask=t=>canSeeTask(t)&&user().role!=='president' || (user().role==='president'&&canSeeTask(t));
  function assignees(objectiveId){
    const o=objective(objectiveId);if(!o)return [];
    if(user().role==='president'||oversees().includes(o.department))return state.people.filter(p=>p.role==='head'&&p.department===o.department);
    if(user().role==='head'&&o.department===user().department)return state.people.filter(p=>p.department===o.department);
    if(user().role==='staff'&&o.department===user().department)return [user()];
    return [];
  }
  function allowedObjectives(){return state.objectives.filter(o=>user().role==='president'||oversees().includes(o.department)||o.department===user().department);}
  function addTask(fields){
    const o=objective(fields.objective), permitted=assignees(fields.objective).some(p=>p.id===fields.owner);
    if(!o||!permitted||!fields.title.trim()||!fields.startDate||!fields.dueDate||fields.dueDate<fields.startDate)throw Error('Check the task title, assignment, and dates.');
    const t={id:'t'+state.nextId++,title:fields.title.trim(),description:fields.description.trim(),objective:o.id,owner:fields.owner,assignedBy:user().id,startDate:fields.startDate,dueDate:fields.dueDate,progress:0,status:'not started',completedAt:null,notes:[]};
    state.tasks.unshift(t);save();return t;
  }
  function updateTask(id,progress,statusValue,note){
    const t=byId('tasks',id);if(!t||!canEditTask(t))throw Error('This task is unavailable.');
    const n=clamp(Number(progress));t.progress=statusValue==='completed'?100:n;
    t.status=t.progress===100?'completed':statusValue==='not started'?'not started':'in progress';
    t.completedAt=t.status==='completed'?EVData.day(0):null;
    if(note.trim())t.notes.push({author:user().id,text:note.trim(),at:EVData.now().toISOString()});
    save();
  }
  function updateKpi(id,value){
    const k=byId('kpis',id);if(!k||user().role!=='head'||user().department!==k.department)throw Error('You cannot update this measure.');
    const n=Number(value);if(!Number.isFinite(n))throw Error('Enter a valid number.');
    k.current=n;k.history[k.history.length-1]=n;save();
  }
  const reportType=()=>user().role==='head'?'department':user().role==='staff'?'staff':user().role==='executive'?'executive':null;
  const canSeeReport=r=>user().role==='president'?r.type!=='staff':user().role==='executive'?(r.type==='executive'&&r.author===user().id)||(r.type==='department'&&oversees().includes(r.department)):user().role==='head'?r.department===user().department:r.type==='staff'&&r.author===user().id;
  const canReviewReport=r=>r.status==='submitted'&&(user().role==='president'?r.type==='executive'||(r.type==='department'&&!department(r.department)?.executive):user().role==='executive'?r.type==='department'&&oversees().includes(r.department):user().role==='head'&&r.type==='staff'&&r.department===user().department);
  function upsertReport(fields,submit){
    const type=reportType();if(!type)throw Error('This role cannot write reports.');
    const week=EVData.monday(),existing=state.reports.find(r=>r.type===type&&r.author===user().id&&r.week===week);
    if(existing&&existing.status==='reviewed')throw Error('This report has already been reviewed.');
    const content={accomplishments:fields.accomplishments.trim(),challenges:fields.challenges.trim(),nextPlan:fields.nextPlan.trim(),helpNeeded:fields.helpNeeded.trim()};
    if(submit&&(!content.accomplishments||!content.nextPlan))throw Error('Accomplishments and next week’s plan are required to submit.');
    const stamp=submit?{submittedAt:EVData.now().toISOString()}:{};
    if(existing){Object.assign(existing,content,{status:submit?'submitted':'draft'},stamp);}
    else state.reports.unshift({id:'r'+state.nextId++,type,department:type==='executive'?null:user().department,author:user().id,week,status:submit?'submitted':'draft',...content,...stamp,reviewComment:'',reviewer:null});
    save();
  }
  function reviewReport(id,comment){
    const r=byId('reports',id);if(!r||!canReviewReport(r))throw Error('This report cannot be reviewed.');
    if(!comment.trim())throw Error('Add a review comment.');
    r.status='reviewed';r.reviewComment=comment.trim();r.reviewer=user().id;r.reviewedAt=EVData.now().toISOString();save();
  }
  const channels=()=>state.channels.filter(c=>user().role==='president'?c.id==='leadership':user().role==='executive'?c.id==='leadership'||oversees().includes(c.id):user().role==='head'?c.id==='leadership'||c.id===user().department:c.id===user().department);
  function postMessage(channel,text){
    if(!channels().some(c=>c.id===channel)||!text.trim())throw Error('Choose a channel and enter a message.');
    state.messages.push({id:'m'+state.nextId++,channel,author:user().id,text:text.trim(),at:EVData.now().toISOString()});save();
  }
  const history=id=>{
    const weeks=[...new Set(state.snapshots.map(s=>s.week))].sort().slice(-8);
    return weeks.map(week=>{
      const rows=state.snapshots.filter(s=>s.week===week&&(id? s.department===id:true));
      return {week,implementation:avg(rows.map(r=>r.implementation)),outcome:avg(rows.map(r=>r.outcome))};
    });
  };

  // ================= Accounts and sign-in =================
  // Demo only: accounts live in this browser. A real system checks passwords on a server.
  const DEMO_PASSWORD='eden2028';
  const DOMAIN='eden-valley.org';
  const emailFor=p=>p.name.replace(/^Dr\.\s*/,'').toLowerCase().normalize('NFD').replace(/[^a-z\s-]/g,'').trim().split(/\s+/).join('.')+'@'+DOMAIN;
  const ADMINS=['daniel','hannah'];
  function migrate(){
    if(!state.accounts){
      state.accounts={};
      state.people.forEach(p=>{state.accounts[p.id]={email:emailFor(p),pw:null,salt:null,active:true,admin:ADMINS.includes(p.id),mustChange:false,lastSignIn:null,failed:0,lockedUntil:0};});
    }
    if(!state.mail){const seeded=EVData.seedMail(state.people);state.mail=seeded.mail;state.mailbox=seeded.mailbox;}
    if(!state.mailbox)state.mailbox={};
    // Earlier quarters for the framework trend; the current quarter is always live.
    if(!state.monthly){
      // Sample: last month is in for everyone; this month only for some departments.
      state.monthly={};const cur=monthKey(),prev=prevMonthKey();
      state.departments.forEach((d,i)=>{
        const head=d.head,vals=Object.fromEntries(state.kpis.filter(k=>k.department===d.id).map(k=>[k.id,k.current]));
        const book={[prev]:{by:head,at:prev+'-28T16:00:00.000Z',values:vals}};
        if(i%2===0)book[cur]={by:head,at:EVData.day(-Math.min(3,EVData.now().getDate()-1))+'T15:30:00.000Z',values:vals};
        state.monthly[d.id]=book;
      });
    }
    if(!state.quarterly){
      state.quarterly={};
      state.departments.forEach((d,i)=>{const now=departmentPerformance(d.id);state.quarterly[d.id]=[.78,.86,.93].map((f,j)=>Math.max(0,Math.round(now*f+((i+j)%3-1)*3)));});
    }
  }
  const account=id=>state.accounts[id];
  const isAdmin=()=>!!account(state.currentUser)?.admin;
  async function hash(text){
    const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('');
  }
  function randomText(len,chars='abcdefghjkmnpqrstuvwxyz23456789'){
    const a=crypto.getRandomValues(new Uint32Array(len));return [...a].map(n=>chars[n%chars.length]).join('');
  }
  async function passwordMatches(a,pw){return a.pw?(await hash(a.salt+pw))===a.pw:pw===DEMO_PASSWORD;}
  async function storePassword(a,pw){a.salt=randomText(16);a.pw=await hash(a.salt+pw);}
  const findAccount=email=>{const e=String(email||'').trim().toLowerCase();const id=Object.keys(state.accounts).find(k=>state.accounts[k].email===e);return id?{id,a:state.accounts[id]}:null;};
  async function signIn(email,pw){
    const wrong='That email and password don’t match. Check them and try again.';
    const hit=findAccount(email);
    if(!hit||!person(hit.id))throw Error(wrong);
    const a=hit.a;
    if(!a.active)throw Error('This account is turned off. Please contact Administration.');
    if(a.lockedUntil>Date.now())throw Error(`Too many tries. Please wait ${Math.ceil((a.lockedUntil-Date.now())/1000)} seconds and try again.`);
    if(!(await passwordMatches(a,pw))){
      a.failed=(a.failed||0)+1;
      if(a.failed>=5){a.failed=0;a.lockedUntil=Date.now()+60000;save();throw Error('Too many tries. Please wait 60 seconds and try again.');}
      save();throw Error(wrong);
    }
    a.failed=0;a.lockedUntil=0;a.lastSignIn=EVData.now().toISOString();state.currentUser=hit.id;save();
    return hit.id;
  }
  function checkNewPassword(next,confirm){
    if(String(next).length<8)throw Error('Use at least 8 characters for the new password.');
    if(next!==confirm)throw Error('The two new passwords don’t match.');
  }
  async function changePassword(current,next,confirm){
    const a=account(state.currentUser);
    if(!a.mustChange&&!(await passwordMatches(a,current)))throw Error('Your current password is not right.');
    checkNewPassword(next,confirm);
    if(await passwordMatches(a,next))throw Error('Choose a password that is different from the current one.');
    await storePassword(a,next);a.mustChange=false;save();
  }
  function requireAdmin(){if(!isAdmin())throw Error('Only administrators can manage accounts.');}
  async function resetPassword(id){
    requireAdmin();const a=account(id);if(!a)throw Error('Account not found.');
    const temp=randomText(4)+'-'+randomText(4);
    await storePassword(a,temp);a.mustChange=true;a.failed=0;a.lockedUntil=0;save();
    return temp;
  }
  function setActive(id,on){
    requireAdmin();if(id===state.currentUser)throw Error('You cannot turn off your own account.');
    account(id).active=!!on;save();
  }
  async function addPerson({name,title,department:dept,email}){
    requireAdmin();
    name=String(name||'').trim();title=String(title||'').trim();
    if(!name||!title)throw Error('Enter a name and a job title.');
    if(!department(dept))throw Error('Choose a department.');
    const addr=(String(email||'').trim().toLowerCase())||emailFor({name});
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(addr))throw Error('Enter a valid email address.');
    if(findAccount(addr))throw Error('Someone already uses that email address.');
    let id=name.toLowerCase().replace(/[^a-z]+/g,'').slice(0,12)||'person',base=id,i=2;
    while(person(id))id=base+i++;
    const p={id,name,title,role:'staff',department:dept};
    state.people.push(p);
    const a={email:addr,pw:null,salt:null,active:true,admin:false,mustChange:true,lastSignIn:null,failed:0,lockedUntil:0};
    state.accounts[id]=a;
    const temp=randomText(4)+'-'+randomText(4);
    await storePassword(a,temp);save();
    return {person:p,temp};
  }
  // Sessions: "keep me signed in" uses localStorage, otherwise the tab's sessionStorage.
  const SKEY='ev-strategic-ops-session';
  function startSession(id,remember){endSession();try{(remember?localStorage:sessionStorage).setItem(SKEY,JSON.stringify({user:id,at:Date.now()}));}catch(_){}}
  function keepSession(id){try{const store=sessionStorage.getItem(SKEY)?sessionStorage:localStorage;store.setItem(SKEY,JSON.stringify({user:id,at:Date.now()}));}catch(_){}}
  function endSession(){try{localStorage.removeItem(SKEY);sessionStorage.removeItem(SKEY);}catch(_){}}
  function session(){
    try{
      const v=JSON.parse(sessionStorage.getItem(SKEY)||localStorage.getItem(SKEY));
      if(v&&person(v.user)&&account(v.user)?.active){state.currentUser=v.user;return v.user;}
    }catch(_){}
    return null;
  }

  // ================= Internal email =================
  const mailbox=id=>(state.mailbox[id]=state.mailbox[id]||{read:{},archived:{},starred:{}});
  const canSeeMail=(m,id=state.currentUser)=>m.from===id||m.to.includes(id);
  function threads(){
    const map=new Map();
    state.mail.filter(m=>canSeeMail(m)).forEach(m=>{if(!map.has(m.thread))map.set(m.thread,[]);map.get(m.thread).push(m);});
    return [...map.entries()].map(([id,msgs])=>{msgs.sort((a,b)=>a.at.localeCompare(b.at));return {id,msgs,last:msgs[msgs.length-1],subject:msgs[0].subject};});
  }
  const thread=id=>threads().find(t=>t.id===id);
  const isUnread=(m,id=state.currentUser)=>m.from!==id&&m.to.includes(id)&&!mailbox(id).read[m.id];
  const threadUnread=t=>t.msgs.some(m=>isUnread(m));
  function folder(name){
    const me=state.currentUser,box=mailbox(me);
    return threads().filter(t=>{
      if(name==='inbox')return !box.archived[t.id]&&t.msgs.some(m=>m.to.includes(me)&&m.from!==me);
      if(name==='sent')return t.msgs.some(m=>m.from===me);
      if(name==='starred')return !!box.starred[t.id];
      if(name==='archive')return !!box.archived[t.id];
      return false;
    }).sort((a,b)=>b.last.at.localeCompare(a.last.at));
  }
  const unreadMail=()=>folder('inbox').filter(threadUnread).length;
  function markThreadRead(id){
    const t=thread(id);if(!t)return;
    const box=mailbox(state.currentUser);let changed=false;
    t.msgs.forEach(m=>{if(isUnread(m)){box.read[m.id]=true;changed=true;}});
    if(changed)save();
  }
  function toggleStar(id){const box=mailbox(state.currentUser);box.starred[id]=!box.starred[id];if(!box.starred[id])delete box.starred[id];save();return !!box.starred[id];}
  function setArchived(id,on){const box=mailbox(state.currentUser);if(on)box.archived[id]=true;else delete box.archived[id];save();}
  function sendMail({to,subject,body,thread:threadId}){
    const me=state.currentUser;
    const recipients=[...new Set(to)].filter(id=>person(id)&&id!==me);
    if(!recipients.length)throw Error('Add at least one person to send to.');
    subject=String(subject||'').trim();body=String(body||'').trim();
    if(!subject&&!body)throw Error('Write a subject or a message before sending.');
    const existing=threadId&&thread(threadId);
    const id='e'+state.nextId++;
    const m={id,thread:existing?threadId:id,from:me,to:recipients,subject:subject||'(no subject)',body,at:EVData.now().toISOString()};
    state.mail.push(m);
    // A reply brings an archived conversation back to each recipient's inbox.
    if(existing)recipients.forEach(r=>{delete mailbox(r).archived[threadId];});
    save();return m;
  }

  // ================= Overall performance (framework view) =================
  // One number per objective, department and institution: the average of planned work done and results reached.
  const objectivePerformance=id=>{const o=outcome(id);return o===null?implementation(id):(implementation(id)+o)/2;};
  const departmentPerformance=id=>{const m=departmentMetrics(id);return (m.implementation+m.outcome)/2;};
  const institutionPerformance=()=>avg(state.departments.map(d=>departmentPerformance(d.id)));
  const pillarPerformance=id=>avg(state.objectives.filter(o=>o.pillar===id).map(o=>objectivePerformance(o.id)));
  function quarters(){
    const now=EVData.now(),q=Math.floor(now.getMonth()/3),y=now.getFullYear();
    return [3,2,1,0].map(back=>{let qq=q-back,yy=y;while(qq<0){qq+=4;yy--;}return {label:'Q'+(qq+1),year:yy};});
  }
  function quarterTrend(deptId){
    const past=deptId?(state.quarterly[deptId]||[0,0,0]):[0,1,2].map(i=>avg(state.departments.map(d=>(state.quarterly[d.id]||[0,0,0])[i])));
    const live=deptId?departmentPerformance(deptId):institutionPerformance();
    return quarters().map((q,i)=>({...q,value:i<3?past[i]:live}));
  }
  // ================= Monthly numbers (entered by department heads) =================
  const monthKey=(d=EVData.now())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
  const prevMonthKey=()=>{const d=EVData.now();d.setDate(1);d.setMonth(d.getMonth()-1);return monthKey(d);};
  const monthLabel=key=>{const [y,m]=key.split('-').map(Number);return new Date(y,m-1,1).toLocaleDateString('en-US',{month:'long',year:'numeric'});};
  const monthName=key=>{const [y,m]=key.split('-').map(Number);return new Date(y,m-1,1).toLocaleDateString('en-US',{month:'long'});};
  const monthEntry=(dept,key=monthKey())=>state.monthly?.[dept]?.[key]||null;
  const numbersMissing=()=>state.departments.filter(d=>!monthEntry(d.id));
  const canEnterNumbers=dept=>user().role==='head'&&user().department===dept;
  function saveMonthly(dept,key,values){
    if(!canEnterNumbers(dept))throw Error('Only the department head can enter these numbers.');
    if(![monthKey(),prevMonthKey()].includes(key))throw Error('Choose this month or last month.');
    const ks=state.kpis.filter(k=>k.department===dept),clean={};
    ks.forEach(k=>{const raw=String(values[k.id]??'').trim();if(raw==='')throw Error(`Enter a number for “${k.name}”.`);const n=Number(raw);if(!Number.isFinite(n))throw Error(`“${k.name}” needs a number.`);clean[k.id]=n;});
    const book=(state.monthly[dept]=state.monthly[dept]||{});
    const isNew=!book[key];
    const latest=Object.keys(book).concat(key).sort().pop();
    book[key]={by:user().id,at:EVData.now().toISOString(),values:clean};
    // Only the most recent month moves the live figures.
    if(key===latest)ks.forEach(k=>{k.current=clean[k.id];if(isNew){k.history.push(clean[k.id]);if(k.history.length>8)k.history.shift();}else k.history[k.history.length-1]=clean[k.id];});
    save();
  }

  // ================= Quarter detail and follow-up =================
  // Earlier quarters keep one overall number; its two halves keep the current balance between them.
  function quarterDetail(deptId,i){
    const value=quarterTrend(deptId)[i].value;
    const m=deptId?departmentMetrics(deptId):institutionMetrics();
    if(i===3)return {value,implementation:m.implementation,outcome:m.outcome};
    const s=((m.implementation-m.outcome)/2)*(.55+.15*i);
    return {value,implementation:clamp(value+s),outcome:clamp(value-s)};
  }
  // A department is slipping when it is below last quarter, under 40% overall, or a measure is far behind.
  function slipping(){
    return state.departments.map(d=>{
      const reasons=[];
      const t=quarterTrend(d.id),qc=t[3].value-t[2].value;
      if(qc<0)reasons.push(`Down ${Math.abs(Math.round(qc))} points on last quarter`);
      const now=t[3].value;
      if(now<40)reasons.push(`Overall performance ${Math.round(now)}%, below 40%`);
      const behind=state.kpis.filter(k=>k.department===d.id&&!k.pending&&kpiAchievement(k)<45);
      if(behind.length)reasons.push(`${behind.length===1?`“${behind[0].name}”`:behind.length+' measures'} under 45% of the way to target`);
      return {department:d,reasons};
    }).filter(x=>x.reasons.length);
  }

  // Q1 deliverables (month 0 = January, 1 = February, 2 = March) and how many are complete.
  const deliverables=(dept,month)=>state.tasks.filter(t=>objective(t.objective)?.department===dept&&typeof t.month==='number'&&(month===undefined||t.month===month));
  const doneCount=ts=>({done:ts.filter(t=>t.status==='completed').length,total:ts.length});

  window.EVStore={deliverables,doneCount,oversees,executiveOf,reportsTo,init,reset,save,setUser,get state(){return state;},user,person,department,objective,pillar,byId,implementation,kpiAchievement,outcome,departmentMetrics,institutionMetrics,isOverdue,status,visibleTasks,canSeeTask,canEditTask,canSeeDepartment,assignees,allowedObjectives,addTask,updateTask,updateKpi,reportType,canSeeReport,canReviewReport,upsertReport,reviewReport,channels,postMessage,history,
    DEMO_PASSWORD,account,isAdmin,signIn,changePassword,resetPassword,setActive,addPerson,startSession,endSession,session,
    objectivePerformance,departmentPerformance,institutionPerformance,pillarPerformance,quarters,quarterTrend,
    monthKey,prevMonthKey,monthLabel,monthName,monthEntry,numbersMissing,canEnterNumbers,saveMonthly,quarterDetail,slipping,
    threads,thread,folder,isUnread,threadUnread,unreadMail,markThreadRead,toggleStar,setArchived,sendMail,mailbox};
})();

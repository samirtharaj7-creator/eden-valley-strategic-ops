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
  const kpiAchievement=k=>k.target===k.baseline?(k.current===k.target?100:0):clamp((k.current-k.baseline)/(k.target-k.baseline)*100);
  const outcome=id=>avg(state.kpis.filter(k=>k.objective===id).map(kpiAchievement));
  const departmentMetrics=id=>{
    const os=state.objectives.filter(o=>o.department===id);
    return {implementation:avg(os.map(o=>implementation(o.id))),outcome:avg(os.map(o=>outcome(o.id)))};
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
    try {const value=JSON.parse(localStorage.getItem(KEY));state=value&&value.version===1&&Array.isArray(value.tasks)?value:EVData.seed();}
    catch(_){state=EVData.seed();}
    save();return state;
  }
  function reset(){state=EVData.seed();save();}
  function setUser(id){if(person(id)){state.currentUser=id;save();}}
  const canSeeDepartment=id=>user().role==='president'||user().department===id;
  const visibleTasks=()=>state.tasks.filter(t=>user().role==='president'?person(t.owner)?.role==='head':user().role==='head'?objective(t.objective)?.department===user().department:t.owner===user().id);
  const canSeeTask=t=>visibleTasks().some(x=>x.id===t.id);
  const canEditTask=t=>canSeeTask(t)&&user().role!=='president' || (user().role==='president'&&canSeeTask(t));
  function assignees(objectiveId){
    const o=objective(objectiveId);if(!o)return [];
    if(user().role==='president')return state.people.filter(p=>p.role==='head'&&p.department===o.department);
    if(user().role==='head'&&o.department===user().department)return state.people.filter(p=>p.department===o.department);
    if(user().role==='staff'&&o.department===user().department)return [user()];
    return [];
  }
  function allowedObjectives(){return state.objectives.filter(o=>user().role==='president'||o.department===user().department);}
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
    if(note.trim())t.notes.push({author:user().id,text:note.trim(),at:new Date().toISOString()});
    save();
  }
  function updateKpi(id,value){
    const k=byId('kpis',id);if(!k||user().role!=='head'||user().department!==k.department)throw Error('You cannot update this measure.');
    const n=Number(value);if(!Number.isFinite(n))throw Error('Enter a valid number.');
    k.current=n;k.history[k.history.length-1]=n;save();
  }
  const reportType=()=>user().role==='head'?'department':user().role==='staff'?'staff':null;
  const canSeeReport=r=>user().role==='president'?r.type==='department':user().role==='head'?r.department===user().department:r.type==='staff'&&r.author===user().id;
  const canReviewReport=r=>r.status==='submitted'&&(user().role==='president'?r.type==='department':user().role==='head'&&r.type==='staff'&&r.department===user().department);
  function upsertReport(fields,submit){
    const type=reportType();if(!type)throw Error('This role cannot write reports.');
    const week=EVData.monday(),existing=state.reports.find(r=>r.type===type&&r.author===user().id&&r.week===week);
    if(existing&&existing.status==='reviewed')throw Error('This report has already been reviewed.');
    const content={accomplishments:fields.accomplishments.trim(),challenges:fields.challenges.trim(),nextPlan:fields.nextPlan.trim(),helpNeeded:fields.helpNeeded.trim()};
    if(submit&&(!content.accomplishments||!content.nextPlan))throw Error('Accomplishments and next week’s plan are required to submit.');
    const stamp=submit?{submittedAt:new Date().toISOString()}:{};
    if(existing){Object.assign(existing,content,{status:submit?'submitted':'draft'},stamp);}
    else state.reports.unshift({id:'r'+state.nextId++,type,department:user().department,author:user().id,week,status:submit?'submitted':'draft',...content,...stamp,reviewComment:'',reviewer:null});
    save();
  }
  function reviewReport(id,comment){
    const r=byId('reports',id);if(!r||!canReviewReport(r))throw Error('This report cannot be reviewed.');
    if(!comment.trim())throw Error('Add a review comment.');
    r.status='reviewed';r.reviewComment=comment.trim();r.reviewer=user().id;r.reviewedAt=new Date().toISOString();save();
  }
  const channels=()=>state.channels.filter(c=>user().role==='president'?c.id==='leadership':user().role==='head'?c.id==='leadership'||c.id===user().department:c.id===user().department);
  function postMessage(channel,text){
    if(!channels().some(c=>c.id===channel)||!text.trim())throw Error('Choose a channel and enter a message.');
    state.messages.push({id:'m'+state.nextId++,channel,author:user().id,text:text.trim(),at:new Date().toISOString()});save();
  }
  const history=id=>{
    const weeks=[...new Set(state.snapshots.map(s=>s.week))].sort().slice(-8);
    return weeks.map(week=>{
      const rows=state.snapshots.filter(s=>s.week===week&&(id? s.department===id:true));
      return {week,implementation:avg(rows.map(r=>r.implementation)),outcome:avg(rows.map(r=>r.outcome))};
    });
  };
  window.EVStore={init,reset,save,setUser,get state(){return state;},user,person,department,objective,pillar,byId,implementation,kpiAchievement,outcome,departmentMetrics,institutionMetrics,isOverdue,status,visibleTasks,canSeeTask,canEditTask,canSeeDepartment,assignees,allowedObjectives,addTask,updateTask,updateKpi,reportType,canSeeReport,canReviewReport,upsertReport,reviewReport,channels,postMessage,history};
})();

(function () {
  'use strict';
  // The client's framework: four ministry departments and five support departments.
  const departments = [
    {id:'education',name:'Education',head:'david',group:'ministry',tagline:'Training competent medical missionaries'},
    {id:'lifestyle',name:'Lifestyle Center',head:'grace',group:'ministry',tagline:'Health restoration & practical ministry'},
    {id:'agriculture',name:'Agriculture',head:'peter',group:'ministry',tagline:'Food production, training & sustainability'},
    {id:'market',name:'Eden Market',head:'ruth',group:'ministry',tagline:'Healthy products & community outreach'},
    {id:'hr',name:'Human Resources',head:'miriam',group:'support',tagline:'People development & team support'},
    {id:'marketing',name:'Marketing / Media / IT',head:'caleb',group:'support',tagline:'Outreach, communication & training support'},
    {id:'administration',name:'Administration',head:'hannah',group:'support',tagline:'Operations, systems & coordination'},
    {id:'plant',name:'Plant Services',head:'marcus',group:'support',tagline:'Facilities, utilities & campus care'},
    {id:'finance',name:'Finance',head:'esther',group:'support',tagline:'Stewardship, budgeting & sustainability'}
  ];
  const institution = {
    mission:'To train and equip Christ-centered medical missionaries to restore health, serve the community, and share the gospel.',
    goal:'A united, effective, and self-sustaining institution with excellent, mission-driven departments.',
    result:'All departments working together to advance the mission, improve lives, and prepare more workers for God’s work.'
  };
  const people = [
    {id:'daniel',name:'Dr. Daniel Reyes',title:'President',role:'president'},
    {id:'david',name:'David Okafor',title:'Education Director',role:'head',department:'education'},
    {id:'grace',name:'Grace Mendez',title:'Lifestyle Center Director',role:'head',department:'lifestyle'},
    {id:'peter',name:'Peter Lindqvist',title:'Agriculture Manager',role:'head',department:'agriculture'},
    {id:'ruth',name:'Ruth Albers',title:'Eden Market Manager',role:'head',department:'market'},
    {id:'miriam',name:'Miriam Osei',title:'Human Resources Director',role:'head',department:'hr'},
    {id:'caleb',name:'Caleb Morgan',title:'Marketing & Media Director',role:'head',department:'marketing'},
    {id:'hannah',name:'Hannah Cole',title:'Administration Director',role:'head',department:'administration'},
    {id:'marcus',name:'Marcus Hale',title:'Plant Services Manager',role:'head',department:'plant'},
    {id:'esther',name:'Esther Lambert',title:'Finance Director',role:'head',department:'finance'},
    {id:'amara',name:'Amara Bello',title:'Student Services Advisor',role:'staff',department:'education'},
    {id:'eli',name:'Eli Turner',title:'Course Coordinator',role:'staff',department:'education'},
    {id:'sofia',name:'Sofia Varela',title:'Placement Coordinator',role:'staff',department:'education'},
    {id:'maya',name:'Maya Chen',title:'Health Coach',role:'staff',department:'lifestyle'},
    {id:'jonah',name:'Jonah Ellis',title:'Guest Services Coordinator',role:'staff',department:'lifestyle'},
    {id:'leila',name:'Leila Nasser',title:'Hydrotherapy Lead',role:'staff',department:'lifestyle'},
    {id:'noah',name:'Noah Kim',title:'Field Supervisor',role:'staff',department:'agriculture'},
    {id:'priya',name:'Priya Shah',title:'Harvest Coordinator',role:'staff',department:'agriculture'},
    {id:'lucas',name:'Lucas Meyer',title:'Production Analyst',role:'staff',department:'agriculture'},
    {id:'iris',name:'Iris Bennett',title:'Retail Associate',role:'staff',department:'market'},
    {id:'omar',name:'Omar Haddad',title:'Inventory Specialist',role:'staff',department:'market'},
    {id:'tessa',name:'Tessa Brooks',title:'Customer Experience Lead',role:'staff',department:'market'},
    {id:'adele',name:'Adele Park',title:'People Operations Coordinator',role:'staff',department:'hr'},
    {id:'tomas',name:'Tomas Rivera',title:'Training Coordinator',role:'staff',department:'hr'},
    {id:'lena',name:'Lena Fischer',title:'Media Producer',role:'staff',department:'marketing'},
    {id:'ravi',name:'Ravi Patel',title:'IT Specialist',role:'staff',department:'marketing'},
    {id:'nina',name:'Nina Alvarez',title:'Compliance Officer',role:'staff',department:'administration'},
    {id:'joel',name:'Joel Nakamura',title:'Office Coordinator',role:'staff',department:'administration'},
    {id:'ben',name:'Ben Ortiz',title:'Maintenance Technician',role:'staff',department:'plant'},
    {id:'clara',name:'Clara Novak',title:'Grounds Supervisor',role:'staff',department:'plant'},
    {id:'felix',name:'Felix Grant',title:'Finance Coordinator',role:'staff',department:'finance'},
    {id:'mei',name:'Mei Tan',title:'Accounts Specialist',role:'staff',department:'finance'}
  ];
  const pillars = [
    {id:'focus',name:'Focus for Mission',color:'#1E7A3E'},
    {id:'innovate',name:'Innovate for Mission',color:'#D99A1E'},
    {id:'resource',name:'Resource for Mission',color:'#2F7F8F'}
  ];
  // Each objective owns one or two measures. Direction is implied by baseline and target.
  // The Lifestyle Center comes first so the guided demo's objective o1 stays in that department.
  const specs = [
    ['lifestyle','focus','Strengthen guest access and enrollment',[['Total people enrolled','people',30,110,70],['Occupancy','%',68,85,78]]],
    ['lifestyle','innovate','Make the guest journey more responsive',[['Guest satisfaction score','/ 5',4.1,4.7,4.5],['Aftercare participation','%',42,70,58]]],
    ['lifestyle','resource','Grow sustainable program income',[['Program revenue','$',82000,110000,96500]]],
    ['education','focus','Help students finish their programs',[['Student enrollment','students',110,150,138],['Course completion','%',70,88,82]]],
    ['education','innovate','Improve graduate readiness',[['Graduates','graduates',12,40,26],['Missionary placements','placements',12,24,19]]],
    ['education','resource','Use teaching capacity well',[['Active course sections','sections',12,18,16]]],
    ['agriculture','focus','Increase reliable harvest supply',[['Harvest volume','lbs',6200,9000,7900],['Kitchen produce grown on site','%',34,60,52]]],
    ['agriculture','innovate','Grow and train through the farm',[['Agriculture growth','%',0,20,11],['On-time crop cycles','%',67,90,83]]],
    ['agriculture','resource','Protect farm operating margin',[['Production cost per lb','$',3.9,2.9,3.3],['Produce revenue','$',34000,55000,47500]]],
    ['market','focus','Serve more shoppers consistently',[['Total product sales','$',42000,60000,53500]]],
    ['market','innovate','Make inventory more responsive',[['Inventory turnover','turns',3.1,5,4.3]]],
    ['market','resource','Improve store profitability',[['Profit margin','%',12,20,17]]],
    ['hr','focus','Develop people for the mission',[['Staff completing training','%',40,90,64]]],
    ['hr','innovate','Support a stable team',[['Staff retention','%',78,92,87]]],
    ['hr','resource','Fill key roles',[['Open positions filled','%',50,100,75]]],
    ['marketing','focus','Reach more people with the message',[['Website visitors per month','visitors',4000,9000,6500],['Program enquiries','enquiries',60,140,104]]],
    ['marketing','innovate','Support training with media',[['Training videos published','videos',4,24,13]]],
    ['marketing','resource','Keep systems reliable',[['IT requests solved within 2 days','%',60,95,82]]],
    ['administration','focus','Keep institution commitments on track',[['Compliance items completed','%',74,100,91]]],
    ['administration','innovate','Simplify how work gets done',[['Processes documented','%',30,90,58]]],
    ['administration','resource','Coordinate departments well',[['Department reports on time','%',55,95,80]]],
    ['plant','focus','Keep the campus safe and ready',[['Maintenance requests closed on time','%',62,95,81]]],
    ['plant','innovate','Plan ahead for repairs',[['Preventive maintenance done','%',40,90,66]]],
    ['plant','resource','Use utilities wisely',[['Utility cost per month','$',14000,11000,12600]]],
    ['finance','focus','Fund the mission faithfully',[['Donor revenue','$',150000,210000,188000]]],
    ['finance','innovate','Give leaders clear numbers',[['Monthly reports on time','%',50,100,83]]],
    ['finance','resource','Steward budgets well',[['Budget variance','%',12,3,6],['Operating reserve','months',1,3,1.8]]]
  ];
  const taskIdeas = {
    lifestyle:[['Refresh session enrollment calendar','Publish a clear schedule and registration window for the next two guest sessions.'],['Confirm guest capacity plan','Align room availability and staffing with expected enrollment.'],['Review guest feedback themes','Group survey comments and select the next service improvements.'],['Pilot aftercare check-in','Test a follow-up touchpoint with recent program participants.'],['Update program pricing worksheet','Check package costs and revenue assumptions before the next planning review.'],['Prepare monthly revenue summary','Explain program revenue changes for the department report.']],
    education:[['Finalize student outreach sequence','Coordinate application reminders and advisor follow-up.'],['Audit course completion gaps','Identify modules where learners need clearer support.'],['Update graduation readiness checklist','Agree on graduation milestones with program coordinators.'],['Confirm placement partners','Reconnect with partner organizations about upcoming openings.'],['Schedule faculty capacity review','Map demand against available course sections.'],['Prepare course utilization notes','Summarize section fill rates and scheduling opportunities.']],
    agriculture:[['Confirm harvest forecast','Review field estimates with the kitchen planning team.'],['Track kitchen supply mix','Record which produce lines came from the farm this month.'],['Revise crop rotation calendar','Incorporate current yield data into the next planting cycle.'],['Run a student farm workshop','Teach one hands-on growing session for students.'],['Review input costs','Compare seed, water, and labor costs by crop.'],['Prepare produce sales forecast','Estimate marketable surplus and expected revenue.']],
    market:[['Plan community sales calendar','Set event dates and promotion themes for the coming month.'],['Review checkout feedback','Identify the most frequent service issues raised by shoppers.'],['Count slow-moving inventory','Flag products needing a revised ordering plan.'],['Update replenishment thresholds','Adjust reorder points for high-demand items.'],['Review product margin mix','Compare category margins with the current budget.'],['Prepare monthly margin notes','Explain key margin changes for the department report.']],
    hr:[['Plan new staff orientation','Prepare the orientation schedule and welcome materials for new staff.'],['Track training completion','Update the record of who has finished required training.'],['Run staff pulse survey','Collect practical feedback on workload and support.'],['Draft retention action plan','Summarize themes and proposed actions for department heads.'],['Post open positions','Publish descriptions for the roles that are open now.'],['Interview shortlisted candidates','Schedule interviews with department heads for open roles.']],
    marketing:[['Refresh the program web pages','Update photos, dates and prices on the main program pages.'],['Plan the monthly newsletter','Choose stories and dates for the next newsletter.'],['Film a training video','Record and edit one short training video for students.'],['Set up the video library','Organize training videos so students can find them easily.'],['Replace aging office laptops','List laptops older than five years and price replacements.'],['Review the help request queue','Close or assign every IT request older than two days.']],
    administration:[['Close compliance action list','Confirm owners and evidence for each open item.'],['Refresh policy review schedule','Set review dates for policies due this quarter.'],['Map the purchase request process','Write down each step and who approves it.'],['Write the visitor check-in steps','Document how visitors are welcomed and signed in.'],['Remind heads about weekly reports','Send a short reminder before reports are due.'],['Prepare the leadership meeting agenda','Collect topics from department heads for the next meeting.']],
    plant:[['Inspect fire safety equipment','Check extinguishers and alarms in every building.'],['Fix the hydrotherapy room leak','Repair the pipe and check for water damage.'],['Schedule boiler servicing','Book the yearly service before winter.'],['Update the preventive maintenance calendar','List monthly checks for each building.'],['Compare electricity bills','Look for unusual use in the last three months.'],['Replace hallway lights with LED','Swap old lights in the main hallway to cut costs.']],
    finance:[['Prepare donor update packet','Summarize current projects and funding needs.'],['Thank recent donors','Send thank-you letters to this month’s donors.'],['Close the monthly books','Reconcile accounts and close the month.'],['Send department budget reports','Share spending against budget with each head.'],['Review budget exceptions','Explain major differences between plan and actuals.'],['Update the reserve forecast','Project the operating reserve for the next six months.']]
  };
  const day = (offset) => { const d=new Date(); d.setHours(12,0,0,0); d.setDate(d.getDate()+offset); return d.toISOString().slice(0,10); };
  const monday = (date=new Date()) => {const d=new Date(date);d.setHours(12,0,0,0);d.setDate(d.getDate()-((d.getDay()+6)%7));return d.toISOString().slice(0,10);};
  function seed() {
    let objectives=[],kpis=[],tasks=[];
    specs.forEach((s,i)=>{
      const id='o'+(i+1),[department,pillar,title,measures]=s;
      objectives.push({id,department,pillar,title});
      measures.forEach((m,j)=>{
        const [name,unit,baseline,target,current]=m;
        const history=Array.from({length:8},(_,k)=>Number((baseline+(current-baseline)*(k+1)/8+(k%3-1)*Math.abs(target-baseline)*.025).toFixed(Math.abs(target)<20?1:0)));
        history[7]=current;
        kpis.push({id:'k'+(kpis.length+1),objective:id,department,name,unit,baseline,target,current,history});
      });
    });
    departments.forEach((dep,di)=>{
      const members=people.filter(p=>p.department===dep.id&&p.role==='staff');
      taskIdeas[dep.id].forEach(([title,description],i)=>{
        // Different mixes per department so the comparison chart shows real differences.
        const mixes=[['completed','in progress','completed','overdue','in progress','completed'],['completed','completed','in progress','completed','in progress','completed'],['in progress','not started','overdue','in progress','not started','completed'],['completed','in progress','not started','in progress','completed','overdue'],['in progress','overdue','not started','in progress','completed','not started']];
        const status=mixes[di%5][i];
        const owner=i%4===0?dep.head:members[(i+di)%members.length].id;
        const due=status==='overdue'?day(-3-i):status==='completed'?day(-2-i):day(5+i);
        tasks.push({id:'t'+(tasks.length+1),title,description,objective:objectives.filter(o=>o.department===dep.id)[Math.floor(i/2)].id,owner,assignedBy:owner===dep.head?'daniel':dep.head,startDate:day(-18+i),dueDate:due,progress:status==='completed'?100:status==='in progress'?35+((i*17+di*11)%50):status==='overdue'?15+di*5:0,status:status==='overdue'?'in progress':status,completedAt:status==='completed'?day(-2-i):null,notes:[]});
      });
    });
    const week=monday();
    const reports=[
      {id:'r1',type:'department',department:'lifestyle',author:'grace',week,status:'submitted',accomplishments:'Completed the next guest calendar and reviewed aftercare feedback with the team.',challenges:'Several guests requested later registration deadlines.',nextPlan:'Test a revised reminder schedule and confirm session capacity.',helpNeeded:'Approval for the reminder pilot.',reviewComment:'',reviewer:null},
      {id:'r2',type:'department',department:'agriculture',author:'peter',week,status:'reviewed',accomplishments:'Harvest planning and kitchen handoffs improved this week.',challenges:'Wet weather shifted one field schedule.',nextPlan:'Recheck the crop calendar and forecast marketable surplus.',helpNeeded:'A short review with kitchen leadership.',reviewComment:'Good progress. Please include the revised harvest forecast next week.',reviewer:'daniel'},
      {id:'r3',type:'staff',department:'lifestyle',author:'maya',week,status:'submitted',accomplishments:'Completed guest follow-up calls and documented recurring questions.',challenges:'A few participants were hard to reach.',nextPlan:'Test an earlier follow-up window.',helpNeeded:'Input on the updated contact script.',reviewComment:'',reviewer:null},
      {id:'r4',type:'staff',department:'education',author:'amara',week,status:'reviewed',accomplishments:'Reviewed student progress with advisors and flagged completion risks.',challenges:'Two cohorts need additional scheduling options.',nextPlan:'Share proposed support sessions.',helpNeeded:'Course coordinator availability.',reviewComment:'Thank you. Please bring the proposed times to our Monday meeting.',reviewer:'david'},
      {id:'r5',type:'staff',department:'agriculture',author:'priya',week,status:'submitted',accomplishments:'Updated harvest logs and confirmed kitchen deliveries.',challenges:'One delivery shifted after weather delays.',nextPlan:'Finalize next week’s harvest sequence.',helpNeeded:'Confirmation of kitchen volume estimates.',reviewComment:'',reviewer:null},
      {id:'r6',type:'staff',department:'market',author:'omar',week,status:'reviewed',accomplishments:'Counted priority inventory and updated reorder suggestions.',challenges:'Two products had inconsistent supplier lead times.',nextPlan:'Verify those lead times and revise thresholds.',helpNeeded:'Approval for alternate suppliers.',reviewComment:'Please send the alternate supplier options for review.',reviewer:'ruth'}
    ];
    const channels=[{id:'leadership',name:'Leadership',department:null},...departments.map(d=>({id:d.id,name:d.name,department:d.id}))];
    const examples={leadership:[['daniel','Please add this week’s department updates by Friday so we can review the priorities together.'],['grace','The Lifestyle Center summary is ready for review.']],lifestyle:[['grace','Please share any guest feedback themes before our team huddle.'],['maya','I have added the follow-up notes from this week.']],education:[['david','Course completion updates are due before Thursday’s planning meeting.'],['amara','I will bring the latest advisor notes.']],agriculture:[['peter','The kitchen forecast is updated. Please check the handoff volumes.'],['priya','I will confirm the final harvest count this afternoon.']],market:[['ruth','Please flag slow-moving items as you complete inventory checks.'],['omar','The first count is complete and ready for review.']],administration:[['hannah','Please update the compliance tracker before our weekly check-in.'],['nina','The outstanding evidence list is nearly complete.']],hr:[['miriam','Orientation for the two new staff is on Monday at 9:00.'],['adele','The welcome packets are ready.']],marketing:[['caleb','The spring program page goes live on Friday.'],['lena','I will upload the new photos tonight.']],plant:[['marcus','Fire safety checks start in the main building tomorrow.'],['ben','I will bring the replacement batteries.']],finance:[['esther','Please send any receipts by Thursday so we can close the month.'],['felix','The bank reconciliation is nearly done.']]};
    const messages=Object.entries(examples).flatMap(([channel,items])=>items.map(([author,text],i)=>({id:'m'+channel+i,channel,author,text,at:new Date(Date.now()-(2-i)*86400000).toISOString()})));
    const snapshots=departments.flatMap(d=>Array.from({length:8},(_,i)=>({department:d.id,week:monday(new Date(Date.now()-(7-i)*7*86400000)),implementation:Math.round(19+i*6+departments.indexOf(d)*2),outcome:Math.round(22+i*7+departments.indexOf(d))})));
    const {mail,mailbox}=seedMail(people);
    return {version:2,currentUser:'daniel',institution,departments,people,pillars,objectives,kpis,tasks,reports,channels,messages,snapshots,mail,mailbox,nextId:100};
  }

  // Sample internal email. Each thread is a list of [from, to, hoursAgo, body]; replies share the thread.
  function seedMail(people){
    const everyone=people.map(p=>p.id);
    const heads=people.filter(p=>p.role==='head').map(p=>p.id);
    const threads=[
      ['Strategy review on Thursday',[
        ['daniel',heads,26,'Dear team,\n\nWe will meet on Thursday at 10:00 in the conference room to review first-quarter progress on the strategic plan. Please bring your department’s top three wins, one area where you are behind, and the support you need.\n\nThank you for all your work this quarter.\n\nDr. Reyes'],
        ['grace',['daniel',...heads.filter(id=>id!=='grace')],20,'Thank you, Dr. Reyes. I will bring the spring enrollment numbers and the aftercare pilot results. Could we add ten minutes for the hydrotherapy room repairs?\n\nGrace'],
        ['daniel',['grace'],3,'Yes, let’s add it to the agenda. Please send me a short cost estimate beforehand if you have one.\n\nDr. Reyes']]],
      ['Updated staff handbook',[
        ['hannah',everyone.filter(id=>id!=='hannah'),40,'Hello everyone,\n\nThe updated staff handbook is now in the shared drive under Administration › Policies. The main changes are the new leave request steps and the updated Sabbath duty roster.\n\nPlease read it by the end of next week and let me know if you have questions.\n\nBlessings,\nHannah Cole\nAdministration Director']]],
      ['Question about the aftercare check-in',[
        ['maya',['grace'],5,'Hi Grace,\n\nFor the aftercare check-in calls, should we call guests two weeks or one month after they leave? I would like to set up the schedule this week.\n\nThanks,\nMaya']]],
      ['Greenhouse heating quote',[
        ['peter',['daniel'],22,'Dr. Reyes,\n\nWe received the quote for the new greenhouse heating system: $18,400 installed. It would let us start seedlings four weeks earlier and should lift the spring harvest by about 15%.\n\nI can share the full quote before the strategy review.\n\nPeter']]],
      ['Register replacement budget',[
        ['ruth',['hannah'],75,'Hi Hannah,\n\nOne of the two Eden Market registers keeps freezing at busy times. A replacement is about $1,200. Is there room in this quarter’s budget, or should I plan it for next quarter?\n\nRuth'],
        ['hannah',['ruth'],52,'Hi Ruth,\n\nThere is room this quarter. Please send me the quote and I will approve it.\n\nHannah']]],
      ['Spring session schedule',[
        ['grace',['maya','jonah','leila'],23,'Hi team,\n\nThe spring session starts on March 3 with 40 guests. The draft schedule is in our department folder. Please check your shifts and tell me about any conflicts by Friday.\n\nThank you,\nGrace']]],
      ['Graduation planning',[
        ['david',['amara','eli','sofia'],46,'Team,\n\nLet’s start planning the spring graduation. Sofia, could you confirm the placement list? Eli, please draft the program order.\n\nDavid']]],
      ['Harvest crew this week',[
        ['peter',['noah','priya','lucas'],10,'Morning all,\n\nWe will need two extra people on the harvest crew on Wednesday and Thursday. Noah, please arrange the rotation. Priya, please confirm the kitchen deliveries.\n\nPeter']]],
      ['Holiday opening hours',[
        ['ruth',['iris','omar','tessa'],28,'Hi everyone,\n\nEden Market will open at 9:00 instead of 8:00 during the holiday week. Tessa, please update the sign and the website note.\n\nRuth']]],
      ['Board report draft',[
        ['daniel',['hannah'],98,'Hannah,\n\nCould you prepare the first draft of the board report with the department summaries? A two-page outline is enough for now.\n\nThank you,\nDr. Reyes'],
        ['hannah',['daniel'],74,'Dr. Reyes,\n\nThe outline is in the leadership folder. I added the budget summary at the end.\n\nHannah']]]
    ];
    const mail=[],mailbox={};let n=1;
    const box=id=>(mailbox[id]=mailbox[id]||{read:{},archived:{},starred:{}});
    threads.forEach(([subject,msgs])=>{
      const thread='e'+n;
      msgs.forEach(([from,to,hours,body],i)=>{
        const m={id:'e'+n++,thread,from,to,subject:i?'Re: '+subject:subject,body,at:new Date(Date.now()-hours*3600000).toISOString()};
        mail.push(m);
        if(hours>48)to.forEach(id=>{box(id).read[m.id]=true;});
      });
    });
    return {mail,mailbox};
  }
  window.EVData={seed,seedMail,day,monday};
})();

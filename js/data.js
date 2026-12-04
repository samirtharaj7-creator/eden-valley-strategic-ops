(function () {
  'use strict';
  const departments = [
    {id:'lifestyle',name:'Lifestyle Center',head:'grace'},
    {id:'education',name:'Education Center',head:'david'},
    {id:'farm',name:'Farm Operations',head:'peter'},
    {id:'store',name:'Country Store',head:'ruth'},
    {id:'administration',name:'Administration',head:'hannah'}
  ];
  const people = [
    {id:'daniel',name:'Dr. Daniel Reyes',title:'President',role:'president'},
    {id:'grace',name:'Grace Mendez',title:'Lifestyle Center Director',role:'head',department:'lifestyle'},
    {id:'david',name:'David Okafor',title:'Education Center Director',role:'head',department:'education'},
    {id:'peter',name:'Peter Lindqvist',title:'Farm Operations Manager',role:'head',department:'farm'},
    {id:'ruth',name:'Ruth Albers',title:'Country Store Manager',role:'head',department:'store'},
    {id:'hannah',name:'Hannah Cole',title:'Administration Director',role:'head',department:'administration'},
    {id:'maya',name:'Maya Chen',title:'Health Coach',role:'staff',department:'lifestyle'},
    {id:'jonah',name:'Jonah Ellis',title:'Guest Services Coordinator',role:'staff',department:'lifestyle'},
    {id:'leila',name:'Leila Nasser',title:'Hydrotherapy Lead',role:'staff',department:'lifestyle'},
    {id:'amara',name:'Amara Bello',title:'Student Services Advisor',role:'staff',department:'education'},
    {id:'eli',name:'Eli Turner',title:'Course Coordinator',role:'staff',department:'education'},
    {id:'sofia',name:'Sofia Varela',title:'Placement Coordinator',role:'staff',department:'education'},
    {id:'noah',name:'Noah Kim',title:'Field Supervisor',role:'staff',department:'farm'},
    {id:'priya',name:'Priya Shah',title:'Harvest Coordinator',role:'staff',department:'farm'},
    {id:'lucas',name:'Lucas Meyer',title:'Production Analyst',role:'staff',department:'farm'},
    {id:'iris',name:'Iris Bennett',title:'Retail Associate',role:'staff',department:'store'},
    {id:'omar',name:'Omar Haddad',title:'Inventory Specialist',role:'staff',department:'store'},
    {id:'tessa',name:'Tessa Brooks',title:'Customer Experience Lead',role:'staff',department:'store'},
    {id:'felix',name:'Felix Grant',title:'Finance Coordinator',role:'staff',department:'administration'},
    {id:'nina',name:'Nina Alvarez',title:'Compliance Officer',role:'staff',department:'administration'},
    {id:'adele',name:'Adele Park',title:'People Operations Coordinator',role:'staff',department:'administration'}
  ];
  const pillars = [
    {id:'focus',name:'Focus for Mission',color:'#00647B'},
    {id:'innovate',name:'Innovate for Mission',color:'#E5A93B'},
    {id:'resource',name:'Resource for Mission',color:'#618342'}
  ];
  // Each objective owns one or two measures. Direction is implied by baseline and target.
  const specs = [
    ['lifestyle','focus','Strengthen guest access and enrollment',[['Guest enrollment per session','guests',32,45,40],['Occupancy','%',68,85,78]]],
    ['lifestyle','innovate','Make the guest journey more responsive',[['Guest satisfaction score','/ 5',4.1,4.7,4.5],['Aftercare participation','%',42,70,58]]],
    ['lifestyle','resource','Grow sustainable program income',[['Program revenue','$',82000,110000,96500]]],
    ['education','focus','Help students finish their programs',[['Student enrollment','students',110,150,138],['Course completion','%',70,88,82]]],
    ['education','innovate','Improve graduate readiness',[['Graduation rate','%',68,86,79],['Missionary placements','placements',12,24,19]]],
    ['education','resource','Use teaching capacity well',[['Active course sections','sections',12,18,16]]],
    ['farm','focus','Increase reliable harvest supply',[['Harvest volume','lbs',6200,9000,7900],['Kitchen produce grown on site','%',34,60,52]]],
    ['farm','innovate','Improve seasonal crop planning',[['On-time crop cycles','%',67,90,83]]],
    ['farm','resource','Protect farm operating margin',[['Production cost per lb','$',3.9,2.9,3.3],['Produce revenue','$',34000,55000,47500]]],
    ['store','focus','Serve more shoppers consistently',[['Monthly sales','$',42000,60000,53500]]],
    ['store','innovate','Make inventory more responsive',[['Inventory turnover','turns',3.1,5,4.3]]],
    ['store','resource','Improve store profitability',[['Profit margin','%',12,20,17]]],
    ['administration','focus','Keep institution commitments on track',[['Compliance items completed','%',74,100,91]]],
    ['administration','innovate','Support a stable team',[['Staff retention','%',78,92,87]]],
    ['administration','resource','Steward funding and budgets',[['Budget variance','%',12,3,6],['Donor revenue','$',150000,210000,188000]]]
  ];
  const taskIdeas = {
    lifestyle:[['Refresh session enrollment calendar','Publish a clear schedule and registration window for the next two guest sessions.'],['Confirm guest capacity plan','Align room availability and staffing with expected enrollment.'],['Review guest feedback themes','Group survey comments and select the next service improvements.'],['Pilot aftercare check-in','Test a follow-up touchpoint with recent program participants.'],['Update program pricing worksheet','Check package costs and revenue assumptions before the next planning review.'],['Prepare monthly revenue summary','Explain program revenue drivers for the leadership report.']],
    education:[['Finalize student outreach sequence','Coordinate application reminders and advisor follow-up.'],['Audit course completion gaps','Identify modules where learners need clearer support.'],['Update graduation readiness checklist','Agree on graduation milestones with program coordinators.'],['Confirm placement partners','Reconnect with partner organizations about upcoming openings.'],['Schedule faculty capacity review','Map demand against available course sections.'],['Prepare course utilization notes','Summarize section fill rates and scheduling opportunities.']],
    farm:[['Confirm harvest forecast','Review field estimates with the kitchen planning team.'],['Track kitchen supply mix','Record which produce lines came from the farm this month.'],['Revise crop rotation calendar','Incorporate current yield data into the next planting cycle.'],['Test harvest handoff process','Reduce delays between field harvest and kitchen delivery.'],['Review input costs','Compare seed, water, and labor costs by crop.'],['Prepare produce sales forecast','Estimate marketable surplus and expected revenue.']],
    store:[['Plan community sales calendar','Set event dates and promotion themes for the coming month.'],['Review checkout feedback','Identify the most frequent service issues raised by shoppers.'],['Count slow-moving inventory','Flag products needing a revised ordering plan.'],['Update replenishment thresholds','Adjust reorder points for high-demand items.'],['Review product margin mix','Compare category margins with the current budget.'],['Prepare monthly margin notes','Explain key margin changes for the department report.']],
    administration:[['Close compliance action list','Confirm owners and evidence for each open item.'],['Refresh policy review schedule','Set review dates for policies due this quarter.'],['Run staff pulse survey','Collect practical feedback on workload and support.'],['Draft retention action plan','Summarize themes and proposed actions for department heads.'],['Review budget exceptions','Explain major differences between plan and actuals.'],['Prepare donor update packet','Summarize current projects and funding needs.']]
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
        const owner=i%4===0?dep.head:members[(i+di)%3].id;
        const due=status==='overdue'?day(-3-i):status==='completed'?day(-2-i):day(5+i);
        tasks.push({id:'t'+(tasks.length+1),title,description,objective:objectives.filter(o=>o.department===dep.id)[Math.floor(i/2)].id,owner,assignedBy:owner===dep.head?'daniel':dep.head,startDate:day(-18+i),dueDate:due,progress:status==='completed'?100:status==='in progress'?35+((i*17+di*11)%50):status==='overdue'?15+di*5:0,status:status==='overdue'?'in progress':status,completedAt:status==='completed'?day(-2-i):null,notes:[]});
      });
    });
    const week=monday();
    const reports=[
      {id:'r1',type:'department',department:'lifestyle',author:'grace',week,status:'submitted',accomplishments:'Completed the next guest calendar and reviewed aftercare feedback with the team.',challenges:'Several guests requested later registration deadlines.',nextPlan:'Test a revised reminder schedule and confirm session capacity.',helpNeeded:'Approval for the reminder pilot.',reviewComment:'',reviewer:null},
      {id:'r2',type:'department',department:'farm',author:'peter',week,status:'reviewed',accomplishments:'Harvest planning and kitchen handoffs improved this week.',challenges:'Wet weather shifted one field schedule.',nextPlan:'Recheck the crop calendar and forecast marketable surplus.',helpNeeded:'A short review with kitchen leadership.',reviewComment:'Good progress. Please include the revised harvest forecast next week.',reviewer:'daniel'},
      {id:'r3',type:'staff',department:'lifestyle',author:'maya',week,status:'submitted',accomplishments:'Completed guest follow-up calls and documented recurring questions.',challenges:'A few participants were hard to reach.',nextPlan:'Test an earlier follow-up window.',helpNeeded:'Input on the updated contact script.',reviewComment:'',reviewer:null},
      {id:'r4',type:'staff',department:'education',author:'amara',week,status:'reviewed',accomplishments:'Reviewed student progress with advisors and flagged completion risks.',challenges:'Two cohorts need additional scheduling options.',nextPlan:'Share proposed support sessions.',helpNeeded:'Course coordinator availability.',reviewComment:'Thank you. Please bring the proposed times to our Monday meeting.',reviewer:'david'},
      {id:'r5',type:'staff',department:'farm',author:'priya',week,status:'submitted',accomplishments:'Updated harvest logs and confirmed kitchen deliveries.',challenges:'One delivery shifted after weather delays.',nextPlan:'Finalize next week’s harvest sequence.',helpNeeded:'Confirmation of kitchen volume estimates.',reviewComment:'',reviewer:null},
      {id:'r6',type:'staff',department:'store',author:'omar',week,status:'reviewed',accomplishments:'Counted priority inventory and updated reorder suggestions.',challenges:'Two products had inconsistent supplier lead times.',nextPlan:'Verify those lead times and revise thresholds.',helpNeeded:'Approval for alternate suppliers.',reviewComment:'Please send the alternate supplier options for review.',reviewer:'ruth'}
    ];
    const channels=[{id:'leadership',name:'Leadership',department:null},...departments.map(d=>({id:d.id,name:d.name,department:d.id}))];
    const examples={leadership:[['daniel','Please add this week’s department updates by Friday so we can review the priorities together.'],['grace','The Lifestyle Center summary is ready for review.']],lifestyle:[['grace','Please share any guest feedback themes before our team huddle.'],['maya','I have added the follow-up notes from this week.']],education:[['david','Course completion updates are due before Thursday’s planning meeting.'],['amara','I will bring the latest advisor notes.']],farm:[['peter','The kitchen forecast is updated. Please check the handoff volumes.'],['priya','I will confirm the final harvest count this afternoon.']],store:[['ruth','Please flag slow-moving items as you complete inventory checks.'],['omar','The first count is complete and ready for review.']],administration:[['hannah','Please update the compliance tracker before our weekly check-in.'],['nina','The outstanding evidence list is nearly complete.']]};
    const messages=Object.entries(examples).flatMap(([channel,items])=>items.map(([author,text],i)=>({id:'m'+channel+i,channel,author,text,at:new Date(Date.now()-(2-i)*86400000).toISOString()})));
    const snapshots=departments.flatMap(d=>Array.from({length:8},(_,i)=>({department:d.id,week:monday(new Date(Date.now()-(7-i)*7*86400000)),implementation:Math.round(19+i*6+departments.indexOf(d)*2),outcome:Math.round(22+i*7+departments.indexOf(d))})));
    return {version:1,currentUser:'daniel',departments,people,pillars,objectives,kpis,tasks,reports,channels,messages,snapshots,nextId:100};
  }
  window.EVData={seed,day,monday};
})();

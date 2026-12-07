(function () {
  'use strict';
  // ---------- Sample date ----------
  // The framework's sample President's report is for January 2027, so the demo runs on
  // Friday, January 29, 2027 (keeping the real time of day). Q1 2027 is the live quarter.
  const DEMO_OFFSET = (() => { const t = new Date(2027, 0, 29); const n = new Date(); t.setHours(n.getHours(), n.getMinutes(), n.getSeconds(), n.getMilliseconds()); return t - n; })();
  const nowMs = () => Date.now() + DEMO_OFFSET;
  const now = () => new Date(nowMs());

  // ---------- Content from "Institutional strategic direction & execution", 2027 planning cycle ----------
  // Each department: the departmental goal, expected outcomes, what needs to improve, the three Q1 priorities
  // (each with its January 31, February 28 and March 31 deliverables) and the performance measures.
  // Measure rows: [name, how it is measured, sample target, unit, baseline, target, current, priority, pending]
  // "pending" marks measures whose target is still "establish baseline" or "approved target":
  // they are recorded but left out of results reached until a target is approved.
  const STD = 'Proposed standard: agree outcome definitions and evidence before setting targets.';
  const FOCUS = 'The executive and department head may revise priorities after reviewing actual performance, capacity and institutional needs.';
  const BASE = 'Baseline not verified. Establish definitions, eligible denominators and source records in January. Report missing data separately.';
  const FREQ = 'Weekly: tasks and urgent issues. Monthly: KPI results and executive progress. Quarterly: trends, financial stewardship and improvement decisions.';
  const COMMITTEE = 'Approve or refine departmental goal and expected outcomes. President and executive agree priorities; department lead develops implementation. Sample progress assumes equal deliverable weights; outcome weighting requires approval.';

  const departments = [
    // Education and Lifestyle Center follow the President's one-sheets (December 6, 2026).
    {id:'education',name:'Education',head:'david',executive:'jonathan',group:'ministry',tagline:'Training Christ-centered medical missionaries',oneSheet:true,
      goal:'To train Christ-centered medical missionaries who restore health, teach healthy living and share the gospel.',
      outcomesTitle:'Every graduate should be able to',
      outcomes:[['Give Bible studies',''],['Teach health and healthy cooking',''],['Coach a person in a healthy lifestyle',''],['Give natural remedies, massage and hydrotherapy safely','']],
      standard:'A teacher checks off each skill. Attendance alone is not enough.',
      bringBack:[['Student profile','who our students are, their background and why they come'],['Competency check-offs','a checklist for each of the 4 competencies showing exactly what a student must do to pass'],['Curriculum and syllabus','a syllabus for each subject, built around the 4 competencies and written for students without a medical background'],['Class rating form','a short form students fill out after each class, rating it from 1 to 5'],['Two-intake plan','dates for two intakes a year, with the teachers, housing and staff needed'],['Recruitment plan','how we keep at least 12 students enrolled, made with Marketing'],['Quarterly goals','monthly tasks for each expectation, each with a responsible person and a due date']],
      focusNote:'How you do the work is your decision. I will review the results each month.',
      priorities:[
        ['A clear curriculum','innovate',['Describe our students; list subjects.','Draft the curriculum.','Syllabus for each subject approved.'],[100,40,0],'practical and easy for students to follow'],
        ['Steady enrollment','resource',['Set dates for two intakes.','Recruitment plan ready.','12 or more students accepted for June.'],[100,35,0],'at least 12 students in the program at all times'],
        ['Competent missionaries','focus',['Approve competencies.','Create check-off sheets.','Train teachers.'],[70,20,0],'who share the gospel']],
      measures:[
        ['Average class rating','Students rate each class','4 out of 5','/ 5',3.4,4,3.8,0],
        ['Students enrolled','Students enrolled this month','12 or more','students',8,12,11,1],
        ['Students passing all 4 competencies','Students who pass all 4 competencies','90%','%',60,90,81,2]],
      baseline:'Monthly report: results this month (goal and actual), the task list with responsible person, due date and status, and any problems or help needed.',
      frequency:'Monthly: the director brings back results and tasks; the President reviews the results each month.',
      flow:[['Department staff','Update assigned tasks and evidence.'],['Education Director','Fill in the monthly report: results, tasks, problems or help needed.'],['General VP','Review progress, resolve barriers and submit consolidated report to President.'],['President','Review the results each month.']],
      committee:'The President sets the expectations and targets; the director decides how the work is done and brings back the items listed in section 02.'},

    {id:'lifestyle',name:'Lifestyle Center',head:'grace',executive:'jonathan',group:'ministry',tagline:'Christ-centered lifestyle medicine',oneSheet:true,
      goal:'To restore health through Christ-centered lifestyle medicine and natural therapies, to equip guests to live healthily at home, and to draw them closer to Christ.',
      outcomesTitle:'Every guest should receive',
      outcomes:[['A health assessment at arrival',''],['A personal health plan',''],['Treatments that follow our approved protocols',''],['Teaching so they can continue at home',''],['An invitation to continue Bible studies after they leave',''],['Follow-up after they go home','']],
      standard:'',
      bringBack:[['Treatment protocols','research each main treatment and write a protocol showing its scientific, biblical and Spirit of Prophecy basis'],['Guest feedback form','a departure form asking guests to rate their improvement from 0 to 10'],['Guest goal','the number of guests we aim for each session and each year'],['Program plan','how we reach that goal, made with Marketing'],['Bible study sign-up','how guests are invited to continue Bible studies at home, and who follows up'],['Staff schedule','a plan that keeps therapists from being overloaded'],['Quarterly goals','monthly tasks for each expectation, each with a responsible person and a due date']],
      focusNote:'How you do the work is your decision. I will review the results each month.',
      priorities:[
        ['Sound treatment','innovate',['List main treatments; start researching the top 3.','Top 3 protocols written with their basis.','Protocols approved; staff trained.'],[100,30,0],'protocols researched in science, the Bible and the Spirit of Prophecy'],
        ['Guests get better','focus',['Use the 0 to 10 feedback form from the first January session.','Review results with staff.','Improve based on feedback.'],[100,20,0],''],
        ['Full programs','resource',['Set the guest goal; plan with Marketing.','Launch the plan.','Reach the guest goal.'],[100,35,0],''],
        ['Guests drawn closer to Christ','focus',['Offer the sign-up card from the first January session; assign follow-up staff.','Follow up every sign-up.','Review and improve the invitation.'],[60,15,0],'']],
      measures:[
        ['Main treatments with an approved protocol','Main treatments with an approved protocol','100%','%',30,100,70,0],
        ['Average guest improvement','Guests rate their improvement from 0 to 10 when they leave','Average 8','/ 10',6.5,8,7.4,1],
        ['Guests vs. guest goal','Actual guests ÷ guest goal','100%','%',70,100,88,2],
        ['Bible study sign-ups','Guests who sign up for Bible studies when they leave','50%','%',25,50,41,3]],
      baseline:'Monthly report: results this month (goal and actual), the task list with responsible person, due date and status, and any problems or help needed.',
      frequency:'Monthly: the director brings back results and tasks; the President reviews the results each month.',
      flow:[['Department staff','Update assigned tasks and evidence.'],['Lifestyle Center Director','Fill in the monthly report: results, tasks, problems or help needed.'],['General VP','Review progress, resolve barriers and submit consolidated report to President.'],['President','Review the results each month.']],
      committee:'The President sets the expectations and targets; the director decides how the work is done and brings back the items listed in section 02.'},

    {id:'agriculture',name:'Farm',head:'peter',executive:'rebecca',group:'ministry',tagline:'Healthy, organic food & sustainable farming',oneSheet:true,
      goal:'To grow healthy, organic food for our guests, students and staff, and to teach sustainable farming as a way to support ministry.',
      outcomesTitle:'Every crop should be',
      outcomes:[['Grown organically',''],['Harvested and handled safely',''],['Recorded: how much was harvested and where it went','']],
      standard:'',
      bringBack:[['Crop plan','what we grow, where and when, for the full year, including the greenhouse'],['Kitchen order list','the produce the kitchens need each week, agreed with the kitchen managers'],['Harvest record','how harvest amounts and deliveries are recorded each week'],['Sales plan','how we grow sales 10 to 15% over last year'],['Intern recruitment plan','how we find 5 interns, starting with former and current students'],['Food safety checklist','how produce is washed, stored and handled'],['Quarterly goals','monthly tasks for each expectation, each with a responsible person and a due date']],
      focusNote:'How you do the work is your decision. I will review the results each month.',
      priorities:[
        ['Supply our kitchens','focus',['Agree the weekly order list with the kitchens.','Plan crops for those items.','Start the weekly delivery record.'],[100,40,0],'with fresh produce'],
        ['Grow farm income','resource',['Pull last year’s monthly sales.','Plan the farmers market season.','Greenhouse starts for market crops.'],[100,35,0],''],
        ['Build a farm team','innovate',['Invite former students; post on social media; contact Adventist schools and churches.','Interview and accept 5 interns.','Interns start and are trained before the April season.'],[60,15,0],'by training interns, including former students']],
      measures:[
        ['Kitchen produce supplied by the farm','Kitchen produce order supplied by the farm','85% of the kitchen order','%',50,85,74,0],
        ['Produce sales vs. same month last year','Produce sales compared with the same month last year','10 to 15% increase','%',0,10,6,1],
        ['Farm interns','Interns working on the farm','5','interns',1,5,3,2]],
      baseline:'Monthly report: results this month (goal and actual), the task list with responsible person, due date and status, and any problems or help needed.',
      frequency:'Monthly: the Farm Manager brings back results and tasks; the President reviews the results each month.',
      flow:[['Staff / assigned owners','Update tasks and evidence.'],['Farm Manager','Fill in the monthly report: results, tasks, problems or help needed.'],['VP for Development & Advancement','Review barriers and consolidate report for President.'],['President','Review the results each month.']],
      committee:'The President sets the expectations and targets; the Farm Manager decides how the work is done and brings back the items listed in section 02.'},

    {id:'market',name:'Eden Market',head:'ruth',executive:'thomas',group:'ministry',tagline:'Healthy-lifestyle products & guest service',
      goal:'Provide accessible, trustworthy healthy-lifestyle products and excellent guest service while operating a financially responsible retail ministry that supports Eden Valley’s mission.',
      outcomes:[['Product availability','Core products available and suitable for mission.'],['Guest service','Customer feedback and accurate service.'],['Financial sustainability','Sales, gross margin and operating results.'],['Inventory stewardship','Accurate stock, low expiry and waste.']],
      improve:[['Financial visibility','Validate sales, margins and operating costs.','Reliable product and store performance reporting.'],['Inventory management','Assess stock accuracy, expiry and purchasing.','Reliable stock control and availability.'],['Customer experience','Assess product mix, layout and guest needs.','Relevant products and consistent service.']],
      priorities:[
        ['Financial visibility','resource',['Reconcile prior 3 months of sales and direct costs with Finance.','Build category margin and expense report; approve targets.','Produce monthly report and agree 3 improvement actions.'],[100,55,15]],
        ['Inventory management','innovate',['Count 100% of core SKUs and review expiry risks.','Set reorder levels and cycle-count schedule for core SKUs.','Complete 4 weekly cycle counts; resolve discrepancies.'],[100,40,0]],
        ['Customer experience','focus',['Collect 20 customer responses and review core assortment.','Approve 3 service or assortment improvements.','Implement and review all 3 improvements; measure feedback.'],[100,35,5]]],
      measures:[
        ['Gross margin','Sales less cost of goods / sales','Baseline by category','%',31,31,31,0,true],
        ['Operating result','Revenue less attributable operating expenses','Approved budget','$',4200,4200,4200,0,true],
        ['Stock accuracy','Correct counted SKUs / counted SKUs','95%','%',78,95,91,1],
        ['Core availability','In-stock core SKU checks / total checks','95%','%',82,95,92,1],
        ['Expiry loss','Expired stock cost / purchases','Under 2%','%',4.5,2,2.9,1],
        ['Customer satisfaction','Positive responses / valid responses','90%','%',78,90,87,2]]},

    {id:'hr',name:'Human Resources',head:'miriam',executive:'rebecca',group:'support',tagline:'A competent, mission-aligned workforce',
      goal:'Build a competent, mission-aligned workforce through fair recruitment, clear responsibilities, staff development, healthy working conditions and consistent accountability.',
      outcomes:[['Staffing','Approved positions filled with qualified personnel.'],['Role clarity','Current job descriptions and documented expectations.'],['Staff development','Competency assessments and development plans.'],['Healthy culture','Confidential feedback, retention and timely issue resolution.']],
      improve:[['Workforce and role clarity','Validate vacancies, staffing needs and role documentation.','Approved workforce plan and role register.'],['Recruitment and onboarding','Review consistency of hiring and induction.','Fair, documented selection and onboarding.'],['Staff development and culture','Assess workload, feedback and development needs.','Practical development and retention system.']],
      priorities:[
        ['Workforce and role clarity','resource',['Inventory 100% of active positions and vacancies.','Review priority job descriptions with department heads; agree staffing needs.','Approve workforce plan and update 100% of priority role descriptions.'],[100,30,0]],
        ['Recruitment and onboarding','focus',['Audit recent hires and existing onboarding checklist.','Approve interview rubric and onboarding checklist for all new hires.','Apply checklist to 100% of new hires; review completion.'],[100,40,0]],
        ['Staff development and culture','innovate',['Conduct confidential staff survey; target 70% response.','Agree development priorities with every department head.','Launch development plans and monthly issue review; assign owners.'],[65,20,0]]],
      measures:[
        ['Vacancy rate','Vacant approved positions / approved positions','Baseline','%',8,8,8,0,true],
        ['Onboarding completion','New hires completing required steps / eligible hires','100%','%',60,100,85,1],
        ['Role clarity','Active staff with current role descriptions / active staff','100%','%',55,100,80,0],
        ['Development coverage','Staff with agreed development plans / eligible staff','90%','%',20,90,65,2],
        ['Retention','Staff remaining over 12 months / starting staff','Baseline','%',86,86,86,2,true],
        ['Issue resolution','Cases resolved within approved timeframe / due cases','90%','%',60,90,80,2]]},

    {id:'marketing',name:'Marketing / Media / IT',head:'caleb',executive:'thomas',group:'support',tagline:'Mission communication & reliable technology',
      goal:'Communicate Eden Valley’s mission clearly, attract qualified guests and students, produce trustworthy mission-centered content and maintain reliable, secure technology that enables institutional service.',
      outcomes:[['Qualified acquisition','Track inquiries through enrollment with Admissions.'],['Mission communication','Accurate, approved content and meaningful audience engagement.'],['Technology reliability','Critical systems available, supported and protected.'],['Stewardship','Campaign costs and results reconciled.']],
      improve:[['Acquisition visibility','Validate tracking across marketing and admissions.','Measurable inquiry-to-enrollment funnel.'],['Content and campaigns','Review messaging, audience needs and campaign quality.','Consistent, accurate mission-centered campaigns.'],['IT reliability and security','Assess critical systems, access and support.','Reliable technology and accountable support.']],
      priorities:[
        ['Acquisition visibility','focus',['Map 100% of active lead channels and handoffs; audit tracking.','Agree funnel definitions and dashboard with Admissions.','Publish 4 weekly funnel reports; reconcile enrollments.'],[100,50,10]],
        ['Content and campaigns','innovate',['Audit active campaigns and content; identify 3 priorities.','Approve 90-day content calendar and claims review process.','Deliver 90% of scheduled content; review campaign results.'],[100,45,0]],
        ['IT reliability and security','resource',['Inventory critical systems, owners and access; identify risks.','Approve support priorities, backup and access review schedule.','Test restore for one critical system; review all privileged access.'],[75,30,0]]],
      measures:[
        ['Qualified inquiries','Inquiries meeting agreed qualification criteria','Baseline by channel','inquiries',96,96,96,0,true],
        ['Enrollment conversion','Enrolled guests / qualified inquiries in matched cohort','Baseline','%',18,18,18,0,true],
        ['Acquisition cost','Campaign spend / attributable enrollments','Approved target','$',240,240,240,0,true],
        ['Content delivery','Approved items published / planned items','90%','%',60,90,81,1],
        ['Critical uptime','Available monitored hours / scheduled hours','99%','%',96,99,98.4,2],
        ['Support response','Priority tickets acknowledged within agreed SLA / tickets','90%','%',65,90,83,2]]},

    {id:'administration',name:'Administration',head:'hannah',executive:'jonathan',group:'support',tagline:'Coordinated, orderly & accountable operations',
      goal:'Enable coordinated, orderly and accountable institutional operations through clear processes, timely executive support, reliable records and effective internal and external communication.',
      outcomes:[['Strategic coordination','Approved departmental plans and timely reports.'],['Process reliability','Documented, usable administrative workflows.'],['Executive support','Decisions and assignments tracked to closure.'],['Relationships','Timely donor and partner communications within assigned scope.']],
      improve:[['Strategic reporting','Validate reporting consistency across departments.','Reliable consolidated executive reporting.'],['Administrative processes','Assess recurring workflows and bottlenecks.','Clear, efficient and documented processes.'],['Executive follow-through','Review decision tracking and external communication.','Clear ownership and timely closure.']],
      priorities:[
        ['Strategic reporting','focus',['Inventory current reports and agree one reporting template.','Pilot reporting with 2 departments; resolve gaps.','Roll out to all departments; target 90% on-time reports.'],[100,60,20]],
        ['Administrative processes','innovate',['Identify top 5 recurring workflows and owners.','Draft SOPs and service standards for all 5.','Approve and pilot all 5 SOPs; record feedback.'],[100,40,10]],
        ['Executive follow-through','resource',['Inventory open executive assignments and communication commitments.','Establish decision register with owners and due dates.','Review register weekly for 4 weeks; escalate overdue items.'],[100,35,0]]],
      measures:[
        ['Reporting timeliness','Reports submitted on time / reports due','90%','%',55,90,80,0],
        ['Decision closure','Assignments closed on time / assignments due','90%','%',50,90,76,2],
        ['Process coverage','Priority workflows with approved SOP / priority workflows','100%','%',20,100,64,1],
        ['Service timeliness','Requests resolved within agreed standard / requests','90%','%',65,90,84,1],
        ['Records completeness','Required records complete / sampled records','95%','%',70,95,89,2],
        ['Partner follow-up','Due communications completed / due communications','95%','%',70,95,90,2]]},

    {id:'plant',name:'Plant Services',head:'marcus',executive:'thomas',group:'support',tagline:'Safe, reliable facilities & grounds',
      goal:'Maintain safe, reliable, clean and functional facilities, utilities, grounds and equipment that support uninterrupted ministry, guest care and responsible stewardship of institutional assets.',
      outcomes:[['Safety','Required inspections and corrective actions documented.'],['Reliability','Critical utilities and equipment available.'],['Preventive maintenance','Scheduled work completed before failures.'],['Stewardship','Asset condition, maintenance costs and resource use visible.']],
      improve:[['Asset and safety readiness','Validate condition of facilities, utilities and equipment.','Prioritized asset and risk register.'],['Preventive maintenance','Assess maintenance schedules and reactive workload.','Reliable preventive maintenance system.'],['Service delivery and costs','Validate requests, response times and expenses.','Visible workload and service performance.']],
      priorities:[
        ['Asset and safety readiness','focus',['Inventory critical assets including water/sewer, vehicles and buildings.','Classify criticality; verify required inspections and qualified owners.','Approve corrective plan for 100% of identified high-risk items.'],[100,20,0]],
        ['Preventive maintenance','resource',['Review existing work orders and maintenance schedules.','Approve preventive schedules for 100% of critical assets.','Complete 90% of due preventive tasks; escalate exceptions.'],[40,10,0]],
        ['Service delivery and costs','innovate',['Record all new requests for 4 weeks; establish baseline.','Agree response priorities, escalation and cost categories.','Publish 4 weekly service reports; review overdue requests.'],[55,0,0]]],
      measures:[
        ['Preventive completion','On-time preventive tasks / tasks due','90%','%',40,90,62,1],
        ['Critical inspections','Required inspections completed / due inspections','100%','%',60,100,80,0],
        ['Critical availability','Available hours / required service hours','99%','%',94,99,97,0],
        ['Work order timeliness','Requests closed within priority standard / due requests','90%','%',55,90,72,2],
        ['Safety corrective actions','High-risk actions closed or controlled / due actions','100%','%',30,100,65,0],
        ['Maintenance stewardship','Actual maintenance spend vs approved budget','Within budget; explain variance','%',118,100,108,2]]},

    {id:'finance',name:'Finance',head:'esther',executive:null,group:'support',tagline:'Accurate, transparent financial stewardship',
      goal:'Provide accurate, timely and transparent financial stewardship that protects institutional resources, supports mission priorities and enables informed decisions through reliable reporting, budgeting and financial controls.',
      outcomes:[['Accurate reporting','Reconciled accounts and timely financial statements.'],['Budget accountability','Departmental actuals compared with approved budgets.'],['Financial stability','Cash flow, liquidity and obligations monitored.'],['Controls and stewardship','Approvals, restricted funds and compliance documented.']],
      improve:[['Financial reporting','Validate close process and reporting timeliness.','Reliable monthly financial statements.'],['Budget accountability','Validate department budget visibility and variance review.','Actionable departmental financial reports.'],['Cash flow and controls','Assess liquidity, obligations and control coverage.','Visible cash forecast and appropriate safeguards.']],
      priorities:[
        ['Financial reporting','focus',['Review close checklist, reconciliations and reporting deadlines.','Approve monthly close calendar and departmental report format.','Complete monthly close by proposed 15th business day; reconcile key accounts.'],[100,25,0]],
        ['Budget accountability','innovate',['Inventory approved budgets and cost centers for all departments.','Agree variance thresholds and reporting with executives.','Issue reports for all departments; document material variances.'],[50,15,0]],
        ['Cash flow and controls','resource',['Inventory cash obligations, restricted funds and key controls.','Build rolling 13-week cash forecast; review approval controls.','Update forecast weekly for 4 weeks; assign control remediation owners.'],[45,10,0]]],
      measures:[
        ['Close timeliness','Business days from month end to close','15 or fewer','days',30,15,22,0],
        ['Reconciliation coverage','Key accounts reconciled / key accounts due','100%','%',60,100,82,0],
        ['Budget reporting','Departments receiving monthly actual vs budget / departments','100%','%',30,100,56,1],
        ['Variance follow-up','Material variances explained / material variances','100%','%',40,100,70,1],
        ['Cash forecast','Weekly forecasts updated / weeks due','100%','%',0,100,60,2],
        ['Control compliance','Sampled transactions meeting approval rules / sampled transactions','100%','%',70,100,86,2]],
      flow:[['Treasurer / CFO','Maintain records, update tasks and KPIs; submit report directly to President.'],['President','Review results and decisions needed.']]}
  ];
  // Shared wording for the seven departments that use the framework's standard text.
  departments.forEach((d) => {
    d.outcomesTitle = d.outcomesTitle || 'Expected departmental outcomes';
    d.outcomeCols = d.outcomeCols || ['Expected outcome', 'Proposed evidence'];
    d.standard = d.standard || STD;
    d.improveCol = d.improveCol || 'Area to assess';
    d.focusNote = d.focusNote || FOCUS;
    d.baseline = d.baseline || BASE;
    d.frequency = d.frequency || FREQ;
    d.committee = d.committee || COMMITTEE;
  });

  const institution = {
    mission:'To train and equip Christ-centered medical missionaries to restore health, serve the community, and share the gospel.',
    goal:'A united, effective, and self-sustaining institution with excellent, mission-driven departments.',
    result:'All departments working together to advance the mission, improve lives, and prepare more workers for God’s work.',
    cycle:'2027 planning cycle',
    note:'One framework. Nine departments. Define the purpose, agree on expected outcomes, set priorities, assign responsibility and measure results. The committee approves institutional direction; executives and department heads own execution.'
  };
  const people = [
    {id:'daniel',name:'Dr. Daniel Reyes',title:'President',role:'president'},
    {id:'jonathan',name:'Jonathan Pierce',title:'General VP / COO',role:'executive',oversees:['education','lifestyle','administration']},
    {id:'rebecca',name:'Rebecca Shaw',title:'VP for Development & Advancement',role:'executive',oversees:['agriculture','hr']},
    {id:'thomas',name:'Thomas Wright',title:'Assistant to President',role:'executive',oversees:['market','marketing','plant']},
    {id:'david',name:'David Okafor',title:'Education Director',role:'head',department:'education'},
    {id:'grace',name:'Grace Mendez',title:'Lifestyle Center Director',role:'head',department:'lifestyle'},
    {id:'peter',name:'Peter Lindqvist',title:'Farm Manager',role:'head',department:'agriculture'},
    {id:'ruth',name:'Ruth Albers',title:'Market Manager',role:'head',department:'market'},
    {id:'miriam',name:'Miriam Osei',title:'HR Lead',role:'head',department:'hr'},
    {id:'caleb',name:'Caleb Morgan',title:'Marketing / Media / IT Director',role:'head',department:'marketing'},
    {id:'hannah',name:'Hannah Cole',title:'Administration Lead',role:'head',department:'administration'},
    {id:'marcus',name:'Marcus Hale',title:'Plant Services Lead',role:'head',department:'plant'},
    {id:'esther',name:'Esther Lambert',title:'Treasurer / CFO',role:'head',department:'finance'},
    {id:'amara',name:'Amara Bello',title:'Admissions Lead',role:'staff',department:'education'},
    {id:'eli',name:'Eli Turner',title:'Course Coordinator',role:'staff',department:'education'},
    {id:'sofia',name:'Sofia Varela',title:'Placement Coordinator',role:'staff',department:'education'},
    {id:'maya',name:'Maya Chen',title:'Clinical Lead',role:'staff',department:'lifestyle'},
    {id:'jonah',name:'Jonah Ellis',title:'Guest Services Coordinator',role:'staff',department:'lifestyle'},
    {id:'leila',name:'Leila Nasser',title:'Therapy Lead',role:'staff',department:'lifestyle'},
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
    {id:'nina',name:'Nina Alvarez',title:'Records Officer',role:'staff',department:'administration'},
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
  // Q1 2027 deliverable due dates.
  const DUE = ['2027-01-31', '2027-02-28', '2027-03-31'];
  const START = ['2027-01-04', '2027-02-01', '2027-03-01'];
  const MONTHS = ['January', 'February', 'March'];

  const day = (offset) => { const d=now(); d.setHours(12,0,0,0); d.setDate(d.getDate()+offset); return d.toISOString().slice(0,10); };
  const monday = (date=now()) => {const d=new Date(date);d.setHours(12,0,0,0);d.setDate(d.getDate()-((d.getDay()+6)%7));return d.toISOString().slice(0,10);};
  const avg = (xs) => xs.length ? xs.reduce((a,b)=>a+b,0)/xs.length : 0;
  const shortTitle = (text) => { const t = text.split(';')[0].replace(/\.$/, ''); return t; };

  function seed() {
    const objectives=[],kpis=[],tasks=[];
    // The Lifestyle Center's objectives come first so the guided demo's objective o1 stays in that department.
    const order=['lifestyle',...departments.map(d=>d.id).filter(id=>id!=='lifestyle')];
    order.forEach((deptId)=>{
      const dep=departments.find(d=>d.id===deptId);
      const di=departments.indexOf(dep);
      const members=people.filter(p=>p.department===dep.id&&p.role==='staff');
      const ids=dep.priorities.map(([title,pillar,deliverables,progress,detail],pi)=>{
        const id='o'+(objectives.length+1);
        objectives.push({id,department:dep.id,pillar,title,detail:detail||''});
        deliverables.forEach((text,mi)=>{
          const p=progress[mi];
          const status=p>=100?'completed':p>0?'in progress':'not started';
          // January deliverables belong to the department lead; February and March go to the team.
          const owner=mi===0?dep.head:members[(pi+mi+di)%members.length].id;
          tasks.push({id:'t'+(tasks.length+1),title:shortTitle(text),description:text,objective:id,owner,assignedBy:owner===dep.head?(dep.executive||'daniel'):dep.head,
            startDate:START[mi],dueDate:DUE[mi],month:mi,progress:p,status,completedAt:status==='completed'?day(-2-((pi+di)%9)):null,notes:[]});
        });
        return id;
      });
      dep.measures.forEach(([name,how,targetText,unit,baseline,target,current,pi,pending])=>{
        const span=Math.abs(target-baseline)||Math.abs(current)*.08||1;
        const dec=Math.abs(current)<20&&!Number.isInteger(current)?1:Math.abs(current)<10?1:0;
        const history=Array.from({length:8},(_,k)=>Number((baseline+(current-baseline)*(k+1)/8+(k%3-1)*span*.025).toFixed(dec)));
        history[7]=current;
        kpis.push({id:'k'+(kpis.length+1),objective:ids[pi],department:dep.id,name,how,targetText,unit,baseline,target,current,history,pending:!!pending});
      });
    });

    // Weekly history for the dashboards, rising to this week's live figures.
    const deptMetrics=id=>{
      const os=objectives.filter(o=>o.department===id);
      const impl=avg(os.map(o=>avg(tasks.filter(t=>t.objective===o.id).map(t=>t.progress))));
      const ach=k=>Math.max(0,Math.min(100,(k.current-k.baseline)/(k.target-k.baseline)*100));
      const outs=os.map(o=>kpis.filter(k=>k.objective===o.id&&!k.pending)).filter(ks=>ks.length).map(ks=>avg(ks.map(ach)));
      return {implementation:impl,outcome:avg(outs)};
    };
    const snapshots=departments.flatMap((d,di)=>{
      const m=deptMetrics(d.id);
      return Array.from({length:8},(_,i)=>{
        const f=.55+.45*i/7, wobble=((i+di)%3-1)*1.5;
        return {department:d.id,week:monday(new Date(nowMs()-(7-i)*7*86400000)),implementation:Math.round(Math.max(0,m.implementation*f+wobble)),outcome:Math.round(Math.max(0,m.outcome*(.8+.2*i/7)+wobble))};
      });
    });

    const week=monday();
    const R=(id,type,department,author,status,accomplishments,challenges,nextPlan,helpNeeded,reviewer,reviewComment)=>({id,type,department,author,week,status,accomplishments,challenges,nextPlan,helpNeeded,reviewComment:reviewComment||'',reviewer:reviewer||null});
    const reports=[
      R('r1','department','lifestyle','grace','submitted','Three of four January deliverables are complete: main treatments listed with research begun on the top 3, the 0 to 10 feedback form used from the first session, and the guest goal set with Marketing. The Bible study sign-up card is offered, but follow-up staff are not yet assigned.','Researching protocols in science, the Bible and the Spirit of Prophecy takes longer than planned.','Write the top 3 protocols, review the first feedback results with staff and launch the program plan.','Two staff members to take on Bible study follow-up.'),
      R('r2','department','agriculture','peter','reviewed','Weekly order list agreed with the kitchens; last year’s monthly sales pulled from the books.','Intern outreach is 60% done: former students invited, schools and churches not yet contacted.','Contact Adventist schools and churches, then plan crops for the kitchen order list.','Marketing’s help with the social media post for interns.','rebecca','Good work on the kitchen order list. Please finish the intern outreach before the February review.'),
      R('r3','staff','lifestyle','maya','submitted','Gave the 0 to 10 departure feedback form to every guest from the first January session and collected the results.','Some guests leave before the last session, so the form must be given earlier.','Summarize the January results for the staff review.','Input on when to hand out the form.'),
      R('r4','staff','education','amara','reviewed','Set dates for two intakes a year and listed the teachers and housing needed.','Housing for a second intake is not confirmed yet.','Start the recruitment plan with Marketing.','Marketing’s help with the applicant information pack.','david','Thank you. Please bring the draft rubric to our Monday meeting.'),
      R('r5','staff','agriculture','priya','submitted','Recorded harvest and delivery quantities against the kitchens’ weekly order list.','One delivery shifted after weather delays.','Keep the weekly supply record going through February.','Confirmation of kitchen volume estimates.'),
      R('r6','staff','market','omar','reviewed','Counted 100% of core SKUs and flagged items close to expiry.','Two products had inconsistent supplier lead times.','Propose reorder levels for core SKUs.','Approval for alternate suppliers.','ruth','Please send the alternate supplier options for review.'),
      R('r7','department','education','david','reviewed','Student profile written and subjects listed; dates set for two intakes.','Approving the 4 competencies is 70% done; two teachers are away until February.','Finish approving the competencies, then draft the curriculum.','None this week.','jonathan','Thank you, David. Please confirm the date for approving the competencies.'),
      R('r8','department','finance','esther','submitted','Close checklist, reconciliations and reporting deadlines reviewed.','Budget and cost-center inventory is half done; cash obligations inventory has started.','Finish both inventories and draft the close calendar.','Department heads to confirm their cost centers by February 3.'),
      R('r9','executive',null,'jonathan','submitted','Education: 2 of 3 January deliverables complete; competency approval in progress. Lifestyle Center: 3 of 4 complete; Bible study follow-up staff not yet assigned. Administration: 3 of 3 complete; one reporting template agreed.','Education’s competency approval will finish in the first week of February.','February: curriculum draft, protocol writing, feedback review with staff, program plan launch and reporting pilot with 2 departments.','President to confirm the guest goal for the year.'),
      R('r10','executive',null,'rebecca','reviewed','Farm: 2 of 3 January deliverables complete; intern outreach in progress. Human Resources: 2 of 3 complete; staff survey response at 62% against a 70% target.','Both third priorities are behind: the farm intern outreach and the staff survey.','Close both by February 5, then start the February deliverables.','A reminder from the President encouraging staff to complete the survey.','daniel','Thank you, Rebecca. I will send a note to all staff about the survey this week.')
    ];
    const channels=[{id:'leadership',name:'Leadership',department:null},...departments.map(d=>({id:d.id,name:d.name,department:d.id}))];
    const examples={leadership:[['daniel','Please add your January progress by Friday so we can review the Q1 priorities together.'],['jonathan','The consolidated report for Education, Lifestyle Center and Administration is in.']],lifestyle:[['grace','The main treatments list is done. Next we write the top 3 protocols.'],['maya','I have added the first 0 to 10 feedback results to our folder.']],education:[['david','The student profile is done. Next: approve the 4 competencies.'],['amara','I will bring the intake dates on Monday.']],agriculture:[['peter','The weekly order list is agreed with the kitchens. Next we plan crops for those items.'],['priya','I will confirm this week’s deliveries this afternoon.']],market:[['ruth','The core SKU count is complete. Thank you all.'],['omar','I have flagged the items close to expiry.']],administration:[['hannah','Our reporting template is agreed. Two departments will pilot it in February.'],['nina','The list of open executive assignments is ready for review.']],hr:[['miriam','The staff survey is at 62%. Please remind your teams.'],['adele','I will send a reminder to every department today.']],marketing:[['caleb','The lead channel map is done. Next: funnel definitions with Admissions.'],['ravi','The critical systems list is 75% complete.']],plant:[['marcus','Critical asset inventory is done. Next we review the work orders.'],['ben','I will log every new request this week.']],finance:[['esther','Please send your cost-center lists by February 3.'],['felix','The reconciliation review is done.']]};
    const messages=Object.entries(examples).flatMap(([channel,items])=>items.map(([author,text],i)=>({id:'m'+channel+i,channel,author,text,at:new Date(nowMs()-(2-i)*86400000).toISOString()})));
    const {mail,mailbox}=seedMail(people);
    return {version:7,currentUser:'daniel',institution,departments,people,pillars,objectives,kpis,tasks,reports,channels,messages,snapshots,mail,mailbox,nextId:100};
  }

  // Sample internal email. Each thread is a list of [from, to, hoursAgo, body]; replies share the thread.
  function seedMail(people){
    const heads=people.filter(p=>p.role==='head').map(p=>p.id);
    const execs=people.filter(p=>p.role==='executive').map(p=>p.id);
    const threads=[
      ['January review on Thursday',[
        ['daniel',[...execs,'esther'],26,'Dear team,\n\nWe will meet on Thursday at 10:00 to review January progress on the Q1 plan. Please bring each department’s January deliverables, one area that is behind, and the support you need.\n\nThank you for a strong start to the year.\n\nDr. Reyes'],
        ['jonathan',['daniel',...execs.filter(id=>id!=='jonathan'),'esther'],20,'Thank you, Dr. Reyes. Education’s competency approval and Lifestyle’s Bible study follow-up staff are the open items from my departments. I will bring completion dates.\n\nJonathan'],
        ['daniel',['jonathan'],3,'Thank you. Please also bring the Lifestyle Center’s guest goal for the year.\n\nDr. Reyes']]],
      ['One reporting template',[
        ['hannah',[...heads.filter(id=>id!=='hannah'),...execs],40,'Hello everyone,\n\nWe have agreed one reporting template for all departments. Two departments will pilot it in February, and everyone will use it from March.\n\nThe template is in the shared drive under Administration › Reporting.\n\nBlessings,\nHannah Cole\nAdministration Lead']]],
      ['Question about the feedback form',[
        ['maya',['grace'],5,'Hi Grace,\n\nShould guests fill in the 0 to 10 improvement form on their last full day or at checkout? I would like to print the forms this week.\n\nThanks,\nMaya']]],
      ['Farm interns',[
        ['peter',['rebecca'],22,'Rebecca,\n\nWe have invited our former students to join as farm interns, and three have said yes. I still need to contact the Adventist schools and churches. I expect to finish the outreach by February 5.\n\nPeter']]],
      ['Competency approval date',[
        ['jonathan',['david'],30,'David,\n\nThe President will ask about the 4 competencies on Thursday. Can you confirm when they will be approved and anything you need from me?\n\nJonathan'],
        ['david',['jonathan'],27,'Jonathan,\n\nTwo teachers are away until February 2. The competencies will be approved by February 5.\n\nDavid']]],
      ['Reviewing the feedback results',[
        ['grace',['maya','jonah','leila'],23,'Hi team,\n\nWe have used the 0 to 10 improvement form since the first January session. Maya has put the results in our department folder. Please read them before our February staff review and note anything we should improve.\n\nThank you,\nGrace']]],
      ['Curriculum draft',[
        ['david',['amara','eli','sofia'],46,'Team,\n\nThe student profile and subject list are done. Eli, please start drafting the curriculum around the 4 competencies. Amara, please start the recruitment plan with Marketing.\n\nDavid']]],
      ['Weekly supply record',[
        ['peter',['noah','priya','lucas'],10,'Morning all,\n\nPlease keep recording harvest and deliveries against the kitchens’ weekly order list. Lucas, please start the crop plan for those items.\n\nPeter']]],
      ['Customer responses',[
        ['ruth',['iris','omar','tessa'],28,'Hi everyone,\n\nWe have 14 of the 20 customer responses we need this month. Tessa, please ask shoppers at checkout this week.\n\nRuth']]],
      ['Consolidated report format',[
        ['daniel',['thomas'],98,'Thomas,\n\nCould you send your first consolidated report for Eden Market, Marketing and Plant Services next week? The January deliverables and one note per department are enough.\n\nThank you,\nDr. Reyes'],
        ['thomas',['daniel'],74,'Dr. Reyes,\n\nYes. Plant Services is behind on two January deliverables, so I will include a recovery plan.\n\nThomas']]]
    ];
    const mail=[],mailbox={};let n=1;
    const box=id=>(mailbox[id]=mailbox[id]||{read:{},archived:{},starred:{}});
    threads.forEach(([subject,msgs])=>{
      const thread='e'+n;
      msgs.forEach(([from,to,hours,body],i)=>{
        const m={id:'e'+n++,thread,from,to,subject:i?'Re: '+subject:subject,body,at:new Date(nowMs()-hours*3600000).toISOString()};
        mail.push(m);
        if(hours>48)to.forEach(id=>{box(id).read[m.id]=true;});
      });
    });
    return {mail,mailbox};
  }
  window.EVData={seed,seedMail,day,monday,now,nowMs,DUE,MONTHS};
})();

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
    {id:'education',name:'Education',head:'david',executive:'jonathan',group:'ministry',tagline:'Training competent medical missionaries',
      goal:'To develop competent, Christ-centered, self-supporting medical missionaries who can minister to the physical, mental, social and spiritual needs of individuals and communities. Through relevant, practical education and supervised experience, graduates should be equipped to apply biblical health principles, use simple natural remedies safely, educate and coach others, serve in lifestyle centers or community ministries, sustain their ministry and share the gospel through compassionate service.',
      outcomesTitle:'Expected graduate competencies',outcomeCols:['Competency','Proposed evidence of competence'],
      outcomes:[['Gospel ministry and character','Conduct a Bible study and demonstrate compassionate, ethical service.'],['Practical lifestyle ministry','Apply NEWSTART principles; assess lifestyle needs and develop a realistic personalized plan.'],['Simple natural remedies','Select and demonstrate safe foundational remedies, massage and hydrotherapy; recognize contraindications and referral needs.'],['Nutrition and health education','Prepare a practical healthy menu and teach a basic nutrition lesson.'],['Lifestyle coaching and service','Conduct a supervised coaching session and demonstrate effective service in a lifestyle center or community setting.'],['Self-supporting ministry','Present a feasible ministry plan with basic budget, outreach and service model.']],
      standard:'Proposed graduation standard: every graduate demonstrates all six competencies against approved practical rubrics. Written exams and practice counts support, but do not replace, demonstrated competence.',
      improveCol:'Current concern',
      improve:[['Curriculum','No structured curriculum reported; broad exposure and overly complex content.','A coherent six-month curriculum mapped to graduate competencies, with relevant lessons and assessed rotations.'],['Recruitment and student development','Interviews exist, but commitment and selection need improvement; students lose interest.','Clear student profile, consistent screening, realistic expectations, mentoring and retention support.'],['Teaching quality','Capable teachers may teach beyond students’ background or practical needs.','Relevant, understandable instruction; faculty standards, student feedback and practical learning checks.'],['Program growth','One annual intake, usually June–November; subsidized program.','Evaluate additional intakes, shorter or alternative formats, faculty capacity, costs and mission impact before deciding.']],
      focusNote:'Program growth: prepare a feasibility recommendation alongside Q1 planning; the committee decides program duration and frequency. The director may propose a different sequence or priorities for executive approval.',
      central:'Every subject, teacher and practical placement should contribute to the approved graduate competencies. Most students enter without a medical background; depth and complexity should match their learning needs.',
      priorities:[
        ['Curriculum','focus',['Approve competency framework; review 100% of existing subjects and rotations.','Draft six-month curriculum; map 100% of core subjects to learning outcomes.','Submit curriculum for approval; 100% of core competencies have practical assessment standards.'],[100,50,10]],
        ['Recruitment','resource',['Review existing interviews and disengagement; draft one student profile.','Complete one standardized interview rubric and applicant expectations; coordinate with Marketing.','Launch revised admission process; 100% of new applicants screened using rubric; establish mentoring and feedback.'],[100,35,0]],
        ['Teaching','innovate',['Review 100% of existing instructors for relevance, clarity and application.','Complete faculty standards and lesson-plan template; identify development needs.','Communicate standards to 100% of returning instructors; establish feedback and faculty improvement plan.'],[70,20,0]]],
      measures:[
        ['Qualified student enrollment','Number of admitted students who meet screening criteria','20 per year','students',14,20,18,1],
        ['Student retention','Students completing program ÷ students starting','90% or more','%',78,90,87,1],
        ['Graduate competence','Graduates passing all core practical rubrics ÷ graduates','100%','%',70,100,90,0],
        ['Graduation','Number graduating; graduates ÷ starting cohort','18 of 20 (90%)','graduates',12,18,16,0],
        ['Teaching effectiveness','Students meeting subject learning outcomes ÷ assessed students','85% or more','%',70,85,81,2],
        ['Ministry participation','Graduates active in ministry at 6 months ÷ all graduates; track unknown status separately','75% or more','%',55,75,69,2],
        ['Program reach','Number of intakes and students trained annually','Assess 2 intakes/year','intakes',1,1,1,1,true],
        ['Financial stewardship','Total program cost ÷ competent graduates; track subsidy separately','Establish baseline; approve target','$',6400,6400,6400,0,true]],
      baseline:'Baseline: not yet verified. Collect enrollment, retention, graduation and cost records; establish student feedback and structured alumni follow-up at 3, 6 and 12 months. Do not infer ministry participation from WhatsApp membership.',
      frequency:'Weekly: tasks and deliverables. Monthly: executive progress and issues. Each intake: student learning, retention and graduation. Quarterly or annually: ministry impact, program reach and financial stewardship as data become available.',
      flow:[['Department staff','Update assigned tasks and evidence.'],['Education Director','Review weekly progress, update KPI data and submit report to VP.'],['General VP','Review progress, resolve barriers and submit consolidated report to President.'],['President','View departmental and institutional progress; review results and decisions needed.']],
      committee:'Approve or refine the departmental goal and graduate competencies; decide program identity, duration and frequency after feasibility review; assign executive accountability. President and VP establish strategic priorities; VP and director develop the execution plan.'},

    {id:'lifestyle',name:'Lifestyle Center',head:'grace',executive:'jonathan',group:'ministry',tagline:'Christ-centered lifestyle medicine',
      goal:'To provide exceptional Christ-centered, evidence-informed lifestyle medicine programs that promote meaningful physical, mental, social and spiritual improvement. Through personalized lifestyle interventions, safe natural therapies, practical education, compassionate care and structured aftercare, equip guests to understand their health, confidently sustain healthy lifestyle changes and improve quality of life. Demonstrate measurable health and mission outcomes while pursuing clinical excellence, exceptional hospitality, staff well-being and responsible stewardship.',
      outcomesTitle:'Expected guest outcomes',outcomeCols:['Expected outcome','Proposed evidence of improvement'],
      outcomes:[['Health improvement','Change in individualized clinical indicators, such as blood pressure, glucose or symptoms, where appropriate.'],['Health understanding','Guest explains key lifestyle principles and their personal plan using teach-back.'],['Confidence','Admission and discharge self-management confidence scores.'],['Sustainable lifestyle','Personalized home plan and follow-up assessment of lifestyle practices.'],['Quality of life','Change in a suitable guest-reported quality-of-life measure.'],['Spiritual growth','Offer spiritual support; voluntary feedback on encouragement and experience.']],
      standard:'Proposed standard: every guest receives individualized goals and appropriate assessments. Clinical improvement is not guaranteed; spiritual care respects guest choice and is evaluated through opportunities and voluntary feedback.',
      improveCol:'Current concern',
      improve:[['Clinical effectiveness','Services delivered; effectiveness not readily visible.','Consistent admission, discharge and follow-up outcome measurement.'],['Treatment excellence','Evidence-informed protocols identified as a priority.','Clinically approved protocols with indications, safety and review standards.'],['Staff workload','Therapists report feeling overwhelmed.','Capacity-based scheduling, manageable workload and competent care.'],['Guest experience and growth','Current performance not yet assessed.','Measure hospitality, education, aftercare, occupancy and financial sustainability.']],
      focusNote:'Guest experience, aftercare and program growth remain ongoing priorities. Assess their current performance before assigning additional quarterly projects.',
      central:'Services are already being delivered, but their effectiveness is not readily visible. Measure the results of the overall program without assuming that changes can be attributed to any individual therapy.',
      priorities:[
        ['Guest outcomes','focus',['Inventory existing measures; approve core outcome set and definitions.','Pilot admission/discharge measures in one session; review missing data.','Implement in all new sessions; target 90% paired eligible assessments.'],[100,45,10]],
        ['Treatment protocols','innovate',['Inventory 100% of routinely offered therapies; prioritize safety and evidence review.','Draft protocols for top 3 priority therapies; medical leadership reviews evidence and safety.','Approve 3 protocols; train 100% of affected therapists and audit adherence.'],[100,40,0]],
        ['Staff workload','resource',['Review 100% of therapist schedules for one representative session; survey workload.','Develop staffing and scheduling plan with breaks, capacity limits and coverage.','Pilot plan in one session; review workload, overtime and guest care quality.'],[100,30,0]]],
      measures:[
        ['Outcome data coverage','Guests with paired eligible assessments ÷ eligible guests','90% or more','%',40,90,78,0],
        ['Clinical improvement','Guests meeting individualized targets ÷ assessed eligible guests','Establish baseline','%',64,64,64,0,true],
        ['Quality of life and confidence','Paired guest-reported scores at entry and discharge','Establish baseline','%',72,72,72,0,true],
        ['Protocol quality and safety','Compliant audited treatments ÷ audited treatments; track adverse events','95% adherence; 100% incidents reviewed','%',70,95,88,1],
        ['Guest education and experience','Teach-back pass rate; guest satisfaction survey','90% teach-back; 90% satisfaction','%',78,90,87,1],
        ['Therapist workload','Scheduled treatment hours ÷ available safe capacity; overtime and staff feedback','Within approved capacity','%',118,100,106,2],
        ['Aftercare','Guests completing eight-week follow-up ÷ eligible guests; track lifestyle adherence','80% follow-up','%',45,80,70,0],
        ['Growth and stewardship','Occupancy, guests served, cost per guest and operating margin','Establish baseline','guests',184,184,184,2,true]],
      baseline:'Baseline: not yet verified. Establish eligible guest counts, clinical measures, protocol compliance, workload, aftercare and financial baselines. Report missing data separately; use only aggregate, de-identified information in executive reports.',
      frequency:'Weekly: tasks, workload and safety issues. Monthly: executive progress and aggregate KPIs. Each session: admission/discharge outcomes and guest experience. At eight weeks: aftercare outcomes; quarterly: financial and capacity trends.',
      flow:[['Department staff','Update assigned tasks and evidence.'],['Lifestyle Center Director','Review weekly progress, update aggregate KPIs and submit report to VP.'],['General VP','Review progress, resolve barriers and submit consolidated report to President.'],['President','View departmental and institutional progress; review results and decisions needed.']],
      committee:'Approve or refine departmental goal and expected guest outcomes. President and VP establish strategic priorities; VP and director develop the execution plan. Medical leadership approves clinical standards and individualized care decisions.'},

    {id:'agriculture',name:'Farm',head:'peter',executive:'rebecca',group:'ministry',tagline:'Responsibly grown food & a healing environment',
      goal:'Provide reliable, responsibly grown food and a healing environment that supports lifestyle programs, practical missionary education and responsible financial stewardship.',
      outcomes:[['Reliable production','Harvest and delivery records against agreed kitchen demand.'],['Food quality and safety','Documented crop handling, sanitation and traceability checks.'],['Mission integration','Supervised guest and student learning activities with defined outcomes.'],['Resource stewardship','Crop yield, waste, water use and production costs tracked.']],
      improve:[['Production readiness','Validate greenhouse, soil, irrigation and seasonal readiness.','Approved seasonal crop and resource plan.'],['Kitchen integration','Validate demand and supply coordination.','Predictable delivery of suitable produce.'],['Farm efficiency','Validate labor, waste and cost records.','Visible productivity and sustainable resource use.']],
      priorities:[
        ['Production readiness','resource',['Inventory 100% of growing areas and irrigation assets; identify constraints.','Approve crop calendar and input budget for all planned beds.','Complete 100% of critical pre-season readiness actions or approved exceptions.'],[100,40,0]],
        ['Kitchen integration','focus',['Meet kitchen lead; record weekly demand for top 10 produce items.','Agree crop/delivery plan and quality standards for those items.','Pilot weekly supply report for 4 weeks; review fulfillment.'],[100,45,10]],
        ['Farm efficiency','innovate',['Record labor, harvest and costs for one representative month.','Define 4 production and cost indicators; establish baseline.','Review 4 weekly reports and approve corrective actions.'],[60,15,0]]],
      measures:[
        ['Demand fulfillment','Delivered agreed quantity / agreed demand','85%','%',50,85,74,1],
        ['Crop yield','Marketable harvest per growing area','Baseline by crop','lbs',7900,7900,7900,0,true],
        ['Food safety','Completed required checks / scheduled checks','100%','%',80,100,95,0],
        ['Waste','Discarded harvest / total harvest by weight','Under 10%','%',22,10,14,2],
        ['Mission integration','Supervised learning sessions with documented outcomes','2 per month in season','sessions',0,2,1.5,1],
        ['Stewardship','Direct production cost per marketable pound','Baseline by crop','$',3.1,3.1,3.1,2,true]]},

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
      const ids=dep.priorities.map(([title,pillar,deliverables,progress],pi)=>{
        const id='o'+(objectives.length+1);
        objectives.push({id,department:dep.id,pillar,title});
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
      R('r1','department','lifestyle','grace','submitted','All three January deliverables are complete: outcome measures inventoried and core set approved; 100% of therapies inventoried and prioritized; therapist schedules reviewed and workload survey closed.','Paired assessments are still missing for guests who leave early.','Pilot the admission and discharge measures in the February session.','Medical lead time to review the top 3 protocol drafts.'),
      R('r2','department','agriculture','peter','reviewed','Growing areas and irrigation assets inventoried; weekly demand for the top 10 produce items recorded with the kitchen lead.','The labor and cost record for a representative month is only 60% complete.','Finish the cost record and start the crop calendar and input budget.','Finance help pulling input costs for December.','rebecca','Good work on the kitchen demand list. Please finish the cost record before the February review.'),
      R('r3','staff','lifestyle','maya','submitted','Drafted definitions for the core outcome set and checked them with the director.','Two measures need a validated guest questionnaire.','Prepare the pilot forms for the February session.','Input on the quality-of-life questionnaire.'),
      R('r4','staff','education','amara','reviewed','Reviewed last year’s interviews and listed why students lost interest.','Some applicants had unclear expectations of the program.','Draft the interview rubric with the director.','Marketing’s applicant information pack.','david','Thank you. Please bring the draft rubric to our Monday meeting.'),
      R('r5','staff','agriculture','priya','submitted','Recorded harvest and delivery quantities against the kitchen’s weekly demand.','One delivery shifted after weather delays.','Keep the weekly supply record going through February.','Confirmation of kitchen volume estimates.'),
      R('r6','staff','market','omar','reviewed','Counted 100% of core SKUs and flagged items close to expiry.','Two products had inconsistent supplier lead times.','Propose reorder levels for core SKUs.','Approval for alternate suppliers.','ruth','Please send the alternate supplier options for review.'),
      R('r7','department','education','david','reviewed','Competency framework approved and every subject and rotation reviewed; interview review done and a student profile drafted.','The instructor review is 70% done; two instructors are away until February.','Finish the instructor review, then draft the six-month curriculum.','None this week.','jonathan','Thank you, David. Please confirm the date for finishing the instructor review.'),
      R('r8','department','finance','esther','submitted','Close checklist, reconciliations and reporting deadlines reviewed.','Budget and cost-center inventory is half done; cash obligations inventory has started.','Finish both inventories and draft the close calendar.','Department heads to confirm their cost centers by February 3.'),
      R('r9','executive',null,'jonathan','submitted','Education: 2 of 3 January deliverables complete; instructor review in progress. Lifestyle Center: 3 of 3 complete. Administration: 3 of 3 complete; one reporting template agreed.','The Education instructor review will finish in the first week of February.','February: curriculum draft, outcome measurement pilot and reporting pilot with 2 departments.','President to confirm the committee date for the program growth recommendation.'),
      R('r10','executive',null,'rebecca','reviewed','Farm: 2 of 3 January deliverables complete. Human Resources: 2 of 3 complete; staff survey response at 62% against a 70% target.','Both third priorities are behind: the farm cost record and the staff survey.','Close both by February 5, then start the February deliverables.','A reminder from the President encouraging staff to complete the survey.','daniel','Thank you, Rebecca. I will send a note to all staff about the survey this week.')
    ];
    const channels=[{id:'leadership',name:'Leadership',department:null},...departments.map(d=>({id:d.id,name:d.name,department:d.id}))];
    const examples={leadership:[['daniel','Please add your January progress by Friday so we can review the Q1 priorities together.'],['jonathan','The consolidated report for Education, Lifestyle Center and Administration is in.']],lifestyle:[['grace','Please share anything you noticed in the workload survey before our team huddle.'],['maya','I have added the draft outcome definitions to our folder.']],education:[['david','The competency framework is approved. Next we map every subject to it.'],['amara','I will bring the interview notes on Monday.']],agriculture:[['peter','The kitchen demand list is done. Please keep the weekly supply record going.'],['priya','I will confirm this week’s deliveries this afternoon.']],market:[['ruth','The core SKU count is complete. Thank you all.'],['omar','I have flagged the items close to expiry.']],administration:[['hannah','Our reporting template is agreed. Two departments will pilot it in February.'],['nina','The list of open executive assignments is ready for review.']],hr:[['miriam','The staff survey is at 62%. Please remind your teams.'],['adele','I will send a reminder to every department today.']],marketing:[['caleb','The lead channel map is done. Next: funnel definitions with Admissions.'],['ravi','The critical systems list is 75% complete.']],plant:[['marcus','Critical asset inventory is done. Next we review the work orders.'],['ben','I will log every new request this week.']],finance:[['esther','Please send your cost-center lists by February 3.'],['felix','The reconciliation review is done.']]};
    const messages=Object.entries(examples).flatMap(([channel,items])=>items.map(([author,text],i)=>({id:'m'+channel+i,channel,author,text,at:new Date(nowMs()-(2-i)*86400000).toISOString()})));
    const {mail,mailbox}=seedMail(people);
    return {version:3,currentUser:'daniel',institution,departments,people,pillars,objectives,kpis,tasks,reports,channels,messages,snapshots,mail,mailbox,nextId:100};
  }

  // Sample internal email. Each thread is a list of [from, to, hoursAgo, body]; replies share the thread.
  function seedMail(people){
    const heads=people.filter(p=>p.role==='head').map(p=>p.id);
    const execs=people.filter(p=>p.role==='executive').map(p=>p.id);
    const threads=[
      ['January review on Thursday',[
        ['daniel',[...execs,'esther'],26,'Dear team,\n\nWe will meet on Thursday at 10:00 to review January progress on the Q1 plan. Please bring each department’s January deliverables, one area that is behind, and the support you need.\n\nThank you for a strong start to the year.\n\nDr. Reyes'],
        ['jonathan',['daniel',...execs.filter(id=>id!=='jonathan'),'esther'],20,'Thank you, Dr. Reyes. Education’s instructor review will be the one open item from my departments. I will bring a completion date.\n\nJonathan'],
        ['daniel',['jonathan'],3,'Thank you. Please also bring the program growth recommendation timeline for the committee.\n\nDr. Reyes']]],
      ['One reporting template',[
        ['hannah',[...heads.filter(id=>id!=='hannah'),...execs],40,'Hello everyone,\n\nWe have agreed one reporting template for all departments. Two departments will pilot it in February, and everyone will use it from March.\n\nThe template is in the shared drive under Administration › Reporting.\n\nBlessings,\nHannah Cole\nAdministration Lead']]],
      ['Question about the outcome pilot',[
        ['maya',['grace'],5,'Hi Grace,\n\nFor the February pilot, should we take the discharge assessment on the last full day or at checkout? I would like to set up the forms this week.\n\nThanks,\nMaya']]],
      ['Farm cost record',[
        ['peter',['rebecca'],22,'Rebecca,\n\nThe labor, harvest and cost record for our representative month is about 60% done. I need Finance’s December input costs to finish it. I expect to close it by February 5.\n\nPeter']]],
      ['Instructor review date',[
        ['jonathan',['david'],30,'David,\n\nThe President will ask about the instructor review on Thursday. Can you confirm a completion date and anything you need from me?\n\nJonathan'],
        ['david',['jonathan'],27,'Jonathan,\n\nTwo instructors are away until February 2. I will finish the review by February 5.\n\nDavid']]],
      ['February outcome pilot',[
        ['grace',['maya','jonah','leila'],23,'Hi team,\n\nThe February session will pilot our new admission and discharge measures. The draft forms are in our department folder. Please read them and tell me about any problems by Friday.\n\nThank you,\nGrace']]],
      ['Curriculum mapping',[
        ['david',['amara','eli','sofia'],46,'Team,\n\nThe competency framework is approved. Eli, please start mapping the core subjects to the six competencies. Amara, please draft the interview rubric.\n\nDavid']]],
      ['Weekly supply record',[
        ['peter',['noah','priya','lucas'],10,'Morning all,\n\nPlease keep recording harvest and deliveries against the kitchen’s top 10 list every week. Lucas, please add the labor hours.\n\nPeter']]],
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

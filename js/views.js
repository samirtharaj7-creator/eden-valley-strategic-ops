/* Page views and their dialogs. Each view returns HTML for #app.
   Clicks are handled in app.js through data-action / data-go attributes;
   forms are handled here through EVViews.forms[data-form]. */
(function () {
  'use strict';

  const S = window.EVStore;
  const D = window.EVData;
  const C = window.EVCharts;
  const U = window.EVUI;
  const { esc, round, icon, avatar, pill, pillarDot, fmtDate, fmtValue } = U;

  // In-memory view state (filters, tabs). Reset when the person changes.
  const V = {
    taskChip: 'all', taskMode: 'list', showFilters: false,
    filters: { department: '', status: '', pillar: '', owner: '' },
    reportTab: null, channel: null, strategyDept: null
  };
  function resetViewState() {
    Object.assign(V, {
      taskChip: 'all', showFilters: false,
      filters: { department: '', status: '', pillar: '', owner: '' },
      reportTab: null, channel: null, strategyDept: null
    });
  }

  // ---------- Small data helpers ----------
  const me = () => S.user();
  const deptName = (id) => S.department(id)?.name || '';
  const personName = (id) => S.person(id)?.name || 'Someone';
  const thisWeek = () => D.monday();
  const today = () => D.day(0);
  const inDays = (n) => D.day(n);
  const staffOf = (dept) => S.state.people.filter((p) => p.role === 'staff' && p.department === dept);
  const headOf = (dept) => S.person(S.department(dept)?.head);
  const taskDept = (t) => S.objective(t.objective)?.department;
  const findReport = (author, type, week = thisWeek()) =>
    S.state.reports.find((r) => r.author === author && r.type === type && r.week === week);

  function delta(rows, key) {
    if (rows.length < 2) return null;
    return rows[rows.length - 1][key] - rows[rows.length - 2][key];
  }
  const deltaHtml = (d) => {
    if (d === null || Math.abs(d) < 0.05) return '<span class="delta flat">No change vs last week</span>';
    const up = d > 0;
    return `<span class="delta ${up ? 'up' : 'down'}">${up ? '▲' : '▼'} ${Math.abs(d).toFixed(1)} pts vs last week</span>`;
  };

  // Score explanation, shown on demand instead of on every page.
  const scoreHelp = () => `
    <details class="help-pop">
      <summary aria-label="What do these scores mean?">?</summary>
      <div class="help-card">
        <p><b>Implementation</b> is how much of the planned work is done: the average progress of the tasks under each objective.</p>
        <p><b>Outcome achievement</b> is whether results are happening: how far each measure has moved from its starting point toward its target.</p>
        <p>Institution scores give the five departments equal weight.</p>
      </div>
    </details>`;

  const pageHead = (title, sub = '', actions = '') => `
    <header class="page-head">
      <div><h1>${title}</h1>${sub ? `<p class="lede">${sub}</p>` : ''}</div>
      ${actions ? `<div class="page-actions">${actions}</div>` : ''}
    </header>`;

  const empty = (title, text = '') => `
    <div class="empty">
      <svg viewBox="0 0 64 64" width="56" height="56" aria-hidden="true"><circle cx="32" cy="32" r="28" fill="#E6F1F3"/><path d="m21 33 7.5 7.5L44 25" fill="none" stroke="#00647B" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>
      <b>${title}</b>${text ? `<span>${text}</span>` : ''}
    </div>`;

  // ---------- Counts used by badges and Home ----------
  function myTaskAlerts() {
    const u = me();
    const tasks = S.visibleTasks().filter((t) => t.status !== 'completed');
    const mine = u.role === 'president' ? tasks : tasks.filter((t) => t.owner === u.id);
    return mine.filter((t) => S.isOverdue(t) || t.dueDate <= inDays(7));
  }

  function reportsToReview() {
    const u = me();
    if (u.role === 'president') return S.state.reports.filter((r) => r.type === 'department' && r.status === 'submitted');
    if (u.role === 'head') return S.state.reports.filter((r) => r.type === 'staff' && r.department === u.department && r.status === 'submitted');
    return [];
  }

  function myReportPending() {
    const u = me();
    const type = S.reportType();
    if (!type) return false;
    const r = findReport(u.id, type);
    return !r || r.status === 'draft';
  }

  function reportBadge() {
    return reportsToReview().length + (myReportPending() ? 1 : 0);
  }

  function unreadIn(channelId) {
    const u = me();
    const seen = U.ui.seen[u.id]?.[channelId] || '';
    return S.state.messages.filter((m) => m.channel === channelId && m.author !== u.id && m.at > seen).length;
  }
  const chatBadge = () => S.channels().reduce((n, c) => n + unreadIn(c.id), 0);

  // ---------- Needs-your-attention items ----------
  function attention() {
    const u = me();
    const items = [];
    const add = (tone, ic, title, detail, attrs) => items.push({ tone, ic, title, detail, attrs });

    if (u.role === 'president') {
      reportsToReview().forEach((r) => add('gold', 'reports', `Review the ${deptName(r.department)} report`, `Submitted by ${personName(r.author)} for the week of ${fmtDate(r.week)}`, `data-action="open-report" data-id="${esc(r.id)}"`));
      const missing = S.state.departments.filter((d) => !['submitted', 'reviewed'].includes(findReport(d.head, 'department')?.status));
      if (missing.length) add('red', 'alert', `${missing.length} department report${missing.length > 1 ? 's' : ''} not submitted yet`, missing.map((d) => d.name).join(', '), `data-action="report-tab" data-tab="departments"`);
      S.state.departments.forEach((d) => {
        const ch = delta(S.history(d.id), 'implementation');
        if (ch !== null && ch < 0) add('red', 'trend', `${d.name} implementation fell ${Math.abs(ch).toFixed(1)} pts`, 'Compared with last week', `data-go="#dashboard-${d.id}"`);
      });
      const overdue = S.visibleTasks().filter(S.isOverdue);
      if (overdue.length) add('red', 'clock', `${overdue.length} overdue task${overdue.length > 1 ? 's' : ''} with department heads`, overdue.slice(0, 3).map((t) => t.title).join(' · '), `data-action="task-chip" data-chip="overdue"`);
    }

    if (u.role === 'head') {
      reportsToReview().forEach((r) => add('gold', 'reports', `Review ${personName(r.author)}’s weekly report`, `Week of ${fmtDate(r.week)}`, `data-action="open-report" data-id="${esc(r.id)}"`));
      const missing = staffOf(u.department).filter((p) => !['submitted', 'reviewed'].includes(findReport(p.id, 'staff')?.status));
      if (missing.length) add('red', 'alert', `${missing.length} staff report${missing.length > 1 ? 's' : ''} not in yet`, missing.map((p) => p.name).join(', '), `data-action="report-tab" data-tab="review"`);
      if (myReportPending()) add('gold', 'pen', 'Submit your department report', `Due by the end of the week of ${fmtDate(thisWeek())}`, `data-action="report-tab" data-tab="mine"`);
      const overdue = S.visibleTasks().filter(S.isOverdue);
      if (overdue.length) add('red', 'clock', `${overdue.length} overdue task${overdue.length > 1 ? 's' : ''} in ${deptName(u.department)}`, overdue.slice(0, 3).map((t) => t.title).join(' · '), `data-action="task-chip" data-chip="overdue"`);
    }

    if (u.role === 'staff') {
      const mine = S.visibleTasks().filter((t) => t.status !== 'completed');
      mine.filter(S.isOverdue).forEach((t) => add('red', 'clock', t.title, `Overdue since ${fmtDate(t.dueDate)}`, `data-action="open-task" data-id="${esc(t.id)}"`));
      mine.filter((t) => !S.isOverdue(t) && t.dueDate <= inDays(7)).forEach((t) => add('blue', 'tasks', t.title, `Due ${fmtDate(t.dueDate)} · ${t.progress}% done`, `data-action="open-task" data-id="${esc(t.id)}"`));
      if (myReportPending()) add('gold', 'pen', 'Write your weekly report', `For the week of ${fmtDate(thisWeek())}`, `data-action="report-tab" data-tab="mine"`);
      const reviewed = S.state.reports.find((r) => r.author === u.id && r.status === 'reviewed' && r.reviewComment);
      if (reviewed) add('green', 'chat', `${personName(reviewed.reviewer)} reviewed your report`, `“${reviewed.reviewComment}”`, `data-action="open-report" data-id="${esc(reviewed.id)}"`);
    }
    return items;
  }

  // ---------- Recent activity ----------
  function activity() {
    const u = me();
    const ev = [];
    const visible = S.visibleTasks();
    visible.filter((t) => t.completedAt).forEach((t) => ev.push({ at: t.completedAt, who: t.owner, text: `completed “${t.title}”`, attrs: `data-action="open-task" data-id="${esc(t.id)}"` }));
    visible.forEach((t) => t.notes.forEach((n) => ev.push({ at: n.at, who: n.author, text: `updated “${t.title}”`, attrs: `data-action="open-task" data-id="${esc(t.id)}"` })));
    S.state.reports.filter(S.canSeeReport).forEach((r) => {
      if (r.status !== 'draft') ev.push({ at: r.submittedAt || r.week + 'T09:00:00', who: r.author, text: `submitted the ${r.type === 'department' ? deptName(r.department) + ' department' : 'weekly'} report`, attrs: `data-action="open-report" data-id="${esc(r.id)}"` });
      if (r.status === 'reviewed') ev.push({ at: r.reviewedAt || r.week + 'T15:00:00', who: r.reviewer, text: `reviewed ${r.author === u.id ? 'your' : personName(r.author) + '’s'} report`, attrs: `data-action="open-report" data-id="${esc(r.id)}"` });
    });
    const channels = S.channels().map((c) => c.id);
    S.state.messages.filter((m) => channels.includes(m.channel)).forEach((m) => ev.push({ at: m.at, who: m.author, text: `posted in #${S.state.channels.find((c) => c.id === m.channel)?.name}`, attrs: `data-action="channel" data-id="${esc(m.channel)}"` }));
    const stamp = (e) => (e.at.length === 10 ? e.at + 'T12:00:00' : e.at);
    return ev.filter((e) => stamp(e) <= new Date(Date.now() + 60000).toISOString()).sort((a, b) => stamp(b).localeCompare(stamp(a))).slice(0, 6);
  }

  // =========================================================
  // HOME
  // =========================================================
  function home() {
    const u = me();
    const hr = new Date().getHours();
    const greet = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
    const items = attention();

    // At-a-glance tiles differ per role.
    let tiles = '';
    if (u.role === 'staff') {
      const mine = S.visibleTasks();
      const open = mine.filter((t) => t.status !== 'completed').length;
      const doneWeek = mine.filter((t) => t.completedAt && t.completedAt >= thisWeek()).length;
      const r = findReport(u.id, 'staff');
      tiles = tile('Open tasks', open, 'Assigned to you', '#tasks')
        + tile('Completed this week', doneWeek, doneWeek ? 'Nice work' : 'Since Monday', '#tasks')
        + tile('Weekly report', r ? r.status[0].toUpperCase() + r.status.slice(1) : 'Not started', `Week of ${fmtDate(thisWeek())}`, '#reports');
    } else {
      const m = u.role === 'president' ? S.institutionMetrics() : S.departmentMetrics(u.department);
      const hist = S.history(u.role === 'president' ? null : u.department);
      const dashHref = u.role === 'president' ? '#dashboard' : '#dashboard-' + u.department;
      tiles = tile('Implementation', round(m.implementation) + '%', deltaHtml(delta(hist, 'implementation')), dashHref, true)
        + tile('Outcome achievement', round(m.outcome) + '%', deltaHtml(delta(hist, 'outcome')), dashHref, true);
      if (u.role === 'president') {
        const inCount = S.state.departments.filter((d) => ['submitted', 'reviewed'].includes(findReport(d.head, 'department')?.status)).length;
        tiles += tile('Department reports', `${inCount}/5`, 'In this week', '#reports');
      } else {
        const staff = staffOf(u.department);
        const inCount = staff.filter((p) => ['submitted', 'reviewed'].includes(findReport(p.id, 'staff')?.status)).length;
        tiles += tile('Staff reports', `${inCount}/${staff.length}`, 'In this week', '#reports');
      }
      // Same scope as the dashboards: everything for the President, the department for a head.
      const overdue = (u.role === 'president' ? S.state.tasks : S.visibleTasks()).filter(S.isOverdue).length;
      tiles += tile('Overdue tasks', overdue, overdue ? (u.role === 'president' ? 'Across all departments' : 'Need follow-up') : 'All on schedule', u.role === 'president' ? '#dashboard' : '#tasks');
    }

    const reportAction = u.role === 'staff'
      ? `<button type="button" class="quick" data-action="report-tab" data-tab="mine">${icon('pen')}<span>Write weekly report</span></button>`
      : `<button type="button" class="quick" data-action="report-tab" data-tab="review">${icon('reports')}<span>Review reports</span></button>`;

    const acts = activity();

    return `
      <section class="home-hero">
        <div>
          <p class="date">${esc(U.fmtLongDate(new Date()))}</p>
          <h1>${greet}, ${esc(U.firstName(u))}</h1>
          <p class="lede">${u.role === 'president' ? 'Here is how Eden Valley is moving on the strategic plan this week.' : u.role === 'head' ? `Here is where ${esc(deptName(u.department))} stands this week.` : 'Here is what is on your plate this week.'}</p>
        </div>
      </section>

      <section class="tiles" aria-label="At a glance">${tiles}</section>

      <div class="home-grid">
        <section class="card attention" aria-labelledby="att-h">
          <div class="card-head"><h2 id="att-h">Needs your attention</h2>${items.length ? `<span class="count">${items.length}</span>` : ''}</div>
          ${items.length ? `<ul class="att-list">${items.map((it) => `
            <li><button type="button" class="att tone-${it.tone}" ${it.attrs}>
              <span class="att-ic">${icon(it.ic)}</span>
              <span class="att-text"><b>${esc(it.title)}</b><small>${esc(it.detail)}</small></span>
              ${icon('chevron', 'att-go')}
            </button></li>`).join('')}</ul>` : empty('You’re all caught up', 'Nothing needs your attention right now.')}
        </section>

        <aside class="home-side">
          <section class="card">
            <div class="card-head"><h2>Quick actions</h2></div>
            <div class="quick-grid">
              <button type="button" class="quick" data-action="new-task">${icon('plus')}<span>New task</span></button>
              ${reportAction}
              <button type="button" class="quick" data-go="${u.role === 'president' ? '#dashboard' : '#dashboard-' + esc(u.department)}">${icon('dashboard')}<span>Open dashboard</span></button>
              <button type="button" class="quick" data-go="#chat">${icon('chat')}<span>Team chat</span></button>
            </div>
          </section>
          <section class="card">
            <div class="card-head"><h2>Recent activity</h2></div>
            ${acts.length ? `<ul class="feed">${acts.map((a) => `
              <li><button type="button" ${a.attrs}>${avatar(S.person(a.who), 'sm')}
                <span><b>${esc(personName(a.who))}</b> ${esc(a.text)}<small>${esc(U.timeAgo(a.at))}</small></span></button></li>`).join('')}</ul>` : '<p class="muted">No activity yet.</p>'}
          </section>
        </aside>
      </div>`;
  }

  function tile(label, value, sub, href, isHtml = false) {
    return `<a class="tile" href="${href}"><span class="tile-label">${esc(label)}</span><span class="tile-value">${esc(value)}</span><span class="tile-sub">${isHtml ? sub : esc(sub)}</span></a>`;
  }

  // =========================================================
  // DASHBOARD
  // =========================================================
  function dashboard(deptId) {
    const u = me();
    if (u.role !== 'president') deptId = u.department;
    if (deptId && !S.department(deptId)) deptId = null;

    const tabs = u.role === 'president' ? `
      <nav class="pill-tabs" aria-label="Choose a dashboard">
        <a href="#dashboard" class="${!deptId ? 'on' : ''}" ${!deptId ? 'aria-current="page"' : ''}>Entire institution</a>
        ${S.state.departments.map((d) => `<a href="#dashboard-${d.id}" class="${deptId === d.id ? 'on' : ''}" ${deptId === d.id ? 'aria-current="page"' : ''}><span class="dot" style="--dot:${U.DEPT_COLOR[d.id]}"></span>${esc(d.name)}</a>`).join('')}
      </nav>` : '';

    return deptId ? tabs + departmentDashboard(deptId) : tabs + institutionDashboard();
  }

  function scoreTiles(m, hist) {
    return `
      <div class="score"><div class="score-top"><span>Implementation</span>${scoreHelp()}</div>
        <b>${round(m.implementation)}%</b>${C.meter(m.implementation, 'impl')}${deltaHtml(delta(hist, 'implementation'))}</div>
      <div class="score"><div class="score-top"><span>Outcome achievement</span></div>
        <b>${round(m.outcome)}%</b>${C.meter(m.outcome, 'out')}${deltaHtml(delta(hist, 'outcome'))}</div>`;
  }

  const legend = () => `<div class="legend"><span><i class="impl"></i>Implementation</span><span><i class="out"></i>Outcome achievement</span></div>`;

  function institutionDashboard() {
    const m = S.institutionMetrics();
    const hist = S.history(null);
    const reportsIn = S.state.departments.filter((d) => ['submitted', 'reviewed'].includes(findReport(d.head, 'department')?.status)).length;
    const overdue = S.state.tasks.filter(S.isOverdue).length;

    const pillars = S.state.pillars.map((p) => {
      const os = S.state.objectives.filter((o) => o.pillar === p.id);
      const impl = avg(os.map((o) => S.implementation(o.id)));
      const out = avg(os.map((o) => S.outcome(o.id)));
      return `<div class="pillar-stat">${C.ring(impl, p.color, p.name + ' implementation')}<div><b>${esc(p.name)}</b><span>Outcome ${round(out)}%</span><span>${os.length} objectives</span></div></div>`;
    }).join('');

    const depts = S.state.departments.map((d) => ({ d, m: S.departmentMetrics(d.id) })).sort((a, b) => b.m.implementation - a.m.implementation);
    const compare = depts.map(({ d, m: dm }) => `
      <a class="compare-row" href="#dashboard-${d.id}">
        <span class="compare-name"><span class="dot" style="--dot:${U.DEPT_COLOR[d.id]}"></span>${esc(d.name)}</span>
        <span class="compare-bars">
          <span class="cb">${C.meter(dm.implementation, 'impl')}<em>${round(dm.implementation)}%</em></span>
          <span class="cb">${C.meter(dm.outcome, 'out')}<em>${round(dm.outcome)}%</em></span>
        </span>${icon('chevron', 'compare-go')}
      </a>`).join('');

    const reports = S.state.departments.map((d) => {
      const r = findReport(d.head, 'department');
      return `<li><span class="rl-name">${avatar(headOf(d.id), 'sm')}<span><b>${esc(d.name)}</b><small>${esc(headOf(d.id)?.name)}</small></span></span>
        ${r && r.status !== 'draft' ? `<button type="button" class="link-btn" data-action="open-report" data-id="${esc(r.id)}">${pill(r.status)}</button>` : pill('missing')}</li>`;
    }).join('');

    return `
      ${pageHead('Institution dashboard', 'Strategy delivery and results across Eden Valley, 2023–2028 plan.')}
      <section class="score-row">
        ${scoreTiles(m, hist)}
        <a class="score link" href="#reports"><div class="score-top"><span>Department reports</span></div><b>${reportsIn}<small>/5</small></b><span class="muted">Submitted this week</span></a>
        <a class="score link" href="#tasks"><div class="score-top"><span>Overdue tasks</span></div><b>${overdue}</b><span class="muted">Across all departments</span></a>
      </section>
      <div class="grid-2">
        <section class="card"><div class="card-head"><h2>Implementation over time</h2>${legend()}</div>${C.trend(hist, 'Institution implementation and outcome achievement over eight weeks')}</section>
        <section class="card"><div class="card-head"><h2>Progress by pillar</h2></div><div class="pillar-list">${pillars}</div><p class="note">Rings show implementation.</p></section>
      </div>
      <div class="grid-2">
        <section class="card"><div class="card-head"><h2>Departments</h2>${legend()}</div><div class="compare">${compare}</div><p class="note">Sorted by implementation. Select a department to open its dashboard.</p></section>
        <section class="card"><div class="card-head"><h2>This week’s reports</h2><a class="text-link" href="#reports">All reports</a></div><ul class="report-list">${reports}</ul></section>
      </div>`;
  }

  function departmentDashboard(id) {
    const u = me();
    const d = S.department(id);
    const m = S.departmentMetrics(id);
    const hist = S.history(id);
    const tasks = S.state.tasks.filter((t) => taskDept(t) === id);
    const done = tasks.filter((t) => t.status === 'completed').length;
    const r = findReport(d.head, 'department');
    const canKpi = u.role === 'head' && u.department === id;

    const counts = ['not started', 'in progress', 'overdue', 'completed'].map((s) => [s, tasks.filter((t) => S.status(t) === s).length]);
    const statusGrid = counts.map(([s, n]) => `<a class="status-count" href="#tasks">${pill(s)}<b>${n}</b></a>`).join('');

    const kpis = S.state.kpis.filter((k) => k.department === id).map((k) => {
      const a = S.kpiAchievement(k);
      return `<article class="kpi">
        <div class="kpi-top"><h3>${esc(k.name)}</h3>${canKpi ? `<button type="button" class="icon-btn sm" data-action="update-kpi" data-id="${esc(k.id)}" aria-label="Update ${esc(k.name)}">${icon('pen')}</button>` : ''}</div>
        <div class="kpi-value"><b>${esc(fmtValue(k.current, k.unit))}</b>${C.spark(k.history)}</div>
        ${C.meter(a, 'out')}
        <div class="kpi-meta"><span>Target ${esc(fmtValue(k.target, k.unit))}</span><span>${round(a)}% of the way</span></div>
      </article>`;
    }).join('');

    const objectives = S.state.objectives.filter((o) => o.department === id).map((o) => objectiveRow(o)).join('');

    return `
      ${pageHead(esc(d.name), `Led by ${esc(headOf(id)?.name)} · ${staffOf(id).length} staff`, u.role === 'president' ? '' : `<button type="button" class="btn secondary" data-action="new-task">${icon('plus')}New task</button>`)}
      <section class="score-row">
        ${scoreTiles(m, hist)}
        <a class="score link" href="#tasks"><div class="score-top"><span>Tasks completed</span></div><b>${done}<small>/${tasks.length}</small></b><span class="muted">Department total</span></a>
        <div class="score"><div class="score-top"><span>Weekly report</span></div><div class="score-pill">${r && r.status !== 'draft' ? pill(r.status) : pill('missing')}</div><span class="muted">Week of ${fmtDate(thisWeek())}</span></div>
      </section>
      <div class="grid-2">
        <section class="card"><div class="card-head"><h2>Eight-week trend</h2>${legend()}</div>${C.trend(hist, d.name + ' implementation and outcome achievement over eight weeks')}</section>
        <section class="card"><div class="card-head"><h2>Tasks by status</h2><a class="text-link" href="#tasks">View tasks</a></div><div class="status-grid">${statusGrid}</div></section>
      </div>
      <section class="block"><div class="block-head"><h2>Key measures</h2><p class="muted">${canKpi ? 'Select the pencil to record a new value.' : 'Current value against target.'}</p></div><div class="kpi-grid">${kpis}</div></section>
      <section class="block"><div class="block-head"><h2>Strategic objectives</h2></div><div class="obj-list">${objectives}</div></section>`;
  }

  function avg(xs) { return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0; }

  // One objective as an expandable row (used by dashboards and the strategy map).
  function objectiveRow(o, showDept = false) {
    const p = S.pillar(o.pillar);
    const kpis = S.state.kpis.filter((k) => k.objective === o.id);
    const visible = S.visibleTasks().filter((t) => t.objective === o.id);
    const total = S.state.tasks.filter((t) => t.objective === o.id).length;
    return `<details class="obj" style="--pc:${p.color}">
      <summary>
        <span class="dot" style="--dot:${p.color}" title="${esc(p.name)}"></span>
        <span class="obj-title"><b>${esc(o.title)}</b><small>${showDept ? esc(deptName(o.department)) + ' · ' : ''}${esc(p.name)}</small></span>
        <span class="obj-nums"><span title="Implementation"><i class="impl"></i>${round(S.implementation(o.id))}%</span><span title="Outcome achievement"><i class="out"></i>${round(S.outcome(o.id))}%</span></span>
        ${icon('down', 'obj-chev')}
      </summary>
      <div class="obj-body">
        <div><h4>Measures</h4><ul>${kpis.map((k) => `<li><span>${esc(k.name)}</span><b>${esc(fmtValue(k.current, k.unit))}</b><small>target ${esc(fmtValue(k.target, k.unit))}</small></li>`).join('')}</ul></div>
        <div><h4>Tasks <small>(${total})</small></h4>${visible.length ? `<ul>${visible.map((t) => `<li><button type="button" class="link-btn" data-action="open-task" data-id="${esc(t.id)}">${esc(t.title)}</button>${pill(S.status(t))}</li>`).join('')}</ul>` : `<p class="muted">${total ? 'Tasks here are managed within the department.' : 'No tasks yet.'}</p>`}</div>
      </div>
    </details>`;
  }

  // =========================================================
  // TASKS
  // =========================================================
  function tasksPage() {
    const u = me();
    const all = S.visibleTasks();
    const chips = [
      ['all', 'All', () => true],
      ['mine', u.role === 'president' ? 'Assigned by me' : 'Mine', (t) => (u.role === 'president' ? t.assignedBy === u.id : t.owner === u.id)],
      ['overdue', 'Overdue', S.isOverdue],
      ['week', 'Due this week', (t) => t.status !== 'completed' && !S.isOverdue(t) && t.dueDate <= inDays(7)],
      ['done', 'Completed', (t) => t.status === 'completed']
    ];
    const chipFn = (chips.find((c) => c[0] === V.taskChip) || chips[0])[2];
    const f = V.filters;
    const list = all.filter(chipFn).filter((t) => {
      const o = S.objective(t.objective);
      return (!f.department || o.department === f.department) && (!f.status || S.status(t) === f.status)
        && (!f.pillar || o.pillar === f.pillar) && (!f.owner || t.owner === f.owner);
    }).sort((a, b) => a.dueDate.localeCompare(b.dueDate));

    const activeFilters = Object.values(f).filter(Boolean).length;
    const sel = (key, label, options) => `<label class="field"><span>${label}</span><select data-filter="${key}"><option value="">Any</option>${options.map(([v, n]) => `<option value="${esc(v)}" ${f[key] === v ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`;
    const owners = [...new Set(all.map((t) => t.owner))].map((id) => [id, personName(id)]);

    const sub = u.role === 'president' ? 'Work you have delegated to department heads.' : u.role === 'head' ? `All work in ${esc(deptName(u.department))}.` : 'Your assignments.';

    let body;
    if (!list.length) body = `<div class="card">${empty('No tasks match', 'Try another filter, or create a new task.')}</div>`;
    else if (V.taskMode === 'board') body = board(list);
    else body = `<div class="card flush"><div class="task-head" aria-hidden="true"><span>Task</span><span>Owner</span><span>Due</span><span>Status</span><span>Progress</span></div><ul class="task-list">${list.map(taskRow).join('')}</ul></div>`;

    return `
      ${pageHead('Tasks', sub, `<button type="button" class="btn primary" data-action="new-task">${icon('plus')}New task</button>`)}
      <div class="toolbar">
        <div class="chips" role="group" aria-label="Quick filters">${chips.map(([id, label, fn]) => `<button type="button" class="chip ${V.taskChip === id ? 'on' : ''}" aria-pressed="${V.taskChip === id}" data-action="task-chip" data-chip="${id}">${label}<span>${all.filter(fn).length}</span></button>`).join('')}</div>
        <div class="toolbar-right">
          <button type="button" class="btn ghost sm" data-action="toggle-filters" aria-expanded="${V.showFilters}">${icon('filter')}Filters${activeFilters ? ` (${activeFilters})` : ''}</button>
          <div class="seg" role="group" aria-label="Layout">
            <button type="button" class="${V.taskMode === 'list' ? 'on' : ''}" aria-pressed="${V.taskMode === 'list'}" data-action="task-mode" data-mode="list">${icon('list')}<span>List</span></button>
            <button type="button" class="${V.taskMode === 'board' ? 'on' : ''}" aria-pressed="${V.taskMode === 'board'}" data-action="task-mode" data-mode="board">${icon('board')}<span>Board</span></button>
          </div>
        </div>
      </div>
      ${V.showFilters ? `<div class="filters card">
        ${u.role === 'president' ? sel('department', 'Department', S.state.departments.map((d) => [d.id, d.name])) : ''}
        ${sel('status', 'Status', [['not started', 'Not started'], ['in progress', 'In progress'], ['overdue', 'Overdue'], ['completed', 'Completed']])}
        ${sel('pillar', 'Pillar', S.state.pillars.map((p) => [p.id, p.name]))}
        ${u.role !== 'staff' ? sel('owner', 'Owner', owners) : ''}
        ${activeFilters ? `<button type="button" class="btn ghost sm" data-action="clear-filters">Clear filters</button>` : ''}
      </div>` : ''}
      ${body}`;
  }

  function taskRow(t) {
    const o = S.objective(t.objective);
    const st = S.status(t);
    const owner = S.person(t.owner);
    return `<li><button type="button" class="task-row" data-action="open-task" data-id="${esc(t.id)}">
      <span class="tr-main">${pillarDot(o.pillar)}<span><b>${esc(t.title)}</b><small>${esc(deptName(o.department))} · ${esc(o.title)}</small></span></span>
      <span class="tr-owner">${avatar(owner, 'sm')}<span>${esc(owner?.name)}</span></span>
      <span class="tr-due ${st === 'overdue' ? 'late' : ''}">${icon('clock')}${esc(fmtDate(t.dueDate))}</span>
      <span class="tr-status">${pill(st)}</span>
      <span class="tr-prog">${C.meter(t.progress, st === 'completed' ? 'done' : 'impl')}<em>${t.progress}%</em></span>
    </button></li>`;
  }

  function board(list) {
    const cols = [['not started', 'Not started'], ['in progress', 'In progress'], ['overdue', 'Overdue'], ['completed', 'Completed']];
    return `<div class="board">${cols.map(([s, label]) => {
      const items = list.filter((t) => S.status(t) === s);
      return `<section class="col"><h2>${pill(s)}<span class="count">${items.length}</span></h2>
        ${items.map((t) => {
          const o = S.objective(t.objective);
          return `<button type="button" class="bcard" data-action="open-task" data-id="${esc(t.id)}" style="--pc:${S.pillar(o.pillar).color}">
            <b>${esc(t.title)}</b><small>${pillarDot(o.pillar)}${esc(deptName(o.department))}</small>
            ${C.meter(t.progress, s === 'completed' ? 'done' : 'impl')}
            <span class="bcard-foot">${avatar(S.person(t.owner), 'sm')}<span>${t.progress}%</span><span class="${s === 'overdue' ? 'late' : ''}">${icon('clock')}${esc(fmtDate(t.dueDate))}</span></span>
          </button>`;
        }).join('') || '<p class="col-empty">Nothing here</p>'}
      </section>`;
    }).join('')}</div>`;
  }

  // Task detail opens as a side panel (full screen on phones).
  function openTask(id) {
    const t = S.byId('tasks', id);
    if (!t || !S.canSeeTask(t)) { U.toast('This task is not available for this person.', 'error'); return; }
    const o = S.objective(t.objective);
    const st = S.status(t);
    const canEdit = S.canEditTask(t);
    const notes = t.notes.slice().reverse();
    U.openDialog({
      kind: 'panel',
      title: esc(t.title),
      body: `
        <div class="panel-meta">${pillarDot(o.pillar)}<span>${esc(deptName(o.department))} · ${esc(S.pillar(o.pillar).name)}</span></div>
        <p class="panel-obj">Objective: ${esc(o.title)}</p>
        ${t.description ? `<p>${esc(t.description)}</p>` : ''}
        <dl class="facts">
          <div><dt>Owner</dt><dd>${avatar(S.person(t.owner), 'sm')}${esc(personName(t.owner))}</dd></div>
          <div><dt>Assigned by</dt><dd>${esc(personName(t.assignedBy))}</dd></div>
          <div><dt>Dates</dt><dd>${esc(fmtDate(t.startDate))} – ${esc(fmtDate(t.dueDate))}</dd></div>
          <div><dt>Status</dt><dd>${pill(st)}</dd></div>
        </dl>
        ${canEdit ? `<form data-form="task" data-id="${esc(t.id)}" class="stack-form">
          <label class="field"><span>Progress <output id="prog-out">${t.progress}%</output></span>
            <input type="range" name="progress" min="0" max="100" step="5" value="${t.progress}" oninput="document.getElementById('prog-out').textContent=this.value+'%'"></label>
          <label class="field"><span>Status</span><select name="status">
            ${['not started', 'in progress', 'completed'].map((s) => `<option value="${s}" ${t.status === s ? 'selected' : ''}>${s[0].toUpperCase() + s.slice(1)}</option>`).join('')}</select></label>
          <label class="field"><span>Update note <small>(optional)</small></span><textarea name="note" rows="3" placeholder="What changed?"></textarea></label>
          <div class="form-actions">
            ${t.status !== 'completed' ? `<button type="submit" name="act" value="complete" class="btn success">${icon('check')}Mark complete</button>` : ''}
            <button type="submit" name="act" value="save" class="btn primary">Save update</button>
          </div>
        </form>` : ''}
        <h3 class="sub-h">Updates</h3>
        ${notes.length ? `<ul class="notes">${notes.map((n) => `<li>${avatar(S.person(n.author), 'sm')}<div><b>${esc(personName(n.author))}</b> <small>${esc(U.timeAgo(n.at))}</small><p>${esc(n.text)}</p></div></li>`).join('')}</ul>` : '<p class="muted">No updates yet.</p>'}`
    });
  }

  // New task dialog. prefill: { objective, owner, title, description }
  function openNewTask(prefill = {}) {
    const objs = S.allowedObjectives();
    if (!objs.length) return;
    const first = prefill.objective && objs.some((o) => o.id === prefill.objective) ? prefill.objective : objs[0].id;
    const groups = S.state.departments.map((d) => {
      const os = objs.filter((o) => o.department === d.id);
      return os.length ? `<optgroup label="${esc(d.name)}">${os.map((o) => `<option value="${esc(o.id)}" ${o.id === first ? 'selected' : ''}>${esc(o.title)} (${esc(S.pillar(o.pillar).name)})</option>`).join('')}</optgroup>` : '';
    }).join('');
    const ownerOptions = (objId, selected) => S.assignees(objId).map((p) => `<option value="${esc(p.id)}" ${p.id === selected ? 'selected' : ''}>${esc(p.name)} · ${esc(p.title)}</option>`).join('');
    const who = me().role === 'president' ? 'Assign to a department head.' : me().role === 'head' ? 'Assign to someone on your team, or yourself.' : 'Tasks you create are assigned to you.';

    U.openDialog({
      title: 'New task',
      body: `<form data-form="new-task" class="stack-form">
        <label class="field"><span>Title</span><input name="title" required maxlength="120" value="${esc(prefill.title || '')}" autofocus></label>
        <label class="field"><span>Description</span><textarea name="description" rows="3">${esc(prefill.description || '')}</textarea></label>
        <label class="field"><span>Objective</span><select name="objective" id="nt-obj">${groups}</select></label>
        <label class="field"><span>Assign to</span><select name="owner" id="nt-owner">${ownerOptions(first, prefill.owner)}</select><small class="hint">${who}</small></label>
        <div class="field-row">
          <label class="field"><span>Start</span><input type="date" name="startDate" value="${today()}" required></label>
          <label class="field"><span>Due</span><input type="date" name="dueDate" value="${inDays(7)}" required></label>
        </div>
        <div class="form-actions"><button type="button" class="btn ghost" data-close>Cancel</button><button type="submit" class="btn primary">Create task</button></div>
      </form>`,
      onMount(dlg) {
        dlg.querySelector('#nt-obj').addEventListener('change', (e) => {
          dlg.querySelector('#nt-owner').innerHTML = ownerOptions(e.target.value);
        });
      }
    });
  }

  function openKpi(id) {
    const k = S.byId('kpis', id);
    if (!k) return;
    U.openDialog({
      title: 'Update measure',
      body: `<form data-form="kpi" data-id="${esc(k.id)}" class="stack-form">
        <p><b>${esc(k.name)}</b><br><span class="muted">Starting point ${esc(fmtValue(k.baseline, k.unit))} · target ${esc(fmtValue(k.target, k.unit))}</span></p>
        <label class="field"><span>Current value${k.unit === '$' || k.unit === '%' ? ` (${esc(k.unit)})` : ` (${esc(k.unit)})`}</span><input type="number" step="any" name="value" value="${esc(k.current)}" required autofocus></label>
        <div class="form-actions"><button type="button" class="btn ghost" data-close>Cancel</button><button type="submit" class="btn primary">Save value</button></div>
      </form>`
    });
  }

  // =========================================================
  // WEEKLY REPORTS
  // =========================================================
  function reportsPage() {
    const u = me();
    const tabs = u.role === 'staff'
      ? [['mine', 'This week'], ['history', 'History']]
      : u.role === 'head'
        ? [['review', 'To review', reportsToReview().length], ['mine', 'My department report'], ['history', 'History']]
        : [['review', 'To review', reportsToReview().length], ['departments', 'All departments'], ['history', 'History']];
    if (!tabs.some((t) => t[0] === V.reportTab)) V.reportTab = tabs[0][0];

    let body = '';
    if (V.reportTab === 'mine') body = myReport();
    if (V.reportTab === 'review') body = reviewQueue();
    if (V.reportTab === 'departments') body = departmentsStatus();
    if (V.reportTab === 'history') body = reportHistory();

    return `
      ${pageHead('Weekly reports', `Week of ${fmtDate(thisWeek())}. ${u.role === 'staff' ? 'Your report goes to your department head.' : u.role === 'head' ? 'Review your team’s reports, then send your department report to the President.' : 'Department heads report to you each week.'}`)}
      <nav class="tabs" role="tablist" aria-label="Report views">${tabs.map(([id, label, n]) => `<button type="button" role="tab" aria-selected="${V.reportTab === id}" class="${V.reportTab === id ? 'on' : ''}" data-action="report-tab" data-tab="${id}">${esc(label)}${n ? `<span class="badge">${n}</span>` : ''}</button>`).join('')}</nav>
      ${body}`;
  }

  const timeline = (status) => {
    const steps = ['draft', 'submitted', 'reviewed'];
    const at = status ? steps.indexOf(status) : -1;
    return `<ol class="timeline" aria-label="Report progress">${steps.map((s, i) => `<li class="${i <= at ? 'done' : ''} ${i === at ? 'now' : ''}"><span></span>${s[0].toUpperCase() + s.slice(1)}</li>`).join('')}</ol>`;
  };

  function departmentSummary(dept) {
    const week = thisWeek();
    const done = S.state.tasks.filter((t) => taskDept(t) === dept && t.completedAt && t.completedAt >= week);
    const m = S.departmentMetrics(dept);
    const changes = S.state.kpis.filter((k) => k.department === dept && k.history.length > 1 && k.history[k.history.length - 2] !== k.current)
      .map((k) => `${k.name}: ${fmtValue(k.history[k.history.length - 2], k.unit)} → ${fmtValue(k.current, k.unit)}`);
    return `Tasks completed this week: ${done.length}${done.length ? ' (' + done.map((t) => t.title).join('; ') + ')' : ''}.\nImplementation: ${round(m.implementation)}%. Outcome achievement: ${round(m.outcome)}%.${changes.length ? '\nMeasure changes: ' + changes.join('; ') + '.' : ''}`;
  }

  function myReport() {
    const u = me();
    const type = S.reportType();
    const r = findReport(u.id, type);
    const locked = r && r.status === 'reviewed';
    const prefill = !r && type === 'department' ? { accomplishments: departmentSummary(u.department) } : {};
    const val = (k) => esc(r ? r[k] : prefill[k] || '');
    const field = (name, label, hint, req) => `<label class="field"><span>${label}${req ? '' : ' <small>(optional)</small>'}</span><textarea name="${name}" rows="${name === 'accomplishments' ? 5 : 3}" ${locked ? 'readonly' : ''} placeholder="${esc(hint)}">${val(name)}</textarea></label>`;

    return `<div class="grid-report">
      <section class="card">
        <div class="card-head"><h2>${type === 'department' ? esc(deptName(u.department)) + ' report' : 'My weekly report'}</h2>${pill(r ? r.status : 'missing')}</div>
        ${timeline(r?.status)}
        ${type === 'department' && !r ? '<p class="note">We filled in this week’s numbers from tasks and measures. Edit anything before you submit.</p>' : ''}
        ${r?.status === 'submitted' ? `<p class="note">Submitted. You can still edit and resubmit until ${type === 'department' ? 'the President' : 'your department head'} reviews it.</p>` : ''}
        <form data-form="report" class="stack-form">
          ${field('accomplishments', 'Accomplishments', 'What did you get done this week?', true)}
          ${field('challenges', 'Challenges', 'Anything slowing you down?', false)}
          ${field('nextPlan', 'Next week’s plan', 'What will you focus on next week?', true)}
          ${field('helpNeeded', 'Help needed', 'Who or what would help?', false)}
          ${locked ? '' : `<div class="form-actions"><button type="submit" name="act" value="draft" class="btn ghost">Save draft</button><button type="submit" name="act" value="submit" class="btn primary">${icon('send')}${r?.status === 'submitted' ? 'Resubmit' : 'Submit report'}</button></div>`}
        </form>
      </section>
      <aside class="card">
        <div class="card-head"><h2>Feedback</h2></div>
        ${r?.reviewComment ? `<div class="feedback">${avatar(S.person(r.reviewer), 'sm')}<div><b>${esc(personName(r.reviewer))}</b><p>${esc(r.reviewComment)}</p></div></div>` : '<p class="muted">Review comments will appear here.</p>'}
      </aside>
    </div>`;
  }

  function reviewQueue() {
    const u = me();
    const queue = reportsToReview();
    let missing = '';
    if (u.role === 'head') {
      const staff = staffOf(u.department);
      missing = `<section class="card"><div class="card-head"><h2>Team this week</h2></div><ul class="people-status">${staff.map((p) => {
        const r = findReport(p.id, 'staff');
        const st = r && r.status !== 'draft' ? r.status : 'missing';
        return `<li>${avatar(p, 'sm')}<span class="ps-name"><b>${esc(p.name)}</b><small>${esc(p.title)}</small></span>${pill(st)}
          ${st === 'missing' ? `<button type="button" class="btn ghost sm" data-action="remind" data-person="${esc(p.id)}">${icon('bell')}Remind</button>` : `<button type="button" class="btn ghost sm" data-action="open-report" data-id="${esc(r.id)}">Open</button>`}</li>`;
      }).join('')}</ul></section>`;
    }
    const list = queue.length
      ? `<ul class="queue">${queue.map((r) => `<li><button type="button" class="queue-item" data-action="open-report" data-id="${esc(r.id)}">
          ${avatar(S.person(r.author))}<span><b>${esc(r.type === 'department' ? deptName(r.department) : personName(r.author))}</b><small>${esc(r.type === 'department' ? personName(r.author) : S.person(r.author)?.title)} · week of ${esc(fmtDate(r.week))}</small><em>${esc(r.accomplishments.slice(0, 120))}${r.accomplishments.length > 120 ? '…' : ''}</em></span>
          <span class="btn primary sm">Review</span></button></li>`).join('')}</ul>`
      : empty('No reports waiting', 'New submissions will show up here.');
    return `<div class="grid-report"><section class="card"><div class="card-head"><h2>Waiting for your review</h2></div>${list}</section>${missing || departmentsMini()}</div>`;
  }

  function departmentsMini() {
    return `<section class="card"><div class="card-head"><h2>Departments this week</h2></div><ul class="people-status">${S.state.departments.map((d) => {
      const r = findReport(d.head, 'department');
      const st = r && r.status !== 'draft' ? r.status : 'missing';
      return `<li>${avatar(headOf(d.id), 'sm')}<span class="ps-name"><b>${esc(d.name)}</b><small>${esc(headOf(d.id)?.name)}</small></span>${pill(st)}</li>`;
    }).join('')}</ul></section>`;
  }

  function departmentsStatus() {
    return `<section class="card"><div class="card-head"><h2>Department reports · week of ${fmtDate(thisWeek())}</h2></div>
      <ul class="people-status wide">${S.state.departments.map((d) => {
        const r = findReport(d.head, 'department');
        const st = r && r.status !== 'draft' ? r.status : 'missing';
        return `<li>${avatar(headOf(d.id), 'sm')}<span class="ps-name"><b>${esc(d.name)}</b><small>${esc(headOf(d.id)?.name)}</small></span>${pill(st)}
          ${st === 'missing' ? `<button type="button" class="btn ghost sm" data-action="remind" data-person="${esc(d.head)}">${icon('bell')}Remind</button>` : `<button type="button" class="btn ghost sm" data-action="open-report" data-id="${esc(r.id)}">Open</button>`}</li>`;
      }).join('')}</ul></section>`;
  }

  function reportHistory() {
    const list = S.state.reports.filter((r) => S.canSeeReport(r) && r.status !== 'draft').sort((a, b) => b.week.localeCompare(a.week));
    if (!list.length) return `<section class="card">${empty('No reports yet')}</section>`;
    return `<section class="card flush"><ul class="history">${list.map((r) => `<li><button type="button" class="history-row" data-action="open-report" data-id="${esc(r.id)}">
      ${avatar(S.person(r.author), 'sm')}<span><b>${esc(r.type === 'department' ? deptName(r.department) + ' department report' : personName(r.author))}</b><small>Week of ${esc(fmtDate(r.week))}</small></span>${pill(r.status)}</button></li>`).join('')}</ul></section>`;
  }

  function openReport(id) {
    const r = S.byId('reports', id);
    if (!r || !S.canSeeReport(r)) { U.toast('This report is not available for this person.', 'error'); return; }
    const sec = (label, text) => text ? `<section class="r-sec"><h3>${label}</h3><p>${esc(text)}</p></section>` : '';
    const title = r.type === 'department' ? `${deptName(r.department)} report` : `${personName(r.author)}’s report`;
    U.openDialog({
      title: esc(title),
      wide: true,
      body: `
        <div class="r-meta">${avatar(S.person(r.author), 'sm')}<span>${esc(personName(r.author))} · week of ${esc(fmtDate(r.week))}</span>${pill(r.status)}</div>
        ${timeline(r.status)}
        ${sec('Accomplishments', r.accomplishments)}${sec('Challenges', r.challenges)}${sec('Next week’s plan', r.nextPlan)}${sec('Help needed', r.helpNeeded)}
        ${r.status === 'reviewed' ? `<div class="feedback">${avatar(S.person(r.reviewer), 'sm')}<div><b>${esc(personName(r.reviewer))}</b><p>${esc(r.reviewComment)}</p></div></div>` : ''}
        ${S.canReviewReport(r) ? `<form data-form="review" data-id="${esc(r.id)}" class="stack-form"><label class="field"><span>Your review comment</span><textarea name="comment" rows="3" required placeholder="Thank them, ask a question, or give direction."></textarea></label>
          <div class="form-actions"><button type="button" class="btn ghost" data-close>Close</button><button type="submit" class="btn primary">${icon('check')}Mark reviewed</button></div></form>` : ''}`
    });
  }

  // =========================================================
  // STRATEGY
  // =========================================================
  function strategyPage() {
    const u = me();
    if (V.strategyDept === null) V.strategyDept = u.role === 'president' ? '' : u.department;
    const dep = V.strategyDept;
    const objs = S.state.objectives.filter((o) => !dep || o.department === dep);
    const cols = S.state.pillars.map((p) => {
      const os = objs.filter((o) => o.pillar === p.id);
      return `<section class="pillar-col" style="--pc:${p.color}">
        <header><h2><span class="dot" style="--dot:${p.color}"></span>${esc(p.name)}</h2><div class="pc-nums"><span><i class="impl"></i>${round(avg(os.map((o) => S.implementation(o.id))))}% implementation</span><span><i class="out"></i>${round(avg(os.map((o) => S.outcome(o.id))))}% outcome</span></div></header>
        ${os.map((o) => objectiveRow(o, !dep)).join('') || '<p class="muted">No objectives.</p>'}
      </section>`;
    }).join('');
    return `
      ${pageHead('Strategy map', 'How every department’s objectives connect to the three pillars of the 2023–2028 plan.')}
      <nav class="pill-tabs" aria-label="Filter by department">
        <button type="button" class="${!dep ? 'on' : ''}" data-action="strategy-dept" data-dept="">All departments</button>
        ${S.state.departments.map((d) => `<button type="button" class="${dep === d.id ? 'on' : ''}" data-action="strategy-dept" data-dept="${d.id}"><span class="dot" style="--dot:${U.DEPT_COLOR[d.id]}"></span>${esc(d.name)}</button>`).join('')}
      </nav>
      <div class="pillar-cols">${cols}</div>`;
  }

  // =========================================================
  // TEAM CHAT
  // =========================================================
  function chatPage() {
    const u = me();
    const chans = S.channels();
    if (!chans.some((c) => c.id === V.channel)) V.channel = chans[0]?.id;
    const ch = chans.find((c) => c.id === V.channel);
    const msgs = S.state.messages.filter((m) => m.channel === V.channel).sort((a, b) => a.at.localeCompare(b.at));
    let lastDay = '';
    const thread = msgs.map((m) => {
      const day = U.toDate(m.at).toDateString();
      const sep = day !== lastDay ? `<li class="day-sep"><span>${esc(U.toDate(m.at).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' }))}</span></li>` : '';
      lastDay = day;
      const mine = m.author === u.id;
      const p = S.person(m.author);
      return `${sep}<li class="msg ${mine ? 'mine' : ''}">${mine ? '' : avatar(p, 'sm')}<div class="bubble">${mine ? '' : `<b>${esc(p?.name)} <small>${esc(U.roleLabel(p))}</small></b>`}<p>${esc(m.text)}</p><time>${esc(U.toDate(m.at).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }))}</time></div></li>`;
    }).join('');

    return `
      ${pageHead('Team chat', 'Leadership and department conversations, kept separate.')}
      <div class="chat">
        <nav class="channels" aria-label="Channels">${chans.map((c) => {
          const n = c.id === V.channel ? 0 : unreadIn(c.id);
          return `<button type="button" class="${c.id === V.channel ? 'on' : ''}" data-action="channel" data-id="${c.id}" aria-current="${c.id === V.channel}"><span>#</span>${esc(c.name)}${n ? `<span class="badge">${n}</span>` : ''}</button>`;
        }).join('')}</nav>
        <section class="thread card flush">
          <header class="thread-head"><h2># ${esc(ch?.name)}</h2><span class="muted">${ch?.id === 'leadership' ? 'President and department heads' : 'Department team'}</span></header>
          <ul class="messages" id="messages">${thread || '<li class="muted">No messages yet.</li>'}</ul>
          <form data-form="chat" class="composer"><label class="sr-only" for="chat-input">Message</label><textarea id="chat-input" name="text" rows="1" placeholder="Message #${esc(ch?.name)}"></textarea><button type="submit" class="btn primary" aria-label="Send">${icon('send')}</button></form>
        </section>
      </div>`;
  }

  // =========================================================
  // TEAM
  // =========================================================
  function teamPage() {
    const u = me();
    const pres = S.state.people.find((p) => p.role === 'president');
    const depts = S.state.departments.map((d) => {
      const head = headOf(d.id);
      const staff = staffOf(d.id);
      const m = S.departmentMetrics(d.id);
      const showCounts = u.role === 'head' && u.department === d.id;
      const open = u.role === 'president' ? false : u.department === d.id;
      return `<details class="dept-card" ${open ? 'open' : ''} style="--pc:${U.DEPT_COLOR[d.id]}">
        <summary>
          <span class="dc-name"><span class="dot" style="--dot:${U.DEPT_COLOR[d.id]}"></span>${esc(d.name)}</span>
          <span class="dc-head">${avatar(head)}<span><b>${esc(head?.name)}</b><small>${esc(head?.title)}</small></span></span>
          <span class="dc-foot"><span>${staff.length} staff</span><span>${round(m.implementation)}% implementation</span>${icon('down', 'obj-chev')}</span>
        </summary>
        <ul class="staff">${staff.map((p) => {
          const tasks = S.state.tasks.filter((t) => t.owner === p.id);
          const counts = showCounts ? `<span class="sc">${tasks.filter((t) => t.status !== 'completed').length} open${tasks.filter(S.isOverdue).length ? ` · <b class="late">${tasks.filter(S.isOverdue).length} overdue</b>` : ''}</span>` : '';
          return `<li>${avatar(p, 'sm')}<span><b>${esc(p.name)}</b><small>${esc(p.title)}</small></span>${counts}</li>`;
        }).join('')}</ul>
      </details>`;
    }).join('');
    return `
      ${pageHead('Team', 'Who leads each part of Eden Valley.')}
      <div class="org">
        <div class="org-top"><div class="org-pres">${avatar(pres, 'lg')}<b>${esc(pres.name)}</b><small>President</small></div></div>
        <div class="org-line" aria-hidden="true"></div>
        <div class="dept-grid">${depts}</div>
      </div>`;
  }

  // =========================================================
  // FORMS
  // =========================================================
  const forms = {
    'new-task'(form) {
      const f = new FormData(form);
      const t = S.addTask({
        title: f.get('title') || '', description: f.get('description') || '', objective: f.get('objective'),
        owner: f.get('owner'), startDate: f.get('startDate'), dueDate: f.get('dueDate')
      });
      U.closeDialog();
      U.toast(`Task created for ${personName(t.owner)}.`);
    },
    task(form, submitter) {
      const f = new FormData(form);
      const complete = submitter?.value === 'complete';
      const before = S.departmentMetrics(taskDept(S.byId('tasks', form.dataset.id))).implementation;
      S.updateTask(form.dataset.id, complete ? 100 : f.get('progress'), complete ? 'completed' : f.get('status'), f.get('note') || '');
      const dept = taskDept(S.byId('tasks', form.dataset.id));
      const after = S.departmentMetrics(dept).implementation;
      U.closeDialog();
      U.toast(complete ? `Task completed. ${deptName(dept)} implementation ${round(before)}% → ${round(after)}%.` : 'Task updated.');
    },
    kpi(form) {
      S.updateKpi(form.dataset.id, new FormData(form).get('value'));
      U.closeDialog();
      U.toast('Measure updated. Outcome achievement recalculated.');
    },
    report(form, submitter) {
      const f = new FormData(form);
      const submit = submitter?.value === 'submit';
      S.upsertReport({ accomplishments: f.get('accomplishments') || '', challenges: f.get('challenges') || '', nextPlan: f.get('nextPlan') || '', helpNeeded: f.get('helpNeeded') || '' }, submit);
      U.toast(submit ? 'Report submitted.' : 'Draft saved.');
    },
    review(form) {
      S.reviewReport(form.dataset.id, new FormData(form).get('comment') || '');
      U.closeDialog();
      U.toast('Review sent.');
    },
    chat(form) {
      const text = new FormData(form).get('text') || '';
      if (!text.trim()) return;
      S.postMessage(V.channel, text);
    }
  };

  // Friendly reminder posted into the right channel (demo only).
  function remind(personId) {
    const p = S.person(personId);
    const u = me();
    const channel = p.role === 'head' ? 'leadership' : p.department;
    S.postMessage(channel, `Hi ${U.firstName(p)}, a friendly reminder to submit your ${p.role === 'head' ? 'department' : 'weekly'} report for the week of ${fmtDate(thisWeek())}. Thank you!`);
    U.toast(`Reminder posted in #${S.state.channels.find((c) => c.id === channel).name}.`);
    return u;
  }

  window.EVViews = {
    V, resetViewState,
    home, dashboard, tasks: tasksPage, reports: reportsPage, strategy: strategyPage, chat: chatPage, team: teamPage,
    openTask, openNewTask, openReport, openKpi, remind, forms,
    myTaskAlerts, reportBadge, chatBadge, unreadIn
  };
})();

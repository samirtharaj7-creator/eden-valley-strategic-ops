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
    reportTab: null, channel: null, strategyDept: null, mailFolder: 'inbox', acctDept: '', fwQuarter: 3, reportQuarter: null
  };
  function resetViewState() {
    Object.assign(V, {
      taskChip: 'all', showFilters: false,
      filters: { department: '', status: '', pillar: '', owner: '' },
      reportTab: null, channel: null, strategyDept: null, mailFolder: 'inbox', acctDept: ''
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
  // Executives (General VP / COO, VP for Development & Advancement, Assistant to President) oversee several departments.
  const isLeader = () => ['president', 'executive'].includes(me().role);
  const myDepts = () => (me().role === 'president' ? S.state.departments.map((d) => d.id) : me().role === 'executive' ? S.oversees() : [me().department]);
  const deptList = (ids) => ids.map(deptName).join(', ').replace(/, ([^,]*)$/, ' and $1');
  const groupMetrics = (ids) => ({ implementation: avg(ids.map((id) => S.departmentMetrics(id).implementation)), outcome: avg(ids.map((id) => S.departmentMetrics(id).outcome)) });
  const groupHistory = (ids) => {
    const hs = ids.map((id) => S.history(id));
    return (hs[0] || []).map((row, i) => ({ week: row.week, implementation: avg(hs.map((h) => h[i]?.implementation || 0)), outcome: avg(hs.map((h) => h[i]?.outcome || 0)) }));
  };
  const reportIn = (author, type) => ['submitted', 'reviewed'].includes(findReport(author, type)?.status);
  // Measures whose target is still "establish baseline" show their value but no score.
  const kpiTarget = (k) => k.targetText || fmtValue(k.target, k.unit);
  const pctOrDash = (n) => (n === null || n === undefined ? '—' : round(n) + '%');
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
      <svg viewBox="0 0 64 64" width="56" height="56" aria-hidden="true"><circle cx="32" cy="32" r="28" fill="#E6F2E1"/><path d="m21 33 7.5 7.5L44 25" fill="none" stroke="#1E7A3E" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>
      <b>${title}</b>${text ? `<span>${text}</span>` : ''}
    </div>`;

  // ---------- Counts used by badges and Home ----------
  function myTaskAlerts() {
    const u = me();
    const tasks = S.visibleTasks().filter((t) => t.status !== 'completed');
    const mine = isLeader() ? tasks : tasks.filter((t) => t.owner === u.id);
    return mine.filter((t) => S.isOverdue(t) || t.dueDate <= inDays(7));
  }

  function reportsToReview() {
    const u = me();
    // President: executives' consolidated reports, plus Finance (the Treasurer / CFO reports directly).
    return S.state.reports.filter((r) => S.canReviewReport(r));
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
      reportsToReview().forEach((r) => add('gold', 'reports', r.type === 'executive' ? `Review ${personName(r.author)}’s consolidated report` : `Review the ${deptName(r.department)} report`, r.type === 'executive' ? `${S.person(r.author)?.title} · ${deptList(S.person(r.author)?.oversees || [])}` : `Submitted by ${personName(r.author)} for the week of ${fmtDate(r.week)}`, `data-action="open-report" data-id="${esc(r.id)}"`));
      const execMissing = S.state.people.filter((p) => p.role === 'executive' && !reportIn(p.id, 'executive'));
      if (execMissing.length) add('red', 'alert', `${execMissing.length} consolidated report${execMissing.length > 1 ? 's' : ''} not in yet`, execMissing.map((p) => `${p.name} (${p.title})`).join(', '), `data-action="report-tab" data-tab="departments"`);
      const missing = S.state.departments.filter((d) => !reportIn(d.head, 'department'));
      if (missing.length) add('gold', 'alert', `${missing.length} department report${missing.length > 1 ? 's' : ''} not submitted yet`, missing.map((d) => d.name).join(', '), `data-action="report-tab" data-tab="departments"`);
      const noNumbers = S.numbersMissing();
      if (noNumbers.length) add('gold', 'bars', `${noNumbers.length} department${noNumbers.length > 1 ? 's have' : ' has'} not entered ${S.monthName(S.monthKey())} numbers`, noNumbers.map((d) => d.name).join(', '), `data-action="scroll-followup"`);
      S.slipping().forEach((x) => add('red', 'alert', `${x.department.name} needs attention`, x.reasons.join(' · '), `data-action="fw-dept" data-id="${esc(x.department.id)}"`));
      const overdue = S.visibleTasks().filter(S.isOverdue);
      if (overdue.length) add('red', 'clock', `${overdue.length} overdue task${overdue.length > 1 ? 's' : ''} with department heads`, overdue.slice(0, 3).map((t) => t.title).join(' · '), `data-action="task-chip" data-chip="overdue"`);
    }

    if (u.role === 'executive') {
      const mine = S.oversees();
      reportsToReview().forEach((r) => add('gold', 'reports', `Review the ${deptName(r.department)} report`, `Submitted by ${personName(r.author)} for the week of ${fmtDate(r.week)}`, `data-action="open-report" data-id="${esc(r.id)}"`));
      const missing = mine.map(S.department).filter((d) => !reportIn(d.head, 'department'));
      if (missing.length) add('red', 'alert', `${missing.length} department report${missing.length > 1 ? 's' : ''} not in yet`, missing.map((d) => d.name).join(', '), `data-action="report-tab" data-tab="departments"`);
      const noNumbers = S.numbersMissing().filter((d) => mine.includes(d.id));
      if (noNumbers.length) add('gold', 'bars', `${noNumbers.length} department${noNumbers.length > 1 ? 's have' : ' has'} not entered ${S.monthName(S.monthKey())} numbers`, noNumbers.map((d) => d.name).join(', '), `data-action="scroll-followup"`);
      S.slipping().filter((x) => mine.includes(x.department.id)).forEach((x) => add('red', 'alert', `${x.department.name} needs attention`, x.reasons.join(' · '), `data-action="fw-dept" data-id="${esc(x.department.id)}"`));
      if (myReportPending()) add('gold', 'pen', 'Send your consolidated report to the President', `Covers ${deptList(mine)}`, `data-action="report-tab" data-tab="mine"`);
      const overdue = S.visibleTasks().filter(S.isOverdue);
      if (overdue.length) add('red', 'clock', `${overdue.length} overdue task${overdue.length > 1 ? 's' : ''} in your departments`, overdue.slice(0, 3).map((t) => t.title).join(' · '), `data-action="task-chip" data-chip="overdue"`);
    }

    if (u.role === 'head') {
      reportsToReview().forEach((r) => add('gold', 'reports', `Review ${personName(r.author)}’s weekly report`, `Week of ${fmtDate(r.week)}`, `data-action="open-report" data-id="${esc(r.id)}"`));
      const missing = staffOf(u.department).filter((p) => !['submitted', 'reviewed'].includes(findReport(p.id, 'staff')?.status));
      if (missing.length) add('red', 'alert', `${missing.length} staff report${missing.length > 1 ? 's' : ''} not in yet`, missing.map((p) => p.name).join(', '), `data-action="report-tab" data-tab="review"`);
      if (!S.monthEntry(u.department)) add('gold', 'bars', `Enter ${S.monthName(S.monthKey())} numbers`, `${S.state.kpis.filter((k) => k.department === u.department).length} measures for ${deptName(u.department)}`, `data-action="monthly"`);
      const mySlip = S.slipping().find((x) => x.department.id === u.department);
      if (mySlip) add('red', 'alert', `${deptName(u.department)} needs attention`, mySlip.reasons.join(' · '), `data-go="#dashboard-${esc(u.department)}"`);
      if (myReportPending()) add('gold', 'pen', 'Submit your department report', `Goes to ${S.reportsTo(u)?.name || 'the President'} · week of ${fmtDate(thisWeek())}`, `data-action="report-tab" data-tab="mine"`);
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
    const unreadThreads = S.folder('inbox').filter(S.threadUnread);
    if (unreadThreads.length) add('blue', 'mail', `${unreadThreads.length} unread email${unreadThreads.length > 1 ? 's' : ''}`, unreadThreads.slice(0, 2).map((t) => t.subject).join(' · '), unreadThreads.length === 1 ? `data-go="#mail-${esc(unreadThreads[0].id)}"` : `data-go="#mail"`);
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
      if (r.status !== 'draft') ev.push({ at: r.submittedAt || r.week + 'T09:00:00', who: r.author, text: `submitted the ${r.type === 'department' ? deptName(r.department) + ' department' : r.type === 'executive' ? 'consolidated' : 'weekly'} report`, attrs: `data-action="open-report" data-id="${esc(r.id)}"` });
      if (r.status === 'reviewed') ev.push({ at: r.reviewedAt || r.week + 'T15:00:00', who: r.reviewer, text: `reviewed ${r.author === u.id ? 'your' : personName(r.author) + '’s'} report`, attrs: `data-action="open-report" data-id="${esc(r.id)}"` });
    });
    const channels = S.channels().map((c) => c.id);
    S.state.messages.filter((m) => channels.includes(m.channel)).forEach((m) => ev.push({ at: m.at, who: m.author, text: `posted in #${S.state.channels.find((c) => c.id === m.channel)?.name}`, attrs: `data-action="channel" data-id="${esc(m.channel)}"` }));
    const stamp = (e) => (e.at.length === 10 ? e.at + 'T12:00:00' : e.at);
    return ev.filter((e) => stamp(e) <= new Date(D.nowMs() + 60000).toISOString()).sort((a, b) => stamp(b).localeCompare(stamp(a))).slice(0, 6);
  }

  // =========================================================
  // HOME
  // =========================================================
  function home() {
    const u = me();
    const hr = D.now().getHours();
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
      const ids = myDepts();
      const m = u.role === 'president' ? S.institutionMetrics() : u.role === 'executive' ? groupMetrics(ids) : S.departmentMetrics(u.department);
      const hist = u.role === 'president' ? S.history(null) : u.role === 'executive' ? groupHistory(ids) : S.history(u.department);
      const dashHref = isLeader() ? '#dashboard' : '#dashboard-' + u.department;
      tiles = tile('Implementation', round(m.implementation) + '%', deltaHtml(delta(hist, 'implementation')), dashHref, true)
        + tile('Outcome achievement', round(m.outcome) + '%', deltaHtml(delta(hist, 'outcome')), dashHref, true);
      if (u.role === 'president') {
        const inCount = S.state.departments.filter((d) => ['submitted', 'reviewed'].includes(findReport(d.head, 'department')?.status)).length;
        tiles += tile('Department reports', `${inCount}/${S.state.departments.length}`, 'In this week', '#reports');
      } else if (u.role === 'executive') {
        const inCount = ids.filter((id) => reportIn(S.department(id).head, 'department')).length;
        tiles += tile('Department reports', `${inCount}/${ids.length}`, 'In this week', '#reports');
      } else {
        const staff = staffOf(u.department);
        const inCount = staff.filter((p) => ['submitted', 'reviewed'].includes(findReport(p.id, 'staff')?.status)).length;
        tiles += tile('Staff reports', `${inCount}/${staff.length}`, 'In this week', '#reports');
      }
      // Same scope as the dashboards: everything for the President, the department for a head.
      const overdue = (u.role === 'president' ? S.state.tasks : S.visibleTasks()).filter(S.isOverdue).length;
      tiles += tile('Overdue tasks', overdue, overdue ? (u.role === 'president' ? 'Across all departments' : u.role === 'executive' ? 'Across your departments' : 'Need follow-up') : 'All on schedule', u.role === 'president' ? '#dashboard' : '#tasks');
    }

    const reportAction = u.role === 'staff'
      ? `<button type="button" class="quick" data-action="report-tab" data-tab="mine">${icon('pen')}<span>Write weekly report</span></button>`
      : `<button type="button" class="quick" data-action="report-tab" data-tab="review">${icon('reports')}<span>Review reports</span></button>`;

    const acts = activity();

    return `
      <section class="home-hero">
        <div>
          <p class="date">${esc(U.fmtLongDate(D.now()))} <span class="sample-date">Sample date</span></p>
          <h1>${greet}, ${esc(U.firstName(u))}</h1>
          <p class="lede">${u.role === 'president' ? 'Here is how Eden Valley is moving on the Q1 2027 plan this week.' : u.role === 'executive' ? `Here is how ${esc(deptList(S.oversees()))} are moving on the Q1 plan.` : u.role === 'head' ? `Here is where ${esc(deptName(u.department))} stands this week.` : 'Here is what is on your plate this week.'}</p>
        </div>
      </section>

      <section class="tiles" aria-label="At a glance">${tiles}</section>

      <div class="home-grid">
        <div class="home-main">
        <section class="card attention" aria-labelledby="att-h">
          <div class="card-head"><h2 id="att-h">Needs your attention</h2>${items.length ? `<span class="count">${items.length}</span>` : ''}</div>
          ${items.length ? `<ul class="att-list">${items.map((it) => `
            <li><button type="button" class="att tone-${it.tone}" ${it.attrs}>
              <span class="att-ic">${icon(it.ic)}</span>
              <span class="att-text"><b>${esc(it.title)}</b><small>${esc(it.detail)}</small></span>
              ${icon('chevron', 'att-go')}
            </button></li>`).join('')}</ul>` : empty('You’re all caught up', 'Nothing needs your attention right now.')}
        </section>

        ${isLeader() ? followUp() : ''}
        </div>
        <aside class="home-side">
          <section class="card">
            <div class="card-head"><h2>Quick actions</h2></div>
            <div class="quick-grid">
              <button type="button" class="quick" data-action="new-task">${icon('plus')}<span>New task</span></button>
              ${reportAction}
              <button type="button" class="quick" data-go="${isLeader() ? '#dashboard' : '#dashboard-' + esc(u.department)}">${icon('dashboard')}<span>Open dashboard</span></button>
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

  // Who still owes what, with one-click reminders (internal email).
  function followUp() {
    const ids = myDepts();
    const noReport = S.state.departments.filter((d) => ids.includes(d.id) && !reportIn(d.head, 'department'));
    const noNumbers = S.numbersMissing().filter((d) => ids.includes(d.id));
    const slip = S.slipping().filter((x) => ids.includes(x.department.id));
    const row = (d, detail, kind) => `<li><span class="fu-name">${avatar(headOf(d.id), 'sm')}<span><b>${esc(d.name)}</b><small>${esc(detail)}</small></span></span>
      <button type="button" class="btn ghost sm" data-action="remind" data-kind="${kind}" data-person="${esc(d.head)}">${icon(kind === 'slipping' ? 'mail' : 'bell')}${kind === 'slipping' ? 'Check in' : 'Remind'}</button></li>`;
    const group = (title, kind, list, detail) => `<div class="fu-group">
      <div class="fu-head"><h3>${title} <span class="count">${list.length}</span></h3>${list.length > 1 ? `<button type="button" class="link-btn" data-action="remind-all" data-kind="${kind}">${kind === 'slipping' ? 'Check in with all' : 'Remind all'}</button>` : ''}</div>
      ${list.length ? `<ul class="fu-list">${list.map((x) => row(x.department || x, detail(x), kind)).join('')}</ul>` : `<p class="fu-done">${icon('check')}All in</p>`}</div>`;
    return `<section class="card followup" id="home-followup" aria-labelledby="fu-h" tabindex="-1">
      <div class="card-head"><h2 id="fu-h">Follow-up</h2><span class="muted">Reminders go by internal email</span></div>
      ${group('Weekly reports not in', 'report', noReport, (d) => headOf(d.id)?.name || '')}
      ${group(`${esc(S.monthName(S.monthKey()))} numbers not entered`, 'numbers', noNumbers, (d) => headOf(d.id)?.name || '')}
      ${group('Slipping', 'slipping', slip, (x) => x.reasons.join(' · '))}
    </section>`;
  }

  function tile(label, value, sub, href, isHtml = false) {
    return `<a class="tile" href="${href}"><span class="tile-label">${esc(label)}</span><span class="tile-value">${esc(value)}</span><span class="tile-sub">${isHtml ? sub : esc(sub)}</span></a>`;
  }

  // =========================================================
  // DASHBOARD
  // =========================================================
  function dashboard(deptId) {
    const u = me();
    if (!isLeader()) deptId = u.department;
    if (deptId && !S.department(deptId)) deptId = null;
    if (u.role === 'executive' && deptId && !S.oversees().includes(deptId)) deptId = null;
    const list = u.role === 'president' ? S.state.departments : u.role === 'executive' ? S.oversees().map(S.department) : [];

    const tabs = list.length ? `
      <nav class="pill-tabs" aria-label="Choose a dashboard">
        <a href="#dashboard" class="${!deptId ? 'on' : ''}" ${!deptId ? 'aria-current="page"' : ''}>${u.role === 'president' ? 'Entire institution' : 'My departments'}</a>
        ${list.map((d) => `<a href="#dashboard-${d.id}" class="${deptId === d.id ? 'on' : ''}" ${deptId === d.id ? 'aria-current="page"' : ''}><span class="dot" style="--dot:${U.DEPT_COLOR[d.id]}"></span>${esc(d.name)}</a>`).join('')}
      </nav>` : '';

    return tabs + (deptId ? departmentDashboard(deptId) : u.role === 'executive' ? portfolioDashboard() : institutionDashboard());
  }

  function scoreTiles(m, hist) {
    return `
      <div class="score"><div class="score-top"><span>Implementation</span>${scoreHelp()}</div>
        <b>${round(m.implementation)}%</b>${C.meter(m.implementation, 'impl')}${deltaHtml(delta(hist, 'implementation'))}</div>
      <div class="score"><div class="score-top"><span>Outcome achievement</span></div>
        <b>${round(m.outcome)}%</b>${C.meter(m.outcome, 'out')}${deltaHtml(delta(hist, 'outcome'))}</div>`;
  }

  const legend = () => `<div class="legend"><span><i class="impl"></i>Implementation</span><span><i class="out"></i>Outcome achievement</span></div>`;

  // =========================================================
  // STRATEGIC EXECUTION FRAMEWORK (the President's dashboard)
  // =========================================================
  const PILLAR_ICON = { focus: 'target', innovate: 'bulb', resource: 'leaf' };
  const RESULTS = [
    ['education', 'Students enrolled', 'Students Enrolled', 'cap'],
    ['lifestyle', 'Average guest improvement', 'Guest Improvement', 'heartPulse'],
    ['agriculture', 'Kitchen produce supplied by the farm', 'Kitchen Produce Supplied', 'sprout'],
    ['market', 'Core availability', 'Core Products in Stock', 'cart']
  ];
  const signed = (n) => `${n >= 0 ? '▲' : '▼'} ${Math.abs(round(n))}%`;

  const qName = (q) => `${q.label} ${q.year}`;
  const slippingIds = () => new Set(S.slipping().map((x) => x.department.id));

  function fwRow(d, side, qi, slip) {
    const det = S.quarterDetail(d.id, qi);
    const now = det.value;
    const change = qi > 0 ? now - S.quarterDetail(d.id, qi - 1).value : null;
    const color = U.DEPT_COLOR[d.id];
    const flag = slip ? `<span class="fw-flag" title="Needs attention">${icon('alert')}</span>` : '';
    const ic = `<span class="fw-ic" style="--dc:${color}">${icon(U.DEPT_ICON[d.id] || 'dashboard')}${flag}</span>`;
    const name = `<span class="fw-name"><b>${esc(d.name)}</b><small>${esc(d.tagline || '')}</small></span>`;
    const deltaTxt = change === null ? '<span class="fw-delta flat">first quarter</span>' : `<span class="fw-delta ${change < 0 ? 'down' : ''}">${signed(change)}</span>`;
    const score = `<span class="fw-score"><b>${round(now)}%</b>${deltaTxt}<span class="fw-bar"><i style="width:${Math.max(0, Math.min(100, now))}%"></i></span></span>`;
    const said = change === null ? '' : `, ${change >= 0 ? 'up' : 'down'} ${Math.abs(round(change))} points on the quarter before`;
    return `<button type="button" class="fw-dept ${side}${slip ? ' slip' : ''}" data-action="fw-dept" data-id="${esc(d.id)}" data-fw-dept aria-label="${esc(d.name)}: ${round(now)}% overall performance${said}${slip ? '. Needs attention' : ''}. Show details">
      ${side === 'left' ? ic + name + score : score + name + ic}
    </button>`;
  }

  function fwTrend(rows, sel = rows.length - 1) {
    const W = 280, H = 118, padX = 26, top = 14, base = 62;
    const max = Math.max(100, ...rows.map((r) => r.value));
    const x = (i) => padX + (i * (W - padX * 2)) / (rows.length - 1);
    const y = (v) => base - (v / max) * (base - top);
    const pts = rows.map((r, i) => `${x(i)},${y(r.value)}`).join(' ');
    return `<svg class="fw-trend" viewBox="0 0 ${W} ${H}" role="img" aria-label="Overall performance by quarter: ${rows.map((r) => `${r.label} ${round(r.value)}%`).join(', ')}">
      <polygon points="${x(0)},${base} ${pts} ${x(rows.length - 1)},${base}" fill="#5DAE35" opacity=".1"/>
      <polyline points="${pts}" fill="none" stroke="#3E8E2F" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
      ${rows.map((r, i) => `<circle cx="${x(i)}" cy="${y(r.value)}" r="${i === sel ? 7 : 5}" fill="${i === sel ? '#5DAE35' : '#3E8E2F'}" stroke="#fff" stroke-width="${i === sel ? 3 : 2}"/>
        <text x="${x(i)}" y="${base + 22}" text-anchor="middle" class="fw-q${i === sel ? ' on' : ''}">${r.label}</text>
        <text x="${x(i)}" y="${base + 46}" text-anchor="middle" class="fw-qv">${round(r.value)}%</text>`).join('')}
    </svg>`;
  }

  function fwHub(value, change, label) {
    const r = 128, c = 2 * Math.PI * r;
    const pct = Math.max(0, Math.min(100, value));
    return `<div class="fw-hub" data-fw-hub>
      <svg class="fw-ring" viewBox="0 0 300 300" aria-hidden="true">
        <defs><linearGradient id="fwg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#A9DB6F"/><stop offset="1" stop-color="#3E9A35"/></linearGradient></defs>
        <circle cx="150" cy="150" r="142" fill="none" stroke="#EEF7E8" stroke-width="6"/>
        <circle cx="150" cy="150" r="${r}" fill="#fff" stroke="#D9EEC9" stroke-width="11"/>
        <circle cx="150" cy="150" r="${r}" fill="none" stroke="url(#fwg)" stroke-width="13" stroke-linecap="round" stroke-dasharray="${(c * pct) / 100} ${c}" transform="rotate(-90 150 150)"/>
      </svg>
      <div class="fw-hub-text">
        <span class="fw-hub-title">Institutional<br>Excellence</span>
        <b class="fw-hub-num">${round(value)}%</b>
        <span class="fw-hub-sub">Overall Performance</span>
        ${change === null ? `<span class="fw-hub-delta flat">${esc(label)}</span>` : `<span class="fw-hub-delta ${change < 0 ? 'down' : ''}">${change >= 0 ? '▲ +' : '▼ '}${Math.abs(round(change))}% <small>vs. ${esc(label)}</small></span>`}
      </div>
    </div>`;
  }

  function framework() {
    const inst = S.state.institution || {};
    const trend = S.quarterTrend(null);
    const qi = Math.max(0, Math.min(3, V.fwQuarter));
    const now = trend[qi].value;
    const change = qi > 0 ? now - trend[qi - 1].value : null;
    const slip = qi === 3 ? slippingIds() : new Set();
    const presenting = document.body.classList.contains('presenting');
    const ministry = S.state.departments.filter((d) => d.group !== 'support');
    const support = S.state.departments.filter((d) => d.group === 'support');
    const pillars = S.state.pillars.map((p) => {
      const [a, b] = p.name.split(' for ');
      return `<div class="fw-pillar">${icon(PILLAR_ICON[p.id] || 'strategy')}<b>${esc(a)}<br><small>for ${esc(b || 'Mission')}</small></b><strong>${round(S.pillarPerformance(p.id))}%</strong></div>`;
    }).join('');
    const results = RESULTS.map(([dept, kpiName, label, ic]) => {
      const k = S.state.kpis.find((x) => x.department === dept && x.name === kpiName);
      const value = k ? (k.unit === '$' ? fmtValue(k.current, '$') : k.unit === '%' ? `${round(k.current)}%` : Number(k.current).toLocaleString()) : '0';
      return `<a class="fw-result" href="#dashboard-${dept}" style="--dc:${U.DEPT_COLOR[dept]}">${icon(ic)}<span>${esc(label)}</span><b>${esc(value)}</b></a>`;
    }).join('');

    return `
      <section class="fw" aria-label="Strategic Execution Framework">
        <div class="fw-tools">
          <div class="fw-quarters" role="group" aria-label="Choose a quarter">
            ${trend.map((q, i) => `<button type="button" data-action="fw-quarter" data-q="${i}" aria-pressed="${i === qi}" class="${i === qi ? 'on' : ''}">${esc(q.label)}<small>${i === 3 ? 'now' : esc(String(q.year))}</small></button>`).join('')}
          </div>
          <div class="fw-actions">
            <button type="button" class="fw-btn" data-action="board-report">${icon('reports')}<span>President’s report</span></button>
            <button type="button" class="fw-btn" data-action="present" aria-pressed="${presenting}">${icon(presenting ? 'shrink' : 'expand')}<span>${presenting ? 'Exit full screen' : 'Full screen'}</span></button>
          </div>
        </div>
        <header class="fw-head">
          <span class="fw-brand">Eden Valley</span>
          <span class="fw-divider" aria-hidden="true"></span>
          <div><h1>Strategic Execution Framework</h1><p>From Mission to Measurable Impact</p></div>
        </header>

        <div class="fw-top">
          <article class="fw-card fw-text"><h2>${icon('leaf')}Mission</h2><p>${esc(inst.mission || '')}</p></article>
          <article class="fw-found"><h2>Strategic Foundations</h2><div class="fw-pillars">${pillars}</div></article>
          <article class="fw-card fw-text"><h2>${icon('flag')}Goal</h2><p>${esc(inst.goal || '')}</p></article>
        </div>

        <div class="fw-core" data-fw-core>
          <svg class="fw-links" data-fw-links aria-hidden="true"></svg>
          <div class="fw-side left">${ministry.map((d) => fwRow(d, 'left', qi, slip.has(d.id))).join('')}</div>
          ${fwHub(now, change, qi > 0 ? qName(trend[qi - 1]) : 'First quarter shown')}
          <div class="fw-side right">${support.map((d) => fwRow(d, 'right', qi, slip.has(d.id))).join('')}</div>
        </div>

        <div class="fw-bottom">
          <article class="fw-card"><h2>${icon('bars')}Total Performance Trend</h2>${fwTrend(trend, qi)}</article>
          <article class="fw-card"><h2>${icon('team')}Institutional Results <small>(Measurable)</small></h2><div class="fw-results">${results}</div></article>
          <article class="fw-card fw-text"><h2>${icon('trophy')}The Result</h2><p>${esc(inst.result || '')}</p></article>
        </div>
        <p class="fw-note">${icon('eye')}Overall performance is the average of planned work done (implementation) and results reached (outcome achievement). Select a department to see its details.${qi < 3 ? ` Showing ${esc(qName(trend[qi]))}; key results and foundations show today’s figures.` : ''}</p>
      </section>`;
  }

  // President’s report: a preview with print and download.
  function openBoardReport() {
    const trend = S.quarterTrend(null);
    const qi = Math.max(0, Math.min(3, V.reportQuarter ?? V.fwQuarter));
    U.openDialog({
      title: 'President’s report',
      wide: true,
      body: `<div class="br">
        <div class="br-top">
          <div class="fw-quarters" role="group" aria-label="Quarter for the report">
            ${trend.map((q, i) => `<button type="button" data-action="report-quarter" data-q="${i}" aria-pressed="${i === qi}" class="${i === qi ? 'on' : ''}">${esc(q.label)}<small>${i === 3 ? 'now' : esc(String(q.year))}</small></button>`).join('')}
          </div>
          <p class="muted">The framework’s President’s report: each department’s January deliverables, quarter execution, outcome measures and an executive note, plus the institution summary.</p>
        </div>
        <iframe class="br-preview" title="President’s report preview, ${esc(qName(trend[qi]))}" srcdoc="${esc(window.EVReport.build(qi, { preview: true }))}"></iframe>
        <div class="form-actions">
          <button type="button" class="btn ghost" data-close>Close</button>
          <button type="button" class="btn secondary" data-action="report-download" data-q="${qi}">${icon('download')}Download</button>
          <button type="button" class="btn primary" data-action="report-print" data-q="${qi}">${icon('reports')}Print or save as PDF</button>
        </div>
      </div>`
    });
  }

  // Department detail from the framework: both halves of the score, quarter by quarter.
  function openFwDept(id) {
    const d = S.department(id);
    if (!d) return;
    const trend = S.quarterTrend(id);
    const qi = Math.max(0, Math.min(3, V.fwQuarter));
    const det = S.quarterDetail(id, qi);
    const prev = qi > 0 ? S.quarterDetail(id, qi - 1) : null;
    const chg = (a, b) => (b === null ? '' : `<span class="fw-delta ${a - b < 0 ? 'down' : ''}">${signed(a - b)}</span>`);
    const half = (label, help, v, pv, cls) => `<div class="dd-half"><div class="dd-half-top"><span>${label}</span><b>${round(v)}%</b>${chg(v, pv)}</div>${C.meter(v, cls)}<small>${help}</small></div>`;
    const slip = qi === 3 ? S.slipping().find((x) => x.department.id === id) : null;
    const entry = S.monthEntry(id);
    const r = findReport(d.head, 'department');
    const kpis = S.state.kpis.filter((k) => k.department === id).map((k) => {
      const a = S.kpiAchievement(k);
      return `<li><span>${esc(k.name)}</span><b>${esc(fmtValue(k.current, k.unit))}</b><small>${k.pending ? `Baseline pending · ${esc(kpiTarget(k))}` : `${round(a)}% of the way · target ${esc(kpiTarget(k))}`}</small></li>`;
    }).join('');
    const quarters = trend.map((q, i) => `<li class="${i === qi ? 'on' : ''}"><span>${esc(q.label)}</span><b>${round(q.value)}%</b><i style="height:${Math.max(4, Math.min(100, q.value))}%"></i></li>`).join('');
    U.openDialog({
      title: `${esc(d.name)} · ${esc(qName(trend[qi]))}`,
      wide: true,
      body: `
        <div class="dd">
          <div class="dd-top">
            <div class="dd-overall"><span>Overall performance</span><b>${round(det.value)}%</b>${prev ? chg(det.value, prev.value) + '<small>vs. the quarter before</small>' : ''}</div>
            <ul class="dd-quarters" aria-label="Overall performance by quarter">${quarters}</ul>
          </div>
          <div class="dd-halves">
            ${half('Planned work done', 'Implementation: average progress of the department’s tasks.', det.implementation, prev ? prev.implementation : null, 'impl')}
            ${half('Results reached', 'Outcome achievement: how far each measure has moved toward its target.', det.outcome, prev ? prev.outcome : null, 'out')}
          </div>
          ${slip ? `<div class="dd-alert">${icon('alert')}<div><b>Needs attention</b><ul>${slip.reasons.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div></div>` : ''}
          <div class="dd-cols">
            <section><h3>Key measures <small>today</small></h3><ul class="dd-kpis">${kpis}</ul></section>
            <section><h3>This month</h3>
              <ul class="dd-facts">
                <li><span>${esc(S.monthName(S.monthKey()))} numbers</span>${entry ? `<b class="ok">Entered ${esc(fmtDate(entry.at.slice(0, 10)))}</b>` : '<b class="no">Not entered yet</b>'}</li>
                <li><span>Weekly report</span>${r && r.status !== 'draft' ? pill(r.status) : pill('missing')}</li>
                <li><span>Led by</span><b>${esc(headOf(id)?.name || '')}</b></li>
                <li><span>Reports to</span><b>${esc(S.reportsTo(headOf(id))?.name || '')}</b></li>
                <li><span>January deliverables</span><b>${(() => { const c = S.doneCount(S.deliverables(id, 0)); return `${c.done} of ${c.total}`; })()}</b></li>
              </ul>
              ${!entry && isLeader() ? `<button type="button" class="btn ghost sm" data-action="remind" data-kind="numbers" data-person="${esc(d.head)}">${icon('bell')}Remind about numbers</button>` : ''}
            </section>
          </div>
          <div class="form-actions"><button type="button" class="btn ghost" data-close>Close</button><a class="btn secondary" href="#strategy-${esc(id)}">Strategic direction</a><a class="btn primary" href="#dashboard-${esc(id)}">Open full dashboard${icon('chevron')}</a></div>
        </div>`
    });
  }

  // Draws the connector lines from each department card to the centre ring.
  function mountFramework(root) {
    const core = root.querySelector('[data-fw-core]');
    if (!core) return;
    const draw = () => {
      const svg = core.querySelector('[data-fw-links]');
      const hub = core.querySelector('[data-fw-hub] .fw-ring');
      if (!svg || !hub || getComputedStyle(svg).display === 'none') return;
      const box = core.getBoundingClientRect();
      const h = hub.getBoundingClientRect();
      const cx = h.left + h.width / 2 - box.left;
      const cy = h.top + h.height / 2 - box.top;
      const r = (h.width / 2) * (128 / 150) + 9;
      svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
      svg.innerHTML = [...core.querySelectorAll('[data-fw-dept]')].map((el) => {
        const b = el.getBoundingClientRect();
        const left = el.classList.contains('left');
        const x1 = (left ? b.right : b.left) - box.left;
        const y1 = b.top + b.height / 2 - box.top;
        const x2 = x1 + (left ? 18 : -18);
        const ang = Math.atan2(y1 - cy, x2 - cx);
        const ex = cx + Math.cos(ang) * r;
        const ey = cy + Math.sin(ang) * r;
        return `<path d="M${x1} ${y1} H${x2} L${ex} ${ey}" fill="none" stroke="#7DBB4C" stroke-width="2"/><circle cx="${x2}" cy="${y1}" r="4.5" fill="#5DAE35" stroke="#fff" stroke-width="2"/><circle cx="${ex}" cy="${ey}" r="3.5" fill="#5DAE35"/>`;
      }).join('');
    };
    draw();
    if (window.ResizeObserver) {
      const ro = new ResizeObserver(() => { if (!document.contains(core)) { ro.disconnect(); return; } draw(); });
      ro.observe(core);
    }
  }

  // An executive's own departments side by side.
  function portfolioDashboard() {
    const u = me();
    const ids = S.oversees();
    const m = groupMetrics(ids);
    const hist = groupHistory(ids);
    const reportsIn = ids.filter((id) => reportIn(S.department(id).head, 'department')).length;
    const slip = new Set(S.slipping().map((x) => x.department.id));
    const cards = ids.map((id) => {
      const d = S.department(id), dm = S.departmentMetrics(id);
      const jan = S.doneCount(S.deliverables(id, 0)), q = S.doneCount(S.deliverables(id));
      return `<button type="button" class="pf-card" data-action="fw-dept" data-id="${esc(id)}" style="--dc:${U.DEPT_COLOR[id]}">
        <span class="pf-top"><span class="fw-ic" style="--dc:${U.DEPT_COLOR[id]}">${icon(U.DEPT_ICON[id] || 'dashboard')}</span><span><b>${esc(d.name)}</b><small>${esc(headOf(id)?.name)} · ${esc(headOf(id)?.title)}</small></span>${slip.has(id) ? '<span class="fw-flag">Needs attention</span>' : ''}</span>
        <span class="pf-score"><b>${round(S.departmentPerformance(id))}%</b><small>overall</small></span>
        <span class="pf-rows"><span>Planned work done <b>${round(dm.implementation)}%</b></span><span>Results reached <b>${pctOrDash(dm.outcome)}</b></span><span>January deliverables <b>${jan.done} of ${jan.total}</b></span><span>Quarter execution <b>${q.done} of ${q.total}</b></span></span>
      </button>`;
    }).join('');
    const reports = ids.map((id) => {
      const d = S.department(id), r = findReport(d.head, 'department');
      return `<li><span class="rl-name">${avatar(headOf(id), 'sm')}<span><b>${esc(d.name)}</b><small>${esc(headOf(id)?.name)}</small></span></span>
        ${r && r.status !== 'draft' ? `<button type="button" class="link-btn" data-action="open-report" data-id="${esc(r.id)}">${pill(r.status)}</button>` : pill('missing')}</li>`;
    }).join('');
    const mine = findReport(u.id, 'executive');
    return `
      ${pageHead('My departments', `${esc(u.title)} · ${esc(deptList(ids))}. Department heads report to you; you send one consolidated report to the President.`, `<button type="button" class="btn secondary" data-action="report-tab" data-tab="mine">${icon('pen')}${mine && mine.status !== 'draft' ? 'View' : 'Write'} consolidated report</button>`)}
      <section class="score-row">
        ${scoreTiles(m, hist)}
        <a class="score link" href="#reports"><div class="score-top"><span>Department reports</span></div><b>${reportsIn}<small>/${ids.length}</small></b><span class="muted">Submitted this week</span></a>
        <div class="score"><div class="score-top"><span>Consolidated report</span></div><div class="score-pill">${mine && mine.status !== 'draft' ? pill(mine.status) : pill('missing')}</div><span class="muted">To the President</span></div>
      </section>
      <div class="pf-grid">${cards}</div>
      <div class="grid-2">
        <section class="card"><div class="card-head"><h2>Last eight weeks</h2>${legend()}</div>${C.trend(hist, 'Your departments: implementation and outcome achievement over eight weeks')}</section>
        <section class="card"><div class="card-head"><h2>This week’s department reports</h2><a class="text-link" href="#reports">All reports</a></div><ul class="report-list">${reports}</ul></section>
      </div>`;
  }

  function institutionDashboard() {
    const m = S.institutionMetrics();
    const hist = S.history(null);
    const reportsIn = S.state.departments.filter((d) => ['submitted', 'reviewed'].includes(findReport(d.head, 'department')?.status)).length;
    const overdue = S.state.tasks.filter(S.isOverdue).length;

    const pillars = S.state.pillars.map((p) => {
      const os = S.state.objectives.filter((o) => o.pillar === p.id);
      const impl = avg(os.map((o) => S.implementation(o.id)));
      const out = avg(os.map((o) => S.outcome(o.id)).filter((x) => x !== null));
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
      ${framework()}
      <header class="block-head fw-more"><h2>Behind the numbers</h2><p class="muted">This week’s detail across all departments.</p></header>
      <section class="score-row">
        ${scoreTiles(m, hist)}
        <a class="score link" href="#reports"><div class="score-top"><span>Department reports</span></div><b>${reportsIn}<small>/${S.state.departments.length}</small></b><span class="muted">Submitted this week</span></a>
        <a class="score link" href="#tasks"><div class="score-top"><span>Overdue tasks</span></div><b>${overdue}</b><span class="muted">Across all departments</span></a>
      </section>
      <div class="grid-2">
        <section class="card"><div class="card-head"><h2>Last eight weeks</h2>${legend()}</div>${C.trend(hist, 'Institution implementation and outcome achievement over eight weeks')}</section>
        <section class="card"><div class="card-head"><h2>This week’s reports</h2><a class="text-link" href="#reports">All reports</a></div><ul class="report-list">${reports}</ul></section>
      </div>
      <section class="card block"><div class="card-head"><h2>Departments: planned work and results</h2>${legend()}</div><div class="compare">${compare}</div><p class="note">Sorted by implementation. Select a department to open its dashboard.</p></section>`;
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
    const mk = S.monthKey(), entry = S.monthEntry(id);
    const numbersLine = entry
      ? `${icon('check')}<span><b>${esc(S.monthName(mk))} numbers entered</b> by ${esc(personName(entry.by))} on ${esc(fmtDate(entry.at.slice(0, 10)))}</span>`
      : `${icon('clock')}<span><b>${esc(S.monthName(mk))} numbers not entered yet</b>${canKpi ? ' · enter them so the dashboards stay current' : ` · ${esc(headOf(id)?.name || 'The head')} enters them`}</span>`;
    const numbersBtn = canKpi ? `<button type="button" class="btn ${entry ? 'secondary' : 'primary'} sm" data-action="monthly">${icon('pen')}${entry ? 'Edit' : 'Enter'} ${esc(S.monthName(mk))} numbers</button>`
      : (!entry && isLeader() ? `<button type="button" class="btn ghost sm" data-action="remind" data-kind="numbers" data-person="${esc(d.head)}">${icon('bell')}Remind</button>` : '');

    const counts = ['not started', 'in progress', 'overdue', 'completed'].map((s) => [s, tasks.filter((t) => S.status(t) === s).length]);
    const statusGrid = counts.map(([s, n]) => `<a class="status-count" href="#tasks">${pill(s)}<b>${n}</b></a>`).join('');

    const kpis = S.state.kpis.filter((k) => k.department === id).map((k) => {
      const a = S.kpiAchievement(k);
      return `<article class="kpi">
        <div class="kpi-top"><h3>${esc(k.name)}</h3>${canKpi ? `<button type="button" class="icon-btn sm" data-action="update-kpi" data-id="${esc(k.id)}" aria-label="Update ${esc(k.name)}">${icon('pen')}</button>` : ''}</div>
        <div class="kpi-value"><b>${esc(fmtValue(k.current, k.unit))}</b>${C.spark(k.history)}</div>
        ${k.pending ? '<div class="kpi-pending">Baseline pending</div>' : C.meter(a, 'out')}
        <div class="kpi-meta"><span>Target ${esc(kpiTarget(k))}</span><span>${k.pending ? 'Not scored yet' : `${round(a)}% of the way`}</span></div>
      </article>`;
    }).join('');

    const objectives = S.state.objectives.filter((o) => o.department === id).map((o) => objectiveRow(o)).join('');

    return `
      ${pageHead(esc(d.name), `Led by ${esc(headOf(id)?.name)}, ${esc(headOf(id)?.title)} · reports to ${esc(S.reportsTo(headOf(id))?.name || '')} · ${staffOf(id).length} staff`, `<a class="btn ghost" href="#strategy-${esc(id)}">${icon('strategy')}Strategic direction</a>${u.role === 'president' ? '' : `<button type="button" class="btn secondary" data-action="new-task">${icon('plus')}New task</button>`}`)}
      <section class="score-row">
        ${scoreTiles(m, hist)}
        <a class="score link" href="#tasks"><div class="score-top"><span>Tasks completed</span></div><b>${done}<small>/${tasks.length}</small></b><span class="muted">Department total</span></a>
        <div class="score"><div class="score-top"><span>Weekly report</span></div><div class="score-pill">${r && r.status !== 'draft' ? pill(r.status) : pill('missing')}</div><span class="muted">Week of ${fmtDate(thisWeek())}</span></div>
      </section>
      <div class="grid-2">
        <section class="card"><div class="card-head"><h2>Eight-week trend</h2>${legend()}</div>${C.trend(hist, d.name + ' implementation and outcome achievement over eight weeks')}</section>
        <section class="card"><div class="card-head"><h2>Tasks by status</h2><a class="text-link" href="#tasks">View tasks</a></div><div class="status-grid">${statusGrid}</div></section>
      </div>
      <section class="block"><div class="block-head"><h2>Key measures</h2><p class="muted">${canKpi ? 'Enter all of this month’s numbers at once, or select a pencil to change one.' : 'Current value against target. Measures still waiting for a baseline are recorded but not scored.'}</p></div>
        <div class="numbers-bar ${entry ? 'ok' : 'due'}">${numbersLine}${numbersBtn}</div>
        <div class="kpi-grid">${kpis}</div></section>
      <section class="block"><div class="block-head"><h2>Q1 2027 priorities</h2><a class="text-link" href="#strategy-${esc(id)}">See the full plan</a></div><div class="obj-list">${objectives}</div></section>`;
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
        <span class="obj-nums"><span title="Implementation"><i class="impl"></i>${round(S.implementation(o.id))}%</span><span title="Outcome achievement"><i class="out"></i>${pctOrDash(S.outcome(o.id))}</span></span>
        ${icon('down', 'obj-chev')}
      </summary>
      <div class="obj-body">
        <div><h4>Measures</h4><ul>${kpis.map((k) => `<li><span>${esc(k.name)}</span><b>${esc(fmtValue(k.current, k.unit))}</b><small>${k.pending ? 'baseline pending' : 'target ' + esc(kpiTarget(k))}</small></li>`).join('')}</ul></div>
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
      ['mine', isLeader() ? 'Assigned by me' : 'Mine', (t) => (isLeader() ? t.assignedBy === u.id : t.owner === u.id)],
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

    const sub = u.role === 'president' ? 'Work you have delegated to department heads.' : u.role === 'executive' ? `All work in ${esc(deptList(S.oversees()))}.` : u.role === 'head' ? `All work in ${esc(deptName(u.department))}.` : 'Your assignments.';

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
        ${isLeader() ? sel('department', 'Department', S.state.departments.filter((d) => myDepts().includes(d.id)).map((d) => [d.id, d.name])) : ''}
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
    const who = me().role === 'president' ? 'Assign to a department head.' : me().role === 'executive' ? 'Assign to the head of one of your departments.' : me().role === 'head' ? 'Assign to someone on your team, or yourself.' : 'Tasks you create are assigned to you.';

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

  function openMonthly(month) {
    const u = me();
    const dept = u.department;
    if (!S.canEnterNumbers(dept)) return;
    const cur = S.monthKey(), prev = S.prevMonthKey();
    const key = month === prev ? prev : cur;
    const entry = S.monthEntry(dept, key);
    const ks = S.state.kpis.filter((k) => k.department === dept);
    const unitText = (k) => (k.unit === '$' ? 'dollars' : k.unit === '%' ? 'percent' : /^\//.test(k.unit) ? 'out of ' + k.unit.replace(/^\/\s*/, '') : k.unit);
    U.openDialog({
      title: `${esc(deptName(dept))} numbers`,
      body: `<form data-form="monthly" class="stack-form">
        <div class="month-pick" role="group" aria-label="Month">
          ${[cur, prev].map((m) => `<button type="button" data-action="monthly" data-month="${m}" class="${m === key ? 'on' : ''}" aria-pressed="${m === key}">${esc(S.monthLabel(m))}</button>`).join('')}
        </div>
        <input type="hidden" name="month" value="${key}">
        <p class="muted">${entry ? `Entered by ${esc(personName(entry.by))} on ${esc(fmtDate(entry.at.slice(0, 10)))}. Change any number and save.` : `Enter each measure as it stood at the end of ${esc(S.monthName(key))}. The dashboards update as soon as you save.`}</p>
        <div class="month-fields">
        ${ks.map((k, i) => `<label class="field month-field"><span>${esc(k.name)} <small>(${esc(unitText(k))})</small></span>
          <input type="number" step="any" inputmode="decimal" name="${esc(k.id)}" value="${esc(entry ? entry.values[k.id] ?? '' : k.current)}" required ${i === 0 ? 'autofocus' : ''}>
          <small class="muted">Target ${esc(fmtValue(k.target, k.unit))} · started at ${esc(fmtValue(k.baseline, k.unit))}</small></label>`).join('')}
        </div>
        <div class="form-actions"><button type="button" class="btn ghost" data-close>Cancel</button><button type="submit" class="btn primary">Save numbers</button></div>
      </form>`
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
        : u.role === 'executive'
          ? [['review', 'To review', reportsToReview().length], ['mine', 'My consolidated report'], ['departments', 'My departments'], ['history', 'History']]
          : [['review', 'To review', reportsToReview().length], ['departments', 'All departments'], ['history', 'History']];
    if (!tabs.some((t) => t[0] === V.reportTab)) V.reportTab = tabs[0][0];

    let body = '';
    if (V.reportTab === 'mine') body = myReport();
    if (V.reportTab === 'review') body = reviewQueue();
    if (V.reportTab === 'departments') body = departmentsStatus();
    if (V.reportTab === 'history') body = reportHistory();

    return `
      ${pageHead('Weekly reports', `Week of ${fmtDate(thisWeek())}. ${u.role === 'staff' ? 'Your report goes to your department head.' : u.role === 'head' ? `Review your team’s reports, then send your department report to ${esc(S.reportsTo(u)?.name || 'the President')}.` : u.role === 'executive' ? 'Review your department heads’ reports, then send one consolidated report to the President.' : 'Executives send you a consolidated report for their departments; the Treasurer / CFO reports to you directly.'}`)}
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

  // An executive's consolidated report starts from each department's January deliverables.
  function executiveSummary() {
    return S.oversees().map((id) => {
      const jan = S.deliverables(id, 0), c = S.doneCount(jan);
      const open = jan.filter((t) => t.status !== 'completed').map((t) => S.objective(t.objective)?.title);
      const r = findReport(S.department(id).head, 'department');
      return `${deptName(id)}: ${c.done} of ${c.total} January deliverables complete${open.length ? ` (${open.join(', ')} in progress)` : ''}. Department report ${r && r.status !== 'draft' ? r.status : 'not in yet'}.`;
    }).join('\n');
  }

  function myReport() {
    const u = me();
    const type = S.reportType();
    const r = findReport(u.id, type);
    const locked = r && r.status === 'reviewed';
    const prefill = !r && type === 'department' ? { accomplishments: departmentSummary(u.department) } : !r && type === 'executive' ? { accomplishments: executiveSummary() } : {};
    const val = (k) => esc(r ? r[k] : prefill[k] || '');
    const field = (name, label, hint, req) => `<label class="field"><span>${label}${req ? '' : ' <small>(optional)</small>'}</span><textarea name="${name}" rows="${name === 'accomplishments' ? 5 : 3}" ${locked ? 'readonly' : ''} placeholder="${esc(hint)}">${val(name)}</textarea></label>`;

    return `<div class="grid-report">
      <section class="card">
        <div class="card-head"><h2>${type === 'department' ? esc(deptName(u.department)) + ' report' : type === 'executive' ? 'Consolidated report to the President' : 'My weekly report'}</h2>${pill(r ? r.status : 'missing')}</div>
        ${timeline(r?.status)}
        ${type !== 'staff' && !r ? '<p class="note">We filled in this week’s figures from tasks and measures. Edit anything before you submit.</p>' : ''}
        ${r?.status === 'submitted' ? `<p class="note">Submitted. You can still edit and resubmit until ${esc(S.reportsTo(u)?.name || 'your reviewer')} reviews it.</p>` : ''}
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
          ${avatar(S.person(r.author))}<span><b>${esc(r.type === 'department' ? deptName(r.department) : r.type === 'executive' ? personName(r.author) + ' · consolidated report' : personName(r.author))}</b><small>${esc(r.type === 'department' ? personName(r.author) : S.person(r.author)?.title)} · week of ${esc(fmtDate(r.week))}</small><em>${esc(r.accomplishments.slice(0, 120))}${r.accomplishments.length > 120 ? '…' : ''}</em></span>
          <span class="btn primary sm">Review</span></button></li>`).join('')}</ul>`
      : empty('No reports waiting', 'New submissions will show up here.');
    return `<div class="grid-report"><section class="card"><div class="card-head"><h2>Waiting for your review</h2></div>${list}</section>${missing || departmentsMini()}</div>`;
  }

  function departmentsMini() {
    return `<section class="card"><div class="card-head"><h2>Departments this week</h2></div><ul class="people-status">${S.state.departments.filter((d) => myDepts().includes(d.id)).map((d) => {
      const r = findReport(d.head, 'department');
      const st = r && r.status !== 'draft' ? r.status : 'missing';
      return `<li>${avatar(headOf(d.id), 'sm')}<span class="ps-name"><b>${esc(d.name)}</b><small>${esc(headOf(d.id)?.name)}</small></span>${pill(st)}</li>`;
    }).join('')}</ul></section>`;
  }

  function departmentsStatus() {
    const execs = me().role === 'president' ? S.state.people.filter((p) => p.role === 'executive') : [];
    const execList = execs.length ? `<section class="card"><div class="card-head"><h2>Consolidated reports from executives</h2></div>
      <ul class="people-status wide">${execs.map((p) => {
        const r = findReport(p.id, 'executive');
        const st = r && r.status !== 'draft' ? r.status : 'missing';
        return `<li>${avatar(p, 'sm')}<span class="ps-name"><b>${esc(p.name)}</b><small>${esc(p.title)} · ${esc(deptList(p.oversees || []))}</small></span>${pill(st)}
          ${st === 'missing' ? `<button type="button" class="btn ghost sm" data-action="remind" data-person="${esc(p.id)}">${icon('bell')}Remind</button>` : `<button type="button" class="btn ghost sm" data-action="open-report" data-id="${esc(r.id)}">Open</button>`}</li>`;
      }).join('')}</ul></section>` : '';
    return `${execList}<section class="card"><div class="card-head"><h2>Department reports · week of ${fmtDate(thisWeek())}</h2></div>
      <ul class="people-status wide">${S.state.departments.filter((d) => myDepts().includes(d.id)).map((d) => {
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
      ${avatar(S.person(r.author), 'sm')}<span><b>${esc(r.type === 'department' ? deptName(r.department) + ' department report' : r.type === 'executive' ? personName(r.author) + '’s consolidated report' : personName(r.author))}</b><small>Week of ${esc(fmtDate(r.week))}</small></span>${pill(r.status)}</button></li>`).join('')}</ul></section>`;
  }

  function openReport(id) {
    const r = S.byId('reports', id);
    if (!r || !S.canSeeReport(r)) { U.toast('This report is not available for this person.', 'error'); return; }
    const sec = (label, text) => text ? `<section class="r-sec"><h3>${label}</h3><p>${esc(text)}</p></section>` : '';
    const title = r.type === 'department' ? `${deptName(r.department)} report` : r.type === 'executive' ? `${personName(r.author)}’s consolidated report` : `${personName(r.author)}’s report`;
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
  function strategyPage(sub) {
    const u = me();
    if (sub && (S.department(sub) || sub === 'map' || sub === 'all')) V.strategyDept = sub === 'all' ? '' : sub;
    if (V.strategyDept === null) V.strategyDept = u.role === 'president' ? '' : u.role === 'executive' ? S.oversees()[0] : u.department;
    const dep = V.strategyDept;
    const tabs = `<nav class="pill-tabs" aria-label="Choose a department">
        <button type="button" class="${!dep ? 'on' : ''}" data-action="strategy-dept" data-dept="">All departments</button>
        ${S.state.departments.map((d) => `<button type="button" class="${dep === d.id ? 'on' : ''}" data-action="strategy-dept" data-dept="${d.id}"><span class="dot" style="--dot:${U.DEPT_COLOR[d.id]}"></span>${esc(d.name)}</button>`).join('')}
        <button type="button" class="${dep === 'map' ? 'on' : ''}" data-action="strategy-dept" data-dept="map">${icon('strategy')}Pillar map</button>
      </nav>`;
    const inst = S.state.institution || {};
    const head = pageHead('Strategic direction', `${esc(inst.cycle || '2027 planning cycle')} · purpose, priorities, the Q1 2027 plan and how each department is measured.`);
    const body = dep === 'map' ? pillarMap() : dep ? directionPage(dep) : directionOverview();
    return `${head}${tabs}${body}`;
  }

  // The cover page: nine departments, who oversees each, and Q1 progress.
  function directionOverview() {
    const inst = S.state.institution || {};
    const rows = S.state.departments.map((d) => {
      const ex = S.executiveOf(d.id);
      const jan = S.doneCount(S.deliverables(d.id, 0)), q = S.doneCount(S.deliverables(d.id));
      return `<tr><td><button type="button" class="link-btn sd-dept" data-action="strategy-dept" data-dept="${d.id}"><span class="dot" style="--dot:${U.DEPT_COLOR[d.id]}"></span>${esc(d.name)}</button></td>
        <td>${esc(ex ? ex.title : 'Treasurer / CFO')}<small>${esc(ex ? ex.name : headOf(d.id)?.name)}</small></td>
        <td>${esc(headOf(d.id)?.title)}<small>${esc(headOf(d.id)?.name)}</small></td>
        <td class="n">${jan.done} of ${jan.total}</td><td class="n">${q.done} of ${q.total} <small>${round((q.done / (q.total || 1)) * 100)}%</small></td></tr>`;
    }).join('');
    return `
      <section class="sd-cover card">
        <p class="sd-eyebrow">Institutional strategic direction &amp; execution</p>
        <h2>${esc((inst.note || '').split('.')[0])}.</h2>
        <p>${esc((inst.note || '').split('.').slice(1).join('.').trim())}</p>
        <div class="sd-pillars">${S.state.pillars.map((p) => `<span style="--pc:${p.color}"><i></i>${esc(p.name)}</span>`).join('')}</div>
      </section>
      <section class="card flush sd-table-card">
        <div class="table-wrap"><table class="sd-table">
          <thead><tr><th>Department</th><th>Executive oversight</th><th>Department lead</th><th class="n">January deliverables</th><th class="n">Q1 execution</th></tr></thead>
          <tbody>${rows}</tbody>
        </table></div>
      </section>
      <p class="note">All sample targets and reports are illustrative, not actual results. Education and Lifestyle Center retain their prior draft content; other departments require baseline validation and leadership review. Corporate Secretary remains a direct executive function without a department in this framework.</p>`;
  }

  // One department, laid out like the framework document: five numbered sections.
  function directionPage(id) {
    const d = S.department(id);
    const ex = S.executiveOf(id);
    const lead = headOf(id);
    const exTitle = ex ? ex.title : 'Treasurer / CFO';
    const sec = (n, title, owner, inner) => `<section class="sd-sec card"><header class="sd-head"><span class="sd-num">${n}</span><div><h2>${title}</h2><p class="sd-owner">Decision owner · ${esc(owner)}</p></div></header>${inner}</section>`;
    const objs = S.state.objectives.filter((o) => o.department === id);
    const tasksFor = (o) => S.state.tasks.filter((t) => t.objective === o.id && typeof t.month === 'number').sort((a, b) => a.month - b.month);
    const cell = (t) => {
      if (!t) return '<td class="muted">—</td>';
      const open = S.canSeeTask(t);
      const who = S.person(t.owner);
      return `<td><div class="sd-cell">${open ? `<button type="button" class="link-btn" data-action="open-task" data-id="${esc(t.id)}">${esc(t.description)}</button>` : `<span>${esc(t.description)}</span>`}
        <span class="sd-cell-foot">${pill(S.status(t))}<span class="sd-who" title="${esc(who?.name)}">${avatar(who, 'xs')}${esc(U.firstName(who))}</span></span></div></td>`;
    };
    const plan = objs.map((o, i) => {
      const ts = tasksFor(o);
      const p = S.pillar(o.pillar);
      return `<tr><th scope="row"><span class="sd-pri">${i + 1}. ${esc(o.title)}</span><small><span class="dot" style="--dot:${p.color}"></span>${esc(p.name)}</small></th>${[0, 1, 2].map((m) => cell(ts.find((t) => t.month === m))).join('')}</tr>`;
    }).join('');
    const kpis = S.state.kpis.filter((k) => k.department === id).map((k) => `<tr><td><b>${esc(k.name)}</b></td><td>${esc(k.how || '')}</td><td>${esc(kpiTarget(k))}</td>
      <td class="n">${k.pending ? `<span class="sd-pending">Baseline pending</span><small>${esc(fmtValue(k.current, k.unit))} recorded</small>` : `<b>${esc(fmtValue(k.current, k.unit))}</b><small>${round(S.kpiAchievement(k))}% of the way</small>`}</td></tr>`).join('');
    const jan = S.doneCount(S.deliverables(id, 0)), q = S.doneCount(S.deliverables(id));
    const scored = S.state.kpis.filter((k) => k.department === id && !k.pending).length;
    const flow = d.flow || [['Staff / assigned owners', 'Update tasks and evidence.'], [lead?.title || 'Department lead', 'Review weekly progress and KPI records; submit monthly report.'], [exTitle, 'Review barriers and consolidate report for President.'], ['President', 'Review institutional results and decisions needed.']];
    const janRows = S.deliverables(id, 0).map((t) => `<tr><td>${esc(S.objective(t.objective)?.title)}</td><td>${esc(t.description)}</td><td>${pill(S.status(t))}</td></tr>`).join('');

    return `
      <div class="sd-intro">
        <div><h2 class="sd-title"><span class="dot" style="--dot:${U.DEPT_COLOR[id]}"></span>${esc(d.name)}</h2>
        <p class="muted">Led by ${esc(lead?.name)}, ${esc(lead?.title)} · ${ex ? `overseen by ${esc(ex.name)}, ${esc(ex.title)}` : 'reports directly to the President'}</p></div>
        <a class="btn ghost sm" href="#dashboard-${esc(id)}">${icon('dashboard')}Dashboard</a>
      </div>
      ${sec('01', `${esc(d.name)}: our purpose`, 'Committee', `
        <div class="sd-goal"><h3>Departmental goal</h3><p>${esc(d.goal)}</p></div>
        <h3 class="sd-sub">${esc(d.outcomesTitle)}</h3>
        ${d.outcomes.every(([, b]) => !b) ? `<ol class="sd-list">${d.outcomes.map(([a]) => `<li>${esc(a)}</li>`).join('')}</ol>` : `<div class="table-wrap"><table class="sd-table"><thead><tr><th>${esc(d.outcomeCols[0])}</th><th>${esc(d.outcomeCols[1])}</th></tr></thead>
          <tbody>${d.outcomes.map(([a, b]) => `<tr><td><b>${esc(a)}</b></td><td>${esc(b)}</td></tr>`).join('')}</tbody></table></div>`}
        ${d.standard ? `<p class="note">${esc(d.standard)}</p>` : ''}`)}
      ${d.oneSheet ? sec('02', 'What the President expects', 'President', `
        <div class="table-wrap"><table class="sd-table"><thead><tr><th>Expectation</th><th>How we measure it</th><th>Target</th></tr></thead>
          <tbody>${objs.map((o, i) => { const k = S.state.kpis.find((x) => x.objective === o.id); return `<tr><td><b>${i + 1}. ${esc(o.title)}</b>${o.detail ? ` — ${esc(o.detail)}` : ''}</td><td>${esc(k?.how || '')}</td><td>${esc(k ? kpiTarget(k) : '')}</td></tr>`; }).join('')}</tbody></table></div>
        <div class="sd-focus"><h3>Please bring back to me</h3><ol class="sd-bring">${d.bringBack.map(([a, b]) => `<li><b>${esc(a)}:</b> ${esc(b)}</li>`).join('')}</ol><p>${esc(d.focusNote)}</p></div>`) : sec('02', 'What needs to improve', `President and ${exTitle}`, `
        <div class="table-wrap"><table class="sd-table"><thead><tr><th>Priority</th><th>${esc(d.improveCol)}</th><th>Desired result</th></tr></thead>
          <tbody>${d.improve.map(([a, b, c]) => `<tr><td><b>${esc(a)}</b></td><td>${esc(b)}</td><td>${esc(c)}</td></tr>`).join('')}</tbody></table></div>
        <div class="sd-focus"><h3>Proposed Q1 focus</h3><ol>${objs.map((o) => `<li>${esc(o.title)}</li>`).join('')}</ol><p>${esc(d.focusNote)}</p></div>
        ${d.central ? `<div class="sd-callout"><h3>Keep the outcome central</h3><p>${esc(d.central)}</p></div>` : ''}`)}
      ${sec('03', d.oneSheet ? 'Quarterly goals' : 'Quarterly execution plan', `${exTitle} and ${lead?.title || 'department lead'}`, `
        <p class="muted">Q1 2027 · ${d.oneSheet ? 'the example plan from the President’s one-sheet (for guidance only)' : 'monthly deliverables with measurable completion criteria'}. January deliverables belong to the department lead; February and March are assigned to the team.</p>
        <div class="table-wrap"><table class="sd-table sd-plan"><thead><tr><th>Goal</th><th>January 31</th><th>February 28</th><th>March 31</th></tr></thead><tbody>${plan}</tbody></table></div>`)}
      ${sec('04', d.oneSheet ? 'Monthly report: results' : 'Measuring departmental excellence', `${exTitle} and ${lead?.title || 'department lead'} propose targets; leadership approves`, `
        <p class="muted">Task completion measures implementation. These measures show whether ${esc(d.name)} is achieving its purpose. All targets are illustrative.</p>
        <div class="table-wrap"><table class="sd-table"><thead><tr><th>Performance measure</th><th>How it is measured</th><th>Sample target</th><th class="n">Now</th></tr></thead><tbody>${kpis}</tbody></table></div>
        <div class="sd-two"><div><h3>${d.oneSheet ? 'What the monthly report contains' : 'Baseline'}</h3><p>${esc(d.baseline)}</p></div><div><h3>Reporting frequency</h3><p>${esc(d.frequency)}</p></div></div>`)}
      ${sec('05', 'Reporting and decisions', ex ? `Committee → President → ${exTitle} → ${lead?.title || 'department lead'}` : 'Committee → President → Treasurer / CFO', `
        <h3 class="sd-sub">President’s report · January 2027</h3>
        <div class="table-wrap"><table class="sd-table"><thead><tr><th>Quarterly priority</th><th>January deliverable</th><th>Status</th></tr></thead><tbody>${janRows}</tbody></table></div>
        <div class="sd-stats">
          <div><span>Quarter execution</span><b>${q.done} of ${q.total}</b><small>${round((q.done / (q.total || 1)) * 100)}%</small></div>
          <div><span>January deliverables</span><b>${jan.done} of ${jan.total}</b><small>${round((jan.done / (jan.total || 1)) * 100)}%</small></div>
          <div><span>Outcome KPIs</span><b>${scored ? pctOrDash(S.departmentMetrics(id).outcome) : 'Baseline pending'}</b><small>${scored} of ${S.state.kpis.filter((k) => k.department === id).length} measures scored</small></div>
        </div>
        <div class="sd-two">
          <div><h3>Reporting flow</h3><ol class="sd-flow">${flow.map(([who, what]) => `<li><b>${esc(who)}</b><span>${esc(what)}</span></li>`).join('')}</ol></div>
          <div><h3>Committee decisions</h3><p>${esc(d.committee)}</p></div>
        </div>`)}`;
  }

  // The earlier strategy map: objectives grouped under the three pillars.
  function pillarMap() {
    const known = (xs) => avg(xs.filter((x) => x !== null));
    const cols = S.state.pillars.map((p) => {
      const os = S.state.objectives.filter((o) => o.pillar === p.id);
      return `<section class="pillar-col" style="--pc:${p.color}">
        <header><h2><span class="dot" style="--dot:${p.color}"></span>${esc(p.name)}</h2><div class="pc-nums"><span><i class="impl"></i>${round(avg(os.map((o) => S.implementation(o.id))))}% implementation</span><span><i class="out"></i>${round(known(os.map((o) => S.outcome(o.id))))}% outcome</span></div></header>
        ${os.map((o) => objectiveRow(o, true)).join('') || '<p class="muted">No objectives.</p>'}
      </section>`;
    }).join('');
    return `<p class="muted sd-mapnote">How every department’s Q1 priorities connect to the three long-term pillars.</p><div class="pillar-cols">${cols}</div>`;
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
          <header class="thread-head"><h2># ${esc(ch?.name)}</h2><span class="muted">${ch?.id === 'leadership' ? 'President, executives and department heads' : 'Department team'}</span></header>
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
      const open = isLeader() ? false : u.department === d.id;
      return `<details class="dept-card" ${open ? 'open' : ''} style="--pc:${U.DEPT_COLOR[d.id]}">
        <summary>
          <span class="dc-name"><span class="dot" style="--dot:${U.DEPT_COLOR[d.id]}"></span>${esc(d.name)}</span>
          <span class="dc-head">${avatar(head)}<span><b>${esc(head?.name)}</b><small>${esc(head?.title)}</small></span></span>
          <span class="dc-foot"><span>${staff.length} staff</span><span>Reports to ${esc(S.reportsTo(head)?.name || '')}</span>${icon('down', 'obj-chev')}</span>
        </summary>
        <ul class="staff">${staff.map((p) => {
          const tasks = S.state.tasks.filter((t) => t.owner === p.id);
          const counts = showCounts ? `<span class="sc">${tasks.filter((t) => t.status !== 'completed').length} open${tasks.filter(S.isOverdue).length ? ` · <b class="late">${tasks.filter(S.isOverdue).length} overdue</b>` : ''}</span>` : '';
          return `<li>${avatar(p, 'sm')}<span><b>${esc(p.name)}</b><small>${esc(p.title)}</small></span>${counts}</li>`;
        }).join('')}</ul>
      </details>`;
    }).join('');
    return `
      ${pageHead('Team', 'Who leads each part of Eden Valley: the President, three executives and the Treasurer / CFO, then nine department heads.')}
      <div class="org">
        <div class="org-top"><div class="org-pres">${avatar(pres, 'lg')}<b>${esc(pres.name)}</b><small>President</small></div></div>
        <div class="org-line" aria-hidden="true"></div>
        <div class="org-execs">${S.state.people.filter((p) => p.role === 'executive').map((p) => `<div class="org-exec">${avatar(p)}<span><b>${esc(p.name)}</b><small>${esc(p.title)}</small><em>${esc(deptList(p.oversees || []))}</em></span></div>`).join('')}
          <div class="org-exec">${avatar(headOf('finance'))}<span><b>${esc(headOf('finance')?.name)}</b><small>Treasurer / CFO</small><em>Finance · reports directly to the President</em></span></div></div>
        <div class="org-line" aria-hidden="true"></div>
        <div class="dept-grid">${depts}</div>
      </div>`;
  }

  // =========================================================
  // MAIL (internal email)
  // =========================================================
  const FOLDERS = [['inbox', 'Inbox', 'inbox'], ['starred', 'Starred', 'star'], ['sent', 'Sent', 'send'], ['archive', 'Archive', 'archive']];

  function fmtMailTime(iso, long = false) {
    const d = U.toDate(iso);
    const sameDay = d.toDateString() === D.now().toDateString();
    if (sameDay && !long) return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
    const date = d.toLocaleDateString(undefined, { weekday: long ? 'short' : undefined, month: 'short', day: 'numeric' });
    return long ? `${date}, ${d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}` : date;
  }

  function namesList(ids, max = 3) {
    const u = me();
    const sorted = [...ids].sort((a, b) => (a === u.id ? -1 : b === u.id ? 1 : 0));
    const names = sorted.map((id) => (id === u.id ? 'me' : personName(id)));
    if (names.length <= max) return names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0] || '';
    return `${names.slice(0, max - 1).join(', ')} and ${names.length - max + 1} others`;
  }

  function threadRow(t, openId, folderName) {
    const u = me();
    const unread = S.threadUnread(t);
    const starred = !!S.mailbox(u.id).starred[t.id];
    const lastOther = [...t.msgs].reverse().find((m) => m.from !== u.id);
    const showTo = folderName === 'sent' || !lastOther;
    const lead = showTo ? S.person(t.last.to[0]) : S.person(lastOther.from);
    const who = showTo ? 'To ' + namesList(t.last.to, 2) : personName(lastOther.from);
    const snippet = t.last.body.replace(/\s+/g, ' ').slice(0, 110);
    return `<li class="thread-item">
      <a href="#mail-${esc(t.id)}" class="thread-row ${unread ? 'unread' : ''} ${t.id === openId ? 'on' : ''}" ${t.id === openId ? 'aria-current="true"' : ''}>
        ${avatar(lead)}
        <span class="mt-main">
          <span class="mt-top"><b class="mt-who">${esc(who)}</b>${t.msgs.length > 1 ? `<span class="mt-n">${t.msgs.length}</span>` : ''}<time>${esc(fmtMailTime(t.last.at))}</time></span>
          <span class="mt-subj">${unread ? '<span class="unread-dot" aria-label="Unread"></span>' : ''}${esc(t.subject)}</span>
          <span class="mt-snip">${esc(snippet)}</span>
        </span>
      </a>
      <button type="button" class="star-btn ${starred ? 'on' : ''}" data-action="mail-star" data-id="${esc(t.id)}" aria-pressed="${starred}" aria-label="${starred ? 'Remove star' : 'Star'}: ${esc(t.subject)}">${icon('star')}</button>
    </li>`;
  }

  function readerHtml(t) {
    const u = me();
    const box = S.mailbox(u.id);
    const starred = !!box.starred[t.id];
    const archived = !!box.archived[t.id];
    const folderLabel = FOLDERS.find((f) => f[0] === V.mailFolder)?.[1] || 'Inbox';
    // Earlier messages fold to one line; the latest is open.
    const msgs = t.msgs.map((m, i) => {
      const p = S.person(m.from);
      const isLast = i === t.msgs.length - 1;
      return `<li><details class="mail-msg" ${isLast ? 'open' : ''}>
        <summary>
          ${avatar(p)}
          <div class="mm-who"><b>${esc(p?.name)}</b> <small>${esc(p?.title)}</small><span class="mm-to">to ${esc(namesList(m.to))}</span><span class="mm-snip">${esc(m.body.replace(/\s+/g, ' ').slice(0, 120))}</span></div>
          <time datetime="${esc(m.at)}">${esc(fmtMailTime(m.at, true))}</time>
        </summary>
        <div class="mail-body">${esc(m.body)}</div>
      </details></li>`;
    }).join('');
    const last = t.last;
    const others = new Set([last.from, ...last.to].filter((id) => id !== u.id));
    return `
      <header class="reader-head">
        <a href="#mail" class="back-link reader-back">← ${esc(folderLabel)}</a>
        <h2>${esc(t.subject)}</h2>
        <div class="reader-tools">
          <button type="button" class="icon-btn star-btn ${starred ? 'on' : ''}" data-action="mail-star" data-id="${esc(t.id)}" aria-pressed="${starred}" aria-label="${starred ? 'Remove star' : 'Star'}">${icon('star')}</button>
          <button type="button" class="btn ghost sm" data-action="mail-archive" data-id="${esc(t.id)}" data-on="${archived ? '0' : '1'}">${icon(archived ? 'inbox' : 'archive')}${archived ? 'Move to inbox' : 'Archive'}</button>
        </div>
      </header>
      <ol class="mail-msgs">${msgs}</ol>
      <footer class="reader-actions">
        <button type="button" class="btn secondary" data-action="mail-reply" data-id="${esc(last.id)}">${icon('reply')}Reply</button>
        ${others.size > 1 ? `<button type="button" class="btn secondary" data-action="mail-reply-all" data-id="${esc(last.id)}">${icon('replyAll')}Reply all</button>` : ''}
        <button type="button" class="btn ghost" data-action="mail-forward" data-id="${esc(last.id)}">${icon('forward')}Forward</button>
      </footer>`;
  }

  function mailPage(sub) {
    if (!FOLDERS.some((f) => f[0] === V.mailFolder)) V.mailFolder = 'inbox';
    const f = V.mailFolder;
    const list = S.folder(f);
    const open = sub ? S.thread(sub) : null;
    const unread = S.unreadMail();
    const label = FOLDERS.find((x) => x[0] === f)[1];
    const emptyText = { inbox: 'New email from your colleagues will appear here.', starred: 'Star an email to keep it handy here.', sent: 'Email you send will appear here.', archive: 'Archived email is kept here.' }[f];
    return `
      ${pageHead('Mail', 'Internal email between Eden Valley staff. It stays inside this system.', `<button type="button" class="btn primary" data-action="compose">${icon('pen')}<span>Write email</span></button>`)}
      <div class="mail ${open ? 'reading' : ''}">
        <nav class="folders" aria-label="Mail folders">${FOLDERS.map(([id, name, ic]) => `
          <button type="button" class="${id === f ? 'on' : ''}" data-action="mail-folder" data-folder="${id}" ${id === f ? 'aria-current="true"' : ''}>${icon(ic)}<span>${name}</span>${id === 'inbox' && unread ? `<span class="badge">${unread}</span>` : ''}</button>`).join('')}
        </nav>
        <section class="mail-list card flush" aria-label="${esc(label)}">
          <header class="list-head"><h2>${esc(label)}</h2><span class="muted">${list.length} ${list.length === 1 ? 'conversation' : 'conversations'}</span></header>
          ${list.length ? `<ul class="threads">${list.map((t) => threadRow(t, sub, f)).join('')}</ul>` : empty(`Nothing in ${label.toLowerCase()}`, emptyText)}
        </section>
        <section class="reader card flush" aria-label="Email">
          ${open ? readerHtml(open) : `<div class="reader-empty">${icon('mail')}<b>Choose an email to read it</b><span>Or select Write email to start a new one.</span></div>`}
        </section>
      </div>`;
  }

  // Recipient groups expand to people when the email is sent.
  function mailGroups() {
    const people = S.state.people;
    return [
      { id: 'g:all', label: 'All staff', sub: `Everyone at Eden Valley · ${people.length} people`, ids: people.map((p) => p.id) },
      { id: 'g:leadership', label: 'Leadership', sub: 'President, executives and department heads', ids: people.filter((p) => p.role !== 'staff').map((p) => p.id) },
      ...S.state.departments.map((d) => {
        const ids = people.filter((p) => p.department === d.id).map((p) => p.id);
        return { id: 'g:' + d.id, label: `${d.name} team`, sub: `${ids.length} people`, ids };
      })
    ];
  }
  function recipientOptions() {
    const u = me();
    return [
      ...mailGroups().map((g) => ({ id: g.id, label: g.label, sub: g.sub, group: true, search: (g.label + ' ' + g.sub).toLowerCase() })),
      ...S.state.people.filter((p) => p.id !== u.id).map((p) => ({ id: p.id, label: p.name, sub: p.title, person: p, search: (p.name + ' ' + p.title + ' ' + (S.account(p.id)?.email || '') + ' ' + deptName(p.department)).toLowerCase() }))
    ];
  }
  function expandRecipients(values) {
    const groups = mailGroups();
    return [...new Set(values.flatMap((v) => (v.startsWith('g:') ? groups.find((g) => g.id === v)?.ids || [] : [v])))];
  }

  function openCompose({ to = [], subject = '', body = '', thread = '', title = 'New email' } = {}) {
    const opts = recipientOptions();
    const byId = (id) => opts.find((o) => o.id === id);
    U.openDialog({
      title,
      wide: true,
      body: `<form data-form="mail" class="stack-form compose" data-thread="${esc(thread)}">
        <div class="field">
          <span id="to-label">To</span>
          <div class="rcpt" id="rcpt">
            <input id="rcpt-input" type="text" autocomplete="off" placeholder="Type a name, department or team" aria-labelledby="to-label" role="combobox" aria-expanded="false" aria-controls="rcpt-sugg" aria-autocomplete="list">
          </div>
          <ul id="rcpt-sugg" class="rcpt-sugg" role="listbox" hidden></ul>
        </div>
        <label class="field"><span>Subject</span><input name="subject" maxlength="160" value="${esc(subject)}"></label>
        <label class="field"><span>Message</span><textarea name="body" rows="9">${esc(body)}</textarea></label>
        <div class="form-actions"><button type="button" class="btn ghost" data-close>Cancel</button><button type="submit" class="btn primary">${icon('send')}Send</button></div>
      </form>`,
      onMount(dlg) {
        const box = dlg.querySelector('#rcpt');
        const input = dlg.querySelector('#rcpt-input');
        const list = dlg.querySelector('#rcpt-sugg');
        let chosen = to.filter((id) => byId(id));
        let hits = [];
        let active = 0;
        const draw = () => {
          box.querySelectorAll('.rchip').forEach((el) => el.remove());
          chosen.forEach((id) => {
            const o = byId(id);
            input.insertAdjacentHTML('beforebegin', `<span class="rchip ${o.group ? 'group' : ''}">${o.group ? icon('team') : ''}${esc(o.label)}<button type="button" data-rm="${esc(id)}" aria-label="Remove ${esc(o.label)}">${icon('close')}</button><input type="hidden" name="to" value="${esc(id)}"></span>`);
          });
        };
        const close = () => { list.hidden = true; input.setAttribute('aria-expanded', 'false'); };
        const show = () => {
          const q = input.value.trim().toLowerCase();
          hits = opts.filter((o) => !chosen.includes(o.id) && (q ? o.search.includes(q) : o.group)).slice(0, 8);
          active = 0;
          if (!hits.length) { list.innerHTML = q ? `<li class="sr-none">No one matches “${esc(input.value.trim())}”</li>` : ''; list.hidden = !q; return; }
          list.innerHTML = hits.map((o, i) => `<li role="option" data-i="${i}" class="${i === active ? 'active' : ''}">${o.group ? `<span class="rs-ic">${icon('team')}</span>` : avatar(o.person, 'sm')}<span><b>${esc(o.label)}</b><small>${esc(o.sub)}</small></span></li>`).join('');
          list.hidden = false;
          input.setAttribute('aria-expanded', 'true');
        };
        const add = (o) => { if (!o) return; chosen.push(o.id); input.value = ''; draw(); close(); input.focus(); };
        input.addEventListener('input', show);
        input.addEventListener('focus', show);
        input.addEventListener('blur', () => setTimeout(close, 150));
        input.addEventListener('keydown', (e) => {
          if (e.key === 'Escape' && !list.hidden) { e.preventDefault(); e.stopPropagation(); close(); return; }
          const items = list.querySelectorAll('[role=option]');
          if (e.key === 'ArrowDown' && items.length) { e.preventDefault(); active = Math.min(items.length - 1, active + 1); }
          else if (e.key === 'ArrowUp' && items.length) { e.preventDefault(); active = Math.max(0, active - 1); }
          else if ((e.key === 'Enter' || e.key === 'Tab' || e.key === ',') && !list.hidden && hits[active] && input.value.trim()) { e.preventDefault(); add(hits[active]); return; }
          else if (e.key === 'Enter') { e.preventDefault(); return; }
          else if (e.key === 'Backspace' && !input.value && chosen.length) { chosen.pop(); draw(); return; }
          else return;
          items.forEach((el, i) => el.classList.toggle('active', i === active));
        });
        list.addEventListener('mousedown', (e) => e.preventDefault());
        list.addEventListener('click', (e) => { const li = e.target.closest('[data-i]'); if (li) add(hits[Number(li.dataset.i)]); });
        box.addEventListener('click', (e) => {
          const rm = e.target.closest('[data-rm]');
          if (rm) { chosen = chosen.filter((id) => id !== rm.dataset.rm); draw(); input.focus(); return; }
          if (e.target === box) input.focus();
        });
        draw();
        const focusEl = chosen.length ? (subject ? dlg.querySelector('textarea') : dlg.querySelector('[name=subject]')) : input;
        focusEl.setAttribute('autofocus', '');
      }
    });
  }

  function replyTo(messageId, mode) {
    const m = S.state.mail.find((x) => x.id === messageId);
    if (!m) return;
    const u = me();
    const t = S.thread(m.thread);
    const base = t.subject.replace(/^(re|fwd):\s*/i, '');
    if (mode === 'forward') {
      const quoted = `\n\n---------- Forwarded email ----------\nFrom: ${personName(m.from)}\nDate: ${fmtMailTime(m.at, true)}\nSubject: ${m.subject}\nTo: ${m.to.map(personName).join(', ')}\n\n${m.body}`;
      openCompose({ subject: 'Fwd: ' + base, body: quoted, title: 'Forward email' });
      return;
    }
    const to = mode === 'all' ? [m.from, ...m.to].filter((id) => id !== u.id) : (m.from === u.id ? m.to : [m.from]);
    openCompose({ to: [...new Set(to)], subject: 'Re: ' + base, thread: m.thread, title: mode === 'all' ? 'Reply all' : 'Reply' });
  }

  // =========================================================
  // ACCOUNTS (administrators) and MY ACCOUNT
  // =========================================================
  function accountStatus(a) {
    if (!a.active) return `<span class="pill st-idle">${icon('power')}Turned off</span>`;
    if (a.mustChange) return `<span class="pill st-submitted">${icon('key')}Temporary password</span>`;
    return `<span class="pill st-done">${icon('check')}Active</span>`;
  }

  function accountsPage() {
    if (!S.isAdmin()) {
      return `${pageHead('Accounts')}<div class="card">${empty('Only administrators can manage accounts', 'Please ask the Administration office if you need help with your account.')}</div>`;
    }
    const u = me();
    const order = ['president', 'head', 'staff'];
    const deptOrder = S.state.departments.map((d) => d.id);
    const people = [...S.state.people]
      .filter((p) => !V.acctDept || p.department === V.acctDept || (V.acctDept === 'leadership' && p.role !== 'staff'))
      .sort((a, b) => order.indexOf(a.role) - order.indexOf(b.role) || deptOrder.indexOf(a.department) - deptOrder.indexOf(b.department) || a.name.localeCompare(b.name));
    const all = Object.values(S.state.accounts);
    const rows = people.map((p) => {
      const a = S.account(p.id);
      const self = p.id === u.id;
      return `<tr>
        <td class="ac-person">${avatar(p, 'sm')}<span><b>${esc(p.name)}${a.admin ? ' <span class="admin-tag">Admin</span>' : ''}</b><small>${esc(p.title)}</small></span></td>
        <td class="ac-email">${esc(a.email)}</td>
        <td class="ac-dept">${['president', 'executive'].includes(p.role) ? 'Leadership' : esc(deptName(p.department))}</td>
        <td class="ac-status">${accountStatus(a)}</td>
        <td class="ac-last">${a.lastSignIn ? esc(U.timeAgo(a.lastSignIn)) : '<span class="muted">Never</span>'}</td>
        <td class="ac-actions">${self ? '<span class="muted">This is you</span>' : `
          <button type="button" class="btn ghost sm" data-action="acct-reset" data-id="${esc(p.id)}">${icon('key')}Reset password</button>
          <button type="button" class="btn ghost sm" data-action="acct-toggle" data-id="${esc(p.id)}">${icon('power')}${a.active ? 'Turn off' : 'Turn on'}</button>`}</td>
      </tr>`;
    }).join('');
    const chips = [['', 'Everyone'], ['leadership', 'Leadership'], ...S.state.departments.map((d) => [d.id, d.name])];
    return `
      ${pageHead('Accounts', `Who can sign in. ${all.length} accounts · ${all.filter((a) => a.active).length} active · ${all.filter((a) => a.admin).length} administrators.`, `<button type="button" class="btn primary" data-action="add-person">${icon('userPlus')}<span>Add person</span></button>`)}
      <div class="pill-tabs" role="group" aria-label="Filter by department">${chips.map(([id, name]) => `<button type="button" class="${(V.acctDept || '') === id ? 'on' : ''}" data-action="acct-dept" data-dept="${id}" aria-pressed="${(V.acctDept || '') === id}">${esc(name)}</button>`).join('')}</div>
      <div class="card flush table-scroll">
        <table class="acct-table">
          <thead><tr><th>Person</th><th>Email</th><th>Department</th><th>Status</th><th>Last sign-in</th><th><span class="sr-only">Actions</span></th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      <p class="acct-note">${icon('shield')}Passwords are never shown here. Resetting a password gives the person a temporary one, and they choose their own the first time they sign in.</p>`;
  }

  function showTempPassword(p, temp, created) {
    U.openDialog({
      title: created ? 'Account created' : 'Password reset',
      body: `<div class="stack-form">
        <p>${created ? `${esc(p.name)} can now sign in.` : `${esc(p.name)}’s old password no longer works.`} Give them these details in person or by phone.</p>
        <dl class="temp-pass">
          <div><dt>Email</dt><dd>${esc(S.account(p.id).email)}</dd></div>
          <div><dt>Temporary password</dt><dd><code id="temp-pw">${esc(temp)}</code> <button type="button" class="btn ghost sm" data-action="copy-temp">Copy</button></dd></div>
        </dl>
        <p class="muted">They will be asked to choose their own password the first time they sign in. This temporary password is shown only once.</p>
        <div class="form-actions"><button type="button" class="btn primary" data-close>Done</button></div>
      </div>`
    });
  }

  function openAddPerson() {
    U.openDialog({
      title: 'Add person',
      body: `<form data-form="add-person" class="stack-form">
        <label class="field"><span>Full name</span><input name="name" required maxlength="80" autofocus></label>
        <label class="field"><span>Job title</span><input name="title" required maxlength="80"></label>
        <label class="field"><span>Department</span><select name="department">${S.state.departments.map((d) => `<option value="${d.id}">${esc(d.name)}</option>`).join('')}</select></label>
        <label class="field"><span>Email <small>Optional</small></span><input name="email" type="email" placeholder="Made from their name if left empty"></label>
        <p class="hint">New people join as staff members. They get a temporary password to sign in for the first time.</p>
        <div class="form-actions"><button type="button" class="btn ghost" data-close>Cancel</button><button type="submit" class="btn primary">Create account</button></div>
      </form>`
    });
  }

  function confirmResetPassword(id) {
    const p = S.person(id);
    U.openDialog({
      title: 'Reset password?',
      body: `<p>${esc(p.name)}’s current password will stop working. You will get a temporary password to give them.</p>
        <div class="form-actions"><button type="button" class="btn ghost" data-close>Cancel</button><button type="button" class="btn primary" data-action="acct-reset-confirm" data-id="${esc(id)}">Reset password</button></div>`
    });
  }

  function openAccount() {
    const u = me();
    const a = S.account(u.id);
    U.openDialog({
      title: 'My account',
      kind: 'panel',
      body: `<div class="me-card">
          ${avatar(u, 'lg')}
          <div><b>${esc(u.name)}</b><small>${esc(u.title)}</small><span class="me-email">${icon('mail')}${esc(a.email)}</span>${a.admin ? `<span class="admin-tag">Administrator</span>` : ''}</div>
        </div>
        <form data-form="password" class="stack-form me-pass">
          <h3>Change password</h3>
          <label class="field"><span>Current password</span><input type="password" name="current" autocomplete="current-password" required></label>
          <label class="field"><span>New password <small>At least 8 characters</small></span><input type="password" name="next" autocomplete="new-password" minlength="8" required></label>
          <label class="field"><span>Repeat new password</span><input type="password" name="confirm" autocomplete="new-password" minlength="8" required></label>
          <div class="form-actions"><button type="submit" class="btn primary">Change password</button></div>
        </form>
        <div class="me-links">
          ${a.admin ? `<a href="#accounts" class="btn secondary" data-close>${icon('shield')}Manage accounts</a>` : ''}
          <button type="button" class="btn ghost" data-action="sign-out">${icon('logout')}Sign out</button>
        </div>`
    });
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
    monthly(form) {
      const f = new FormData(form);
      const dept = me().department, key = f.get('month');
      const before = S.departmentMetrics(dept).outcome;
      const values = {};
      S.state.kpis.filter((k) => k.department === dept).forEach((k) => { values[k.id] = f.get(k.id); });
      S.saveMonthly(dept, key, values);
      U.closeDialog();
      const after = S.departmentMetrics(dept).outcome;
      U.toast(key === S.monthKey() ? `${S.monthName(key)} numbers saved. Results reached ${round(before)}% → ${round(after)}%.` : `${S.monthName(key)} numbers saved.`);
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
    },
    mail(form) {
      const f = new FormData(form);
      const to = expandRecipients(f.getAll('to'));
      const m = S.sendMail({ to, subject: f.get('subject'), body: f.get('body'), thread: form.dataset.thread });
      U.closeDialog();
      V.mailFolder = form.dataset.thread ? V.mailFolder : 'sent';
      location.hash = '#mail-' + m.thread;
      U.toast(`Email sent to ${namesList(m.to, 2)}.`);
    },
    async password(form) {
      const f = new FormData(form);
      await S.changePassword(f.get('current') || '', f.get('next') || '', f.get('confirm') || '');
      U.closeDialog();
      U.toast('Your password has been changed.');
    },
    async 'add-person'(form) {
      const f = new FormData(form);
      const { person, temp } = await S.addPerson({ name: f.get('name'), title: f.get('title'), department: f.get('department'), email: f.get('email') });
      U.closeDialog(false);
      showTempPassword(person, temp, true);
    }
  };

  // Reminders go out as internal email from the person sending them (demo only, nothing leaves the site).
  function reminderMail(p, kind) {
    const first = U.firstName(p);
    const month = S.monthName(S.monthKey());
    if (kind === 'numbers') return { subject: `Reminder: ${month} numbers for ${deptName(p.department)}`, body: `Hi ${first},\n\nA friendly reminder to enter ${deptName(p.department)}'s numbers for ${month}. Open your dashboard and select "Enter ${month} numbers"; it only takes a few minutes, and the framework updates as soon as you save.\n\nThank you!` };
    if (kind === 'slipping') {
      const x = S.slipping().find((y) => y.department.id === p.department);
      return { subject: `Checking in on ${deptName(p.department)}`, body: `Hi ${first},\n\nI noticed ${deptName(p.department)} could use some attention this week:\n${(x ? x.reasons : ['Scores have dipped']).map((r) => '• ' + r).join('\n')}\n\nCould you reply with what's getting in the way and one or two steps you plan to take? Let me know if you need help.\n\nThank you!` };
    }
    const kindName = p.role === 'executive' ? 'consolidated' : p.role === 'head' ? 'department' : 'weekly';
    return { subject: `Reminder: ${kindName} report`, body: `Hi ${first},\n\nA friendly reminder to submit your ${kindName} report for the week of ${fmtDate(thisWeek())}.\n\nThank you!` };
  }
  function remind(personId, kind = 'report') {
    const p = S.person(personId);
    if (!p) return;
    S.sendMail({ to: [p.id], ...reminderMail(p, kind) });
    U.toast(`Reminder emailed to ${p.name}.`);
  }
  function remindAll(kind) {
    const ids = myDepts();
    const heads = kind === 'numbers' ? S.numbersMissing().filter((d) => ids.includes(d.id)).map((d) => d.head)
      : kind === 'slipping' ? S.slipping().filter((x) => ids.includes(x.department.id)).map((x) => x.department.head)
      : S.state.departments.filter((d) => ids.includes(d.id) && !reportIn(d.head, 'department')).map((d) => d.head);
    heads.forEach((id) => { const p = S.person(id); if (p) S.sendMail({ to: [p.id], ...reminderMail(p, kind) }); });
    U.toast(`${heads.length} reminder${heads.length === 1 ? '' : 's'} emailed.`);
  }

  window.EVViews = {
    V, resetViewState,
    home, dashboard, tasks: tasksPage, reports: reportsPage, strategy: strategyPage, chat: chatPage, team: teamPage,
    openTask, openNewTask, openReport, openKpi, remind, remindAll, forms,
    openMonthly, openFwDept, openBoardReport,
    myTaskAlerts, reportBadge, chatBadge, unreadIn,
    mountFramework,
    mail: mailPage, accounts: accountsPage, openCompose, replyTo, openAccount, openAddPerson, confirmResetPassword, showTempPassword
  };
})();

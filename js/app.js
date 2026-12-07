/* App shell: routing, sidebar, top bar, phone tab bar, person picker,
   search, guided demo and all delegated click / form handling. */
(function () {
  'use strict';

  const S = window.EVStore;
  const C = window.EVCharts;
  const U = window.EVUI;
  const V = window.EVViews;
  const { esc, icon, avatar } = U;

  S.init();
  S.session();

  const $ = (sel) => document.querySelector(sel);
  const me = () => S.user();
  const deptName = (id) => S.department(id)?.name || '';
  const isLeader = () => ['president', 'executive'].includes(me().role);
  const homeDash = () => (isLeader() ? '#dashboard' : '#dashboard-' + me().department);

  // ---------- Routing (plain hashes only) ----------
  const ROUTES = {
    home: { label: 'Home', icon: 'home', view: () => V.home() },
    dashboard: { label: 'Dashboard', icon: 'dashboard', view: (sub) => V.dashboard(sub) },
    tasks: { label: 'Tasks', icon: 'tasks', view: () => V.tasks() },
    reports: { label: 'Weekly reports', short: 'Reports', icon: 'reports', view: () => V.reports() },
    strategy: { label: 'Strategic direction', short: 'Direction', icon: 'strategy', view: (sub) => V.strategy(sub) },
    chat: { label: 'Team chat', icon: 'chat', view: () => V.chat() },
    team: { label: 'Team', icon: 'team', view: () => V.team() },
    accounts: { label: 'Accounts', icon: 'shield', view: () => V.accounts() }
  };
  // A short main menu for each role; everything else sits under "More".
  const navMain = () => (me().role === 'staff' ? ['home', 'tasks', 'reports'] : ['home', 'dashboard', 'tasks', 'reports']);
  const navMore = () => [...(me().role === 'staff' ? ['dashboard'] : []), 'strategy', 'chat', 'team', ...(S.isAdmin() ? ['accounts'] : [])];
  const nav = () => [...navMain(), ...navMore()];
  const navLabel = (key) => (me().role === 'staff' && key === 'tasks' ? 'My tasks' : me().role === 'staff' && key === 'reports' ? 'My weekly report' : ROUTES[key].label);
  let moreOpen = false;

  function parseHash() {
    const raw = location.hash.replace(/^#\/?/, '');
    const [route, ...rest] = raw.split(/[/-]/);
    return ROUTES[route] ? { route, sub: rest.join('-') || null } : { route: 'home', sub: null };
  }

  function go(hash) {
    if (location.hash === hash) render();
    else location.hash = hash;
  }

  // ---------- Badges ----------
  function badges() {
    return { tasks: V.myTaskAlerts().length, reports: V.reportBadge(), chat: V.chatBadge() };
  }
  const badge = (n) => (n ? `<span class="badge" aria-label="${n} waiting">${n}</span>` : '');

  // ---------- Sidebar ----------
  function sidebar(route, b) {
    const u = me();
    const showMore = moreOpen || navMore().includes(route);
    const link = (key) => {
      const r = ROUTES[key];
      const on = route === key;
      return `<a href="${key === 'dashboard' ? homeDash() : '#' + key}" class="${on ? 'on' : ''}" ${on ? 'aria-current="page"' : ''}>${icon(r.icon)}<span>${navLabel(key)}</span>${badge(b[key])}</a>`;
    };
    return `
      <div class="brand">
        <a href="#home" aria-label="Eden Valley home"><img src="assets/logo-white.png" alt="Eden Valley"></a>
        <span>Strategic plan 2023 to 2028</span>
      </div>
      <button type="button" class="profile" data-action="account" aria-label="My account (signed in as ${esc(u.name)})">
        ${avatar(u)}<span class="profile-text"><b>${esc(u.name)}</b><small>${esc(u.role === 'president' ? 'President' : u.title)}</small></span>${icon('chevron', 'profile-swap')}
      </button>
      <nav class="nav" aria-label="Main">
        ${navMain().map(link).join('')}
        <button type="button" class="nav-more" data-action="side-more" aria-expanded="${showMore}">${icon('more')}<span>More</span>${showMore ? '' : badge(b.chat)}${icon('chevron', 'nav-more-arrow')}</button>
        ${showMore ? navMore().map(link).join('') : ''}
        <button type="button" class="nav-more nav-tut" data-action="tutorials">${icon('play')}<span>Tutorials</span></button>
      </nav>
      <div class="side-foot">
        <button type="button" class="side-link" data-action="sign-out">${icon('logout')}Sign out</button>
        <button type="button" class="side-link" data-action="reset">${icon('refresh')}Reset demo data</button>
        <p class="sample-note">${icon('eye')}Sample data for the 2027 planning cycle, shown as of a sample date: January 29, 2027. Saved in this browser only; all names are fictional.</p>
      </div>`;
  }

  // ---------- Top bar ----------
  function topbar(route, sub) {
    const crumbs = [`<a href="#home">Home</a>`];
    if (route !== 'home') {
      if (route === 'dashboard' && sub && isLeader()) {
        crumbs.push(`<a href="#dashboard">Dashboard</a>`, `<span aria-current="page">${esc(deptName(sub))}</span>`);
      } else if (route === 'strategy' && sub && S.department(sub)) {
        crumbs.push(`<a href="#strategy-all">Strategic direction</a>`, `<span aria-current="page">${esc(deptName(sub))}</span>`);
      } else {
        crumbs.push(`<span aria-current="page">${ROUTES[route].label}</span>`);
      }
    }
    const title = route === 'dashboard' && sub ? deptName(sub) : ROUTES[route].label;
    return `
      <a href="#home" class="mob-logo" aria-label="Home"><img src="assets/logo.webp" alt="Eden Valley"></a>
      <nav class="crumbs" aria-label="Breadcrumb">${crumbs.join(`<span class="sep">›</span>`)}</nav>
      <span class="mob-title">${esc(title)}</span>
      <div class="search" role="search">
        ${icon('search')}
        <label class="sr-only" for="search">Search</label>
        <input id="search" type="search" autocomplete="off" placeholder="Search tasks, measures, people…" aria-controls="search-results" aria-expanded="false" aria-autocomplete="list">
        <kbd>/</kbd>
        <ul id="search-results" class="search-results" role="listbox" hidden></ul>
      </div>
      <button type="button" class="icon-btn mob-search" data-action="mobile-search" aria-label="Search">${icon('search')}</button>
      <button type="button" class="btn primary top-new" data-action="new-task">${icon('plus')}<span>New task</span></button>
      <button type="button" class="top-avatar" data-action="account" aria-label="My account">${avatar(me())}</button>`;
  }

  // ---------- Phone tab bar ----------
  function tabbar(route, b) {
    const items = me().role === 'staff' ? [['home', 'Home'], ['tasks', 'My tasks'], ['reports', 'My report']] : [['home', 'Home'], ['dashboard', 'Dashboard'], ['tasks', 'Tasks'], ['reports', 'Reports']];
    const moreOn = navMore().includes(route);
    return items.map(([key, label]) => `<a href="${key === 'dashboard' ? homeDash() : '#' + key}" class="${route === key ? 'on' : ''}" ${route === key ? 'aria-current="page"' : ''}>${icon(ROUTES[key].icon)}<span>${label}</span>${badge(b[key])}</a>`).join('')
      + `<button type="button" class="${moreOn ? 'on' : ''}" data-action="more">${icon('more')}<span>More</span>${badge(b.chat)}</button>`;
  }

  function openMore() {
    const b = badges();
    U.openDialog({
      kind: 'sheet',
      title: 'More',
      body: `<div class="sheet-list">
        ${me().role === 'staff' ? `<a href="${homeDash()}" data-close>${icon('dashboard')}Dashboard</a>` : ''}
        <a href="#chat" data-close>${icon('chat')}Team chat${badge(b.chat)}</a>
        <a href="#strategy" data-close>${icon('strategy')}Strategic direction</a>
        <a href="#team" data-close>${icon('team')}Team</a>
        ${S.isAdmin() ? `<a href="#accounts" data-close>${icon('shield')}Accounts</a>` : ''}
        <button type="button" data-action="account">${icon('user')}My account</button>
        <button type="button" data-action="sign-out">${icon('logout')}Sign out</button>
        <button type="button" data-action="tutorials">${icon('play')}Tutorials</button>
        <button type="button" data-action="reset">${icon('refresh')}Reset demo data</button>
        <p class="sample-note">${icon('eye')}Sample data, saved in this browser only. All names are fictional.</p>
      </div>`
    });
  }

  // ---------- Render ----------
  function render() {
    if (!S.session()) { showSignIn(); return; }
    if (S.account(me().id).mustChange) { showNewPassword(); return; }
    $('#welcome').hidden = true;
    document.body.classList.remove('welcome-open');

    const { route, sub } = parseHash();
    if (route === 'mail' && sub) S.markThreadRead(sub);

    // Opening a chat channel marks it read before badges are counted.
    if (route === 'chat') {
      const chans = S.channels();
      if (!chans.some((c) => c.id === V.V.channel)) V.V.channel = chans[0]?.id;
      markSeen(V.V.channel);
    }

    const b = badges();
    $('#sidebar').innerHTML = sidebar(route, b);
    $('#topbar').innerHTML = topbar(route, sub);
    $('#tabbar').innerHTML = tabbar(route, b);
    $('#app').innerHTML = ROUTES[route].view(sub);
    document.title = `${route === 'dashboard' && sub ? deptName(sub) : route === 'mail' && sub && S.thread(sub) ? S.thread(sub).subject : ROUTES[route].label} · Eden Valley Strategic Operations`;

    C.mount($('#app'));
    V.mountFramework($('#app'));
    bindSearch($('#search'), $('#search-results'));
    if (route === 'chat') {
      const box = $('#messages');
      if (box) box.scrollTop = box.scrollHeight;
    }
    if (route === 'mail' && sub) {
      const box = document.querySelector('.mail-msgs');
      if (box) box.scrollTop = box.scrollHeight;
    }
    renderTour();
  }

  function markSeen(channel) {
    if (!channel) return;
    const id = me().id;
    U.ui.seen[id] = U.ui.seen[id] || {};
    U.ui.seen[id][channel] = window.EVData.now().toISOString();
    U.saveUi();
  }

  // ---------- Person picker (welcome screen and dialog) ----------
  const ROLE_CARDS = [
    ['president', 'President', 'Sees the whole institution and every department’s results; reviews the executives’ consolidated reports and Finance’s report.', 'dashboard'],
    ['executive', 'Executive', 'Oversees several departments (General VP / COO, VP for Development & Advancement or Assistant to President) and reports to the President.', 'strategy'],
    ['head', 'Department head', 'Runs one department: delegates to staff, tracks its measures and reports to its executive.', 'team'],
    ['staff', 'Staff member', 'Works on assigned tasks, updates progress and writes a weekly report.', 'tasks']
  ];

  function pickerHtml(step = 'role', role = null, dept = null) {
    if (step === 'role') {
      return `<div class="picker" data-step="role">
        <div class="role-cards">${ROLE_CARDS.map(([id, title, text, ic]) => `
          <button type="button" class="role-card" data-pick-role="${id}">
            <span class="rc-ic">${icon(ic)}</span><b>${title}</b><span>${text}</span>${icon('arrow', 'rc-go')}
          </button>`).join('')}</div>
      </div>`;
    }
    if (step === 'exec') {
      return `<div class="picker" data-step="exec">
        <button type="button" class="back-link" data-pick-back="role">← Back</button>
        <h3>Which executive?</h3>
        <div class="person-picks">${S.state.people.filter((p) => p.role === 'executive').map((p) => `
          <button type="button" class="person-pick" data-pick-person="${p.id}">${avatar(p)}<span><b>${esc(p.name)}</b><small>${esc(p.title)} · ${esc((p.oversees || []).map(deptName).join(', '))}</small></span></button>`).join('')}</div>
      </div>`;
    }
    if (step === 'dept') {
      return `<div class="picker" data-step="dept" data-role="${role}">
        <button type="button" class="back-link" data-pick-back="role">← Back</button>
        <h3>Which department?</h3>
        <div class="dept-picks">${S.state.departments.map((d) => `
          <button type="button" class="dept-pick" data-pick-dept="${d.id}" style="--pc:${U.DEPT_COLOR[d.id]}">
            <span class="dot" style="--dot:${U.DEPT_COLOR[d.id]}"></span><b>${esc(d.name)}</b>${role === 'head' ? `<small>${esc(S.person(d.head).name)}</small>` : ''}
          </button>`).join('')}</div>
      </div>`;
    }
    const staff = S.state.people.filter((p) => p.role === 'staff' && p.department === dept);
    return `<div class="picker" data-step="person" data-role="${role}" data-dept="${dept}">
      <button type="button" class="back-link" data-pick-back="dept">← Back</button>
      <h3>Who are you in ${esc(deptName(dept))}?</h3>
      <div class="person-picks">${staff.map((p) => `
        <button type="button" class="person-pick" data-pick-person="${p.id}">${avatar(p)}<span><b>${esc(p.name)}</b><small>${esc(p.title)}</small></span></button>`).join('')}</div>
    </div>`;
  }

  // ---------- Sign-in screen ----------
  function showSignIn(message = '') {
    const w = $('#welcome');
    w.hidden = false;
    document.body.classList.add('welcome-open');
    $('#tour').innerHTML = '';
    w.innerHTML = `
      <div class="welcome-inner signin">
        <img class="welcome-logo" src="assets/logo.webp" alt="Eden Valley Institute of Wellness">
        <div class="signin-grid">
          <section class="signin-card" aria-labelledby="signin-h">
            <h1 id="signin-h">Sign in</h1>
            <p class="lede">Strategic Operations for Eden Valley staff.</p>
            <form id="signin-form" class="stack-form" novalidate>
              <label class="field"><span>Work email</span><input type="email" name="email" autocomplete="username" placeholder="name@eden-valley.org" required></label>
              <div class="field">
                <span><label for="signin-pw">Password</label></span>
                <div class="pw-wrap"><input id="signin-pw" type="password" name="password" autocomplete="current-password" required><button type="button" class="pw-toggle" data-action="toggle-pw" aria-label="Show password" aria-pressed="false">${icon('eye')}</button></div>
              </div>
              <label class="check"><input type="checkbox" name="remember" checked> Keep me signed in on this device</label>
              <p class="form-error" role="alert" ${message ? '' : 'hidden'}>${esc(message)}</p>
              <button type="submit" class="btn primary full">${icon('lock')}Sign in</button>
              <button type="button" class="link-btn" data-action="forgot">Forgot your password?</button>
            </form>
          </section>
          <section class="demo-accounts" aria-labelledby="demo-h">
            <h2 id="demo-h">Try a demo account</h2>
            <p>Every demo account uses the password <code>${esc(S.DEMO_PASSWORD)}</code>. Choose a role to sign in as that person.</p>
            <div id="welcome-picker">${pickerHtml()}</div>
            <button type="button" class="btn secondary" data-action="tour-start">${icon('play')}Or take the 5-minute guided demo</button>
          </section>
        </div>
        <p class="sample-note">${icon('eye')}This is a demonstration with sample data. Accounts, passwords and email are saved in this browser only, and all names are fictional.</p>
      </div>`;
    const form = $('#signin-form');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = new FormData(form);
      const err = form.querySelector('.form-error');
      const btn = form.querySelector('[type=submit]');
      btn.disabled = true;
      try {
        const id = await S.signIn(f.get('email'), f.get('password'));
        S.startSession(id, f.get('remember') === 'on');
        V.resetViewState();
        U.ui.onboarded = true;
        U.saveUi();
        if (location.hash !== '#home') history.replaceState(null, '', '#home');
        render();
        if (!S.account(id).mustChange) U.toast(`Welcome, ${U.firstName(S.person(id))}.`);
      } catch (ex) {
        err.textContent = ex.message;
        err.hidden = false;
        btn.disabled = false;
        form.querySelector('[name=password]').select();
      }
    });
    if (!message) form.querySelector('[name=email]').focus();
  }

  // First sign-in with a temporary password: choose a new one before going on.
  function showNewPassword() {
    const w = $('#welcome');
    w.hidden = false;
    document.body.classList.add('welcome-open');
    w.innerHTML = `
      <div class="welcome-inner signin">
        <img class="welcome-logo" src="assets/logo.webp" alt="Eden Valley Institute of Wellness">
        <section class="signin-card solo" aria-labelledby="np-h">
          <h1 id="np-h">Choose your password</h1>
          <p class="lede">Welcome, ${esc(U.firstName(me()))}. You signed in with a temporary password, so please choose your own.</p>
          <form id="np-form" class="stack-form">
            <label class="field"><span>New password <small>At least 8 characters</small></span><input type="password" name="next" autocomplete="new-password" minlength="8" required autofocus></label>
            <label class="field"><span>Repeat new password</span><input type="password" name="confirm" autocomplete="new-password" minlength="8" required></label>
            <p class="form-error" role="alert" hidden></p>
            <button type="submit" class="btn primary full">Save and continue</button>
            <button type="button" class="link-btn" data-action="sign-out">Sign out</button>
          </form>
        </section>
      </div>`;
    const form = $('#np-form');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = new FormData(form);
      try {
        await S.changePassword('', f.get('next'), f.get('confirm'));
        render();
        U.toast('Password saved. Welcome to Strategic Operations.');
      } catch (ex) {
        const err = form.querySelector('.form-error');
        err.textContent = ex.message;
        err.hidden = false;
      }
    });
    form.querySelector('[name=next]').focus();
  }

  // Full-screen framework for meetings and wall screens: hides the menus.
  function setPresenting(on) {
    document.body.classList.toggle('presenting', on);
    try {
      if (on && document.documentElement.requestFullscreen && !document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
      if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {});
    } catch (_) { /* full screen not allowed here: the menus are still hidden */ }
    render();
  }
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && document.body.classList.contains('presenting')) setPresenting(false);
  });

  function signOut() {
    document.body.classList.remove('presenting');
    U.closeDialog(false);
    if (U.ui.tour !== null) endTour();
    S.endSession();
    V.resetViewState();
    history.replaceState(null, '', '#home');
    render();
    U.toast('You are signed out.');
  }

  function openForgot() {
    U.openDialog({
      title: 'Forgot your password?',
      body: `<p>Please contact the Administration office. They can reset your password and give you a temporary one.</p>
        <p class="muted">In this demo, Hannah Cole (Administration Director) and Dr. Reyes can reset passwords from the Accounts page.</p>
        <div class="form-actions"><button type="button" class="btn primary" data-close>OK</button></div>`
    });
  }

  function pickerHost(el) { return el.closest('#welcome-picker, #dialog-picker'); }

  // A demo pick fills in the sign-in form and signs in with the demo password.
  function choosePerson(id) {
    const form = $('#signin-form');
    if (!form) return;
    form.querySelector('[name=email]').value = S.account(id).email;
    form.querySelector('[name=password]').value = S.DEMO_PASSWORD;
    form.requestSubmit();
  }

  // ---------- Search ----------
  function searchIndex() {
    const u = me();
    const items = [];
    nav().forEach((k) => items.push({ kind: 'Page', label: navLabel(k), attrs: `data-go="${k === 'dashboard' ? homeDash() : '#' + k}"` }));
    if (isLeader()) S.state.departments.filter((d) => S.canSeeDepartment(d.id)).forEach((d) => items.push({ kind: 'Dashboard', label: d.name, attrs: `data-go="#dashboard-${d.id}"` }));
    S.visibleTasks().forEach((t) => items.push({ kind: 'Task', label: t.title, extra: deptName(S.objective(t.objective).department), attrs: `data-action="open-task" data-id="${esc(t.id)}"` }));
    S.state.objectives.forEach((o) => items.push({ kind: 'Objective', label: o.title, extra: deptName(o.department), attrs: `data-action="open-objective" data-dept="${esc(o.department)}"` }));
    S.state.kpis.filter((k) => S.canSeeDepartment(k.department)).forEach((k) => items.push({ kind: 'Measure', label: k.name, extra: deptName(k.department), attrs: `data-go="#dashboard-${k.department}"` }));
    S.state.people.forEach((p) => items.push({ kind: 'Person', label: p.name, extra: p.title, attrs: `data-go="#team"` }));
    return items;
  }

  function bindSearch(input, list) {
    if (!input || !list) return;
    let active = -1;
    const close = () => { list.hidden = true; input.setAttribute('aria-expanded', 'false'); active = -1; };
    const highlight = () => list.querySelectorAll('[role=option]').forEach((el, i) => el.classList.toggle('active', i === active));

    input.addEventListener('input', () => {
      const q = input.value.trim().toLowerCase();
      if (!q) { close(); return; }
      const hits = searchIndex().filter((it) => (it.label + ' ' + (it.extra || '')).toLowerCase().includes(q)).slice(0, 8);
      list.innerHTML = hits.length
        ? hits.map((h, i) => `<li role="option" id="sr-${i}" ${h.attrs} tabindex="-1"><span class="sr-kind">${esc(h.kind)}</span><span class="sr-label">${esc(h.label)}</span>${h.extra ? `<small>${esc(h.extra)}</small>` : ''}</li>`).join('')
        : `<li class="sr-none">No matches for “${esc(input.value.trim())}”</li>`;
      list.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      active = hits.length ? 0 : -1;
      highlight();
    });
    input.addEventListener('keydown', (e) => {
      const opts = list.querySelectorAll('[role=option]');
      if (e.key === 'ArrowDown') { e.preventDefault(); active = Math.min(opts.length - 1, active + 1); highlight(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); active = Math.max(0, active - 1); highlight(); }
      else if (e.key === 'Enter' && opts[active]) { e.preventDefault(); opts[active].click(); }
      else if (e.key === 'Escape') { close(); input.blur(); }
    });
    input.addEventListener('blur', () => setTimeout(close, 150));
    list.addEventListener('mousedown', (e) => e.preventDefault());
    list.addEventListener('click', () => { input.value = ''; close(); });
  }

  function openMobileSearch() {
    U.openDialog({
      kind: 'sheet',
      title: 'Search',
      body: `<div class="search in-sheet" role="search">${icon('search')}<label class="sr-only" for="m-search">Search</label><input id="m-search" type="search" autocomplete="off" placeholder="Search tasks, measures, people…" autofocus><ul id="m-search-results" class="search-results" role="listbox" hidden></ul></div>`,
      onMount(dlg) {
        bindSearch(dlg.querySelector('#m-search'), dlg.querySelector('#m-search-results'));
        dlg.querySelector('#m-search-results').addEventListener('click', () => U.closeDialog(false));
      }
    });
  }

  // ---------- Guided demo ----------
  const OVERVIEW = [
    { who: 'daniel', hash: '#dashboard', target: '.score-row', title: 'The President’s view',
      text: 'Dr. Reyes sees the whole institution: how much planned work is done, whether results are moving, and which reports are in.' },
    { who: 'daniel', hash: '#dashboard-lifestyle', target: '.kpi-grid', title: 'One department up close',
      text: 'Each department has its own dashboard with its own measures and Q1 priorities. Here is the Lifestyle Center.' },
    { who: 'daniel', hash: '#strategy-lifestyle', target: '.sd-plan', title: 'Strategic direction',
      text: 'Every department’s purpose, Q1 plan and measures, laid out like the framework document. January deliverables belong to the director; February and March go to the team.' },
    { who: 'daniel', hash: '#tasks', target: '.dialog', title: 'Delegate to a department head',
      text: 'The President assigns a responsibility to the Lifestyle Center director. We filled in the form; select Create task.',
      open: () => V.openNewTask({ objective: 'o1', owner: 'grace', title: 'Brief leadership on the treatment protocols', description: 'Share the list of main treatments and the plan for the top 3 protocols with the leadership team.' }) },
    { who: 'grace', hash: '#tasks', target: '.dialog', title: 'The director delegates further',
      text: 'Grace Mendez breaks the work down and assigns a supporting task to Jonah on her team. Select Create task.',
      open: () => V.openNewTask({ objective: 'o1', owner: 'jonah', title: 'Gather research for the hydrotherapy protocol', description: 'Collect the scientific, biblical and Spirit of Prophecy sources for the hydrotherapy protocol.' }) },
    { who: 'jonah', hash: '#tasks', target: '.card.flush, .board', title: 'Staff complete the work',
      text: 'Jonah opens “Gather research for the hydrotherapy protocol” and selects Mark complete. Watch the department’s implementation go up.' },
    { who: 'jonah', hash: '#reports', tab: 'mine', target: '.grid-report form', title: 'Weekly report',
      text: 'Jonah writes a short weekly report for his department head. Fill in the two required boxes and select Submit report.' },
    { who: 'grace', hash: '#reports', tab: 'review', target: '.grid-report', title: 'Review, then report up',
      text: 'Grace reviews her team’s reports, then opens “My department report”. Its numbers are filled in for her. She submits it to Jonathan Pierce, the General VP / COO.' },
    { who: 'jonathan', hash: '#reports', tab: 'review', target: '.grid-report', title: 'The executive consolidates',
      text: 'Jonathan reviews the department reports from Education, Lifestyle Center and Administration, then sends one consolidated report to the President from “My consolidated report”.' },
    { who: 'daniel', hash: '#reports', tab: 'review', target: '.grid-report', title: 'The President closes the loop',
      text: 'Dr. Reyes reviews the executives’ consolidated reports and the Treasurer / CFO’s report. Back on the dashboard, the progress already reflects this week’s work.' }
  ];


  // ---------- Tutorials: one short guided demo for each task and report ----------
  const SAMPLE = { president: 'daniel', executive: 'jonathan', head: 'grace', staff: 'jonah' };
  const LIST = '.card.flush, .board';
  const objFor = (dept) => S.state.objectives.find((o) => o.department === dept)?.id;
  const myOpenTask = () => S.visibleTasks().find((t) => t.owner === me().id && t.status !== 'completed') || S.visibleTasks().find((t) => S.canEditTask(t) && t.status !== 'completed') || S.visibleTasks()[0];
  const openMyTask = () => { const t = myOpenTask(); if (t) V.openTask(t.id); };
  const openGivenTask = () => { const t = S.visibleTasks().find((x) => x.assignedBy === me().id) || S.visibleTasks()[0]; if (t) V.openTask(t.id); };
  const openFirstReport = () => {
    const r = S.state.reports.find((x) => S.canReviewReport(x)) || S.state.reports.find((x) => S.canSeeReport(x) && x.author !== me().id && x.status !== 'draft');
    if (r) V.openReport(r.id);
  };
  const newTaskSteps = (who, prefill, whoText) => [
    { who, hash: '#tasks', target: '.top-new', title: 'Start a new task', text: 'Select New task at the top of any page. On the next step we open the form for you.' },
    { who, hash: '#tasks', target: '.dialog', title: 'Fill in the form', text: `Give the task a short title and say what is needed. Choose the objective it supports and the due date. ${whoText} Then select Create task.`, open: () => V.openNewTask(prefill()) },
    { who, hash: '#tasks', target: LIST, title: 'Find it again', text: 'Your tasks are listed here. Select a task at any time to open it.' }
  ];
  const TUTORIALS = [
    { id: 'overview', group: 'Start here', title: 'The whole process in 10 steps', roles: ['president', 'executive', 'head', 'staff'], steps: OVERVIEW },

    { id: 'task-new-president', group: 'Tasks', title: 'Give a task to a department head', roles: ['president'],
      steps: newTaskSteps('daniel', () => ({ objective: objFor('lifestyle'), owner: 'grace', title: 'Bring the guest goal for the year', description: 'Bring the number of guests we aim for each session and for the year to our next meeting.' }), 'Under Assign to, choose the department head who will do it.') },
    { id: 'task-new-executive', group: 'Tasks', title: 'Give a task to a department head', roles: ['executive'],
      steps: newTaskSteps('jonathan', () => ({ objective: objFor('education'), owner: 'david', title: 'Send the draft syllabus', description: 'Send me the draft syllabus for the first subject before our Monday meeting.' }), 'Under Assign to, choose the head of one of your departments.') },
    { id: 'task-new-head', group: 'Tasks', title: 'Give a task to someone on my team', roles: ['head'],
      steps: newTaskSteps('grace', () => ({ objective: objFor('lifestyle'), owner: 'jonah', title: 'Print the sign-up cards', description: 'Print 50 Bible study sign-up cards for the next session.' }), 'Under Assign to, choose someone on your team, or yourself.') },
    { id: 'task-new-staff', group: 'Tasks', title: 'Add a task for myself', roles: ['staff'],
      steps: newTaskSteps('jonah', () => ({ objective: objFor('lifestyle'), title: 'Call guests who signed up for Bible studies', description: 'Call each guest from the last session who filled in a sign-up card.' }), 'A task you add is assigned to you.') },
    { id: 'task-update', group: 'Tasks', title: 'Update my progress on a task', roles: ['head', 'staff'], steps: [
      { hash: '#tasks', target: LIST, title: 'Open the task', text: 'Go to Tasks and select the task you worked on. On the next step we open one for you.' },
      { hash: '#tasks', target: '.dialog', title: 'Show how far you are', text: 'Move the Progress slider. Write a short note about what changed. Then select Save update.', open: openMyTask }
    ] },
    { id: 'task-complete', group: 'Tasks', title: 'Mark a task complete', roles: ['head', 'staff'], steps: [
      { hash: '#tasks', target: LIST, title: 'Open the finished task', text: 'Go to Tasks and select the task you finished. On the next step we open one for you.' },
      { hash: '#tasks', target: '.dialog', title: 'Mark it complete', text: 'Select Mark complete. The task moves to Completed and your department’s progress goes up right away.', open: openMyTask },
      { hash: '#tasks', chip: 'done', target: '.chips', title: 'See completed tasks', text: 'Select Completed to see everything that is finished.' }
    ] },
    { id: 'task-check', group: 'Tasks', title: 'Check on a task I gave', roles: ['president', 'executive'], steps: [
      { hash: '#tasks', chip: 'mine', target: '.chips', title: 'See the tasks you gave', text: 'Go to Tasks and select Assigned by me. The label on each task shows whether it is on track, overdue or completed.' },
      { hash: '#tasks', chip: 'mine', target: '.dialog', title: 'Read the updates', text: 'Select a task to open it. The progress and the owner’s notes are under Updates.', open: openGivenTask }
    ] },
    { id: 'task-overdue', group: 'Tasks', title: 'See overdue tasks', roles: ['president', 'executive', 'head', 'staff'], steps: [
      { hash: '#tasks', chip: 'overdue', target: '.chips', title: 'Overdue', text: 'Go to Tasks and select Overdue to see tasks past their due date.' },
      { hash: '#tasks', chip: 'week', target: '.chips', title: 'Due this week', text: 'Select Due this week to see what must be finished in the next seven days.' }
    ] },

    { id: 'report-weekly', group: 'Reports', title: 'Write my weekly report', roles: ['staff'], steps: [
      { hash: '#reports', tab: 'mine', target: '.grid-report form', title: 'Open your report', text: 'Select My weekly report in the menu. This one form is all you fill in each week.' },
      { hash: '#reports', tab: 'mine', target: '.grid-report form', title: 'Fill in two boxes', text: 'Write what you got done under Accomplishments, and what comes next under Next week’s plan. Challenges and Help needed are optional.' },
      { hash: '#reports', tab: 'mine', target: '.grid-report .form-actions', title: 'Send it', text: 'Select Submit report to send it to your department head. Select Save draft if you want to finish later.' },
      { hash: '#reports', tab: 'mine', target: '.grid-report aside', title: 'Read the reply', text: 'When your department head has read your report, their comment shows here under Feedback.' }
    ] },
    { id: 'report-review-staff', group: 'Reports', title: 'Review my team’s reports', roles: ['head'], steps: [
      { hash: '#reports', tab: 'review', target: '.grid-report', title: 'See what is waiting', text: 'Go to Weekly reports. Reports from your team wait under To review. Team this week shows who has not sent one yet.' },
      { hash: '#reports', tab: 'review', target: '.dialog', title: 'Read and reply', text: 'Select a report to open it. Read it, write a short comment, then select Mark reviewed.', open: openFirstReport }
    ] },
    { id: 'report-department', group: 'Reports', title: 'Send my department report', roles: ['head'], steps: [
      { hash: '#reports', tab: 'mine', target: '.grid-report form', title: 'Open your department report', text: 'Go to Weekly reports and select My department report. This week’s figures are already filled in from your tasks and measures.' },
      { hash: '#reports', tab: 'mine', target: '.grid-report .form-actions', title: 'Send it', text: 'Change anything you need to, then select Submit report. It goes to the executive over your department.' }
    ] },
    { id: 'report-numbers', group: 'Reports', title: 'Enter this month’s numbers', roles: ['head'], steps: [
      { hash: '#dashboard', target: '[data-action="monthly"]', title: 'Open the numbers form', text: 'Go to Dashboard and select the button to enter this month’s numbers. On the next step we open it for you.' },
      { hash: '#dashboard', target: '.dialog', title: 'Type each number', text: 'Type each measure as it stood at the end of the month, then select Save numbers. The dashboards update right away.', open: () => V.openMonthly() }
    ] },
    { id: 'report-review-dept', group: 'Reports', title: 'Review department reports', roles: ['executive'], steps: [
      { hash: '#reports', tab: 'review', target: '.grid-report', title: 'See what is waiting', text: 'Go to Weekly reports. Reports from your department heads wait under To review.' },
      { hash: '#reports', tab: 'review', target: '.dialog', title: 'Read and reply', text: 'Select a report to open it. Read it, write a short comment, then select Mark reviewed.', open: openFirstReport },
      { hash: '#reports', tab: 'departments', target: '.people-status', title: 'See who has reported', text: 'My departments shows which department reports are in. Select Remind beside one that is missing.' }
    ] },
    { id: 'report-consolidated', group: 'Reports', title: 'Send my consolidated report', roles: ['executive'], steps: [
      { hash: '#reports', tab: 'mine', target: '.grid-report form', title: 'Open your consolidated report', text: 'Go to Weekly reports and select My consolidated report. Each department’s January deliverables are already filled in.' },
      { hash: '#reports', tab: 'mine', target: '.grid-report .form-actions', title: 'Send it', text: 'Add your own notes, then select Submit report. It goes to the President.' }
    ] },
    { id: 'report-review-president', group: 'Reports', title: 'Review the executives’ reports', roles: ['president'], steps: [
      { hash: '#reports', tab: 'review', target: '.grid-report', title: 'See what is waiting', text: 'Go to Weekly reports. The executives’ consolidated reports and the Treasurer’s report wait under To review.' },
      { hash: '#reports', tab: 'review', target: '.dialog', title: 'Read and reply', text: 'Select a report to open it. Read it, write a short comment, then select Mark reviewed.', open: openFirstReport },
      { hash: '#reports', tab: 'departments', target: '.people-status', title: 'See who has reported', text: 'All departments shows which reports are in. Select Remind beside one that is missing.' }
    ] },
    { id: 'report-president', group: 'Reports', title: 'Download the President’s report', roles: ['president'], steps: [
      { hash: '#dashboard', target: '[data-action="board-report"]', title: 'Open the report', text: 'Go to Dashboard and select President’s report. On the next step we open it for you.' },
      { hash: '#dashboard', target: '.dialog', title: 'Download or print', text: 'Choose the quarter, then select Download to save the report, or Print or save as PDF.', open: () => V.openBoardReport() }
    ] },
    { id: 'report-remind', group: 'Reports', title: 'Send a reminder', roles: ['president', 'executive'], steps: [
      { hash: '#home', target: '#home-followup', title: 'See who is behind', text: 'On Home, Follow-up lists the reports and numbers that are still missing.' },
      { hash: '#home', target: '#home-followup', title: 'Remind them', text: 'Select Remind beside a name. The reminder shows on that person’s Home page.' }
    ] },
    { id: 'report-history', group: 'Reports', title: 'Read past reports', roles: ['president', 'executive', 'head', 'staff'], steps: [
      { hash: '#reports', tab: 'history', target: '.tabs', title: 'Open History', text: 'Go to Weekly reports and select History. Select any report to read it again.' }
    ] }
  ];
  const tutorial = () => TUTORIALS.find((t) => t.id === U.ui.tourId) || TUTORIALS[0];
  const tourSteps = () => tutorial().steps;
  const stepWho = (step) => step.who || SAMPLE[U.ui.tourRole] || 'daniel';
  const myTutorials = () => TUTORIALS.filter((t) => t.roles.includes(me().role));

  function openTutorials() {
    const groups = ['Start here', 'Tasks', 'Reports'];
    U.openDialog({
      kind: 'panel',
      title: 'Tutorials',
      body: `<p class="muted">Short step-by-step guides. Choose one and follow the gold box. Each uses a sample account, and you return to your own page at the end.</p>
        ${groups.map((g) => {
          const list = myTutorials().filter((t) => t.group === g);
          return list.length ? `<h3 class="sub-h">${g}</h3><div class="sheet-list tut-list">${list.map((t) => `<button type="button" data-action="tut-start" data-id="${t.id}">${icon('play')}<span>${esc(t.title)}</span><small>${t.steps.length} step${t.steps.length === 1 ? '' : 's'}</small></button>`).join('')}</div>` : '';
        }).join('')}`
    });
  }

  function startTour(id = 'overview') {
    if (!S.session()) S.startSession('daniel', false);
    U.ui.tourReturn = S.user().id;
    U.ui.tourRole = S.user().role;
    U.ui.tourId = TUTORIALS.some((t) => t.id === id) ? id : 'overview';
    U.ui.tour = 0;
    U.ui.onboarded = true;
    U.saveUi();
    runTourStep();
  }

  function runTourStep() {
    const step = tourSteps()[U.ui.tour];
    if (!step) { endTour(); return; }
    U.closeDialog(false);
    const who = stepWho(step);
    if (S.user().id !== who) { S.setUser(who); V.resetViewState(); }
    if (step.tab) V.V.reportTab = step.tab;
    if (step.chip) V.V.taskChip = step.chip;
    go(step.hash === '#dashboard' ? homeDash() : step.hash);
    if (step.open) setTimeout(() => { step.open(); renderTour(); }, 30);
  }

  function endTour(finished = false) {
    const back = U.ui.tourReturn;
    U.ui.tour = null;
    U.ui.tourReturn = null;
    U.saveUi();
    $('#tour').innerHTML = '';
    document.querySelectorAll('.tour-target').forEach((el) => el.classList.remove('tour-target'));
    U.closeDialog(false);
    if (S.session()) {
      if (back && S.person(back) && S.user().id !== back) S.setUser(back);
      V.resetViewState();
      go('#home');
      if (finished) U.toast('Tutorial finished. Open Tutorials any time to see another.');
    }
  }

  function renderTour() {
    const box = $('#tour');
    document.querySelectorAll('.tour-target').forEach((el) => el.classList.remove('tour-target'));
    if (U.ui.tour === null || U.ui.tour === undefined || !tourSteps()[U.ui.tour]) { box.innerHTML = ''; return; }
    const i = U.ui.tour;
    const steps = tourSteps();
    const step = steps[i];
    const who = S.person(stepWho(step));
    const target = document.querySelector(step.target);
    if (target) { target.classList.add('tour-target'); if (!step.open && target.scrollIntoView) target.scrollIntoView({ block: 'nearest' }); }
    const last = i === steps.length - 1;
    box.innerHTML = `
      <section class="tour-card" aria-label="Tutorial" aria-live="polite">
        <div class="tour-top"><span>${esc(tutorial().title)} · step ${i + 1} of ${steps.length}</span><button type="button" class="icon-btn sm" data-action="tour-exit" aria-label="Close tutorial">${icon('close')}</button></div>
        <div class="tour-bar"><span style="width:${((i + 1) / steps.length) * 100}%"></span></div>
        <div class="tour-who">${avatar(who, 'sm')}<span>Sample account: <b>${esc(who.name)}</b></span></div>
        <h2>${esc(step.title)}</h2>
        <p>${esc(step.text)}</p>
        <div class="tour-actions">
          <button type="button" class="btn ghost sm" data-action="tour-back" ${i === 0 ? 'disabled' : ''}>Back</button>
          <button type="button" class="btn primary sm" data-action="${last ? 'tour-finish' : 'tour-next'}">${last ? 'Finish' : 'Next'}${icon('arrow')}</button>
        </div>
      </section>`;
  }

  // ---------- Reset ----------
  function confirmReset() {
    U.openDialog({
      title: 'Reset demo data?',
      body: `<p>This puts all tasks, reports, measures and messages back to the original sample data in this browser.</p>
        <div class="form-actions"><button type="button" class="btn ghost" data-close>Cancel</button><button type="button" class="btn danger" data-action="reset-confirm">Reset</button></div>`
    });
  }

  // ---------- Click handling ----------
  document.addEventListener('click', (e) => {
    const goEl = e.target.closest('[data-go]');
    if (goEl) {
      e.preventDefault();
      if (U.dialogOpen()) U.closeDialog(false);
      go(goEl.dataset.go);
      return;
    }

    // Person picker steps
    const roleBtn = e.target.closest('[data-pick-role]');
    if (roleBtn) {
      const role = roleBtn.dataset.pickRole;
      if (role === 'president') choosePerson('daniel');
      else pickerHost(roleBtn).innerHTML = pickerHtml(role === 'executive' ? 'exec' : 'dept', role);
      focusPicker(roleBtn);
      return;
    }
    const deptBtn = e.target.closest('[data-pick-dept]');
    if (deptBtn) {
      const host = pickerHost(deptBtn);
      const role = deptBtn.closest('.picker').dataset.role;
      const dept = deptBtn.dataset.pickDept;
      if (role === 'head') choosePerson(S.department(dept).head);
      else { host.innerHTML = pickerHtml('person', role, dept); focusPicker(host); }
      return;
    }
    const personBtn = e.target.closest('[data-pick-person]');
    if (personBtn) { choosePerson(personBtn.dataset.pickPerson); return; }
    const backBtn = e.target.closest('[data-pick-back]');
    if (backBtn) {
      const host = pickerHost(backBtn);
      const p = backBtn.closest('.picker');
      host.innerHTML = backBtn.dataset.pickBack === 'role' ? pickerHtml('role') : pickerHtml('dept', p.dataset.role);
      focusPicker(host);
      return;
    }

    // Sheet links close the sheet before navigating
    const sheetLink = e.target.closest('.sheet-list a[href]');
    if (sheetLink) { U.closeDialog(false); return; }

    const el = e.target.closest('[data-action]');
    if (!el) return;
    const a = el.dataset.action;
    const VS = V.V;
    switch (a) {
      case 'open-task': V.openTask(el.dataset.id); break;
      case 'new-task': V.openNewTask(); break;
      case 'open-report': V.openReport(el.dataset.id); break;
      case 'update-kpi': V.openKpi(el.dataset.id); break;
      case 'remind': try { V.remind(el.dataset.person, el.dataset.kind || 'report'); render(); } catch (err) { U.toast(err.message, 'error'); } break;
      case 'remind-all': try { V.remindAll(el.dataset.kind); render(); } catch (err) { U.toast(err.message, 'error'); } break;
      case 'monthly': V.openMonthly(el.dataset.month); break;
      case 'fw-dept': V.openFwDept(el.dataset.id); break;
      case 'fw-quarter': VS.fwQuarter = Number(el.dataset.q); render(); break;
      case 'board-report': VS.reportQuarter = null; V.openBoardReport(); break;
      case 'report-quarter': VS.reportQuarter = Number(el.dataset.q); V.openBoardReport(); break;
      case 'report-print': {
        const fr = document.querySelector('.br-preview');
        try { fr.contentWindow.focus(); fr.contentWindow.print(); }
        catch (_) { U.toast('Printing is blocked here. Use Download, then print the file.', 'error'); }
        break;
      }
      case 'report-download':
        window.EVReport.download(Number(el.dataset.q)).then((r) => { if (r === 'saved') U.toast('President’s report downloaded. Open it to print or send.'); }).catch(() => U.toast('The download didn’t start. Please try again.', 'error'));
        break;
      case 'scroll-followup': {
        const fu = document.getElementById('home-followup');
        if (fu) { fu.scrollIntoView({ behavior: 'smooth', block: 'start' }); fu.focus({ preventScroll: true }); }
        break;
      }
      case 'account': U.closeDialog(false); V.openAccount(); break;
      case 'sign-out': signOut(); break;
      case 'forgot': openForgot(); break;
      case 'toggle-pw': {
        const input = el.parentElement.querySelector('input');
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        el.setAttribute('aria-pressed', String(show));
        el.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
        break;
      }
      case 'present': setPresenting(!document.body.classList.contains('presenting')); break;
      case 'compose': V.openCompose(); break;
      case 'mail-folder': VS.mailFolder = el.dataset.folder; go('#mail'); break;
      case 'mail-star': S.toggleStar(el.dataset.id); render(); break;
      case 'mail-archive': {
        const on = el.dataset.on === '1';
        S.setArchived(el.dataset.id, on);
        U.toast(on ? 'Archived.' : 'Moved to the inbox.');
        go('#mail');
        break;
      }
      case 'mail-reply': V.replyTo(el.dataset.id, 'one'); break;
      case 'mail-reply-all': V.replyTo(el.dataset.id, 'all'); break;
      case 'mail-forward': V.replyTo(el.dataset.id, 'forward'); break;
      case 'add-person': V.openAddPerson(); break;
      case 'acct-dept': VS.acctDept = el.dataset.dept; render(); break;
      case 'acct-reset': V.confirmResetPassword(el.dataset.id); break;
      case 'acct-reset-confirm':
        S.resetPassword(el.dataset.id).then((temp) => { U.closeDialog(false); V.showTempPassword(S.person(el.dataset.id), temp, false); render(); }).catch((err) => U.toast(err.message, 'error'));
        break;
      case 'acct-toggle':
        try {
          const turnOn = !S.account(el.dataset.id).active;
          S.setActive(el.dataset.id, turnOn);
          U.toast(`${S.person(el.dataset.id).name} ${turnOn ? 'can sign in again' : 'can no longer sign in'}.`);
          render();
        } catch (err) { U.toast(err.message, 'error'); }
        break;
      case 'copy-temp': {
        const text = $('#temp-pw')?.textContent || '';
        (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => U.toast('Copied.')).catch(() => U.toast('Select the password and copy it.', 'error'));
        break;
      }
      case 'more': openMore(); break;
      case 'side-more': moreOpen = !moreOpen; render(); break;
      case 'open-note': {
        const t = S.thread(el.dataset.id);
        if (!t) break;
        S.markThreadRead(t.id);
        U.openDialog({ title: t.subject, body: `<p class="muted">From ${esc(S.person(t.last.from)?.name || '')}</p><p style="white-space:pre-line">${esc(t.last.body)}</p><div class="form-actions"><button type="button" class="btn primary" data-close>OK</button></div>` });
        render();
        break;
      }
      case 'mobile-search': openMobileSearch(); break;
      case 'task-chip': VS.taskChip = el.dataset.chip; U.closeDialog(false); go('#tasks'); break;
      case 'task-mode': VS.taskMode = el.dataset.mode; render(); break;
      case 'toggle-filters': VS.showFilters = !VS.showFilters; render(); break;
      case 'clear-filters': VS.filters = { department: '', status: '', pillar: '', owner: '' }; render(); break;
      case 'report-tab': VS.reportTab = el.dataset.tab; U.closeDialog(false); go('#reports'); break;
      case 'channel': VS.channel = el.dataset.id; U.closeDialog(false); go('#chat'); break;
      case 'strategy-dept': VS.strategyDept = el.dataset.dept; go(el.dataset.dept ? '#strategy-' + el.dataset.dept : '#strategy-all'); break;
      case 'open-objective': VS.strategyDept = el.dataset.dept; go('#strategy-' + el.dataset.dept); break;
      case 'tour-start': U.closeDialog(false); startTour(); break;
      case 'tutorials': U.closeDialog(false); openTutorials(); break;
      case 'tut-start': U.closeDialog(false); startTour(el.dataset.id); break;
      case 'tour-next': U.ui.tour += 1; U.saveUi(); runTourStep(); break;
      case 'tour-back': U.ui.tour = Math.max(0, U.ui.tour - 1); U.saveUi(); runTourStep(); break;
      case 'tour-exit': endTour(); break;
      case 'tour-finish': endTour(true); break;
      case 'reset': confirmReset(); break;
      case 'reset-confirm':
        S.reset();
        S.endSession();
        V.resetViewState();
        Object.assign(U.ui, { onboarded: false, seen: {}, tour: null });
        U.saveUi();
        U.closeDialog(false);
        $('#tour').innerHTML = '';
        render();
        break;
      default: break;
    }
  });

  function focusPicker(from) {
    requestAnimationFrame(() => {
      const host = from.closest ? (pickerHost(from) || from) : from;
      const target = document.querySelector('#dialog-picker button:not(.back-link), #welcome-picker button:not(.back-link)');
      (target || host).focus?.();
    });
  }

  // ---------- Forms ----------
  document.addEventListener('submit', (e) => {
    const form = e.target.closest('form[data-form]');
    if (!form) return;
    e.preventDefault();
    const handler = V.forms[form.dataset.form];
    if (!handler) return;
    const submitter = e.submitter;
    Promise.resolve()
      .then(() => handler(form, submitter))
      .then(() => {
        render();
        if (form.dataset.form === 'chat') {
          markSeen(V.V.channel);
          const input = $('#chat-input');
          if (input) input.focus();
        }
      })
      .catch((err) => U.toast(err.message, 'error'));
  });

  document.addEventListener('change', (e) => {
    const sel = e.target.closest('[data-filter]');
    if (sel) { V.V.filters[sel.dataset.filter] = sel.value; render(); }
  });

  document.addEventListener('keydown', (e) => {
    // Enter sends a chat message; Shift+Enter adds a line.
    if (e.target.id === 'chat-input' && e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      e.target.form.requestSubmit();
      return;
    }
    if (e.key === 'Escape' && document.body.classList.contains('presenting') && !U.dialogOpen()) { setPresenting(false); return; }
    // "/" jumps to search when not typing.
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName);
    if (e.key === '/' && !typing && !U.dialogOpen() && S.session()) {
      const s = $('#search');
      if (s && s.offsetParent) { e.preventDefault(); s.focus(); }
    }
  });

  window.addEventListener('hashchange', () => {
    if (document.body.classList.contains('presenting') && (parseHash().route !== 'dashboard' || parseHash().sub)) setPresenting(false);
    if (U.dialogOpen() && U.ui.tour === null) U.closeDialog(false);
    render();
    $('#app').focus({ preventScroll: true });
    window.scrollTo(0, 0);
  });

  if (U.ui.tour === undefined) U.ui.tour = null;
  window.EVApp = { render };
  render();
  if (U.ui.tour !== null && tourSteps()[U.ui.tour]?.open) runTourStep();
})();

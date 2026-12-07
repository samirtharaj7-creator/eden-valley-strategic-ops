/* Shared interface helpers: escaping, formatting, icons, avatars,
   dialogs, toasts and the small "interface state" kept per browser. */
(function () {
  'use strict';

  const S = window.EVStore;

  // ---------- Text and number helpers ----------
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  const round = (n) => Math.round(Number(n) || 0);
  const pct = (n) => Math.max(0, Math.min(100, Number(n) || 0));

  function fmtValue(n, unit) {
    const num = Number(n);
    if (unit === '$') {
      return '$' + num.toLocaleString(undefined, num < 20 && !Number.isInteger(num) ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : { maximumFractionDigits: 0 });
    }
    if (unit === '%') return num.toLocaleString() + '%';
    if (unit === '/ 5') return num.toLocaleString() + ' / 5';
    return num.toLocaleString() + ' ' + unit;
  }

  // Date-only strings are parsed at noon local time so they never shift a day.
  const toDate = (s) => new Date(s.length === 10 ? s + 'T12:00:00' : s);
  const fmtDate = (s) => s ? toDate(s).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '';
  const fmtLongDate = (d) => d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

  function timeAgo(iso) {
    const diff = (window.EVData.nowMs() - toDate(iso).getTime()) / 1000;
    if (diff < 60) return 'just now';
    if (diff < 3600) return Math.floor(diff / 60) + ' min ago';
    if (diff < 86400) return Math.floor(diff / 3600) + ' h ago';
    const days = Math.floor(diff / 86400);
    if (days === 1) return 'yesterday';
    if (days < 7) return days + ' days ago';
    return fmtDate(iso.slice(0, 10));
  }

  const firstName = (p) => p.name.replace(/^Dr\.\s+/, '').split(' ')[0];

  // ---------- Icons (24px grid, stroked) ----------
  const ICONS = {
    home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v10h13V10"/><path d="M10 20v-5h4v5"/>',
    dashboard: '<rect x="3" y="3" width="7.5" height="9" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="5" rx="1.5"/><rect x="13.5" y="11" width="7.5" height="10" rx="1.5"/><rect x="3" y="15" width="7.5" height="6" rx="1.5"/>',
    tasks: '<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="m8 12 3 3 5-6"/>',
    reports: '<path d="M6 3h8.5L19 7.5V21H6z"/><path d="M14 3v5h5"/><path d="M9 12h7M9 16h5"/>',
    strategy: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
    chat: '<path d="M4 5h16v11H9.5L5 20v-4H4z"/><path d="M8 9.5h8M8 12.5h5"/>',
    team: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16.5 14.2c2.6.2 4.5 2.4 4.5 5.3"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    alert: '<path d="M12 3.5 2.5 20h19z"/><path d="M12 10v4.5M12 17.5v.5"/>',
    download: '<path d="M12 4v11M7 10.5l5 5 5-5"/><path d="M4.5 19.5h15"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
    play: '<circle cx="12" cy="12" r="8.5"/><path d="m10 8.5 5.5 3.5-5.5 3.5z"/>',
    refresh: '<path d="M4.5 12a7.5 7.5 0 0 1 13-5.1L20 9.5"/><path d="M20 4.5v5h-5"/><path d="M19.5 12a7.5 7.5 0 0 1-13 5.1L4 14.5"/><path d="M4 19.5v-5h5"/>',
    swap: '<path d="M7 4 3.5 7.5 7 11"/><path d="M3.5 7.5H17"/><path d="m17 13 3.5 3.5L17 20"/><path d="M20.5 16.5H7"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    chevron: '<path d="m9 6 6 6-6 6"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    send: '<path d="M4 12 20 4l-6 16-2.5-6.5z"/><path d="m11.5 13.5 3-3"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r=".9"/><circle cx="4.5" cy="12" r=".9"/><circle cx="4.5" cy="18" r=".9"/>',
    board: '<rect x="3" y="4" width="5" height="16" rx="1.2"/><rect x="9.5" y="4" width="5" height="11" rx="1.2"/><rect x="16" y="4" width="5" height="7" rx="1.2"/>',
    filter: '<path d="M4 5h16l-6 7.5V19l-4-2v-4.5z"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
    trend: '<path d="M3.5 17 9 11.5l3.5 3.5L20 7.5"/><path d="M15 7.5h5v5"/>',
    pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    leaf: '<path d="M5 19c0-8 5-13 14-14 0 9-5 14-13 14z"/><path d="M5 19 13 11"/>',
    logout: '<path d="M14 4h5v16h-5"/><path d="M10 8l-4 4 4 4M6 12h10"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6.5 8.5 6.5 8.5-6.5"/>',
    inbox: '<path d="M3 13.5 5.5 5h13l2.5 8.5V19H3z"/><path d="M3 13.5h5l1.5 2.5h5l1.5-2.5h5"/>',
    star: '<path d="m12 3.8 2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8z"/>',
    archive: '<rect x="3" y="4" width="18" height="5" rx="1.2"/><path d="M5 9v10h14V9"/><path d="M10 13h4"/>',
    reply: '<path d="M9.5 6 4 11.5 9.5 17"/><path d="M4 11.5h9a7 7 0 0 1 7 7v.5"/>',
    replyAll: '<path d="M8 6 2.5 11.5 8 17"/><path d="M12.5 6 7 11.5l5.5 5.5"/><path d="M7 11.5h7a7 7 0 0 1 7 7v.5"/>',
    forward: '<path d="M14.5 6 20 11.5 14.5 17"/><path d="M20 11.5h-9a7 7 0 0 0-7 7v.5"/>',
    lock: '<rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 8.5-8.5M16 7l2.5 2.5M14 9l2 2"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 20.5c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/>',
    userPlus: '<circle cx="10" cy="8" r="4"/><path d="M2.5 20.5c0-4 3.4-6.5 7.5-6.5 1.6 0 3.1.4 4.3 1"/><path d="M18.5 13v7M15 16.5h7"/>',
    shield: '<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.2 7.5 9.5 4.3-1.3 7.5-4.9 7.5-9.5V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
    power: '<path d="M12 3v8"/><path d="M6.4 6.6a8 8 0 1 0 11.2 0"/>',
    cap: '<path d="M2.5 9 12 4.5 21.5 9 12 13.5z"/><path d="M6.5 11v4.5c1.5 1.6 3.4 2.5 5.5 2.5s4-.9 5.5-2.5V11"/><path d="M21.5 9v5"/>',
    heartPulse: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z"/><path d="M6 12h3l1.5-2.5 2.5 5 1.5-2.5H18"/>',
    sprout: '<path d="M12 21v-9"/><path d="M12 12C12 7.5 9 5 4.5 5c0 4.5 3 7 7.5 7z"/><path d="M12 14c0-4 2.7-6.5 7.5-6.5 0 4-2.7 6.5-7.5 6.5z"/>',
    cart: '<path d="M3 4.5h2.5l2.2 10.5h10.6l2-7.5H6.6"/><circle cx="9.5" cy="19" r="1.4"/><circle cx="17" cy="19" r="1.4"/>',
    megaphone: '<path d="M4 10v4h3l7 4.5v-13L7 10z"/><path d="M17.5 9a4 4 0 0 1 0 6"/><path d="M7 14l1.5 5.5h2.5L10 15"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6 18 18M6 18l1.4-1.4M16.6 7.4 18 6"/><circle cx="12" cy="12" r="6.5"/>',
    building: '<path d="M4 20.5V8l6-3v15.5"/><path d="M10 9h10v11.5"/><path d="M2.5 20.5h19"/><path d="M6.5 10.5h1M6.5 13.5h1M6.5 16.5h1M13 12h1M16.5 12h1M13 15h1M16.5 15h1"/>',
    coins: '<ellipse cx="9" cy="7" rx="5.5" ry="2.5"/><path d="M3.5 7v4c0 1.4 2.5 2.5 5.5 2.5s5.5-1.1 5.5-2.5V7"/><path d="M3.5 11v4c0 1.4 2.5 2.5 5.5 2.5"/><ellipse cx="15.5" cy="14.5" rx="5" ry="2.3"/><path d="M10.5 14.5v3.5c0 1.3 2.2 2.3 5 2.3s5-1 5-2.3v-3.5"/>',
    flag: '<path d="M5 21V4"/><path d="M5 4.5h12l-2.5 4 2.5 4H5"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/><path d="m15 9 5.5-5.5M17.5 3.5v3h3"/>',
    bulb: '<path d="M9 17.5h6M10 20.5h4"/><path d="M12 3.5a6 6 0 0 0-3.5 10.9c.6.5 1 1.3 1 2.1v1h5v-1c0-.8.4-1.6 1-2.1A6 6 0 0 0 12 3.5z"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H4.5v1.5A3.5 3.5 0 0 0 8 11M16 6h3.5v1.5A3.5 3.5 0 0 1 16 11"/><path d="M12 13v4M8.5 20.5h7M10 17h4l.5 3.5h-5z"/>',
    bars: '<path d="M5 20v-6M10 20V9M15 20v-8M20 20V5"/>',
    expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    shrink: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>'
  };

  const icon = (name, cls = '') =>
    `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;

  // ---------- People ----------
  const DEPT_COLOR = {
    education: '#2B7FC4', lifestyle: '#D9573A', agriculture: '#4E9A2C', market: '#C7880F',
    hr: '#7A55C9', marketing: '#B5458C', administration: '#1F7FA8', plant: '#178A7C', finance: '#9A7420'
  };
  const DEPT_ICON = {
    education: 'cap', lifestyle: 'heartPulse', agriculture: 'sprout', market: 'cart',
    hr: 'team', marketing: 'megaphone', administration: 'gear', plant: 'building', finance: 'coins'
  };
  const personColor = (p) => (['president', 'executive'].includes(p.role) ? '#124A2B' : DEPT_COLOR[p.department] || '#1E7A3E');
  const initials = (p) => p.name.replace(/^Dr\.\s+/, '').split(/\s+/).map((w) => w[0]).slice(0, 2).join('');

  const avatar = (p, size = '') => p
    ? `<span class="avatar ${size}" style="--av:${personColor(p)}" aria-hidden="true">${esc(initials(p))}</span>`
    : '';

  const roleLabel = (p) => (p.role === 'president' ? 'President' : p.role === 'executive' ? 'Executive' : p.role === 'head' ? 'Department head' : 'Staff');

  // ---------- Status ----------
  const STATUS = {
    'not started': { label: 'Not started', icon: 'clock', cls: 'st-idle' },
    'in progress': { label: 'In progress', icon: 'trend', cls: 'st-progress' },
    overdue: { label: 'Overdue', icon: 'alert', cls: 'st-overdue' },
    completed: { label: 'Completed', icon: 'check', cls: 'st-done' },
    draft: { label: 'Draft', icon: 'pen', cls: 'st-idle' },
    submitted: { label: 'Submitted', icon: 'send', cls: 'st-submitted' },
    reviewed: { label: 'Reviewed', icon: 'check', cls: 'st-done' },
    missing: { label: 'Not submitted', icon: 'alert', cls: 'st-missing' }
  };
  const pill = (key) => {
    const s = STATUS[key] || { label: key, icon: 'clock', cls: 'st-idle' };
    return `<span class="pill ${s.cls}">${icon(s.icon)}${esc(s.label)}</span>`;
  };

  const pillarDot = (pillarId) => {
    const p = S.pillar(pillarId);
    return p ? `<span class="dot" style="--dot:${p.color}" title="${esc(p.name)}"></span>` : '';
  };

  // ---------- Interface state (per browser, separate from the demo data) ----------
  const UI_KEY = 'ev-strategic-ops-ui-v1';
  let ui = { onboarded: false, seen: {}, tour: null, noteHidden: false };
  try {
    const saved = JSON.parse(localStorage.getItem(UI_KEY));
    if (saved && typeof saved === 'object') ui = Object.assign(ui, saved);
  } catch (_) { /* storage unavailable: keep defaults */ }
  const saveUi = () => {
    try { localStorage.setItem(UI_KEY, JSON.stringify(ui)); } catch (_) { /* ignore */ }
  };

  // ---------- Toast ----------
  let toastTimer;
  function toast(message, kind = '') {
    let el = document.getElementById('toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.className = 'toast show ' + kind;
    el.innerHTML = icon(kind === 'error' ? 'alert' : 'check') + '<span>' + esc(message) + '</span>';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.className = 'toast'; }, 3200);
  }

  // ---------- Dialogs (modal, side panel, bottom sheet) ----------
  let lastFocus = null;
  const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

  function openDialog({ title, body, kind = 'modal', wide = false, onMount }) {
    closeDialog(false);
    lastFocus = document.activeElement;
    const root = document.getElementById('dialog-root');
    root.innerHTML = `
      <div class="overlay ${kind}" data-close-overlay>
        <section class="dialog ${kind} ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-labelledby="dlg-title">
          <header class="dialog-head">
            <h2 id="dlg-title">${title}</h2>
            <button type="button" class="icon-btn" data-close aria-label="Close">${icon('close')}</button>
          </header>
          <div class="dialog-body">${body}</div>
        </section>
      </div>`;
    document.body.classList.add('has-dialog', 'dlg-' + kind);
    const dlg = root.querySelector('.dialog');
    const overlay = root.querySelector('.overlay');
    void overlay.offsetWidth; // force a style flush so the fade-in runs without waiting for a frame
    overlay.classList.add('open');
    if (onMount) onMount(dlg);
    const first = dlg.querySelector('[autofocus]') || dlg.querySelector('.dialog-body ' + FOCUSABLE) || dlg.querySelector(FOCUSABLE);
    if (first) first.focus();
    return dlg;
  }

  function closeDialog(restore = true) {
    const root = document.getElementById('dialog-root');
    if (!root || !root.innerHTML) return;
    root.innerHTML = '';
    document.body.classList.remove('has-dialog', 'dlg-modal', 'dlg-panel', 'dlg-sheet');
    if (restore && lastFocus && document.contains(lastFocus)) lastFocus.focus();
  }

  const dialogOpen = () => !!document.querySelector('#dialog-root .dialog');

  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) { closeDialog(); return; }
    if (e.target.matches('[data-close-overlay]')) closeDialog();
  });

  document.addEventListener('keydown', (e) => {
    const dlg = document.querySelector('#dialog-root .dialog');
    if (!dlg) return;
    if (e.key === 'Escape') { e.preventDefault(); closeDialog(); return; }
    if (e.key !== 'Tab') return;
    // Keep keyboard focus inside the open dialog.
    const items = [...dlg.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  window.EVUI = {
    esc, round, pct, fmtValue, fmtDate, fmtLongDate, toDate, timeAgo, firstName,
    icon, avatar, personColor, roleLabel, pill, pillarDot, DEPT_COLOR,
    get ui() { return ui; }, saveUi,
    toast, openDialog, closeDialog, dialogOpen, DEPT_ICON
  };
})();

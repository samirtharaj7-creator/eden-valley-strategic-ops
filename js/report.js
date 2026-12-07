/* One-click President's report (the framework document's sample format): a clean, printable page built from the live figures.
   It can be printed / saved as PDF, or downloaded as a file to send. */
(function () {
  'use strict';

  const S = window.EVStore;
  const U = window.EVUI;
  const { esc, round, fmtValue, fmtDate } = U;

  const signed = (n) => (n === null ? '—' : `${n >= 0 ? '▲' : '▼'} ${Math.abs(round(n))}`);
  const qName = (q) => `${q.label} ${q.year}`;
  const RESULTS = [
    ['education', 'Students enrolled', 'Students enrolled'],
    ['lifestyle', 'Average guest improvement', 'Guest improvement (0–10)'],
    ['agriculture', 'Kitchen produce supplied by the farm', 'Kitchen produce supplied'],
    ['market', 'Core availability', 'Core products in stock']
  ];
  const pctOf = (c) => Math.round((c.done / (c.total || 1)) * 100);
  const statusText = (t) => ({ completed: 'Complete', 'in progress': 'In progress', 'not started': 'Not started', overdue: 'Overdue' }[S.status(t)] || t.status);
  const statusTag = (t) => { const st = S.status(t); return `<span class="tag ${st === 'completed' ? 'ok' : st === 'overdue' ? 'no' : st === 'in progress' ? 'wait' : 'idle'}">${statusText(t)}</span>`; };
  const shortExec = (ex) => (ex ? ex.title.replace(' / COO', '') : 'Treasurer / CFO');

  const CSS = `
    *{box-sizing:border-box} body{margin:0;font:14px/1.45 Inter,system-ui,-apple-system,'Segoe UI',sans-serif;color:#17251C;background:#F5F8F3}
    .page{max-width:920px;margin:24px auto;background:#fff;padding:40px 44px;border-radius:14px;box-shadow:0 10px 30px -18px rgba(12,53,32,.4)}
    .tools{max-width:920px;margin:20px auto 0;display:flex;justify-content:flex-end;gap:8px}
    .tools button{font:inherit;font-weight:700;padding:9px 16px;border-radius:99px;border:1px solid #1E7A3E;background:#1E7A3E;color:#fff;cursor:pointer}
    .eyebrow{font-weight:800;font-size:11.5px;letter-spacing:.12em;text-transform:uppercase;color:#1E7A3E}
    header{display:flex;justify-content:space-between;align-items:flex-end;gap:20px;border-bottom:3px solid #1E7A3E;padding-bottom:14px;margin-bottom:8px}
    h1{margin:4px 0 0;font-size:28px;letter-spacing:-.02em;color:#0C3520}
    .meta{text-align:right;color:#5B6B60;font-size:12.5px}
    .sample{margin:10px 0 0;font-size:11.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#8A5A00;background:#FFF6E5;border:1px solid #F1D9A6;border-radius:8px;padding:6px 10px}
    h2{font-size:15px;margin:26px 0 10px;color:#0C3520;text-transform:uppercase;letter-spacing:.06em}
    .summary{display:grid;grid-template-columns:1.3fr 1fr 1fr 1fr;gap:12px}
    .stat{border:1px solid #DDE8D8;border-radius:12px;padding:12px 14px}
    .stat span{display:block;color:#5B6B60;font-size:12px;font-weight:600}
    .stat b{display:block;font-size:24px;font-weight:800;letter-spacing:-.02em;color:#0C3520}
    .stat.main{background:#EEF7E8;border-color:#BFE0A8}.stat.main b{font-size:34px;color:#1E7A3E}
    .stat small{color:#5B6B60}
    .up{color:#2E7D32;font-weight:700}.down{color:#B42318;font-weight:700}
    .found{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:12px}
    table{width:100%;border-collapse:collapse;font-size:13px}
    th{text-align:left;font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:#5B6B60;border-bottom:2px solid #DDE8D8;padding:7px 8px}
    td{border-bottom:1px solid #EDF2EA;padding:8px;vertical-align:top}
    td.n,th.n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
    tr.group td{background:#F5F8F3;font-weight:700;color:#1E7A3E;font-size:12px;text-transform:uppercase;letter-spacing:.05em}
    .bar{display:inline-block;width:60px;height:7px;border-radius:9px;background:#E3EEDD;vertical-align:middle;margin-left:8px;overflow:hidden}.bar i{display:block;height:100%;background:#3E9A35;border-radius:9px}
    .tag{display:inline-block;font-size:11.5px;font-weight:700;padding:2px 8px;border-radius:99px;white-space:nowrap}
    .tag.ok{background:#E3F3DC;color:#226B2B}.tag.no{background:#FDECEA;color:#A3271B}.tag.wait{background:#FFF4DC;color:#8A5A00}.tag.idle{background:#EEF1EC;color:#4A5A50}
    .exec{margin:22px 0 6px;padding:8px 12px;border-radius:10px;background:#0C3520;color:#fff;display:flex;justify-content:space-between;gap:12px;align-items:baseline}
    .exec b{font-size:13.5px}.exec span{font-size:12px;color:#CFE6C7}
    .dept{border:1px solid #DDE8D8;border-radius:12px;padding:14px 16px;margin:10px 0;break-inside:avoid}
    .dept-head{display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin-bottom:8px}
    .dept-head h3{margin:0;font-size:16px;color:#0C3520}.dept-head small{color:#5B6B60}
    .dept-head .score{font-weight:800;font-size:18px;color:#1E7A3E;white-space:nowrap}
    .kv{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:10px}
    .kv div{background:#F5F8F3;border-radius:10px;padding:8px 12px}
    .kv span{display:block;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:#5B6B60}
    .kv b{font-size:15px;color:#0C3520}
    .execnote{margin:10px 0 0;font-size:13px;color:#3B4F42;border-left:3px solid #E5A93B;padding:2px 0 2px 10px}
    .results{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}
    .attn{border:1px solid #F3C7C1;background:#FFF7F5;border-radius:12px;padding:10px 16px}
    .attn li{margin:4px 0}
    .trend{display:flex;align-items:flex-end;gap:18px;height:120px;padding:8px 4px 0;border-bottom:1px solid #DDE8D8}
    .trend div{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;gap:4px;font-size:12px;color:#5B6B60}
    .trend i{display:block;width:100%;max-width:60px;background:#9ACD6E;border-radius:6px 6px 0 0}.trend .on i{background:#1E7A3E}
    .trend b{color:#0C3520}
    .text p{margin:0 0 6px}
    footer{margin-top:28px;padding-top:12px;border-top:1px solid #DDE8D8;color:#5B6B60;font-size:11.5px}
    @media print{body{background:#fff}.tools{display:none}.page{box-shadow:none;margin:0;max-width:none;padding:0;border-radius:0}
      h2{break-after:avoid} .summary,.results,.attn,.dept,.exec{break-inside:avoid} .exec{break-after:avoid;-webkit-print-color-adjust:exact;print-color-adjust:exact} @page{margin:14mm}}
    @media (max-width:700px){.page{padding:24px 18px;margin:0;border-radius:0}.summary,.results{grid-template-columns:1fr 1fr}.found,.kv{grid-template-columns:1fr}header{flex-direction:column;align-items:flex-start}.meta{text-align:left}}
  `;

  // One department in the framework's report format: January deliverables, execution, outcome KPIs, executive note.
  function deptBlock(d) {
    const ex = S.executiveOf(d.id);
    const jan = S.deliverables(d.id, 0), feb = S.deliverables(d.id, 1);
    const cj = S.doneCount(jan), cq = S.doneCount(S.deliverables(d.id));
    const scored = S.state.kpis.filter((k) => k.department === d.id && !k.pending).length;
    const out = S.departmentMetrics(d.id).outcome;
    const open = jan.filter((t) => t.status !== 'completed').map((t) => S.objective(t.objective)?.title);
    const lead = S.person(d.head);
    const note = open.length
      ? `${open.map((x) => x + ' review').join(' and ')} ${open.length > 1 ? 'remain' : 'remains'} outstanding. ${shortExec(ex)} to confirm support and completion date before next review.`
      : 'All January deliverables complete.';
    const next = feb.map((t) => t.title.charAt(0).toLowerCase() + t.title.slice(1)).join('; ');
    return `<section class="dept">
      <div class="dept-head"><div><h3>${esc(d.name)}</h3><small>${esc(lead?.name || '')}, ${esc(lead?.title || '')}</small></div><span class="score">${round(S.departmentPerformance(d.id))}% overall</span></div>
      <table><thead><tr><th style="width:26%">Quarterly priority</th><th>January deliverable</th><th style="width:15%">Status</th></tr></thead>
        <tbody>${jan.map((t) => `<tr><td><b>${esc(S.objective(t.objective)?.title || '')}</b></td><td>${esc(t.description)}</td><td>${statusTag(t)}</td></tr>`).join('')}</tbody></table>
      <div class="kv">
        <div><span>Quarter execution</span><b>${cq.done} of ${cq.total} | ${pctOf(cq)}%</b></div>
        <div><span>January deliverables</span><b>${cj.done} of ${cj.total} | ${pctOf(cj)}%</b></div>
        <div><span>Outcome KPIs</span><b>${scored ? `${round(out)}% · ${scored} of ${S.state.kpis.filter((k) => k.department === d.id).length} scored` : 'Baseline pending'}</b></div>
      </div>
      <p class="execnote"><b>Executive note:</b> ${esc(note)}${next ? ` Next month: ${esc(next)}.` : ''}</p>
    </section>`;
  }

  function build(qi, opts = {}) {
    qi = Math.max(0, Math.min(3, qi));
    const trend = S.quarterTrend(null);
    const q = trend[qi];
    const inst = S.quarterDetail(null, qi);
    const prev = qi > 0 ? S.quarterDetail(null, qi - 1) : null;
    const diff = (a, b) => (b === null ? null : a - b);
    const cls = (n) => (n === null ? '' : n < 0 ? 'down' : 'up');
    const me = S.user();
    const live = qi === 3;
    const institution = S.state.institution || {};
    const monday = window.EVData.monday();
    const slip = live ? S.slipping() : [];
    const month = `${S.monthName(S.monthKey())} ${window.EVData.now().getFullYear()}`;
    const title = live ? `President’s Report · ${month}` : `President’s Report · ${qName(q)}`;

    const allJan = S.doneCount(S.state.departments.flatMap((d) => S.deliverables(d.id, 0)));
    const allQ = S.doneCount(S.state.departments.flatMap((d) => S.deliverables(d.id)));

    const rows = (group) => S.state.departments.filter((d) => (group === 'support') === (d.group === 'support')).map((d) => {
      const det = S.quarterDetail(d.id, qi);
      const pd = qi > 0 ? S.quarterDetail(d.id, qi - 1).value : null;
      const ch = diff(det.value, pd);
      const r = S.state.reports.find((x) => x.author === d.head && x.type === 'department' && x.week === monday);
      const rep = r && r.status !== 'draft' ? `<span class="tag ok">${r.status === 'reviewed' ? 'Reviewed' : 'Submitted'}</span>` : '<span class="tag no">Not in</span>';
      const cj = S.doneCount(S.deliverables(d.id, 0));
      return `<tr><td><b>${esc(d.name)}</b><br><small style="color:#5B6B60">${esc(shortExec(S.executiveOf(d.id)))}</small></td>
        <td class="n"><b>${round(det.value)}%</b><span class="bar"><i style="width:${Math.max(0, Math.min(100, det.value))}%"></i></span></td>
        <td class="n ${cls(ch)}">${signed(ch)}</td>
        <td class="n">${round(det.implementation)}%</td><td class="n">${round(det.outcome)}%</td>
        ${live ? `<td class="n">${cj.done} of ${cj.total}</td><td>${rep}</td>` : ''}</tr>`;
    }).join('');

    const results = RESULTS.map(([dept, name, label]) => {
      const k = S.state.kpis.find((x) => x.department === dept && x.name === name);
      if (!k) return '';
      return `<div class="stat"><span>${esc(label)}</span><b>${esc(fmtValue(k.current, k.unit))}</b><small>Target ${esc(k.targetText || fmtValue(k.target, k.unit))} · ${round(S.kpiAchievement(k))}% of the way</small></div>`;
    }).join('');

    // Departments grouped under the executive they report to; Finance reports straight to the President.
    const groups = [...S.state.people.filter((p) => p.role === 'executive').map((ex) => ({ who: `${ex.title} · ${ex.name}`, ids: ex.oversees || [] })),
      ...S.state.departments.filter((d) => !d.executive).map((d) => ({ who: `${S.person(d.head)?.title} · ${S.person(d.head)?.name} (reports directly)`, ids: [d.id] }))];
    const execReport = (who) => {
      const r = S.state.reports.find((x) => x.author === who && x.type === 'executive' && x.week === monday);
      return r && r.status !== 'draft' ? `Consolidated report ${r.status}` : 'Consolidated report not in yet';
    };
    const deptSections = live ? `<h2>Department progress · ${esc(month)}</h2>${groups.map((g) => {
      const exId = S.state.people.find((p) => p.role === 'executive' && (p.oversees || [])[0] === g.ids[0])?.id;
      return `<div class="exec"><b>${esc(g.who)}</b><span>${exId ? esc(execReport(exId)) : ''}</span></div>${g.ids.map((id) => deptBlock(S.department(id))).join('')}`;
    }).join('')}` : '';

    const pillars = S.state.pillars.map((p) => `<div class="stat"><span>${esc(p.name)}</span><b>${round(S.pillarPerformance(p.id))}%</b></div>`).join('');
    const bars = trend.map((t, i) => `<div class="${i === qi ? 'on' : ''}"><b>${round(t.value)}%</b><i style="height:${Math.max(4, Math.min(100, t.value))}%"></i><span>${esc(qName(t))}</span></div>`).join('');
    const ch = diff(inst.value, prev ? prev.value : null);
    const prepared = window.EVData.day(0);

    const body = `
      ${opts.preview ? '' : '<div class="tools"><button type="button" onclick="window.print()">Print or save as PDF</button></div>'}
      <article class="page">
        <header>
          <div><div class="eyebrow">Eden Valley · Institutional strategic direction</div><h1>${esc(title)}</h1><div style="color:#5B6B60">${esc(institution.cycle || '2027 planning cycle')} · ${esc(qName(q))}${live ? ', quarter in progress' : ''}</div></div>
          <div class="meta">Prepared ${esc(fmtDate(prepared))}, ${esc(String(window.EVData.now().getFullYear()))}<br>by ${esc(me?.name || '')}</div>
        </header>
        <p class="sample">Illustrative data only — demonstrates how reporting would look</p>

        <h2>Institution summary</h2>
        <div class="summary">
          <div class="stat main"><span>Overall performance</span><b>${round(inst.value)}%</b><small class="${cls(ch)}">${ch === null ? 'First quarter shown' : `${signed(ch)} points vs. ${esc(qName(trend[qi - 1]))}`}</small></div>
          ${live ? `<div class="stat"><span>Quarter execution</span><b>${allQ.done} of ${allQ.total}</b><small>${pctOf(allQ)}% of Q1 deliverables</small></div>
          <div class="stat"><span>January deliverables</span><b>${allJan.done} of ${allJan.total}</b><small>${pctOf(allJan)}% complete</small></div>`
          : `<div class="stat"><span>Planned work done</span><b>${round(inst.implementation)}%</b><small>Implementation</small></div>`}
          <div class="stat"><span>Results reached</span><b>${round(inst.outcome)}%</b><small>Scored measures only</small></div>
          ${live ? '' : `<div class="stat"><span>Departments</span><b>${S.state.departments.length}</b><small>Equal weight each</small></div>`}
        </div>
        <div class="found">${pillars}</div>

        ${slip.length ? `<h2>Decisions and attention needed</h2><div class="attn"><ul>${slip.map((x) => `<li><b>${esc(x.department.name)}:</b> ${esc(x.reasons.join('; '))}</li>`).join('')}</ul></div>` : ''}

        <h2>All departments</h2>
        <table>
          <thead><tr><th>Department</th><th class="n">Overall</th><th class="n">Change</th><th class="n">Planned work</th><th class="n">Results</th>${live ? '<th class="n">January</th><th>Weekly report</th>' : ''}</tr></thead>
          <tbody>
            <tr class="group"><td colspan="${live ? 7 : 5}">Ministry departments</td></tr>${rows('ministry')}
            <tr class="group"><td colspan="${live ? 7 : 5}">Support departments</td></tr>${rows('support')}
          </tbody>
        </table>

        ${deptSections}

        <h2>Institutional results</h2>
        <div class="results">${results}</div>

        <h2>Overall performance by quarter</h2>
        <div class="trend">${bars}</div>

        <h2>Mission and goal</h2>
        <div class="text"><p><b>Mission.</b> ${esc(institution.mission || '')}</p><p><b>Goal.</b> ${esc(institution.goal || '')}</p></div>

        <footer>Reporting flow: department staff → department head → executive → President; the Treasurer / CFO reports directly to the President. Overall performance is the average of planned work done (implementation) and results reached (outcome achievement); every department counts equally. Deliverables carry equal weight for illustration only. Measures still waiting for an approved baseline are shown as “Baseline pending” and are not scored. ${live ? '' : 'Deliverable detail is shown for the current quarter only. '}All sample targets and reports are illustrative, not actual Eden Valley results.</footer>
      </article>`;

    return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Eden Valley ${esc(title)}</title><style>${CSS}</style></head><body>${body}</body></html>`;
  }

  const fileName = (qi) => { const q = S.quarterTrend(null)[qi]; return qi === 3 ? `Eden Valley President's Report ${S.monthName(S.monthKey())} ${window.EVData.now().getFullYear()}.html` : `Eden Valley President's Report ${q.label} ${q.year}.html`; };

  async function download(qi) {
    const html = build(qi);
    const name = fileName(qi);
    try {
      const d = window.claude && typeof window.claude.use === 'function' ? await window.claude.use('downloads') : null;
      if (d) { await d.save({ filename: name, data: html }); return 'saved'; }
    } catch (e) {
      if (e && /cancel|declin|abort/i.test(String(e.message || e.code || ''))) return 'cancelled';
    }
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
    const a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return 'saved';
  }

  window.EVReport = { build, download, fileName };
})();

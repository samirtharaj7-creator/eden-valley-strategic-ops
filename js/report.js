/* One-click board report: a clean, printable page built from the live figures.
   It can be printed / saved as PDF, or downloaded as a file to send. */
(function () {
  'use strict';

  const S = window.EVStore;
  const U = window.EVUI;
  const { esc, round, fmtValue, fmtDate } = U;

  const signed = (n) => (n === null ? '—' : `${n >= 0 ? '▲' : '▼'} ${Math.abs(round(n))}`);
  const qName = (q) => `${q.label} ${q.year}`;
  const RESULTS = [
    ['education', 'Graduates'],
    ['lifestyle', 'Total people enrolled'],
    ['agriculture', 'Agriculture growth'],
    ['market', 'Total product sales']
  ];

  const CSS = `
    *{box-sizing:border-box} body{margin:0;font:14px/1.45 Inter,system-ui,-apple-system,'Segoe UI',sans-serif;color:#17251C;background:#F5F8F3}
    .page{max-width:900px;margin:24px auto;background:#fff;padding:40px 44px;border-radius:14px;box-shadow:0 10px 30px -18px rgba(12,53,32,.4)}
    .tools{max-width:900px;margin:20px auto 0;display:flex;justify-content:flex-end;gap:8px}
    .tools button{font:inherit;font-weight:700;padding:9px 16px;border-radius:99px;border:1px solid #1E7A3E;background:#1E7A3E;color:#fff;cursor:pointer}
    header{display:flex;justify-content:space-between;align-items:flex-end;gap:20px;border-bottom:3px solid #1E7A3E;padding-bottom:14px;margin-bottom:22px}
    .brand{font-weight:800;font-size:13px;letter-spacing:.12em;text-transform:uppercase;color:#1E7A3E}
    h1{margin:4px 0 0;font-size:28px;letter-spacing:-.02em;color:#0C3520}
    .meta{text-align:right;color:#5B6B60;font-size:12.5px}
    h2{font-size:15px;margin:26px 0 10px;color:#0C3520;text-transform:uppercase;letter-spacing:.06em}
    .summary{display:grid;grid-template-columns:1.3fr 1fr 1fr 1fr;gap:12px}
    .stat{border:1px solid #DDE8D8;border-radius:12px;padding:12px 14px}
    .stat span{display:block;color:#5B6B60;font-size:12px;font-weight:600}
    .stat b{display:block;font-size:26px;font-weight:800;letter-spacing:-.02em;color:#0C3520}
    .stat.main{background:#EEF7E8;border-color:#BFE0A8}.stat.main b{font-size:34px;color:#1E7A3E}
    .stat small{color:#5B6B60}
    .up{color:#2E7D32;font-weight:700}.down{color:#B42318;font-weight:700}
    .found{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:12px}
    table{width:100%;border-collapse:collapse;font-size:13px}
    th{text-align:left;font-size:11.5px;text-transform:uppercase;letter-spacing:.05em;color:#5B6B60;border-bottom:2px solid #DDE8D8;padding:7px 8px}
    td{border-bottom:1px solid #EDF2EA;padding:8px;vertical-align:middle}
    td.n,th.n{text-align:right;font-variant-numeric:tabular-nums}
    tr.group td{background:#F5F8F3;font-weight:700;color:#1E7A3E;font-size:12px;text-transform:uppercase;letter-spacing:.05em}
    .bar{display:inline-block;width:70px;height:7px;border-radius:9px;background:#E3EEDD;vertical-align:middle;margin-left:8px;overflow:hidden}.bar i{display:block;height:100%;background:#3E9A35;border-radius:9px}
    .tag{display:inline-block;font-size:11.5px;font-weight:700;padding:2px 8px;border-radius:99px}
    .tag.ok{background:#E3F3DC;color:#226B2B}.tag.no{background:#FDECEA;color:#A3271B}.tag.wait{background:#FFF4DC;color:#8A5A00}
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
      h2{break-after:avoid} table,.summary,.results,.attn{break-inside:avoid} @page{margin:16mm}}
    @media (max-width:700px){.page{padding:24px 18px;margin:0;border-radius:0}.summary,.results{grid-template-columns:1fr 1fr}.found{grid-template-columns:1fr}header{flex-direction:column;align-items:flex-start}.meta{text-align:left}}
  `;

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
    const week = S.state.reports;
    const monday = window.EVData.monday();
    const slip = live ? S.slipping() : [];

    const rows = (group) => S.state.departments.filter((d) => (group === 'support') === (d.group === 'support')).map((d) => {
      const det = S.quarterDetail(d.id, qi);
      const pd = qi > 0 ? S.quarterDetail(d.id, qi - 1).value : null;
      const ch = diff(det.value, pd);
      const r = week.find((x) => x.author === d.head && x.type === 'department' && x.week === monday);
      const rep = r && r.status !== 'draft' ? `<span class="tag ok">${r.status === 'reviewed' ? 'Reviewed' : 'Submitted'}</span>` : '<span class="tag no">Not in</span>';
      const num = S.monthEntry(d.id) ? '<span class="tag ok">Entered</span>' : '<span class="tag wait">Not yet</span>';
      return `<tr><td><b>${esc(d.name)}</b><br><small style="color:#5B6B60">${esc(S.person(d.head)?.name || '')}</small></td>
        <td class="n"><b>${round(det.value)}%</b><span class="bar"><i style="width:${Math.max(0, Math.min(100, det.value))}%"></i></span></td>
        <td class="n ${cls(ch)}">${signed(ch)}</td>
        <td class="n">${round(det.implementation)}%</td><td class="n">${round(det.outcome)}%</td>
        ${live ? `<td>${rep}</td><td>${num}</td>` : ''}</tr>`;
    }).join('');

    const results = RESULTS.map(([dept, name]) => {
      const k = S.state.kpis.find((x) => x.department === dept && x.name === name);
      if (!k) return '';
      return `<div class="stat"><span>${esc(k.name)}</span><b>${esc(fmtValue(k.current, k.unit))}</b><small>Target ${esc(fmtValue(k.target, k.unit))} · ${round(S.kpiAchievement(k))}% of the way</small></div>`;
    }).join('');

    const pillars = S.state.pillars.map((p) => `<div class="stat"><span>${esc(p.name)}</span><b>${round(S.pillarPerformance(p.id))}%</b></div>`).join('');
    const bars = trend.map((t, i) => `<div class="${i === qi ? 'on' : ''}"><b>${round(t.value)}%</b><i style="height:${Math.max(4, Math.min(100, t.value))}%"></i><span>${esc(qName(t))}</span></div>`).join('');
    const ch = diff(inst.value, prev ? prev.value : null);
    const prepared = new Date().toISOString().slice(0, 10);

    const body = `
      ${opts.preview ? '' : '<div class="tools"><button type="button" onclick="window.print()">Print or save as PDF</button></div>'}
      <article class="page">
        <header>
          <div><div class="brand">Eden Valley</div><h1>Board Report · ${esc(qName(q))}</h1><div style="color:#5B6B60">Strategic Execution Framework</div></div>
          <div class="meta">Prepared ${esc(fmtDate(prepared))}<br>by ${esc(me?.name || '')}${live ? '<br>Quarter in progress' : ''}</div>
        </header>

        <h2>Summary</h2>
        <div class="summary">
          <div class="stat main"><span>Overall performance</span><b>${round(inst.value)}%</b><small class="${cls(ch)}">${ch === null ? 'First quarter shown' : `${signed(ch)} points vs. ${esc(qName(trend[qi - 1]))}`}</small></div>
          <div class="stat"><span>Planned work done</span><b>${round(inst.implementation)}%</b><small>Implementation</small></div>
          <div class="stat"><span>Results reached</span><b>${round(inst.outcome)}%</b><small>Outcome achievement</small></div>
          <div class="stat"><span>Departments</span><b>${S.state.departments.length}</b><small>${slip.length ? `${slip.length} need attention` : 'Equal weight each'}</small></div>
        </div>
        <div class="found">${pillars}</div>

        <h2>Departments</h2>
        <table>
          <thead><tr><th>Department</th><th class="n">Overall</th><th class="n">Change</th><th class="n">Planned work</th><th class="n">Results</th>${live ? '<th>Weekly report</th><th>Monthly numbers</th>' : ''}</tr></thead>
          <tbody>
            <tr class="group"><td colspan="${live ? 7 : 5}">Ministry departments</td></tr>${rows('ministry')}
            <tr class="group"><td colspan="${live ? 7 : 5}">Support departments</td></tr>${rows('support')}
          </tbody>
        </table>

        <h2>Institutional results</h2>
        <div class="results">${results}</div>

        ${slip.length ? `<h2>Needs attention</h2><div class="attn"><ul>${slip.map((x) => `<li><b>${esc(x.department.name)}:</b> ${esc(x.reasons.join('; '))}</li>`).join('')}</ul></div>` : ''}

        <h2>Overall performance by quarter</h2>
        <div class="trend">${bars}</div>

        <h2>Mission and goal</h2>
        <div class="text"><p><b>Mission.</b> ${esc(institution.mission || '')}</p><p><b>Goal.</b> ${esc(institution.goal || '')}</p></div>

        <footer>Overall performance is the average of planned work done (implementation) and results reached (outcome achievement); every department counts equally. Strategic foundations and key results show today’s figures. Sample data for demonstration.</footer>
      </article>`;

    return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Eden Valley Board Report · ${esc(qName(q))}</title><style>${CSS}</style></head><body>${body}</body></html>`;
  }

  const fileName = (qi) => { const q = S.quarterTrend(null)[qi]; return `Eden Valley Board Report ${q.label} ${q.year}.html`; };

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

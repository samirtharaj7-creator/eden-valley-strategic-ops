/* Small hand-drawn charts. The trend chart is drawn at its real pixel
   width (and redrawn on resize) so its labels stay readable. */
(function () {
  'use strict';

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pct = (n) => Math.max(0, Math.min(100, Number(n) || 0));
  const COLORS = { implementation: '#1E7A3E', outcome: '#D99A1E' };
  const weekLabel = (w) => new Date(w + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

  // ---------- Trend line (placeholder, then drawn by mount) ----------
  const trend = (rows, label) =>
    `<div class="trend" data-rows='${esc(JSON.stringify(rows))}' role="img" aria-label="${esc(label)}">
       <svg></svg><div class="trend-tip" hidden></div>
     </div>`;

  function drawTrend(box) {
    const rows = JSON.parse(box.dataset.rows || '[]');
    const svg = box.querySelector('svg');
    const W = box.clientWidth;
    const H = box.clientHeight || 220;
    if (!W || !rows.length) return;
    const narrow = W < 420;
    const L = 34, R = 12, T = 14, B = 28;
    const iw = W - L - R, ih = H - T - B;
    const x = (i) => L + (rows.length === 1 ? iw / 2 : (i * iw) / (rows.length - 1));
    const y = (v) => T + ih - (pct(v) * ih) / 100;

    let out = '';
    [0, 25, 50, 75, 100].forEach((v) => {
      if (narrow && (v === 25 || v === 75)) return;
      out += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="grid"/>`;
      out += `<text x="${L - 8}" y="${y(v) + 4}" text-anchor="end" class="axis">${v}%</text>`;
    });
    rows.forEach((r, i) => {
      if (narrow && i % 2 === 1 && i !== rows.length - 1) return;
      out += `<text x="${x(i)}" y="${H - 6}" text-anchor="middle" class="axis">${esc(weekLabel(r.week))}</text>`;
    });
    ['outcome', 'implementation'].forEach((key) => {
      const pts = rows.map((r, i) => `${x(i).toFixed(1)},${y(r[key]).toFixed(1)}`).join(' ');
      // Soft area under the implementation line only, to keep it calm.
      if (key === 'implementation') {
        out += `<polygon points="${x(0)},${y(0)} ${pts} ${x(rows.length - 1)},${y(0)}" fill="${COLORS[key]}" opacity=".07"/>`;
      }
      out += `<polyline points="${pts}" fill="none" stroke="${COLORS[key]}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`;
      const last = rows[rows.length - 1];
      out += `<circle cx="${x(rows.length - 1)}" cy="${y(last[key])}" r="4" fill="#fff" stroke="${COLORS[key]}" stroke-width="2.5"/>`;
    });
    out += `<line class="guide" x1="0" x2="0" y1="${T}" y2="${T + ih}" visibility="hidden"/>`;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('width', W);
    svg.setAttribute('height', H);
    svg.innerHTML = out;

    // Tooltip: nearest week to the pointer.
    const tip = box.querySelector('.trend-tip');
    const guide = svg.querySelector('.guide');
    box.onpointermove = (e) => {
      const rect = box.getBoundingClientRect();
      const px = e.clientX - rect.left;
      let idx = Math.round(((px - L) / iw) * (rows.length - 1));
      idx = Math.max(0, Math.min(rows.length - 1, idx));
      const r = rows[idx];
      guide.setAttribute('x1', x(idx));
      guide.setAttribute('x2', x(idx));
      guide.setAttribute('visibility', 'visible');
      tip.hidden = false;
      tip.innerHTML = `<b>Week of ${esc(weekLabel(r.week))}</b>
        <span><i style="background:${COLORS.implementation}"></i>Implementation ${Math.round(r.implementation)}%</span>
        <span><i style="background:${COLORS.outcome}"></i>Outcome ${Math.round(r.outcome)}%</span>`;
      const left = Math.min(Math.max(x(idx) - tip.offsetWidth / 2, 0), W - tip.offsetWidth);
      tip.style.left = left + 'px';
    };
    box.onpointerleave = () => {
      tip.hidden = true;
      guide.setAttribute('visibility', 'hidden');
    };
  }

  const observer = new ResizeObserver((entries) => entries.forEach((en) => drawTrend(en.target)));
  function mount(root) {
    root.querySelectorAll('.trend').forEach((box) => {
      observer.observe(box);
      drawTrend(box);
    });
  }

  // ---------- Sparkline ----------
  function spark(values, color = COLORS.implementation) {
    const vals = values.map(Number);
    const lo = Math.min(...vals), hi = Math.max(...vals), span = hi - lo || 1;
    const pts = vals.map((v, i) => `${((i * 96) / Math.max(1, vals.length - 1) + 2).toFixed(1)},${(28 - ((v - lo) * 22) / span).toFixed(1)}`).join(' ');
    return `<svg class="spark" viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }

  // ---------- Ring ----------
  function ring(value, color, label, size = 76) {
    const v = pct(value), r = 30, circ = 2 * Math.PI * r;
    return `<svg class="ring" viewBox="0 0 80 80" width="${size}" height="${size}" role="img" aria-label="${esc(label)}: ${Math.round(v)} percent">
      <circle cx="40" cy="40" r="${r}" fill="none" stroke="#E7EEF0" stroke-width="8"/>
      <circle cx="40" cy="40" r="${r}" fill="none" stroke="${color}" stroke-width="8" stroke-linecap="round"
        stroke-dasharray="${((circ * v) / 100).toFixed(1)} ${circ.toFixed(1)}" transform="rotate(-90 40 40)"/>
      <text x="40" y="45" text-anchor="middle" class="ring-num">${Math.round(v)}%</text>
    </svg>`;
  }

  // ---------- Meter (HTML bar) ----------
  const meter = (value, kind = 'impl') => `<span class="meter ${kind}"><span style="width:${pct(value)}%"></span></span>`;

  window.EVCharts = { trend, mount, spark, ring, meter, COLORS };
})();

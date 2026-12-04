(function(){
  'use strict';
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const pct=n=>Math.max(0,Math.min(100,Number(n)||0));
  function line(rows,height=190){
    const w=600,h=height,l=31,r=12,t=15,b=27,iw=w-l-r,ih=h-t-b;
    if(!rows.length)return '<div class="empty">No history yet</div>';
    const poly=key=>rows.map((d,i)=>`${(l+i*iw/Math.max(1,rows.length-1)).toFixed(1)},${(t+ih-pct(d[key])*ih/100).toFixed(1)}`).join(' ');
    const grid=[0,50,100].map(v=>`<g><line x1="${l}" y1="${t+ih-v*ih/100}" x2="${w-r}" y2="${t+ih-v*ih/100}" stroke="#D5E2E6"/><text x="${l-6}" y="${t+ih-v*ih/100+3}" text-anchor="end" fill="#4A5B61" font-size="10">${v}</text></g>`).join('');
    const labels=rows.map((d,i)=>`<text x="${l+i*iw/Math.max(1,rows.length-1)}" y="${h-5}" text-anchor="middle" fill="#4A5B61" font-size="9">${esc(d.week.slice(5))}</text>`).join('');
    return `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="Implementation and outcome achievement over eight weeks">${grid}<polyline points="${poly('implementation')}" fill="none" stroke="#00647B" stroke-width="3" stroke-linejoin="round"/><polyline points="${poly('outcome')}" fill="none" stroke="#E5A93B" stroke-width="3" stroke-linejoin="round"/>${labels}</svg>`;
  }
  function spark(values){
    const vals=values.map(Number),lo=Math.min(...vals),hi=Math.max(...vals),span=hi-lo||1;
    const points=vals.map((v,i)=>`${i*98/Math.max(1,vals.length-1)},${30-(v-lo)*25/span}`).join(' ');
    return `<svg viewBox="0 0 100 34" width="100" height="34" role="img" aria-label="Eight week trend"><polyline points="${points}" fill="none" stroke="#00647B" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }
  function ring(value,color,label){
    const v=pct(value),circ=2*Math.PI*34;
    return `<svg viewBox="0 0 100 100" width="95" height="95" role="img" aria-label="${esc(label)}: ${Math.round(v)} percent"><circle cx="50" cy="50" r="34" fill="none" stroke="#E6F1F3" stroke-width="10"/><circle cx="50" cy="50" r="34" fill="none" stroke="${esc(color)}" stroke-width="10" stroke-dasharray="${(circ*v/100).toFixed(1)} ${circ.toFixed(1)}" stroke-linecap="round" transform="rotate(-90 50 50)"/><text x="50" y="56" text-anchor="middle" font-size="19" font-weight="800" fill="#003B4A">${Math.round(v)}%</text></svg>`;
  }
  function bars(items){
    return items.map(x=>`<div class="metric-row"><button type="button" data-go="${esc(x.href)}">${esc(x.label)}</button><div class="bar-track"><div class="bar-fill" style="width:${pct(x.value)}%"></div></div><span>${Math.round(pct(x.value))}%</span></div>`).join('');
  }
  window.EVCharts={line,spark,ring,bars};
})();

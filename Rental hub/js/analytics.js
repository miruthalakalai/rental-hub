/* ==========================================================================
   Rental Hub – Lightweight SVG Charts & Sample Analytics
   NOTE: Clearly labeled as Demo / Local Ledger Analytics.
   ========================================================================== */
(function (RH) {
  RH.Analytics = {
    renderBarChart(container, series, valuePrefix = '$') {
      if (!container) return;
      if (!series || !series.length) {
        container.innerHTML = '<p style="color:var(--text-muted);font-size:0.9rem;">No data available yet.</p>';
        return;
      }
      const maxVal = Math.max(10, ...series.map(d => Number(d.value || 0)));
      const w = 560;
      const h = 210;
      const padL = 44;
      const padB = 30;
      const plotW = w - padL - 16;
      const plotH = h - padB - 18;
      const barW = Math.min(42, (plotW / series.length) * 0.56);
      const step = plotW / series.length;

      const bars = series.map((d, i) => {
        const val = Number(d.value || 0);
        const bh = Math.max(4, (val / maxVal) * plotH);
        const x = padL + i * step + (step - barW) / 2;
        const y = 18 + (plotH - bh);
        return `
          <g>
            <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="6" fill="url(#rhBarGrad)">
              <title>${d.label}: ${valuePrefix}${val}</title>
            </rect>
            <text x="${(x + barW / 2).toFixed(1)}" y="${(y - 5).toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0F2342">${valuePrefix}${val}</text>
            <text x="${(x + barW / 2).toFixed(1)}" y="${h - 8}" text-anchor="middle" font-size="11" fill="#64748B">${d.label}</text>
          </g>`;
      }).join('');

      container.innerHTML = `
        <svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;display:block;" role="img" aria-label="Analytics bar chart">
          <defs>
            <linearGradient id="rhBarGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#14B8A6"/>
              <stop offset="100%" stop-color="#0F2342"/>
            </linearGradient>
          </defs>
          <line x1="${padL}" y1="${18 + plotH}" x2="${w - 10}" y2="${18 + plotH}" stroke="#E2E8F0" stroke-width="1.5"/>
          <line x1="${padL}" y1="${18 + plotH / 2}" x2="${w - 10}" y2="${18 + plotH / 2}" stroke="#F1F5F9" stroke-dasharray="4 4"/>
          <text x="6" y="${24}" font-size="10" fill="#94A3B8">${valuePrefix}${Math.round(maxVal)}</text>
          <text x="6" y="${18 + plotH / 2 + 4}" font-size="10" fill="#94A3B8">${valuePrefix}${Math.round(maxVal / 2)}</text>
          <text x="6" y="${18 + plotH}" font-size="10" fill="#94A3B8">${valuePrefix}0</text>
          ${bars}
        </svg>`;
    },

    renderStatusBreakdown(container, items) {
      if (!container) return;
      const total = Math.max(1, items.reduce((s, x) => s + x.count, 0));
      container.innerHTML = `
        <div style="display:grid;gap:10px;">
          ${items.map(it => {
            const pct = Math.round((it.count / total) * 100);
            return `
              <div>
                <div style="display:flex;justify-content:space-between;font-size:0.84rem;margin-bottom:4px;">
                  <span style="font-weight:600;color:var(--navy-900);">${it.label}</span>
                  <span style="color:var(--text-muted);">${it.count} (${pct}%)</span>
                </div>
                <div style="height:8px;background:#E2E8F0;border-radius:999px;overflow:hidden;">
                  <div style="width:${pct}%;height:100%;background:${it.color || 'var(--teal-500)'};border-radius:999px;"></div>
                </div>
              </div>`;
          }).join('')}
        </div>`;
    }
  };
})(window.RentalHub = window.RentalHub || {});

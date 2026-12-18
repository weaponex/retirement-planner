/* global window, document, getComputedStyle */
// Draws the mockups' charts from sample-data.js as plain SVG. Colours come from
// each page's CSS custom properties, so every look uses the same drawing code.
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const raw = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  // shadcn pages name their colours differently: --axis and --line-ink win when set.
  const css = (name) => (name === '--muted' && raw('--axis')) || (name === '--ink' && raw('--line-ink')) || raw(name);
  const el = (tag, attrs, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    if (parent) parent.appendChild(e);
    return e;
  };
  const money = (v) =>
    v >= 1e6 ? `$${(v / 1e6).toFixed(1)}M` : `$${Math.round(v / 1000).toLocaleString('en-CA')}k`;

  function frame(svg, w, h, max, years) {
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    const pad = { l: 48, r: 12, t: 12, b: 26 };
    const x = (i) => pad.l + (i / (years.length - 1)) * (w - pad.l - pad.r);
    const y = (v) => pad.t + (1 - v / max) * (h - pad.t - pad.b);
    for (let k = 0; k <= 4; k++) {
      const v = (max / 4) * k;
      el('line', { x1: pad.l, x2: w - pad.r, y1: y(v), y2: y(v), stroke: css('--grid'), 'stroke-width': 1 }, svg);
      const t = el('text', { x: pad.l - 8, y: y(v) + 4, 'text-anchor': 'end', 'font-size': 11, fill: css('--muted') }, svg);
      t.textContent = money(v);
    }
    years.forEach((yr, i) => {
      if ((i % 6 !== 0 || years.length - 1 - i < 4) && i !== years.length - 1) return;
      const t = el('text', { x: x(i), y: h - 6, 'text-anchor': 'middle', 'font-size': 11, fill: css('--muted') }, svg);
      t.textContent = yr;
    });
    return { x, y };
  }

  /** Stacked areas of the balances. */
  window.drawBalances = function (svg, w, h) {
    const rows = window.SAMPLE.balances;
    const keys = ['registered', 'locked', 'nonreg', 'tfsa'];
    const totals = rows.map((r) => keys.reduce((s, k) => s + r[k], 0));
    const max = Math.ceil(Math.max(...totals) / 400000) * 400000;
    const { x, y } = frame(svg, w, h, max, rows.map((r) => r.y));
    let base = rows.map(() => 0);
    for (const k of keys) {
      const top = rows.map((r, i) => base[i] + r[k]);
      const d =
        top.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join('') +
        base.map((v, i) => `L${x(rows.length - 1 - i)},${y(base[rows.length - 1 - i])}`).join('') +
        'Z';
      el('path', { d, fill: css(`--c-${k}`), opacity: 0.92 }, svg);
      base = top;
    }
  };

  /** Stacked bars of income by source, with the spending need as a line. */
  window.drawIncome = function (svg, w, h) {
    const rows = window.SAMPLE.income;
    const keys = ['work', 'pensions', 'registered', 'nonreg', 'tfsa'];
    const max = Math.ceil(Math.max(...rows.map((r) => keys.reduce((s, k) => s + r[k], 0))) / 50000) * 50000;
    const { x, y } = frame(svg, w, h, max, rows.map((r) => r.y));
    const bw = ((w - 60) / rows.length) * 0.72;
    rows.forEach((r, i) => {
      let b = 0;
      for (const k of keys) {
        if (!r[k]) continue;
        el('rect', { x: x(i) - bw / 2, y: y(b + r[k]), width: bw, height: y(b) - y(b + r[k]), fill: css(`--c-${k}`), rx: 1.5 }, svg);
        b += r[k];
      }
    });
    el('path', { d: rows.map((r, i) => `${i ? 'L' : 'M'}${x(i)},${y(r.need)}`).join(''), fill: 'none', stroke: css('--ink'), 'stroke-width': 2, 'stroke-dasharray': '6 4' }, svg);
  };

  window.money = money;
})();

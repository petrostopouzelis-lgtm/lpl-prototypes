// TraitEI Team Report, after the 2025 sample "TraitEI - Team Report[SAMPLE].pdf": cover, contents, introduction
// with sign-off, the group overview (the four index circles joined by arrows, then the four bars), one page per
// index (Team Emotional Elevation, Top 5%ers, Team Emotional Heterogeneity, Potential for Emotional Conflict:
// the ring chart beside the index's explanation), back cover. Wording: text.json.
//
// Data: { report: { product: 'team', date }, subject: { name },
//         indices: { elevation, top5, heterogeneity, conflict } }   each a percentage, as teique_dev stores it
//         (the indices come from LPL's team norms tables, so the data gives them; see text.json flags)
(function (root) {
  const T = root.TEIQ, S = T.svg, RP = T.reports;
  const BLUE = '#2B9CD6', OR = '#F08A34', GREY = '#C9CCD1';
  const n = S.n;

  // ---- small helpers (kept in this module: each product folder loads on its own)
  // a label in lines of at most max characters, broken at spaces
  const wrap = (t, max) => String(t).split(' ').reduce((ls, w) => {
    const last = ls[ls.length - 1];
    if (last && (last + ' ' + w).length <= max) ls[ls.length - 1] = last + ' ' + w; else ls.push(w);
    return ls;
  }, []);
  const pct = v => Math.round(+v) + '%';
  // a ring arc from 12 o'clock clockwise to the value, its colour running from light to full, with round ends
  // (teique_dev's circleProgress rings)
  function arc(cx, cy, r, t, value, colour) {
    const v = Math.max(0, Math.min(100, +value || 0)), light = S.mix(colour, '#ffffff', 0.62);
    if (v <= 0) return '';
    const a1 = v >= 100 ? 359.99 : v * 3.6, mid = r - t / 2;
    let out = S.arcGrad(cx, cy, r - t, r, 0, a1, light, colour);
    if (v < 100) {
      const [x0, y0] = S.pt(cx, cy, mid, 0), [x1, y1] = S.pt(cx, cy, mid, a1);
      out = S.el('circle', { cx: n(x0), cy: n(y0), r: n(t / 2), fill: light }) + out + S.el('circle', { cx: n(x1), cy: n(y1), r: n(t / 2), fill: colour });
    }
    return out;
  }
  // a white disc with a soft grey edge (the samples' shadowed circles, drawn without SVG filters)
  const disc = (cx, cy, r) => [[3, '#F1F2F4'], [1.6, '#E9EBEE'], [0, '#FFFFFF']]
    .map(([d, c]) => S.el('circle', { cx: n(cx), cy: n(cy), r: n(r + d), fill: c })).join('');
  // the overview's circle: ring, the value and the index name in the middle
  function circle(cx, cy, r, value, ring, ink, label, big) {
    const t = big ? 24 : 21, lines = wrap(label, big ? 18 : 15), fs = big ? 11 : 10.5, lh = fs * 1.2;
    const y0 = cy - (lines.length * lh) / 2 + (big ? 14 : 12);
    let out = disc(cx, cy, r) + arc(cx, cy, r, t, value, ring) + disc(cx, cy, r - t - 4);
    out += S.text(cx, y0 - (big ? 20 : 17), pct(value), { 'text-anchor': 'middle', 'font-family': S.FONT_B, 'font-size': big ? 17 : 15, 'font-weight': 600, fill: ink });
    lines.forEach((l, i) => { out += S.text(cx, y0 + i * lh, l, { 'text-anchor': 'middle', 'font-family': S.FONT_B, 'font-size': fs, 'font-weight': 600, fill: '#000' }); });
    return out;
  }
  // a blue arrow from (x0, y0) to (x1, y1) (the overview's arrows into the conflict circle)
  function arrow(x0, y0, x1, y1) {
    const a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0), w = 4.5, hw = 11, hl = 15;
    const P = (d, o) => `${n(x0 + d * Math.cos(a) - o * Math.sin(a))},${n(y0 + d * Math.sin(a) + o * Math.cos(a))}`;
    return S.el('polygon', { points: [P(0, -w), P(L - hl, -w), P(L - hl, -hw), P(L, 0), P(L - hl, hw), P(L - hl, w), P(0, w)].join(' '), fill: BLUE });
  }
  // the bars' three tracks (30%, 40%, 30% of the width, as teique_dev's progress bars) filled up to the value
  function bar3(x0, y, w, h, value, fills) {
    const v = Math.max(0, Math.min(100, +value || 0)), gap = 5, parts = [[0, 30], [30, 70], [70, 100]], inner = w - 2 * gap;
    let x = x0, out = '';
    parts.forEach(([a, b], i) => {
      const tw = inner * (b - a) / 100, f = Math.max(0, Math.min(1, (v - a) / (b - a)));
      [[0, '#E2E4E8'], [0.7, '#EFF0F2'], [1.4, '#FFFFFF']].forEach(([d, c]) => { out += S.el('rect', { x: n(x + d), y: n(y + d), width: n(tw - 2 * d), height: n(h - 2 * d), rx: n(h / 2 - d), fill: c }); });
      if (f > 0) out += S.el('rect', { x: n(x), y: n(y), width: n(Math.max(h, tw * f)), height: h, rx: h / 2, fill: fills[i] });
      x += tw + gap;
    });
    return out;
  }

  // The overview (sample page 4): Team Emotional Elevation and Top 5%ers above, arrows into Potential for
  // Emotional Conflict in the middle, Team Emotional Heterogeneity below with its arrow up.
  function overview(ix, I) {
    const W = 515, H = 486, E = [100, 70, 66], P5 = [415, 70, 66], C = [257.5, 200, 76], Ht = [257.5, 414, 66];
    // an arrow along the line between two circles, clear of both
    const join = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d, s = a[2] + 10, e = d - b[2] - 8;
      return arrow(a[0] + ux * s, a[1] + uy * s, a[0] + ux * e, a[1] + uy * e); };
    const out = [join(E, C), join(P5, C), join(Ht, C),
      circle(E[0], E[1], E[2], ix.elevation, BLUE, BLUE, I.elevation.name),
      circle(P5[0], P5[1], P5[2], ix.top5, OR, BLUE, I.top5.name),
      circle(C[0], C[1], C[2], ix.conflict, OR, OR, I.conflict.name, true),
      circle(Ht[0], Ht[1], Ht[2], ix.heterogeneity, OR, BLUE, I.heterogeneity.name)];
    return S.root(W, H, out.join(''), I.order.map(id => `${I[id].name} ${pct(ix[id])}`).join(', '));
  }
  // The four bars under the overview: name, value, the three tracks (Team Emotional Elevation blue, the others
  // orange, as in the sample)
  function bars(ix, I) {
    const W = 515, row = 27, H = row * 4 + 4;
    let out = '';
    I.order.forEach((id, i) => {
      const y = 4 + i * row, c = id === 'elevation' ? BLUE : OR;
      out += S.text(196, y + 10, I[id].name, { 'text-anchor': 'end', 'font-family': S.FONT_B, 'font-size': 11.5, 'font-weight': 300, fill: '#000' });
      out += S.text(204, y + 10, pct(ix[id]), { 'font-family': S.FONT_B, 'font-size': 11.5, 'font-weight': 300, fill: '#000' });
      out += bar3(244, y + 1, 271, 9, ix[id], [c, c, c]);
    });
    return S.root(W, H, out, 'Summary graphs');
  }
  // The index pages' ring (sample pages 5 to 8): 0% at the top, the colour running clockwise to the value through
  // Low (top right), Average (bottom) and High (top left); grey marks at 0%, 30% and 70%.
  function gauge(value, colour, G, name) {
    const W = 240, H = 230, cx = 120, cy = 112, r = 82, t = 30;
    let out = S.el('circle', { cx, cy, r: r + 1.5, fill: S.mix(colour, '#ffffff', 0.78) }) + S.el('circle', { cx, cy, r, fill: '#fff' });
    out += arc(cx, cy, r, t, value, colour).replace(/<circle[^>]*>/g, '');   // squared ends here, as in the sample
    out += S.el('circle', { cx, cy, r: r - t, fill: S.mix(colour, '#ffffff', 0.85) }) + S.el('circle', { cx, cy, r: r - t - 1.2, fill: '#fff' });
    [0, 108, 252].forEach(a => { const [x0, y0] = S.pt(cx, cy, r - t - 2, a), [x1, y1] = S.pt(cx, cy, r + 4, a); out += S.el('line', { x1: n(x0), y1: n(y0), x2: n(x1), y2: n(y1), stroke: GREY, 'stroke-width': 1.4 }); });
    const lab = (a, txt, rot) => { const [x, y] = S.pt(cx, cy, r + 11, a); return S.text(x, y, txt, { 'text-anchor': 'middle', 'font-family': S.FONT_B, 'font-size': 9.5, 'font-weight': 300, fill: '#000', transform: `rotate(${rot} ${n(x)} ${n(y)})` }); };
    out += lab(45, G.low, 45) + lab(-45, G.high, -45);
    out += S.text(cx, cy + r + 22, G.average, { 'text-anchor': 'middle', 'font-family': S.FONT_B, 'font-size': 11, 'font-weight': 300, fill: '#000' });
    out += S.text(cx, cy + 12, pct(value), { 'text-anchor': 'middle', 'font-family': S.FONT_B, 'font-size': 33, 'font-weight': 600, fill: colour });
    return S.root(W, H, out, `${name}: ${pct(value)}`);
  }

  RP.register('team', {
    name: 'TraitEI Team',
    build(data, lib, k) {
      const { P, esc, add, head } = k, I = lib.indices, C = lib.contents, ix = data.indices || {};
      I.order.forEach(id => { if (!isFinite(+ix[id])) throw new Error(`The Team Report data file has no "${id}" index.`); });
      k.cover(lib.cover_html, 'TEIQue Team Report');
      k.sections.push({ id: 'toc', kind: 'contents', title: C.title, color: BLUE, headHtml: head(C.title) });

      const it = lib.intro;
      add('intro', it.title, BLUE, [head(it.title_html, true), `<div>${it.paragraphs.map(t => P(t)).join('')}</div>`,
        `<div class="signoff tm-signoff">${it.signoff.map(t => P(t)).join('')}</div>`], { tocTitle: C.intro });

      // the overview page: the circles (contents: Group Overview) and the bars (contents: Summary graphs)
      add('overview', C.overview, BLUE, [`<div class="chart tm-overview">${overview(ix, I)}</div>`], { mergeNext: true });
      add('summary', C.summary, BLUE, [`<div class="chart tm-bars">${bars(ix, I)}</div>`]);

      // one page per index: Team Emotional Elevation in blue, the others in orange, as in the sample; the ring on
      // the left for the first two, on the right for the last two
      I.order.forEach((id, i) => {
        const c = id === 'elevation' ? BLUE : OR, g = `<div class="chart tm-gauge">${gauge(ix[id], c, lib.gauge, I[id].name)}</div>`, txt = `<div class="tm-txt">${P(I[id].text)}</div>`;
        add(id, I[id].name, c, [head(I[id].name), `<div class="tm-row">${i < 2 ? g + txt : txt + g}</div>`], { tocTitle: C[id] });
      });
      return k.finish();
    }
  });
})(window);

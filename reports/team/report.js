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
  // section colours: the report blue and the design system's orange; charts in the current report style (the
  // TEIQue reports' score wheel, RP.scoreBar in src/common.js), not the 2025 sample's (Petros, 2026-12-18)
  const BLUE = T.BLUE, OR = '#E47C2D', C = T.charts;
  const n = S.n;
  const pct = v => Math.round(+v) + '%';
  const colourOf = id => (id === 'elevation' ? 'blue' : 'orange');
  // a wheel (the TEIQue reports' score wheel, C.gauge) placed in the overview at (cx, cy), its ring radius r
  function wheel(cx, cy, r, value, colour) {
    const box = r * 196 / 92, svg = C.gauge({ self: { x: Math.round(+value) }, others: { x: Math.round(+value) } }, 'x',
      { single: true, compact: true, bands: false, group: RP.COLOURS[colour], name: '' });
    return svg.replace('<svg ', `<svg x="${n(cx - box / 2)}" y="${n(cy - box / 2)}" width="${n(box)}" height="${n(box)}" `);
  }
  // an index's name in lines of at most max characters, centred at (cx, y)
  const caption = (cx, y, t, max, anchor = 'middle') => String(t).split(' ').reduce((ls, w) => { const l = ls[ls.length - 1]; if (l && (l + ' ' + w).length <= max) ls[ls.length - 1] = l + ' ' + w; else ls.push(w); return ls; }, [])
    .map((l, i) => S.text(cx, y + i * 13.5, l, { 'text-anchor': anchor, 'font-family': S.FONT_T, 'font-size': 11, 'font-weight': 600, fill: '#1E1E1E' })).join('');
  // an arrow from (x0, y0) to (x1, y1) in the design system's blue, rounded
  function arrow(x0, y0, x1, y1) {
    const a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0), hl = 11, hw = 8;
    const P = (d, o) => `${n(x0 + d * Math.cos(a) - o * Math.sin(a))},${n(y0 + d * Math.sin(a) + o * Math.cos(a))}`;
    return S.el('line', { x1: n(x0), y1: n(y0), x2: P(L - hl + 2, 0).split(',')[0], y2: P(L - hl + 2, 0).split(',')[1], stroke: '#66BAE2', 'stroke-width': 3, 'stroke-linecap': 'round' }) +
      S.el('polygon', { points: [P(L - hl, -hw), P(L, 0), P(L - hl, hw)].join(' '), fill: '#259DD5', stroke: '#259DD5', 'stroke-width': 1.5, 'stroke-linejoin': 'round' });
  }

  // The overview (sample page 4): Team Emotional Elevation and Top 5%ers above, arrows into Potential for
  // Emotional Conflict in the middle, Team Emotional Heterogeneity below with its arrow up. Each wheel's name sits
  // under it; Potential for Emotional Conflict's beside it, clear of the three arrows.
  function overview(ix, I) {
    const W = 515, H = 500, E = [100, 62, 52], P5 = [415, 62, 52], Cf = [257.5, 228, 64], Ht = [257.5, 412, 52];
    const join = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d, s = a[2] + 14, e = d - b[2] - 12;
      return arrow(a[0] + ux * s, a[1] + uy * s, a[0] + ux * e, a[1] + uy * e); };
    const out = [join(E, Cf), join(P5, Cf), join(Ht, Cf),
      wheel(E[0], E[1], E[2], ix.elevation, 'blue'), caption(E[0], E[1] + E[2] + 22, I.elevation.name, 18),
      wheel(P5[0], P5[1], P5[2], ix.top5, 'orange'), caption(P5[0], P5[1] + P5[2] + 22, I.top5.name, 18),
      wheel(Cf[0], Cf[1], Cf[2], ix.conflict, 'orange'), caption(Cf[0] + Cf[2] + 18, Cf[1] - 2, I.conflict.name, 13, 'start'),
      wheel(Ht[0], Ht[1], Ht[2], ix.heterogeneity, 'orange'), caption(Ht[0], Ht[1] + Ht[2] + 22, I.heterogeneity.name, 34)];
    return S.root(W, H, out.join(''), I.order.map(id => `${I[id].name} ${pct(ix[id])}`).join(', '));
  }
  // The four bars under the overview: name, then the value and its bar (Team Emotional Elevation blue, the others
  // orange, as in the sample)
  const bars = (ix, I) => `<div class="card tm-bars">${I.order.map(id => `<div class="r"><span>${S.esc(I[id].name)}</span>${RP.scoreBar(ix[id], colourOf(id))}</div>`).join('')}</div>`;

  RP.register('team', {
    name: 'TraitEI Team',
    cover: data => RP.groupCover(data, 'Team Report'),
    coverWhy: () => RP.GROUP_COVER_WHY,
    build(data, lib, k) {
      const { P, esc, add, head } = k, I = lib.indices, Ct = lib.contents, ix = data.indices || {};
      I.order.forEach(id => RP.num(ix[id], `The "${id}" index (indices.${id})`));
      RP.uniqueNames(data.members, 'Member');
      (data.members || []).forEach(m => Object.keys(m.facets || {}).forEach(f => RP.num(m.facets[f], `${m.name}'s "${f}" score`)));
      k.cover(lib.cover_html, 'TEIQue Team Report');
      k.sections.push({ id: 'toc', kind: 'contents', title: Ct.title, color: BLUE, headHtml: head(Ct.title) });

      const it = lib.intro;
      add('intro', it.title, BLUE, [head(it.title_html, true), `<div>${it.paragraphs.map(t => P(t)).join('')}</div>`,
        `<div class="signoff tm-signoff">${it.signoff.map(t => P(t)).join('')}</div>`], { tocTitle: Ct.intro });

      // the overview page: the circles (contents: Group Overview) and the bars (contents: Summary graphs)
      add('overview', Ct.overview, BLUE, [`<div class="chart tm-overview">${overview(ix, I)}</div>`], { mergeNext: true });
      add('summary', Ct.summary, BLUE, [bars(ix, I)]);

      // one page per index: Team Emotional Elevation in blue, the others in orange, as in the sample; the wheel (with
      // the Low / Average / High bands, as in the sample) on the left for the first two, on the right for the last two
      I.order.forEach((id, i) => {
        const c = id === 'elevation' ? BLUE : OR, g = RP.wheel(ix[id], colourOf(id), { bands: true, labels: true, name: I[id].name, cls: 'tm-gauge' }), txt = `<div class="tm-txt">${P(I[id].text)}</div>`;
        add(id, I[id].name, c, [head(I[id].name), `<div class="tm-row">${i < 2 ? g + txt : txt + g}</div>`], { tocTitle: Ct[id] });
      });
      return k.finish();
    }
  });
})(window);

// TraitEI Team Selection Report, after the 2025 sample "TraitEI - Team Selection Report[SAMPLE].pdf": cover,
// contents, introduction with the areas of application and sign-off, then one page per team: the ideal team and
// its alternatives (the team's four index circles, Potential for Emotional Conflict first and larger, then the
// candidate list with each candidate's Global TraitEI Score), back cover. Wording: text.json.
//
// Data: { report: { product: 'team-selection', date, size }, subject: { name },
//         members: [{ name, score }],                         the candidates; score: Global TraitEI Score, %
//         teams: [{ indices: { conflict, elevation, top5, heterogeneity }, members: [name, ...] }] }
//   teams: the ideal team and up to three alternatives, as teique_dev stores them (it works the indices out from
//   LPL's norms tables, so the data gives them); the report puts the lowest Potential for Emotional Conflict first.
(function (root) {
  const T = root.TEIQ, S = T.svg, RP = T.reports;
  const BLUE = '#2B9CD6', OR = '#F08A34', RED = '#C02B27';
  const n = S.n;

  // ---- small helpers (kept in this module: each product folder loads on its own)
  const wrap = (t, max) => String(t).split(' ').reduce((ls, w) => {
    const last = ls[ls.length - 1];
    if (last && (last + ' ' + w).length <= max) ls[ls.length - 1] = last + ' ' + w; else ls.push(w);
    return ls;
  }, []);
  // as teique_dev shows a team's values: rounded, kept between 1% and 99%
  const shown = v => Math.max(1, Math.min(99, Math.round(+v || 0)));
  // a ring arc from 12 o'clock clockwise to the value, light to full colour, round ends (circleProgress)
  function arc(cx, cy, r, t, v, colour) {
    const light = S.mix(colour, '#ffffff', 0.62);
    if (v <= 0) return '';
    const a1 = v >= 100 ? 359.99 : v * 3.6, mid = r - t / 2, [x0, y0] = S.pt(cx, cy, mid, 0), [x1, y1] = S.pt(cx, cy, mid, a1);
    return S.el('circle', { cx: n(x0), cy: n(y0), r: n(t / 2), fill: light }) + S.arcGrad(cx, cy, r - t, r, 0, a1, light, colour) +
      S.el('circle', { cx: n(x1), cy: n(y1), r: n(t / 2), fill: colour });
  }
  const disc = (cx, cy, r) => [[3, '#F1F2F4'], [1.6, '#E9EBEE'], [0, '#FFFFFF']]
    .map(([d, c]) => S.el('circle', { cx: n(cx), cy: n(cy), r: n(r + d), fill: c })).join('');
  function circle(cx, cy, r, v, ring, ink, label, big) {
    const t = big ? 15 : 12, lines = wrap(label, big ? 14 : 15), fs = big ? 10.5 : 8.2, lh = fs * 1.18, vs = big ? 15.5 : 12;
    const y0 = cy - (lines.length * lh) / 2 + vs * 0.55 + 3;
    let out = disc(cx, cy, r) + arc(cx, cy, r, t, v, ring) + disc(cx, cy, r - t - 3);
    out += S.text(cx, y0 - vs * 0.75 - 2, v + '%', { 'text-anchor': 'middle', 'font-family': S.FONT_B, 'font-size': vs, 'font-weight': 600, fill: ink });
    lines.forEach((l, i) => { out += S.text(cx, y0 + i * lh + fs * 0.4, l, { 'text-anchor': 'middle', 'font-family': S.FONT_B, 'font-size': fs, 'font-weight': 600, fill: '#000' }); });
    return out;
  }
  // a team's four circles in a row (sample pages 4 to 7): Potential for Emotional Conflict larger and orange, its
  // number black; the other three smaller and blue; bottoms in line
  function circles(ix, Tm) {
    const W = 515, H = 136, R = 63, r = 51, base = 133;
    let out = circle(R + 2, base - R, R, shown(ix.conflict), OR, '#000', Tm.names.conflict, true);
    ['elevation', 'top5', 'heterogeneity'].forEach((id, i) => { out += circle(196 + i * 130, base - r, r, shown(ix[id]), BLUE, BLUE, Tm.names[id]); });
    return S.root(W, H, out, Tm.order.map(id => `${Tm.names[id]} ${shown(ix[id])}%`).join(', '));
  }
  // a candidate's score bar: three tracks (30%, 40%, 30% of the width, as teique_dev's), in reds that deepen
  // from the first track to the last
  function bar(score) {
    const W = 330, h = 11, gap = 6, inner = W - 2 * gap, id = S.id('tsbar'), v = Math.max(0, Math.min(100, +score || 0));
    const reds = [['#F6C3C3', '#F09696'], ['#F2A5A5', '#E86A6A'], ['#EE9090', '#E42D2D']];
    let defs = '', out = '', x = 0;
    [[0, 30], [30, 70], [70, 100]].forEach(([a, b], i) => {
      const tw = inner * (b - a) / 100, f = Math.max(0, Math.min(1, (v - a) / (b - a)));
      defs += S.vGrad(`${id}-${i}`, reds[i][0], reds[i][1]);
      [[0, '#E2E4E8'], [0.7, '#EFF0F2'], [1.4, '#FFFFFF']].forEach(([d, c]) => { out += S.el('rect', { x: n(x + d), y: n(d), width: n(tw - 2 * d), height: n(h - 2 * d), rx: n(h / 2 - d), fill: c }); });
      if (f > 0) out += S.el('rect', { x: n(x), y: 0, width: n(Math.max(h, tw * f)), height: h, rx: 3.5, fill: `url(#${id}-${i})` });
      x += tw + gap;
    });
    return S.root(W, h, `<defs>${defs}</defs>${out}`, `${Math.round(v)}%`);
  }
  function list(names, members, Tm, esc) {
    const rows = names.map(nm => {
      const m = members.find(x => x.name === nm);
      if (!m) throw new Error(`A team lists "${nm}", who is not among the candidates (members).`);
      return `<tr><td class="nm">${esc(m.name)}</td><td class="sc"><div class="in"><span>${Math.round(+m.score)}%</span><div class="bar">${bar(m.score)}</div></div></td></tr>`;
    }).join('');
    return `<div class="card ts-list"><h4>${esc(Tm.list_title)}</h4><table><thead><tr><th>${esc(Tm.candidate)}</th><th>${esc(Tm.score)}</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  }

  RP.register('team-selection', {
    name: 'TraitEI Team Selection',
    build(data, lib, k) {
      const { P, esc, fmt, add, head } = k, C = lib.contents, Tm = lib.teams, it = lib.intro;
      const members = data.members || [], teams = (data.teams || []).slice();
      if (!teams.length) throw new Error('The Team Selection data file has no teams.');
      teams.forEach((t, i) => Tm.order.forEach(id => { if (!isFinite(+(t.indices || {})[id])) throw new Error(`Team ${i + 1} has no "${id}" index.`); }));
      // the ideal team first: the lowest Potential for Emotional Conflict (as teique_dev's pickTeams), ties in data order
      teams.sort((a, b) => a.indices.conflict - b.indices.conflict);

      k.cover(lib.cover_html, 'Team TraitEI Team Selection Report');
      k.sections.push({ id: 'toc', kind: 'contents', title: C.title, color: BLUE, headHtml: head(C.title) });

      add('intro', it.title, BLUE, [head(it.title_html, true), `<div>${it.paragraphs.map(t => P(t)).join('')}</div>`,
        `<ul class="ts-areas">${it.areas.map(a => `<li>${esc(a)}</li>`).join('')}</ul>`, P(it.closing),
        `<div class="signoff ts-signoff">${it.signoff.map(t => P(t)).join('')}</div>`], { tocTitle: C.intro });

      teams.forEach((t, i) => {
        const title = i === 0 ? Tm.ideal : fmt(Tm.alternative, { n: i });
        add('team-' + (i + 1), title, BLUE, [head(title), `<div class="chart ts-circles">${circles(t.indices, Tm)}</div>`, list(t.members || [], members, Tm, esc)]);
      });
      return k.finish();
    }
  });
})(window);

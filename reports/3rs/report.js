// 3Rs (Rapid Reasoning Response Test) report, after the 2025 sample "3Rs Report[SAMPLE].pdf":
// cover, introduction with sign-off, overview of results (score distribution chart and the score sentence),
// notes on the score (five headed cards), how to boost reasoning ability (five headed cards), back cover.
// Wording: text.json. Score logic: text.json "scoring" (revised from teique_dev's iq module, see its flags).
//
// Data: { report: { product: '3rs', date }, subject: { name }, score }   score: the test's points (IQ scale)
(function (root) {
  const T = root.TEIQ, S = T.svg, RP = T.reports;
  const OR = '#F08A34';

  // the share of people below a score: the normal curve's cumulative probability (Abramowitz and Stegun 7.1.26)
  const phi = z => { const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2), e = Math.exp(-z * z / 2);
    const erf = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * e;
    return z >= 0 ? (1 + erf) / 2 : (1 - erf) / 2; };
  const ordinal = n => n + ((n % 100 >= 11 && n % 100 <= 13) ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' })[n % 10] || 'th');

  // The score distribution (sample page 3): the IQ curve in bands (2%, 14%, 34%, 34%, 14%, 2%, with 0.1% in the
  // tails), the 68% and 95% spans, and the score with its error range marked on the axis where they belong.
  function distribution(score, lib, sc) {
    const W = 520, H = 330, x0 = 62, x1 = 500, base = 268, top = 58, lo = 40, hi = 160;
    const X = v => x0 + (Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo) * (x1 - x0);
    const Y = v => base - Math.exp(-Math.pow((v - sc.mean) / sc.sd, 2) / 2) * (base - top);
    const id = S.id('iq'), n = S.n;
    const area = (a, b) => { let d = `M${n(X(a))},${base}`; for (let v = a; v <= b + 1e-9; v += 0.5) d += ` L${n(X(v))},${n(Y(v))}`; return d + ` L${n(X(b))},${base} Z`; };
    const grad = (key, c1, c2) => `<linearGradient id="${id}-${key}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>`;
    const defs = grad('m', '#6A8CC0', '#4C7BC0') + grad('o', '#EBB08A', '#E8823C') + grad('b', '#6EC0E6', '#3A9FD3') +
      `<marker id="${id}-a" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0 L6,3 L0,6" fill="none" stroke="#fff" stroke-width="1"/></marker>`;
    const m = sc.mean, s = sc.sd;
    let out = '';
    [[lo, m - 3 * s, '#D2D2D2'], [m + 3 * s, hi, '#D2D2D2'], [m - 3 * s, m - 2 * s, `url(#${id}-b)`], [m + 2 * s, m + 3 * s, `url(#${id}-b)`],
      [m - 2 * s, m - s, `url(#${id}-o)`], [m + s, m + 2 * s, `url(#${id}-o)`], [m - s, m + s, `url(#${id}-m)`]]
      .forEach(([a, b, f]) => { out += S.el('path', { d: area(a, b), fill: f }); });
    // white band edges, the centre line, the 68% and 95% spans
    [m - 2 * s, m - s, m + s, m + 2 * s].forEach(v => { out += S.el('line', { x1: n(X(v)), x2: n(X(v)), y1: n(Y(v)), y2: base, stroke: '#fff', 'stroke-width': 1.2 }); });
    out += S.el('line', { x1: n(X(m)), x2: n(X(m)), y1: top, y2: base, stroke: '#fff', 'stroke-width': 1.2 });
    const span = (a, b, y, label) => S.el('line', { x1: n(X(a)), x2: n(X(b)), y1: y, y2: y, stroke: '#fff', 'stroke-width': 0.9, 'marker-start': `url(#${id}-a)`, 'marker-end': `url(#${id}-a)` }) +
      S.text(X(m), y - 4.5, label, { 'text-anchor': 'middle', 'font-size': 7.5, fill: '#fff' });
    out += span(m - s, m + s, n(Y(m - s)), '68%') + span(m - 2 * s, m + 2 * s, n(Y(m - 2 * s)), '95%');
    // the share in each band
    const share = (v, label, dy) => S.text(X(v), n(Y(v) - dy), label, { 'text-anchor': 'middle', 'font-size': 7.5, fill: '#8C8C8C' });
    out += S.text(X(m - 0.6 * s), top - 4, '34%', { 'text-anchor': 'end', 'font-size': 7.5, fill: '#8C8C8C' }) + S.text(X(m + 0.6 * s), top - 4, '34%', { 'font-size': 7.5, fill: '#8C8C8C' }) + share(m - 1.5 * s, '14%', 14) + share(m + 1.5 * s, '14%', 14) +
      share(m - 2.5 * s, '2%', 9) + share(m + 2.5 * s, '2%', 9) + share(m - 3.4 * s, '0.1%', 9) + share(m + 3.4 * s, '0.1%', 9);
    // axes and ticks
    out += S.el('path', { d: `M${x0 - 14},${base} L${x1 + 8},${base} M${x0 - 14},${base} L${x0 - 14},${top - 18}`, fill: 'none', stroke: '#333', 'stroke-width': 0.8 }) +
      S.el('path', { d: `M${x1 + 4},${base - 3} L${x1 + 8},${base} L${x1 + 4},${base + 3} M${x0 - 17},${top - 14} L${x0 - 14},${top - 18} L${x0 - 11},${top - 14}`, fill: 'none', stroke: '#333', 'stroke-width': 0.8 });
    for (let v = m - 3 * s; v <= m + 3 * s; v += s) out += S.text(X(v), base + 12, String(v), { 'text-anchor': 'middle', 'font-size': 7.5, fill: '#8C8C8C' });
    out += S.text(16, (base + top) / 2, lib.chart.axis, { 'text-anchor': 'middle', 'font-size': 9.5, fill: '#666', transform: `rotate(-90 16 ${(base + top) / 2})` });
    out += S.text(W / 2, 22, lib.chart.title, { 'text-anchor': 'middle', 'font-size': 11, fill: '#555' });
    // the score: dotted lines at its error range, three red dots on the axis, the range and the score below
    const e = sc.error;
    [score - e, score + e].forEach(v => { out += S.el('line', { x1: n(X(v)), x2: n(X(v)), y1: n(Math.max(top + 4, Y(v))), y2: base, stroke: '#fff', 'stroke-width': 1, 'stroke-dasharray': '1.5 2.2' }); });
    [[score - e, 3], [score, 4], [score + e, 3]].forEach(([v, r]) => { out += S.el('circle', { cx: n(X(v)), cy: base, r, fill: '#E3000F', stroke: '#fff', 'stroke-width': 1 }); });
    const cx = n(Math.max(x0 + 30, Math.min(x1 - 30, X(score))));
    out += S.el('text', { x: cx, y: base + 25, 'text-anchor': 'middle', 'font-size': 8, 'font-family': S.FONT_T, fill: T.INK },
      `${score - e} <tspan fill="#E3000F">←•→</tspan> ${score + e}`);
    out += S.text(cx, base + 36, lib.chart.your_score.replace('{score}', score), { 'text-anchor': 'middle', 'font-size': 8, fill: '#E3000F' });
    return S.root(W, H, `<defs>${defs}</defs>${out}`, `${lib.chart.title}: ${lib.chart.your_score.replace('{score}', score)}`);
  }

  RP.register('3rs', {
    name: '3Rs',
    build(data, lib, k) {
      const { P, esc, fmt, add, head, card } = k, sc = lib.scoring;
      // the score on the IQ scale (mean 100, SD 15); 0 to 200 covers every score the test can give
      const score = Math.round(RP.num(data.score, 'The 3Rs score (score)', 0, 200));
      // the sample's own cover (3rs/cover.jpg: its picture, without the sample watermark) with the title, the name and
      // the copyright set where the sample prints them; the 3Rs has no generated cover (Petros, 2026-12-14)
      // a long name shrinks, then wraps to two lines, to stay inside the white card (about 34 characters fit as printed)
      const nm = data.subject.name, len = [...nm].length, one = 12.8 * 34 / Math.max(34, len);
      const nst = one >= 9.5 ? `font-size:${S.n(one)}pt` : `font-size:${S.n(Math.max(7, Math.min(9.5, 12.8 * 68 / len)))}pt;white-space:normal;line-height:1.2;left:172pt;right:172pt;top:479pt`;
      k.cover(lib.cover_html, '3RS Report', `<div class="rr-cover"><div class="t">${lib.cover_title_html}</div>` +
        `<div class="n" style="${nst}">${esc(nm)}</div><div class="c">${esc(fmt(lib.footer.copyright, { year: k.year }))}</div></div>`);
      // the title's three Rs in orange, as in the sample
      const title = t => head(esc(t).replace(/\bR/g, `<span style="color:${OR}">R</span>`), true);

      add('intro', lib.intro.title, T.BLUE, [title(lib.intro.title), `<div>${lib.intro.paragraphs.map(t => P(t)).join('')}</div>`,
        `<div class="signoff">${lib.intro.signoff.map(t => P(t)).join('')}</div>`]);

      const pct = Math.max(1, Math.min(99, Math.round(phi((score - sc.mean) / sc.sd) * 100)));
      const band = sc.bands.find(b => score <= b.max) || sc.bands[sc.bands.length - 1];
      const R = lib.results;
      add('results', R.title, T.BLUE, [head(R.title),
        `<div class="card rp-chart"><div class="chart">${distribution(score, R, sc)}</div></div>`,
        P(fmt(R.sentence, { score, percentile: ordinal(pct), level: R.levels[band.id] }))]);

      const vars = { low: score - sc.error, high: score + sc.error };
      add('notes', lib.notes.cards[0].title, T.BLUE, lib.notes.cards.map(c => card(P(fmt(c.text, vars)), c.title)), { noToc: true });

      const B = lib.boost;
      // two pages, each under the title, as in the sample: the opening and three methods, then the last two
      add('boost', B.title, T.BLUE, [head(B.title), `<div>${B.paragraphs.map(t => P(t)).join('')}</div>`].concat(B.cards.slice(0, 3).map(c => card(P(c.text), c.title))));
      add('boost-2', B.title, T.BLUE, [head(B.title)].concat(B.cards.slice(3).map(c => card(P(c.text), c.title))), { noToc: true });
      return k.finish();
    }
  });
})(window);

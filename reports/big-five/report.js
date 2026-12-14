// TEIQue® Big Five report. No sample report exists: pages, order and wording follow teique_dev's
// common/modules/big_five_report/views/default/index.php and its partials (_neur, _extra, _open, _agree, _cons), on
// the engine's look. Cover, contents, introduction with sign-off, Summary of Results I (table, radar chart),
// Summary of Results II (a card per trait, wheel chart), then per trait: I (definition, score wheel and score
// sentence, interpretation), II (general strengths and weaknesses, personal development tips), III (workplace
// strengths and weaknesses, workplace development tips), Linking ... to Your TEIQue® Profile; back cover.
// Wording: text.json. Logic: levels in text.json "scoring"; decisions in its "flags".
//
// Data: { report: { product: 'big-five', date }, subject: { name },
//         scores: { neur, extra, open, agree, cons } }   the five Big Five percentiles (1-99)
(function (root) {
  const T = root.TEIQ, S = T.svg, RP = T.reports, C = T.charts, n = S.n;
  const esc = S.esc;
  const ordinal = v => v + ((v % 100 >= 11 && v % 100 <= 13) ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' })[v % 10] || 'th');
  const levelOf = (s, lv) => (lv.find(l => s <= l.max) || lv[lv.length - 1]).id;

  // the Big Five as a chart structure, so the engine's score wheel (T.charts.gauge) draws each trait in its colour
  const model = lib => ({ GLOBAL: T.MODELS.teique.GLOBAL, FACETS: {},
    GROUPS: lib.order.map(id => { const t = lib.traits[id]; return { id, name: t.name, scored: true, fill: t.fill, light: t.light, text: t.fill, facets: [] }; }) });

  // Summary of Results I: the radar chart (teique_dev's #results-chart): rings every 10%, five axes, the scores
  // joined as a shape, a coloured dot with the percentage on each axis, the trait names outside
  function radar(sc, lib) {
    const W = 640, H = 440, cx = 320, cy = 222, R = 150, uid = S.id('bfr');
    const ang = i => i * 72, P = (r, a) => S.pt(cx, cy, r, a);
    let defs = `<radialGradient id="${uid}-g" cx="50%" cy="50%" r="65%"><stop offset="0" stop-color="#ffffff" stop-opacity=".2"/><stop offset=".45" stop-color="#dbd9ef" stop-opacity=".55"/><stop offset="1" stop-color="#f3df9d" stop-opacity=".72"/></radialGradient>` +
      `<filter id="${uid}-sh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="2" stdDeviation="3" flood-opacity=".18"/></filter>`;
    let out = S.el('circle', { cx, cy, r: R + 20, fill: '#F4F4F5', stroke: '#E1E1E3', 'stroke-width': 1 });
    for (let i = 1; i <= 10; i++) out += S.el('circle', { cx, cy, r: n(R * i / 10), fill: 'none', stroke: '#C4C4C4', 'stroke-width': 0.8, 'stroke-dasharray': '5 6' });
    lib.order.forEach((id, i) => { const p = P(R + 8, ang(i)); out += S.el('line', { x1: cx, y1: cy, x2: n(p[0]), y2: n(p[1]), stroke: '#CFCFCF', 'stroke-width': 0.8 }); });
    for (let i = 1; i <= 10; i++) out += S.text(cx + 4, cy + R * i / 10 + 3, `${i * 10}%`, { 'font-size': 7, fill: '#9EA0A3', 'font-family': S.FONT_B, 'text-anchor': 'middle' });
    const pts = lib.order.map((id, i) => P(R * T.clamp(sc[id], 0, 100) / 100, ang(i)));
    out += S.el('polygon', { points: pts.map(p => `${n(p[0])},${n(p[1])}`).join(' '), fill: `url(#${uid}-g)`, stroke: '#fff', 'stroke-width': 3, opacity: 0.9 });
    lib.order.forEach((id, i) => {
      const t = lib.traits[id], p = pts[i];
      out += S.el('circle', { cx: n(p[0]), cy: n(p[1]), r: 15, fill: t.fill, stroke: '#fff', 'stroke-width': 1.2, filter: `url(#${uid}-sh)` }) +
        S.text(p[0], p[1] + 3.6, `${sc[id]}%`, { 'font-size': 10, 'font-weight': 700, fill: '#fff', 'text-anchor': 'middle', 'font-family': S.FONT_B });
      // the names outside the backdrop: centred above the top axis, beside the side axes, below the lower ones
      const a = ang(i), q = P(R + 30, a), anchor = a === 0 || a > 90 && a < 270 ? 'middle' : a < 180 ? 'start' : 'end';
      out += S.text(q[0] + (a > 90 && a < 270 ? (a < 180 ? 14 : -14) : 0), q[1] + (a === 0 ? -2 : a > 90 && a < 270 ? 16 : 5), t.chart_name, { 'font-size': 15, 'font-weight': 600, 'font-style': 'italic', fill: t.fill, 'text-anchor': anchor });
    });
    return S.root(W, H, `<defs>${defs}</defs>${out}`, `${lib.summary1.chart.label}: ` + lib.order.map(id => `${lib.traits[id].chart_name} ${sc[id]}%`).join(', '));
  }

  // Summary of Results II: the wheel (teique_dev's #wheel): one sector per trait, its length in proportion to the
  // score, the percentage on it and the trait name on the outer ring; dashed rings at the band edges (30, 70)
  function wheel(sc, lib) {
    const W = 600, H = 600, cx = 300, cy = 300, Rr = { hub: 46, p0: 52, p1: 204, lab0: 206, lab1: 257, fac1: 293 }, step = 72, uid = S.id('bfw');
    const rOf = s => T.lin(s, Rr.p0, Rr.p1);
    const radial = (id, r, c0, c1, from) => `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${r}"><stop offset="${n(from / r)}" stop-color="${c0}"/><stop offset="1" stop-color="${c1}"/></radialGradient>`;
    let defs = `<filter id="${uid}-sh" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="0" stdDeviation="5" flood-color="#000" flood-opacity=".15"/></filter>`;
    let ring = '', petals = '', labels = '', dividers = '';
    lib.order.forEach((id, i) => {
      const t = lib.traits[id], a0 = i * step - step / 2, a1 = a0 + step, mid = a0 + step / 2, flip = mid > 90 && mid < 270, val = sc[id];
      defs += radial(`${uid}-p${i}`, Rr.p1, t.fill, t.light, Rr.p0) + radial(`${uid}-r${i}`, Rr.fac1, t.fill, t.light, Rr.lab1);
      ring += S.el('path', { d: S.ring(cx, cy, Rr.lab1, Rr.fac1, a0, a1), fill: `url(#${uid}-r${i})` });
      const rr = (Rr.lab1 + Rr.fac1) / 2;
      defs += S.el('path', { id: `${uid}-f${i}`, d: flip ? S.arc(cx, cy, rr, a1, a0, true) : S.arc(cx, cy, rr, a0, a1) });
      labels += `<text font-family="${S.FONT_T}" font-size="14" font-weight="700" fill="#fff" dominant-baseline="central"><textPath href="#${uid}-f${i}" startOffset="50%" text-anchor="middle">${esc(t.chart_name)}</textPath></text>`;
      defs += S.el('path', { id: `${uid}-v${i}`, d: flip ? S.arc(cx, cy, 236, a1, a0, true) : S.arc(cx, cy, 228, a0, a1) });
      labels += `<text font-family="${S.FONT_B}" font-size="15" font-weight="700" fill="${t.fill}" dominant-baseline="central"><textPath href="#${uid}-v${i}" startOffset="50%" text-anchor="middle">${val}%</textPath></text>`;
      petals += S.el('path', { d: S.petal(cx, cy, Rr.p0, Math.max(rOf(val), Rr.p0 + 8), a0 + 2, a1 - 2, 3.5, 10, 4), fill: `url(#${uid}-p${i})` }, S.title(`${t.name}: ${val}`));
      const d0 = S.pt(cx, cy, Rr.p0, a0), d2 = S.pt(cx, cy, Rr.lab1, a0);
      dividers += S.el('line', { x1: n(d0[0]), y1: n(d0[1]), x2: n(d2[0]), y2: n(d2[1]), stroke: '#D5D8DD', 'stroke-width': 0.6 });
    });
    let grid = S.el('circle', { cx, cy, r: Rr.lab1, fill: '#fff' }) + S.el('circle', { cx, cy, r: Rr.lab0, fill: 'none', stroke: T.RULE, 'stroke-width': 0.8 });
    [30, 70].forEach(s => { grid += S.el('circle', { cx, cy, r: n(rOf(s)), fill: 'none', stroke: '#C9CDD3', 'stroke-width': 0.7, 'stroke-dasharray': '4 3' }); });
    const hub = S.el('circle', { cx, cy, r: Rr.hub, fill: '#fff', filter: `url(#${uid}-sh)` });
    return S.root(W, H, `<defs>${defs}</defs>${ring}${grid}${dividers}${petals}${labels}${hub}`, `${lib.summary2.chart.label}: ` + lib.order.map(id => `${lib.traits[id].chart_name} ${sc[id]}%`).join(', '));
  }

  RP.register('big-five', {
    name: 'Big Five',
    build(data, lib, k) {
      const { P, add, head, fmt } = k, sc = {}, lv = {}, Pg = lib.pages;
      lib.order.forEach(id => {
        const v = Math.round(+((data.scores || {})[id]));
        if (!isFinite(v)) throw new Error(`The Big Five data file has no "${id}" score.`);
        sc[id] = T.clamp(v, 0, 100); lv[id] = levelOf(sc[id], lib.scoring.levels);
      });
      T.MODELS.bigfive = T.MODELS.bigfive || model(lib);
      T.useModel('bigfive');
      try {
        k.cover(lib.cover_html, 'TEIQue Big Five Report');
        const CT = lib.contents.entries;
        k.sections.push({ id: 'toc', kind: 'contents', title: lib.contents.title, color: T.BLUE, headHtml: head(lib.contents.title) });
        const I = lib.intro;
        add('intro', I.title, T.BLUE, [head(I.title), `<div>${I.paragraphs.map(t => P(t)).join('')}</div>`, `<div class="signoff">${I.signoff.map(t => P(t)).join('')}</div>`], { tocTitle: CT[0] });

        // Summary of Results I: the table and the radar chart
        const S1 = lib.summary1, card = (id, style) => T.colourCard(lib.traits[id]).style + (style || '');
        const table = `<div class="card bf-table"><table><thead><tr>${S1.columns.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${lib.order.map(id =>
          `<tr><td style="${card(id)}">${esc(lib.traits[id].name)}</td><td>${ordinal(sc[id])}</td><td>${esc(lv[id])}</td></tr>`).join('')}</tbody></table></div>`;
        add('summary', S1.title, T.BLUE, [head(S1.title), table, P(S1.text), `<div class="card rp-chart bf-radar"><div class="chart">${radar(sc, lib)}</div></div>`], { tocTitle: CT[1] });

        // Summary of Results II: a card per trait (three, the wheel, two), as teique_dev lays them out
        const S2 = lib.summary2, sum = id => `<div class="bf-sum" style="${card(id)}"><p class="nm">${esc(lib.traits[id].name)}</p><p>${esc(fmt(S2.score_label, { level: lv[id] }))}</p><p>${esc(S2.descriptions[id])}</p></div>`;
        add('summary-2', S2.title, T.BLUE, [head(S2.title), `<div class="bf-sums three">${S2.order.slice(0, 3).map(sum).join('')}</div>`,
          `<div class="chart bf-wheel">${wheel(sc, lib)}</div>`, `<div class="bf-sums two">${S2.order.slice(3).map(sum).join('')}</div>`], { noToc: true });

        // each trait: four sections
        const X = lib.texts.levels;
        lib.order.forEach((id, ti) => {
          const t = lib.traits[id], tx = X[lv[id]][id], g = { fill: t.fill, light: t.light }, col = t.fill;
          const ps = (...keys) => keys.map(q => tx[q]).filter(q => q && q.trim()).map(q => P(q.trim())).join('');
          const sub = (h, body) => (body ? `<div class="bf-sub"><h4 class="sub">${esc(h)}</h4>${body}</div>` : '');
          const pair = (a, b) => `<div class="bf-pair">${[a, b].map(([h, body]) => `<div class="bf-flex" style="${T.colourCard(g).style}"><h5>${esc(h)}</h5>${body}</div>`).join('')}</div>`;
          const sentence = fmt(t.score, { percentile: ordinal(sc[id]), score: sc[id], rest: 100 - sc[id], level: lv[id] });
          add(id, `${t.name} ${Pg.numerals[0]}`, col, [head(`${t.name} ${Pg.numerals[0]}`),
            sub(Pg.definition, P(t.definition[0], 'lead') + t.definition.slice(1).map(q => P(q)).join('')),
            `<div><h4 class="sub">${esc(Pg.score)}</h4><div class="bf-score"><div class="gauge chart">${C.gauge({ self: sc, others: sc }, id, { single: true })}</div>
              <div class="bf-flex" style="${T.colourCard(g).style}">${P(sentence)}</div></div></div>`,
            `<div>${ps('score1', 'score2')}</div>`], { tocTitle: CT[2 + ti] });
          add(id + '-2', `${t.name} ${Pg.numerals[1]}`, col, [head(`${t.name} ${Pg.numerals[1]}`),
            pair([Pg.strengths, ps('strength1', 'strength2')], [Pg.weaknesses, ps('weak1', 'weak2')]), sub(Pg.tips, ps('pers_tips1', 'pers_tips2'))], { noToc: true });
          add(id + '-3', `${t.name} ${Pg.numerals[2]}`, col, [head(`${t.name} ${Pg.numerals[2]}`),
            pair([Pg.wstrengths, ps('wstrength1', 'wstrength2')], [Pg.wweaknesses, ps('wweak1', 'wweak2')]), sub(Pg.wtips, ps('wtips1', 'wtips2'))], { noToc: true });
          // the Linking page: its introduction, then each headed part that has text (up to four)
          const L = tx.last, parts = [1, 2, 3, 4].filter(i => (L['title' + i] || '').trim()).map(i =>
            `<div class="bf-sub"><h4 class="sub caps">${esc(L['title' + i].trim())}</h4>${[L['text' + (2 * i - 1)], L['text' + 2 * i]].filter(q => q && q.trim()).map(q => P(q.trim())).join('')}</div>`);
          add(id + '-link', t.linking_title, col, [head(t.linking_title), `<div>${t.linking_intro.map(q => P(q)).join('')}${(L.text0 || '').trim() ? P(L.text0.trim()) : ''}</div>`].concat(parts), { noToc: true });
        });
        return k.finish();
      } finally { T.useModel('teique'); }
    }
  });
})(window);

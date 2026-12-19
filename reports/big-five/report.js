// TEIQue® Big Five report. No sample report exists: pages, order and wording follow teique_dev's
// common/modules/big_five_report/views/default/index.php and its partials (_neur, _extra, _open, _agree, _cons).
// The look follows LPL's Figma file (LPL - Reports, page "TEIQue Big Five", node 293:582, 2026-12-14): the trait
// icons beside every trait name, the table, the radar chart, the wheel, the score ring and the coloured cards.
// Cover, contents (with the five trait icons), introduction with sign-off, Summary of Results (table, radar
// chart), Summary of Results (a card per trait, wheel chart), then per trait: definition, score ring and score
// sentence, interpretation; general strengths and weaknesses, personal development tips; workplace strengths and
// weaknesses, workplace development tips; Linking ... to Your TEIQue® Profile; back cover.
// Wording: text.json. Logic: levels in text.json "scoring"; decisions in its "flags". Icons: icons/*.png (from
// Figma; tools/wrap.js puts them in text.js as lib.icons).
//
// Data: { report: { product: 'big-five', date }, subject: { name },
//         scores: { neur, extra, open, agree, cons } }   the five Big Five percentiles (1-99)
(function (root) {
  const T = root.TEIQ, S = T.svg, RP = T.reports, n = S.n;
  const esc = S.esc, F = S.FONT_B;
  const ordinal = v => v + ((v % 100 >= 11 && v % 100 <= 13) ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' })[v % 10] || 'th');
  const levelOf = (s, lv) => (lv.find(l => s <= l.max) || lv[lv.length - 1]).id;
  // text turned so it reads along its axis, upright on the lower half (as in Figma: Extraversion turned 72°,
  // Openness -36°)
  const turn = a => (a > 90 && a < 270 ? a - 180 : a);
  const label = (x, y, a, str, attrs) => S.el('text', Object.assign({ x: n(x), y: n(y), 'font-family': F, 'text-anchor': 'middle',
    'dominant-baseline': 'central', transform: `rotate(${n(turn(a))} ${n(x)} ${n(y)})` }, attrs), esc(str));
  const shadow = (id, sd, op) => `<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="0" stdDeviation="${sd}" flood-color="#000" flood-opacity="${op}"/></filter>`;

  // Summary of Results (1): the radar chart (Figma "results chart", 377 x 379): a white disc with dashed rings,
  // five grey axes, the scores joined as a white-edged shape tinted by each trait's colour at its corner, a
  // round badge with the percentage on each axis, the trait names turned along their axes outside the disc,
  // the ring percentages down the gap between Openness and Agreeableness. The scale starts 30pt out from the
  // centre and 100% is Figma's outer dashed ring (134pt), so five low scores do not hide each other in the middle
  // and a 99% badge stays inside the disc, clear of the trait name.
  function radar(sc, lib) {
    const W = 377, H = 379, cx = 188.5, cy = 190.6, R = 151, uid = S.id('bfr'), P = (r, a) => S.pt(cx, cy, r, a);
    const rOf = v => 30 + 1.04 * T.clamp(v, 0, 100);
    let defs = `<filter id="${uid}-in" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur in="SourceAlpha" stdDeviation="2.6"/>` +
      `<feComposite in2="SourceAlpha" operator="arithmetic" k2="-1" k3="1"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .25 0"/><feBlend in2="SourceGraphic"/></filter>` +
      shadow(`${uid}-sh`, 5, 0.15) + shadow(`${uid}-dot`, 5, 0.25) + `<clipPath id="${uid}-clip"><ellipse cx="${cx}" cy="${cy}" rx="187.5" ry="188"/></clipPath>`;
    let out = S.el('circle', { cx, cy, r: R, fill: '#fff', filter: `url(#${uid}-in)` });
    for (let i = 0; i <= 10; i++) out += S.el('circle', { cx, cy, r: n(rOf(i * 10)), fill: 'none', stroke: '#CBCBCB', 'stroke-width': 1, 'stroke-dasharray': '6 6', 'stroke-linecap': 'round' });
    let axes = '';
    lib.order.forEach((id, i) => { const p = P(205, i * 72); axes += S.el('line', { x1: cx, y1: cy, x2: n(p[0]), y2: n(p[1]), stroke: '#CBCBCB', 'stroke-width': 0.5 }); });
    out += `<g clip-path="url(#${uid}-clip)">${axes}</g>`;
    for (let i = 1; i <= 10; i++) out += S.el('text', { x: cx - 0.4, y: n(cy + rOf(i * 10) - 5), 'font-family': F, 'font-size': 8, fill: '#9C9C9C', 'text-anchor': 'middle', 'dominant-baseline': 'central' }, `${i * 10}%`);
    const pts = lib.order.map((id, i) => P(rOf(sc[id]), i * 72)), poly = pts.map(p => `${n(p[0])},${n(p[1])}`).join(' ');
    let tint = '';
    lib.order.forEach((id, i) => {
      const t = lib.traits[id], p = pts[i];
      defs += `<radialGradient id="${uid}-t${i}" gradientUnits="userSpaceOnUse" cx="${n(p[0])}" cy="${n(p[1])}" r="115"><stop offset="0" stop-color="${t.fill}"/><stop offset="1" stop-color="${t.light}" stop-opacity="0"/></radialGradient>` +
        `<linearGradient id="${uid}-d${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.fill}"/><stop offset="1" stop-color="${t.light}"/></linearGradient>`;
      tint += S.el('polygon', { points: poly, fill: `url(#${uid}-t${i})`, 'fill-opacity': 0.5 });
    });
    out += `<g filter="url(#${uid}-sh)">${S.el('polygon', { points: poly, fill: '#fff', 'fill-opacity': 0.7 })}${tint}${S.el('polygon', { points: poly, fill: 'none', stroke: '#fff', 'stroke-width': 3, 'stroke-linejoin': 'round' })}</g>`;
    lib.order.forEach((id, i) => {
      const t = lib.traits[id], p = pts[i], q = P(168, i * 72);
      out += S.el('circle', { cx: n(p[0]), cy: n(p[1]), r: 17.5, fill: `url(#${uid}-d${i})`, filter: `url(#${uid}-dot)` }) +
        S.el('text', { x: n(p[0]), y: n(p[1]), 'font-family': F, 'font-size': 12, 'font-weight': 600, fill: '#fff', 'text-anchor': 'middle', 'dominant-baseline': 'central' }, `${sc[id]}%`) +
        label(q[0], q[1], i * 72, t.chart_name, { 'font-size': 15, 'font-weight': 500, fill: t.fill });
    });
    return S.root(W, H, `<defs>${defs}</defs>${out}`, `${lib.summary1.chart.label}: ` + lib.order.map(id => `${lib.traits[id].chart_name} ${sc[id]}%`).join(', '));
  }

  // Summary of Results (2): the wheel (Figma "wheel chart", 395 x 392): one petal per trait, longer the higher
  // the score, the percentage on it; the trait names outside; dashed rings at the band edges (the report's Low,
  // Average and High: 30 and 70), each named down the gap between Agreeableness and Conscientiousness; a white hub
  // with the five trait icons, each beside its own petal.
  function wheel(sc, lib) {
    const W = 395, H = 392, cx = 196, cy = 206, uid = S.id('bfw'), step = 72;
    const rOf = s => 72 + 0.85 * T.clamp(s, 0, 100), r0 = 52, hub = 48.5;
    const lv = lib.scoring.levels, edges = [0].concat(lv.map(l => Math.min(l.max, 99)));
    let defs = shadow(`${uid}-sh`, 6, 0.16) + shadow(`${uid}-hub`, 6, 0.14), rings = '', petals = '', text = '', icons = '';
    edges.slice(1).forEach((e, i) => {
      const r = rOf(e), q = S.pt(cx, cy, r - 8, 252);
      rings += S.el('circle', { cx, cy, r: n(r), fill: 'none', stroke: '#8E8E8E', 'stroke-width': 0.5, 'stroke-dasharray': '4 4' });
      text += S.el('text', { x: n(q[0]), y: n(q[1]), 'font-family': F, 'font-size': 5.5, fill: '#5E5E5E', 'text-anchor': 'middle', 'dominant-baseline': 'central' }, `${edges[i]}-${e}%`);
    });
    lib.order.forEach((id, i) => {
      const t = lib.traits[id], a0 = i * step - step / 2, a1 = a0 + step, mid = i * step, val = sc[id];
      defs += `<radialGradient id="${uid}-p${i}" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="${n(rOf(100))}"><stop offset="${n(r0 / rOf(100))}" stop-color="${t.fill}"/><stop offset="1" stop-color="${t.light}"/></radialGradient>`;
      petals += S.el('path', { d: S.petal(cx, cy, r0, rOf(val), a0, a1, 5.5, 0.3, 0.3), fill: `url(#${uid}-p${i})`, 'fill-opacity': 0.92 }, S.title(`${t.name}: ${val}%`));
      const v = S.pt(cx, cy, 65, mid), q = S.pt(cx, cy, 168, mid), c = S.pt(cx, cy, 26, mid);
      text += label(v[0], v[1], mid, `${val}%`, { 'font-size': 10, 'font-weight': 600, fill: '#fff' }) +
        label(q[0], q[1], mid, t.chart_name, { 'font-size': 13.5, 'font-weight': 500, fill: t.fill });
      if (lib.icons && lib.icons[id]) icons += S.el('image', { href: lib.icons[id], x: n(c[0] - 8.5), y: n(c[1] - 6.8), width: 17, height: 13.6, preserveAspectRatio: 'xMidYMid meet' });
    });
    const hubs = S.el('circle', { cx, cy, r: hub, fill: '#fff', filter: `url(#${uid}-hub)` }) +
      S.el('circle', { cx, cy, r: 40, fill: 'none', stroke: '#9A9A9A', 'stroke-width': 0.5, 'stroke-dasharray': '4 4' });
    return S.root(W, H, `<defs>${defs}</defs>${rings}<g filter="url(#${uid}-sh)">${petals}</g>${hubs}${icons}${text}`,
      `${lib.summary2.chart.label}: ` + lib.order.map(id => `${lib.traits[id].chart_name} ${sc[id]}%`).join(', '));
  }

  // each trait's score ring (Figma "scores", 120 x 120): a white ring, the score filled clockwise from 12 o'clock
  // in the trait's colour, thin white cuts at the band edges, Low, Average and High around it, the percentage in
  // the grey hub
  function ring(val, t, lib) {
    const W = 120, H = 120, cx = 59, cy = 51, R = 47.6, r = 22, uid = S.id('bfg');
    const lv = lib.scoring.levels;
    let defs = shadow(`${uid}-sh`, 5, 0.12) +
      `<linearGradient id="${uid}-f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.light}"/><stop offset="1" stop-color="${S.mix(t.light, t.fill, 0.45)}"/></linearGradient>` +
      `<radialGradient id="${uid}-h"><stop offset=".6" stop-color="#F6F6F6"/><stop offset="1" stop-color="#E4E4E4"/></radialGradient>`;
    let out = S.el('circle', { cx, cy, r: R, fill: '#fff', filter: `url(#${uid}-sh)` });
    if (val > 0) out += S.el('path', { d: S.ring(cx, cy, r, R, 0, 3.6 * T.clamp(val, 0, 100)), fill: `url(#${uid}-f)` });
    lv.slice(0, -1).forEach(l => { const a = S.pt(cx, cy, r, l.max * 3.6), b = S.pt(cx, cy, R, l.max * 3.6); out += S.el('line', { x1: n(a[0]), y1: n(a[1]), x2: n(b[0]), y2: n(b[1]), stroke: '#fff', 'stroke-width': 0.8 }); });
    out += S.el('circle', { cx, cy, r, fill: `url(#${uid}-h)` });
    let lo = 0;
    lv.forEach(l => { const m = (lo + l.max) / 2 * 3.6, q = S.pt(cx, cy, m === 180 ? 57 : 55, m); lo = l.max;
      out += label(q[0], q[1], m, l.id, { 'font-size': 7.5, 'font-weight': 400, fill: '#000' }); });
    out += S.el('text', { x: cx, y: cy, 'font-family': F, 'font-size': 20, 'font-weight': 500, fill: t.fill, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, `${val}%`);
    return S.root(W, H, `<defs>${defs}</defs>${out}`, `${t.name}: ${val}%`);
  }

  RP.register('big-five', {
    name: 'Big Five',
    // the cover generator's Big Five cover: five spokes, one per trait, in the trait colours
    cover(data, lib) {
      const facets = {};
      lib.order.forEach(id => { const v = Math.round(+((data.scores || {})[id])); if (isFinite(v)) facets[lib.traits[id].chart_name] = T.clamp(v, 1, 99); });
      return { reportTitle: 'Big Five Report', subtitle: '', theory: 'bigfive', person: { facets } };
    },
    build(data, lib, k) {
      const { P, add, head, fmt } = k, sc = {}, lv = {}, Pg = lib.pages, IC = lib.icons || {};
      lib.order.forEach(id => {
        const v = Math.round(RP.num((data.scores || {})[id], `The Big Five "${id}" percentile (scores.${id})`));
        sc[id] = T.clamp(v, 0, 100); lv[id] = levelOf(sc[id], lib.scoring.levels);
      });
      const icon = (key, cls) => (IC[key] ? `<img class="${cls}" src="${IC[key]}" alt="">` : '');
      // a page title with the trait's icon before it (Figma "Section Title Icon")
      const ihead = (id, title) => `<h1 class="title bf-ti">${icon(id, 'ic')}<span>${RP.brand(title)}</span></h1>`;
      // a trait's colour as a card background: Figma's gradient, darker at the foot
      const grad = (t, a) => `background:linear-gradient(0deg, ${t.fill}${a || ''}, ${t.light}${a || ''});`;
      const sup = v => { const o = ordinal(v); return `${v}<sup>${o.slice(String(v).length)}</sup>`; };

      k.cover(lib.cover_html, 'TEIQue Big Five Report');
      const CT = lib.contents.entries;
      k.sections.push({ id: 'toc', kind: 'contents', title: lib.contents.title, color: T.BLUE, headHtml: head(lib.contents.title),
        footHtml: `<div class="bf-toc-icons">${lib.order.map(id => icon(id, 'ic')).join('')}</div>` });
      const I = lib.intro;
      add('intro', I.title, T.BLUE, [head(I.title), `<div>${I.paragraphs.map(t => P(t)).join('')}</div>`, `<div class="signoff">${I.signoff.map(t => P(t)).join('')}</div>`], { tocTitle: CT[0] });

      // Summary of Results (1): the table (a blue head pill, then the rows: each trait's icon and name on its
      // colour) and the radar chart
      const S1 = lib.summary1;
      const table = `<div class="bf-table"><div class="th">${S1.columns.map(c => `<span>${esc(c)}</span>`).join('')}</div><div class="tb">${lib.order.map(id => {
        const t = lib.traits[id]; return `<div class="tr"><span class="nm" style="${grad(t, 'cc')}">${icon(id, 'ic')}${esc(t.name)}</span><span>${sup(sc[id])}</span><span>${esc(lv[id])}</span></div>`; }).join('')}</div></div>`;
      add('summary', S1.title, T.BLUE, [head(S1.title), table, P(S1.text, 'bf-note'), `<div class="card bf-radar"><div class="chart">${radar(sc, lib)}</div></div>`], { tocTitle: CT[1] });

      // Summary of Results (2): a card per trait (three, the wheel, two)
      const S2 = lib.summary2, sum = id => { const t = lib.traits[id]; return `<div class="bf-sum" style="${grad(t, 'd9')}"><p class="nm">${icon(id, 'ic')}<span>${esc(t.name)}</span></p>` +
        `<p><b>${esc(fmt(S2.score_label, { level: lv[id] }))}</b><br>${esc(S2.descriptions[id])}</p></div>`; };
      add('summary-2', S2.title, T.BLUE, [head(S2.title), `<div class="bf-sums">${S2.order.slice(0, 3).map(sum).join('')}</div>`,
        `<div class="chart bf-wheel">${wheel(sc, lib)}</div>`, `<div class="bf-sums">${S2.order.slice(3).map(sum).join('')}</div>`], { noToc: true });

      // each trait: four sections
      const X = lib.texts.levels;
      lib.order.forEach((id, ti) => {
        const t = lib.traits[id], tx = X[lv[id]][id], col = t.fill;
        const ps = (...keys) => keys.map(q => tx[q]).filter(q => q && q.trim()).map(q => P(q.trim())).join('');
        const sub = (h, body) => (body ? `<div class="bf-sub"><h4 class="sub">${esc(h)}</h4>${body}</div>` : '');
        const card = (key, h, body) => `<div class="bf-card" style="${grad(t)}"><div class="ch">${icon(`${id}-${key}`, 'ci')}<h5>${esc(h)}</h5></div>${body}</div>`;
        const pt = i => fmt(Pg.page_title, { name: t.name, numeral: Pg.numerals[i] });
        const sentence = fmt(t.score, { percentile: ordinal(sc[id]), score: sc[id], rest: 100 - sc[id], level: lv[id] });
        add(id, pt(0), col, [ihead(id, pt(0)),
          sub(Pg.definition, P(t.definition[0], 'lead') + t.definition.slice(1).map(q => P(q)).join('')),
          `<div class="bf-sub"><h4 class="sub">${esc(Pg.score)}</h4><div class="bf-score"><div class="chart bf-ring">${ring(sc[id], t, lib)}</div>
            <div class="bf-card" style="${grad(t)}">${P(sentence)}</div></div></div>`,
          `<div class="bf-body">${ps('score1', 'score2')}</div>`], { tocTitle: CT[2 + ti] });
        add(id + '-2', pt(1), col, [ihead(id, pt(1)),
          `<div class="bf-pair">${card('strength', Pg.strengths, ps('strength1', 'strength2'))}${card('weakness', Pg.weaknesses, ps('weak1', 'weak2'))}</div>`,
          sub(Pg.tips, ps('pers_tips1', 'pers_tips2'))], { noToc: true });
        add(id + '-3', pt(2), col, [ihead(id, pt(2)),
          `<div class="bf-pair">${card('wstrength', Pg.wstrengths, ps('wstrength1', 'wstrength2'))}${card('wweakness', Pg.wweaknesses, ps('wweak1', 'wweak2'))}</div>`,
          sub(Pg.wtips, ps('wtips1', 'wtips2'))], { noToc: true });
        // the Linking page: its introduction, then each headed part that has text (up to four)
        const L = tx.last, parts = [1, 2, 3, 4].filter(i => (L['title' + i] || '').trim()).map(i =>
          `<div class="bf-sub"><h4 class="sub caps">${esc(L['title' + i].trim())}</h4>${[L['text' + (2 * i - 1)], L['text' + 2 * i]].filter(q => q && q.trim()).map(q => P(q.trim())).join('')}</div>`);
        add(id + '-link', t.linking_title, col, [ihead(id, t.linking_title), `<div class="bf-body">${t.linking_intro.map(q => P(q)).join('')}${(L.text0 || '').trim() ? P(L.text0.trim()) : ''}</div>`].concat(parts), { noToc: true });
      });
      return k.finish();
    }
  });
})(window);

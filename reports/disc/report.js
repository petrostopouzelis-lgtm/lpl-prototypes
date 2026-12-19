// TEIQue-DISC® report, after the 2025 sample "TEIQue-DISC®[SAMPLE].pdf" (30 pages):
// cover, contents, 1. introduction (two pages), 2. the model (diagram, then four cards), 3. the profile graph,
// 4. how to read the graph (two pages), 5. the style (style card, eleven headed cards over five pages, the box of
// styles to watch, the communication strategies table, the style compatibility diagram, the polar opposite),
// 6. linking the style to three TEIQue facets (introduction, then one page per facet with its score wheel),
// 7. situational adaptation with a coach (five pages, with the example and the watermarked graph),
// 8. tips for the four scores (one page each), back cover.
// Wording: text.json (the sample word for word; the 19 styles it does not show from teique_dev). Logic: text.json
// "scoring" and "flags".
//
// Data: { report: { product: 'disc', date }, subject: { name }, style: 'DI', disc: { d, i, s, c } (percentiles),
//         teique: { <facet id>: score } (the person's TEIQue facet scores), situational: { d, i, s, c } (optional) }
(function (root) {
  const T = root.TEIQ, S = T.svg, RP = T.reports, C = T.charts, n = S.n;
  // the four dimensions: graph and card colours from the sample (teique_dev: D var(--blue), I #3AA756, S var(--or),
  // C #B271A4; letters in text: I #3BA139, C #8639A1)
  const DIM = {
    D: { key: 'd', fill: '#42A2DA', light: '#66BAE2', text: '#42A2DA' },
    I: { key: 'i', fill: '#3AA756', light: '#75C188', text: '#3BA139' },
    S: { key: 's', fill: '#E47C2D', light: '#EBA97C', text: '#E47C2D' },
    C: { key: 'c', fill: '#B271A4', light: '#C99BBF', text: '#8639A1' }
  };
  const ORDER = ['D', 'I', 'S', 'C'], RED = '#E3000F', GREY = '#B7B6B7';
  const esc = S.esc;
  const letters = (code, sep) => code.split('').map(l => `<span style="color:${DIM[l].text}">${l}</span>`).join(sep);
  // titles: the product name with its orange "ue" and a raised ®
  const brandHtml = t => RP.brand(t).replace(/®/g, '<sup class="reg">®</sup>');

  // ---------------------------------------------------------------- the profile graph (pages 7, 10, 22, 23)
  // percentiles 0 to 100 up the side, the seven segments (dashed lines, the middle one shaded) with their numbered
  // chips on the right, one column per dimension with the score's dot, a grey line through the four dots.
  // opt.target: the example's Situational Profile (red dashed line, red rings, the differences in red pills);
  // opt.faded: the watermarked graph (the grid pale, the scores and their line as they are).
  function graph(sc, lib, opt = {}) {
    const W = 300, H = 346, top = 46, base = 296, x0 = 48, x1 = 228, uid = S.id('dg');
    const Y = v => base - T.clamp(v, 0, 100) / 100 * (base - top);
    const X = { D: 84, I: 120, S: 156, C: 192 }, segs = lib.scoring.segments, ch = lib.chart;
    let grid = '', marks = '';
    const defs = `<filter id="${uid}-sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="0" stdDeviation="3" flood-color="#000" flood-opacity=".12"/></filter>` +
      S.vGrad(`${uid}-seg`, '#42A2DA', '#66BAE2');
    grid += S.text(14, 20, ch.values, { 'font-size': 8.5, fill: '#BDBDBD', 'font-family': S.FONT_B });
    marks += S.text(W - 8, 20, ch.segments, { 'font-size': 8.5, fill: '#42A2DA', 'text-anchor': 'end', 'font-family': S.FONT_B });
    grid += S.el('rect', { x: x0, y: top - 2, width: x1 - x0, height: base - top + 4, rx: 10, fill: '#F6F7F9', filter: `url(#${uid}-sh)` });
    grid += S.el('rect', { x: x0, y: n(Y(segs[4])), width: x1 - x0, height: n(Y(segs[3]) - Y(segs[4])), fill: '#D3E7F5' });
    for (let v = 0; v <= 100; v += 10) {
      grid += S.el('line', { x1: x0 - 6, x2: x1, y1: n(Y(v)), y2: n(Y(v)), stroke: '#D5D7DB', 'stroke-width': 0.6 });
      grid += S.el('circle', { cx: x0 - 8, cy: n(Y(v)), r: 0.9, fill: '#9A9A9A' });
      grid += S.text(x0 - 13, Y(v) + 3, String(v), { 'font-size': 8.5, fill: '#6F6F6F', 'text-anchor': 'end', 'font-family': S.FONT_B });
    }
    segs.forEach(v => { grid += S.el('line', { x1: x0, x2: W - 6, y1: n(Y(v)), y2: n(Y(v)), stroke: '#7FC0E8', 'stroke-width': 0.8, 'stroke-dasharray': '5 4' }); });
    for (let i = 0; i < 7; i++) {
      const y = (Y(segs[i]) + Y(segs[i + 1])) / 2;
      marks += S.el('circle', { cx: 262, cy: n(y), r: 8, fill: `url(#${uid}-seg)`, stroke: '#fff', 'stroke-width': 1 }) +
        S.text(262, y + 2.6, String(i + 1), { 'font-size': 7, fill: '#fff', 'text-anchor': 'middle', 'font-family': S.FONT_B });
    }
    ORDER.forEach(l => { grid += S.el('line', { x1: X[l], x2: X[l], y1: top - 2, y2: base, stroke: DIM[l].fill, 'stroke-width': 0.8, opacity: 0.9 }); });
    // the letters under the columns and "Traits"
    ORDER.forEach(l => {
      marks += S.el('circle', { cx: X[l], cy: base + 20, r: 10.5, fill: '#fff', stroke: '#E4E6EA', 'stroke-width': 1, filter: `url(#${uid}-sh)` }) +
        S.text(X[l], base + 23.5, l, { 'font-size': 9.5, fill: DIM[l].text, 'text-anchor': 'middle', 'font-weight': 500, 'font-family': S.FONT_B });
    });
    marks += S.text((x0 + x1) / 2, base + 45, ch.traits, { 'font-size': 9.5, fill: '#42A2DA', 'text-anchor': 'middle', 'font-family': S.FONT_B });
    const pts = ORDER.map(l => [X[l], Y(sc[DIM[l].key])]);
    let lines = S.el('polyline', { points: pts.map(p => `${n(p[0])},${n(p[1])}`).join(' '), fill: 'none', stroke: GREY, 'stroke-width': 2, 'stroke-linejoin': 'round' });
    let dots = '';
    ORDER.forEach((l, i) => {
      dots += S.el('circle', { cx: pts[i][0], cy: n(pts[i][1]), r: 9, fill: DIM[l].fill, stroke: '#fff', 'stroke-width': 1 }) +
        S.text(pts[i][0], pts[i][1] + 2.6, String(sc[DIM[l].key]), { 'font-size': 7, fill: '#fff', 'text-anchor': 'middle', 'font-family': S.FONT_B });
    });
    if (opt.target) {
      const tg = opt.target, tp = ORDER.map(l => [X[l], Y(tg[DIM[l].key])]);
      lines += S.el('polyline', { points: tp.map(p => `${n(p[0])},${n(p[1])}`).join(' '), fill: 'none', stroke: RED, 'stroke-width': 1.8, 'stroke-dasharray': '4 2.5' });
      ORDER.forEach((l, i) => {
        const a = sc[DIM[l].key], b = tg[DIM[l].key], d = b - a, my = (Y(a) + Y(b)) / 2;
        if (d) dots += S.el('rect', { x: tp[i][0] - 12, y: n(my - 5.5), width: 24, height: 11, rx: 5.5, fill: '#fff', stroke: RED, 'stroke-width': 1 }) +
          S.text(tp[i][0], my + 2.4, (d > 0 ? '+' : '') + d, { 'font-size': 6.5, fill: RED, 'text-anchor': 'middle', 'font-family': S.FONT_B });
        dots += S.el('circle', { cx: tp[i][0], cy: n(tp[i][1]), r: 8.5, fill: '#fff', stroke: RED, 'stroke-width': 1.8 }) +
          S.text(tp[i][0], tp[i][1] + 2.4, String(b), { 'font-size': 6.5, fill: RED, 'text-anchor': 'middle', 'font-family': S.FONT_B });
      });
    }
    const label = `${ch.values}: ` + ORDER.map(l => `${l} ${sc[DIM[l].key]}`).join(', ');
    return S.root(W, H, `<defs>${defs}</defs><g${opt.faded ? ' opacity=".35"' : ''}>${grid}</g>${marks}${lines}${dots}`, label);
  }

  // ---------------------------------------------------------------- the percentile bars (page 8)
  function bars(sc) {
    const W = 480, rowH = 34, H = rowH * 4 + 4, x0 = 62, x1 = 474, uid = S.id('db');
    let out = `<defs><filter id="${uid}-sh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="0" stdDeviation="3" flood-color="#000" flood-opacity=".12"/></filter></defs>`;
    ORDER.forEach((l, i) => {
      const y = 18 + i * rowH, v = sc[DIM[l].key], w = Math.max(26, (x1 - x0) * T.clamp(v, 0, 100) / 100);
      out += S.el('circle', { cx: 18, cy: y, r: 14, fill: '#fff', filter: `url(#${uid}-sh)` }) +
        S.text(18, y + 3.6, l, { 'font-size': 10, fill: DIM[l].text, 'text-anchor': 'middle', 'font-weight': 500, 'font-family': S.FONT_B });
      out += S.el('rect', { x: x0, y: y - 8.5, width: x1 - x0, height: 17, rx: 8.5, fill: '#fff', stroke: '#E6E8EB', 'stroke-width': 1 });
      out += S.el('rect', { x: x0, y: y - 8.5, width: n(w), height: 17, rx: 8.5, fill: DIM[l].fill });
      out += S.text(x0 + w - 6, y + 3.3, `${v}%`, { 'font-size': 8.5, fill: '#fff', 'text-anchor': 'end', 'font-family': S.FONT_B });
    });
    return S.root(W, H, out, ORDER.map(l => `${l} ${sc[DIM[l].key]}%`).join(', '));
  }

  // ---------------------------------------------------------------- DISC quadrants (pages 5, 14, 25 to 28)
  // a quadrant: a quarter disc beside the centre, gap g from each axis, rounded corners
  const QUAD = { D: [-1, -1], I: [1, -1], C: [-1, 1], S: [1, 1] };
  function quad(cx, cy, R, l, g, fill, extra) {
    const [sx, sy] = QUAD[l], ox = cx + sx * g, oy = cy + sy * g;
    const a = [ox, oy + sy * R], b = [ox + sx * R, oy];
    const sweep = (sx * sy > 0) ? 0 : 1;
    const d = `M${n(ox)},${n(oy)} L${n(a[0])},${n(a[1])} A${R},${R} 0 0 ${sweep} ${n(b[0])},${n(b[1])} Z`;
    return S.el('path', Object.assign({ d, fill, stroke: fill, 'stroke-width': Math.max(2, R * 0.12), 'stroke-linejoin': 'round' }, extra || {}));
  }
  function gradDefs(uid) {
    return ORDER.map(l => `<linearGradient id="${uid}-${l}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${DIM[l].fill}"/><stop offset="1" stop-color="${DIM[l].light}"/></linearGradient>`).join('');
  }
  // a small DISC pie: the quadrants in `on` in full colour, the others pale, the letters in white
  function pie(cx, cy, R, on, uid, opt = {}) {
    let out = '';
    ORDER.forEach(l => {
      const lit = on.includes(l);
      out += `<g opacity="${lit ? 1 : 0.32}">${quad(cx, cy, R, l, R * 0.07, `url(#${uid}-${l})`)}</g>`;
      const [sx, sy] = QUAD[l], at = opt.centred ? 0.42 : 0.24;
      out += S.text(cx + sx * R * at, cy + sy * R * at + R * 0.12, l, { 'font-size': R * 0.34, fill: '#fff', 'text-anchor': 'middle', 'font-family': S.FONT_B, 'font-weight': 500, opacity: lit ? 1 : 0.75 });
    });
    if (opt.arrow) {
      // the sample's small pointer: out of the second quadrant into the first, across the gap between them
      const [a, b] = opt.arrow.split(''), A = QUAD[a], B = QUAD[b], z = R * 0.13;
      let tip, base1, base2;
      if (A[0] === B[0]) { const x = cx + A[0] * R * 0.55; tip = [x, cy + A[1] * z]; base1 = [x - z, cy - A[1] * z * 0.4]; base2 = [x + z, cy - A[1] * z * 0.4]; }
      else if (A[1] === B[1]) { const y = cy + A[1] * R * 0.55; tip = [cx + A[0] * z, y]; base1 = [cx - A[0] * z * 0.4, y - z]; base2 = [cx - A[0] * z * 0.4, y + z]; }
      else { const u = z * 0.9, dx = A[0] * Math.SQRT1_2, dy = A[1] * Math.SQRT1_2, bx = cx - dx * u * 0.3, by = cy - dy * u * 0.3;
        tip = [cx + dx * u, cy + dy * u]; base1 = [bx - dy * u * 0.6, by + dx * u * 0.6]; base2 = [bx + dy * u * 0.6, by - dx * u * 0.6]; }
      out += S.el('path', { d: `M${n(tip[0])},${n(tip[1])} L${n(base1[0])},${n(base1[1])} L${n(base2[0])},${n(base2[1])} Z`, fill: `url(#${uid}-${b})` });
    }
    return out;
  }

  // the model diagram (page 5): the four quadrants on the two spectra, each with its positive and negative words
  function model(m) {
    const W = 515, H = 640, cx = 257, cy = 330, R = 132, g = 12, uid = S.id('dm'), c = m.chart;
    let out = `<defs>${gradDefs(uid)}<filter id="${uid}-sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="0" stdDeviation="4" flood-color="#000" flood-opacity=".12"/></filter></defs>`;
    // connectors from the word cards to the quadrants
    const line = (pts, col) => S.el('polyline', { points: pts.map(p => p.join(',')).join(' '), fill: 'none', stroke: col, 'stroke-width': 1.3 });
    out += line([[70, 80], [70, 98]], DIM.D.fill) + line([[70, 176], [70, 206], [118, 240]], DIM.D.fill);
    out += line([[445, 80], [445, 98]], DIM.I.fill) + line([[445, 176], [445, 206], [397, 240]], DIM.I.fill);
    out += line([[70, 564], [70, 548]], DIM.C.fill) + line([[70, 468], [70, 440], [118, 410]], DIM.C.fill);
    out += line([[445, 564], [445, 548]], DIM.S.fill) + line([[445, 468], [445, 440], [397, 410]], DIM.S.fill);
    // quadrants, letters and names
    ORDER.forEach(l => { out += quad(cx, cy, R, l, g, `url(#${uid}-${l})`); });
    const big = (x, y, t, anchor) => S.text(x, y, t, { 'font-size': 34, fill: '#fff', 'text-anchor': anchor, 'font-family': S.FONT_B, 'font-weight': 400 });
    const small = (x, y, lines, anchor) => lines.map((t, i) => S.text(x, y + i * 14, t, { 'font-size': 8.2, fill: '#fff', 'text-anchor': anchor, 'font-family': S.FONT_B })).join('');
    out += big(cx - g - 30, cy - g - 38, 'D', 'end') + small(cx - g - 22, cy - g - 16, c.quadrants.D, 'end');
    out += big(cx + g + 18, cy - g - 38, 'I', 'start') + small(cx + g + 14, cy - g - 16, c.quadrants.I, 'start');
    out += big(cx - g - 14, cy + g + 44, 'C', 'end') + small(cx - g - 12, cy + g + 64, c.quadrants.C, 'end');
    out += big(cx + g + 12, cy + g + 44, 'S', 'start') + small(cx + g + 12, cy + g + 64, c.quadrants.S, 'start');
    // the two spectra
    const ax = { stroke: '#9A9A9A', 'stroke-width': 1.3, fill: 'none' };
    out += S.el('line', Object.assign({ x1: cx, y1: cy - 178, x2: cx, y2: cy + 178 }, ax));
    out += S.el('path', Object.assign({ d: `M${cx - 5},${cy - 172} L${cx},${cy - 178} L${cx + 5},${cy - 172} M${cx - 5},${cy + 172} L${cx},${cy + 178} L${cx + 5},${cy + 172}` }, ax));
    out += S.el('line', Object.assign({ x1: cx - 168, y1: cy, x2: cx + 168, y2: cy }, ax));
    out += S.el('path', Object.assign({ d: `M${cx - 162},${cy - 5} L${cx - 168},${cy} L${cx - 162},${cy + 5} M${cx + 162},${cy - 5} L${cx + 168},${cy} L${cx + 162},${cy + 5}` }, ax));
    const grey = (x, y, t, a, size, col) => S.text(x, y, t, Object.assign({ 'font-size': size || 9.5, fill: col || '#7A7A7A', 'font-family': S.FONT_B }, a || {}));
    out += grey(cx, cy - 186, c.expansion, { 'text-anchor': 'middle' }) + grey(cx, cy + 196, c.protection, { 'text-anchor': 'middle' });
    out += grey(cx - 174, cy + 3.5, c.closedness, { 'text-anchor': 'end' }) + c.closedness_lines.map((t, i) => grey(cx - 174, cy + 20 + i * 14, t, { 'text-anchor': 'end' }, 7.8, '#9A9A9A')).join('');
    out += grey(cx + 174, cy + 3.5, c.openness, { 'text-anchor': 'start' }) + c.openness_lines.map((t, i) => grey(cx + 174, cy + 20 + i * 14, t, { 'text-anchor': 'start' }, 7.8, '#9A9A9A')).join('');
    out += grey(cx - 4, cy - 14, c.drive, { 'text-anchor': 'start', transform: `rotate(-90 ${cx - 4} ${cy - 14})` }, 6.2);
    out += grey(cx + 4, cy + 10, c.cognitive, { 'text-anchor': 'start' }, 6.2);
    // the word cards
    const card = (x, y, w, words, plus) => {
      const col = plus ? '#42A2DA' : '#E47C2D', h = 78, mx = x + 26, my = y + h / 2;
      let s = S.el('rect', { x, y, width: w, height: h, rx: 10, fill: '#fff', filter: `url(#${uid}-sh)` });
      s += S.el('circle', { cx: mx, cy: my, r: 15, fill: '#fff', stroke: '#ECEDEF', 'stroke-width': 1, filter: `url(#${uid}-sh)` });
      s += plus ? S.el('path', { d: `M${mx - 7},${my} H${mx + 7} M${mx},${my - 7} V${my + 7}`, stroke: col, 'stroke-width': 2.4 })
        : S.el('path', { d: `M${mx - 7},${my} H${mx + 7}`, stroke: col, 'stroke-width': 2.8 });
      words.forEach((t, i) => { s += S.text(x + 50, y + 18 + i * 15, t, { 'font-size': 9, fill: col, 'font-family': S.FONT_B }); });
      return s;
    };
    out += card(30, 0, 152, c.plus.D, true) + card(30, 98, 120, c.minus.D, false);
    out += card(333, 0, 152, c.plus.I, true) + card(365, 98, 120, c.minus.I, false);
    out += card(30, 470, 120, c.plus.C, true) + card(30, 562, 152, c.minus.C, false);
    out += card(365, 470, 120, c.plus.S, true) + card(333, 562, 152, c.minus.S, false);
    return S.root(W, H, out, 'The TEIQue-DISC model: D Dominance, I Influence, S Steadiness, C Conscientiousness');
  }

  // the style compatibility diagram (page 14): three columns, two pies each, the paired traits under each pie
  function compat(cp) {
    const W = 480, H = 362, uid = S.id('dc'), colW = W / 3;
    let out = `<defs>${gradDefs(uid)}</defs>`;
    out += S.el('line', { x1: colW, x2: colW, y1: 6, y2: H - 6, stroke: '#9A9A9A', 'stroke-width': 0.9 }) + S.el('line', { x1: 2 * colW, x2: 2 * colW, y1: 6, y2: H - 6, stroke: '#9A9A9A', 'stroke-width': 0.9 });
    const t = (x, y, s, size, col) => S.text(x, y, s, { 'font-size': size, fill: col || '#222', 'text-anchor': 'middle', 'font-family': S.FONT_B });
    cp.columns.forEach((col, ci) => {
      const cx = colW * ci + colW / 2;
      col.title.forEach((s, i) => { out += t(cx, 18 + i * 11, s, 7.6); });
      col.pies.forEach((p, pi) => {
        const py = 100 + pi * 156;
        out += pie(cx, py, 36, p.on, uid, { arrow: p.arrow });
        let y = py + 54;
        p.text.forEach((block, bi) => {
          if (bi) { out += t(cx, y, cp.vs, 6.4); y += 7.5; }
          block.forEach(s => { out += t(cx, y, s, 6.4); y += 7.5; });
        });
      });
    });
    return S.root(W, H, out, 'Style compatibility: drive style, cognitive style and counter-quadrant tensions');
  }

  RP.register('disc', {
    name: 'TEIQue-DISC',
    build(data, lib, k) {
      const { P, add, card, fmt } = k, L = lib;
      const code = String(data.style || '').toUpperCase(), st = L.styles[code];
      if (!st) throw new Error(`The TEIQue-DISC data file's style "${data.style}" is not one of the 20 styles.`);
      const sc = {};
      ORDER.forEach(l => { sc[DIM[l].key] = Math.round(RP.num((data.disc || {})[DIM[l].key], `The ${l} percentile (disc.${DIM[l].key})`)); });
      // the TEIQue facet scores, when given, must be real percentiles (a missing one shows its "Text needed" marker)
      Object.keys(data.teique || {}).forEach(f => { if (data.teique[f] != null) RP.num(data.teique[f], `The TEIQue score teique.${f}`); });
      const has = l => code.includes(l);
      const head = t => k.head(brandHtml(t), true);
      const sub = (t, html) => `<h4 class="sub">${html ? t : brandHtml(t)}</h4>`;
      const paras = list => [].concat(list).map(t => P(t)).join('');
      // a headed card: blue heading above a white card
      const hcard = (title, body, html) => ({ html: `<div class="rp-card">${sub(title, html)}<div class="card">${body}</div></div>`, split: '.card' });
      const pill = (c, cls) => `<span class="dc-pill${cls ? ' ' + cls : ''}">${letters(c, ' - ')}</span>`;
      const CT = L.contents.entries;

      // LPL's own cover picture (disc/cover.jpg: a clean export of the design system's DISC cover, Petros 2026-12-17)
      // with the top line, the name box and the copyright set on it, where the design system's cover has them; the name
      // shrinks to fit the box. DISC has no generated cover.
      // a long name shrinks to 10pt, then wraps to two lines, instead of shrinking until it cannot be read
      const nm = String(data.subject.name || ''), len = [...nm].length, one = 16 * 34 / Math.max(34, len);
      const nst = one >= 10 ? `font-size:${n(one)}pt` : `font-size:${n(Math.max(7.5, Math.min(10, 16 * 68 / len)))}pt;white-space:normal;line-height:1.15;height:26pt;top:41pt`;
      k.cover(L.cover_html, 'TEIQue DISC Report', `<div class="dc-cover"><div class="top">${esc(L.cover_top)}</div>` +
        `<div class="box"><div class="t">${L.cover_html}</div><div class="n" style="${nst}">${esc(nm)}</div></div>` +
        `<div class="c">${esc(fmt(L.footer.copyright, { year: k.year }))}</div></div>`);
      k.sections.push({ id: 'toc', kind: 'contents', title: L.contents.title, color: T.BLUE, headHtml: k.head(esc(L.contents.title), true) });

      // ---- 1. introduction (pages 3 and 4)
      const I = L.intro;
      add('intro', I.title, T.BLUE, [head(I.title), `<div>${paras(I.paragraphs)}</div>`,
        hcard(I.features_title, I.features.map((t, i) => `<p class="dc-num"><b>${i + 1}.</b> ${esc(t)}</p>`).join('')),
        `<div>${paras(I.paragraphs2)}</div>`], { tocTitle: CT.intro });
      add('intro-2', I.title, T.BLUE, [hcard(I.domains_title, I.domains.map(([a, b]) => `<p class="dc-dom"><b>• ${esc(a)}</b> ${esc(b)}</p>`).join('')),
        `<div>${paras(I.paragraphs3)}</div>`, `<div class="signoff">${paras(I.signoff)}</div>`], { noToc: true });

      // ---- 2. the model (pages 5 and 6)
      add('model', L.model.title, T.BLUE, [head(L.model.title), `<div class="chart dc-model">${model(L.model)}</div>`], { tocTitle: CT.model });
      add('model-2', L.model.title, T.BLUE, L.model.cards.map(t => card(P(t))), { noToc: true });

      // ---- 3. the profile (page 7); the note under the graph when a dimension outside the style scores at least as
      // high as the lowest one inside it (teique_dev's rule)
      const Pr = L.profile, inMin = Math.min(...ORDER.filter(has).map(l => sc[DIM[l].key]));
      const extra = ORDER.some(l => !has(l) && sc[DIM[l].key] >= inMin);
      const profileBlocks = [head(Pr.title), card(P(Pr.intro)),
        `<div class="dc-prow"><div class="card dc-graph chart">${graph(sc, L)}</div><div class="card dc-yours"><p>${esc(Pr.your_style)}</p>${pill(code, 'big')}</div></div>`];
      if (extra) {
        const N = Pr.note;
        profileBlocks.push(`<div class="dc-note">${sub(N.title)}${paras(N.paragraphs)}${sub(N.why_title)}${P(N.why)}${sub(N.points_title)}` +
          N.points.map(([a, b]) => `<p class="dc-pt">•  <b>${esc(a)}</b> ${esc(b)}</p>`).join('') + `${P(N.closing)}</div>`);
      }
      add('profile', Pr.title, T.BLUE, profileBlocks, { tocTitle: CT.profile });

      // ---- 4. how to read the graph (pages 8 and 9)
      const G = L.graph;
      add('graph', G.title, T.BLUE, [head(G.title), hcard(G.percentiles_title, P(fmt(G.percentiles, sc))), hcard(G.segments_title, P(G.segments)),
        `<div class="card dc-bars chart">${bars(sc)}</div>`, hcard(G.adjustment_title, P(G.adjustment))], { tocTitle: CT.graph });
      add('graph-2', G.title, T.BLUE, [`<div>${paras(G.paragraphs)}</div>`, hcard(G.middle_title, P(G.middle)), P(G.closing)], { noToc: true });

      // ---- 5. the style (pages 10 to 15)
      const Y = L.style, hd = Y.headings;
      const styleCard = `<div class="card colour dc-style" style="${T.colourCard({ fill: '#3AA756', light: '#EBA97C' }).style}">
        <div class="dc-st-l"><div class="dc-st-name"><span class="code">${esc(code)}</span><span>${esc(st.name)}</span></div>
        ${st.card.map(([a, b]) => `<p><b>${esc(a)}:</b> ${esc(b)}</p>`).join('')}</div>
        <div class="dc-st-r chart">${graph(sc, L)}</div></div>`;
      add('style', Y.title, T.BLUE, [head(Y.title), styleCard, hcard(hd.general, paras(st.general)), hcard(hd.strengths, paras(st.strengths))], { tocTitle: CT.style });
      const B = Y.box, list = s => esc(s || B.none);
      const box = `<div class="card dc-box"><div class="dc-box-top"><span>${esc(B.your_style)}</span>${pill(code, 'big')}</div>
        <div class="dc-box-cols"><div><h5>${esc(B.attention_title)}</h5><p class="note">${esc(B.attention_note)}</p><div class="dc-list">${list(st.attention)}</div></div>
        <div><h5>${esc(B.challenged_title)}</h5><p class="note">${esc(B.challenged_note)}</p><div class="dc-list">${list(st.challenged)}</div></div></div></div>`;
      add('style-2', Y.title, T.BLUE, [hcard(hd.challenges, paras(st.challenges)), hcard(hd.motivators, paras(st.motivators)), hcard(hd.communication, paras(st.communication)), box], { noToc: true });
      // the communication strategies table: one row per style in the first list (each once); no page when it is empty
      const names = [...new Set(String(st.attention || '').split(',').map(s => s.trim()).filter(Boolean))];
      if (names.length) {
        const rows = names.map(c => {
          const s = L.strategies[c];
          return s ? `<div class="dc-tr"><div>${esc(s.label)}</div><ul>${s.items.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>`
            : `<div class="dc-tr"><div>${esc(c)}</div><div>${k.needed('communication strategies for ' + c)}</div></div>`;
        }).join('');
        add('style-3', Y.title, T.BLUE, [{ html: `<div class="rp-card">${sub(hd.strategies)}<div class="card dc-table can-tighten"><div class="dc-tr dc-th"><div>${esc(Y.strategies_head[0])}</div><div>${esc(Y.strategies_head[1])}</div></div>${rows}</div></div>`, split: '.card' },
          { html: `<div><div class="dc-paras">${paras(Y.strategies_after)}</div></div>`, split: '.dc-paras' }], { noToc: true });
      }
      add('style-4', Y.title, T.BLUE, [hcard(hd.environments, paras(st.environments)), hcard(hd.decisions, paras(st.decisions)), hcard(hd.stress, paras(st.stress))], { noToc: true });
      add('style-5', Y.title, T.BLUE, [hcard(hd.compatibility, paras(st.compatibility)), `<div class="card dc-compat chart">${compat(Y.compat)}</div>`], { noToc: true });
      add('style-6', Y.title, T.BLUE, [`<div class="dc-opp"><span>${esc(B.your_style)}</span>${pill(code)}<span>${esc(Y.opposite_label)}</span>${pill(st.opposite)}</div>`,
        card(P(fmt(Y.keypoint, { show: has('D') && has('S') ? Y.keypoint_show.yes : Y.keypoint_show.no }))),
        hcard(hd.leadership, paras(st.leadership)), hcard(hd.development, paras(st.development)), `<div>${paras(st.remember)}</div>`], { noToc: true });

      // ---- 6. linking the style to three TEIQue facets (pages 16 to 19)
      const Lk = L.linking, hi = st.facets.filter(f => f.level === 'high').map(f => f.name), lo = st.facets.filter(f => f.level === 'low').map(f => f.name);
      add('linking', Lk.title, T.BLUE, [head(Lk.title), `<div>${paras(Lk.paragraphs)}</div>`,
        `<div class="rp-card">${sub(Lk.facets_title)}<div class="card dc-table dc-facets"><div class="dc-tr dc-th"><div>${esc(Lk.facets_head[0])}</div><div>${esc(Lk.facets_head[1])}</div></div>
        <div class="dc-tr"><div>${pill(code)}</div><div><p><span class="lab">${esc(Lk.high)}</span> ${esc(hi.join(', '))}</p><p><span class="lab">${esc(Lk.low)}</span> ${esc(lo.join(', '))}</p></div></div></div></div>`], { tocTitle: CT.linking });
      const linkTitle = fmt(esc(Lk.linking_title), { style: letters(code, '') });
      st.facets.forEach((f, i) => {
        // the server's text for the facet (data.texts.facets, the "<Facet> left" blocks the old page prints) first
        const live = ((data.texts || {}).facets || {})[f.id], liveParas = Array.isArray(live) ? live.filter(t => typeof t === 'string' && t.trim()) : [];
        const fd = L.facets[f.id], score = (data.teique || {})[f.id];
        const wheel = score == null || !isFinite(+score) ? k.needed(`the person's TEIQue ${f.name} score`)
          : C.gauge({ self: { [f.id]: Math.round(+score) }, others: { [f.id]: Math.round(+score) } }, f.id, { single: true });
        add('facet-' + (i + 1), f.name, T.BLUE, [
          `<div class="row dc-frow"><div class="txt">${sub(fmt(Lk.facet_title, { facet: f.name }))}<div class="card">${liveParas.length ? liveParas.map(t => P(t)).join('') : fd ? P(fd.definition) : k.needed('the TEIQue text for ' + f.name)}</div></div><div class="gauge chart">${wheel}</div></div>`,
          hcard(linkTitle, paras(st.linking[i]), true)], { noToc: true });
      });

      // ---- 7. situational adaptation with a coach (pages 20 to 24)
      const Co = L.coach, R = L.scoring;
      add('coach', Co.title, T.BLUE, [head(Co.title), `<div>${paras(Co.paragraphs)}</div>`, `<h3 class="dc-h3">${esc(Co.process_title)}</h3>`,
        hcard(Co.step1_title, paras(Co.step1))], { tocTitle: CT.coach });
      const ins = Co.instructions.map(([a, t, subs]) => `<p class="dc-ins"><b>${esc(a)}</b> ${esc(t)}</p>` + (subs ? subs.map(s => `<p class="dc-ins sub">• ${esc(s)}</p>`).join('') : '')).join('');
      add('coach-2', Co.title, T.BLUE, [hcard(Co.step2_title, P(Co.step2)), hcard(Co.instructions_title, ins)], { noToc: true });
      // the example: the first of I, S, D, C under 70 moves up 30; when none is under 70, the lowest moves down 30
      let ex = R.example_order.find(l => sc[DIM[l].key] < R.example_cut), shift = R.example_shift;
      if (!ex) { ex = ORDER.reduce((a, l) => (sc[DIM[l].key] < sc[DIM[a].key] ? l : a), 'D'); shift = -R.example_shift; }
      const target = {};
      ORDER.forEach(l => {
        const v = sc[DIM[l].key], given = (data.situational || {})[DIM[l].key];
        target[DIM[l].key] = l === ex ? T.clamp(v + shift, 0, 100)
          : given != null && isFinite(+given) ? Math.round(+given) : T.clamp(v >= R.example_cut ? v - R.example_other : v + R.example_other, 1, 99);
      });
      const exScore = sc[DIM[ex].key], exTarget = target[DIM[ex].key];
      add('coach-3', Co.title, T.BLUE, [hcard(Co.example_title, P(fmt(Co.example, { factor: Co.example_factors[ex], score: exScore, target: exTarget, influence: sc[DIM.I.key] }))),
        `<div class="card dc-graph mid chart">${graph(sc, L, { target })}</div>`], { noToc: true });
      add('coach-4', Co.title, T.BLUE, [`<h4 class="sub dc-center">${esc(Co.watermarked_title)}</h4>`, `<div class="card dc-graph wide chart">${graph(sc, L, { faded: true })}</div>`,
        hcard(Co.step3_title, paras(Co.step3))], { noToc: true });
      add('coach-5', Co.title, T.BLUE, [hcard(Co.step4_title, paras(Co.step4)), hcard(Co.step5_title, paras(Co.step5)), hcard(Co.conclusion_title, paras(Co.conclusion))], { noToc: true });

      // ---- 8. tips: one page per dimension, HIGH when the style holds its letter, LOW when not (see flags)
      ORDER.forEach((l, i) => {
        const t = L.tips[l][has(l) ? 'high' : 'low'], D = DIM[l], uid = S.id('dt');
        const icon = `<div class="dc-icon chart">${S.root(110, 110, `<defs>${gradDefs(uid)}</defs>${pie(55, 55, 50, [l], uid, { centred: true })}`, `${l}`)}</div>`;
        const items = t.items.map(([a, b]) => `<p><b>• ${esc(a)}</b> ${esc(b)}</p>`).join('');
        add('tips-' + l.toLowerCase(), L.tips_title, T.BLUE, [i === 0 ? head(L.tips_title) : '', icon,
          `<div class="dc-tip" style="--c:${D.text}"><h4 class="sub">${esc(t.title)}</h4>${P(t.intro)}</div>`,
          { html: `<div><div class="card colour dc-tipcard" style="${T.colourCard(D).style}">${items}</div></div>`, split: '.card' }],
          i === 0 ? { tocTitle: CT.tips } : { noToc: true });
      });
      return k.finish();
    }
  });
})(window);

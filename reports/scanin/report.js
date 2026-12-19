// Scan-In™ report, after the 2025 sample "Scan-In™ Report [SAMPLE].pdf" (24 pages): cover, introduction with
// sign-off, normed scores (belief and importance percentiles per domain, as paired bars), feedback counts (how many
// domains fall in each quadrant), the master plane chart (every domain on one belief-importance plane, with a legend),
// the Master Scan-In™ Plane page (the total scores' result), one page per life domain (17: result card, the domain's
// plane and a belief/importance donut), back cover.
// Wording: text.json. Quadrant rule and the estimate used when a data file has no result class: text.json "scoring".
//
// Data: { report: { product: 'scanin', date }, subject: { name },
//         domains: [{ id, name, belief, importance, beliefPct, importancePct, classification?, axisShare? }] (17),
//         total: { belief?, importance?, beliefPct, importancePct, classification? } }
//   belief, importance: the domain's scores, 0 to 500; *Pct: its percentiles in LPL's norms (1 to 99)
//   classification: LPL's result class, as its number (1 to 21) or our code ('N-L-L', 'AX-R'...); worked out
//   from the scores when absent. name: the cover generator's domain name (report-covers/src/theories.js scanin).
//   texts (optional, from the platform bridge): { items: [{ param: 'fin' ... 'mean', parts: [{ left, paragraphs }] }] },
//   the live report's result texts; always used before the library text when sent.
(function (root) {
  const T = root.TEIQ, S = T.svg, RP = T.reports;
  // The domains' colours, from LPL's Figma (LPL - Reports, Scan In, "results graph"): each is a light and a full shade.
  // Bars run light to full top to bottom; the full shade colours the page titles and the plane dots. The report
  // uses this one set everywhere (the older sample used one set for the bars and titles, RcBlocks::$belimp_colors,
  // and another for the master plane's dots, which Figma still shows; see text.json flags).
  const PAL = { fin: ['#E9B796', '#E4945E'], fam: ['#AAA7D3', '#8988C1'], health: ['#F0CE77', '#ECBE49'], lei: ['#7FC791', '#50BA6C'],
    app: ['#67B9E1', '#2DA0D6'], fnd: ['#505CA8', '#2F358E'], work: ['#DC69A7', '#E04096'], parent: ['#FFCE6C', '#FDB92D'],
    age: ['#C48646', '#87471E'], spirit: ['#7B6AAE', '#6556A3'], relp: ['#82CEC7', '#32B2A4'], legacy: ['#69C292', '#49B869'],
    happ: ['#F7C4B9', '#F29682'], moti: ['#E2CAAF', '#CA9F71'], habit: ['#CD8EAE', '#A52F6B'], soc: ['#C99ABE', '#B476A7'],
    succ: ['#DFEBB4', '#CADE7E'], total: ['#EA5959', '#E42D2D'] };
  const COL = Object.fromEntries(Object.entries(PAL).map(([k, v]) => [k, v[1]]));
  // the legend abbreviations (drawBelimp) and the tokens whose letters are dark (light colours; Figma's #434343)
  const ABBR = { fin: 'FI', fam: 'F', health: 'H', lei: 'L', app: 'A', fnd: 'F', work: 'W', parent: 'P', age: 'A', spirit: 'Sp',
    relp: 'R', legacy: 'Le', happ: 'H', moti: 'M', habit: 'H', soc: 'S', succ: 'S', total: 'T' };
  const DARK = new Set(['health', 'parent', 'relp', 'succ']);
  const IDS = Object.keys(ABBR).filter(i => i !== 'total');
  const pct = v => Math.round(+v) + '%';
  const n = S.n;

  // ---- result classes
  // LPL's class, or the estimate (text.json scoring.estimate) when the data file has none
  function classOf(d, lib) {
    const c = d.classification;
    if (c != null && c !== '') {
      const code = /^\d+$/.test(String(c)) ? lib.codes.map[String(+c)] : String(c).toUpperCase().replace(/^AXIS-/, 'AX-');
      if (lib.labels.classes[code]) return { code, estimated: false };
    }
    const e = lib.scoring.estimate, imp = Math.round(+d.importance), diff = imp - Math.round(+d.belief);
    const where = imp < e.left ? 'L' : imp <= e.right ? 'M' : 'R';
    if (diff === 0) return { code: 'AX-' + where, estimated: true };
    const size = Math.abs(diff) < e.small ? 'S' : Math.abs(diff) < e.moderate ? 'M' : 'L';
    return { code: `${diff > 0 ? 'P' : 'N'}-${size}-${where}`, estimated: true };
  }
  // the H, M, A or D quadrant: each scale against the norm average for that domain (BelimpReport::getQuadrant)
  function quadrant(id, d, lib) {
    const q = lib.scoring.quadrant, hiImp = +d.importance > q.imp[id], hiBel = +d.belief > q.bel[id];
    return hiImp ? (hiBel ? 'M' : 'D') : (hiBel ? 'H' : 'A');
  }

  // ---- charts (LPL's Figma, Scan In page: "Scan In Plane Graph", "facet plane graph", "donut", "results graph";
  // drawn with the current report styles: Inter and Manrope, the light-to-full shades, white cards with our shadow)
  const GRID = '#DBDBDB';
  // A domain's token: a circle that fades from its full colour (lower left) to 30% (upper right), its letters in the
  // middle; the total is a rounded square that runs light to full, top to bottom (Figma's tokens).
  function token(id, cx, cy, size) {
    const g = S.id('si-g'), c = COL[id], fs = n(size * 0.6);
    let out;
    if (id === 'total') out = `<defs>${S.vGrad(g, '#F19090', c)}</defs>` + S.el('rect', { x: n(cx - size / 2), y: n(cy - size / 2), width: n(size), height: n(size), rx: n(size * 0.1), fill: `url(#${g})` });
    else out = `<defs><linearGradient id="${g}" x1="0.22" y1="0.87" x2="1.25" y2="0"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity="0.3"/></linearGradient></defs>` +
      S.el('circle', { cx: n(cx), cy: n(cy), r: n(size / 2), fill: `url(#${g})` });
    return out + S.text(cx, cy + fs * 0.36, ABBR[id], { 'text-anchor': 'middle', 'font-size': fs, 'font-weight': 600, 'font-family': S.FONT_B, fill: DARK.has(id) ? '#434343' : '#fff' });
  }
  const tokenSvg = (id, size) => `<svg class="tk" viewBox="0 0 ${size} ${size}" style="width:${size}pt;height:${size}pt">${token(id, size / 2, size / 2, size)}</svg>`;

  // The plane: a white square with a soft inner shadow (the HTML box), the line of convergence and, on the master
  // plane, the quarter lines, the middle lines and the quadrant letters. Importance runs along the bottom, belief up
  // the side, as on the sample's domain charts (see text.json flags for the master plane's axes).
  function planeBox(sz, items, opt, lib) {
    const P = lib.plane, X = v => v / 500 * sz, Y = v => sz - v / 500 * sz, k = sz / 330;
    let svg = '';
    if (opt.grid) {
      [125, 375].forEach(v => { svg += S.el('line', { x1: n(X(v)), x2: n(X(v)), y1: 0, y2: sz, stroke: GRID, 'stroke-width': 0.6 }) + S.el('line', { x1: 0, x2: sz, y1: n(Y(v)), y2: n(Y(v)), stroke: GRID, 'stroke-width': 0.6 }); });
      svg += S.el('line', { x1: n(X(250)), x2: n(X(250)), y1: 0, y2: sz, stroke: GRID, 'stroke-width': 1.2 }) + S.el('line', { x1: 0, x2: sz, y1: n(Y(250)), y2: n(Y(250)), stroke: GRID, 'stroke-width': 1.2 });
      // H (low importance, high belief) top left, M top right, A bottom left, D bottom right
      [['H', 125, 375], ['M', 375, 375], ['A', 125, 125], ['D', 375, 125]].forEach(([q, i, b]) => {
        svg += S.text(X(i), Y(b) + 6.5 * k * 1.6, P.quadrants[q], { 'text-anchor': 'middle', 'font-size': n(19 * k * 1.6), 'font-weight': 500, 'font-family': S.FONT_B, fill: GRID });
      });
    }
    const e = 7 * k;
    svg += S.el('line', { x1: n(e), y1: n(sz - e), x2: n(sz - e), y2: n(e), stroke: GRID, 'stroke-width': 0.8, 'stroke-linecap': 'round', 'stroke-dasharray': `${n(4.4 * k * 1.4)} ${n(5 * k * 1.4)}` });
    const lx = sz * 0.156, ly = sz * 0.768;
    svg += S.text(lx, ly, P.convergence, { 'text-anchor': 'middle', 'font-size': opt.small, 'font-weight': 300, 'font-family': S.FONT_B, fill: '#B7B6B7', transform: `rotate(-45 ${n(lx)} ${n(ly)})` });
    items.forEach(t => { svg += token(t.id, X(t.x), Y(t.y), t.size); });
    return `<div class="si-pbox" style="width:${n(sz)}pt;height:${n(sz)}pt;border-radius:${n(15 * k)}pt"><svg viewBox="0 0 ${n(sz)} ${n(sz)}" style="width:${n(sz)}pt;height:${n(sz)}pt">${svg}</svg></div>`;
  }
  // the plane with its scale and axis names around it
  function planeChart(sz, items, opt, lib) {
    const P = lib.plane, ticks = a => a.map(v => `<span>${v}</span>`).join('');
    return `<div class="si-plane" style="--sz:${n(sz)}pt;--fs:${opt.fs}pt"><span class="yt">${S.esc(P.belief)}</span><span class="yn">${ticks([500, 250, 0])}</span>` +
      planeBox(sz, items, opt, lib) + `<span class="xn">${ticks([0, 250, 500])}</span><span class="xt">${S.esc(P.importance)}</span></div>`;
  }

  // A domain's plane (pages 6 to 23): the domain's token, drawn between 10 and 490 as LPL's code does.
  function plane(id, d, lib) {
    const lo = lib.scoring.plot_clamp[0], hi = lib.scoring.plot_clamp[1], cl = v => Math.max(lo, Math.min(hi, +v));
    const sz = 168, size = 13, inset = v => Math.max(size / 2 / sz * 500 + 2, Math.min(500 - size / 2 / sz * 500 - 2, v));
    return planeChart(sz, [{ id, x: inset(cl(d.importance)), y: inset(cl(d.belief)), size }], { fs: 7.5, small: 6.6 }, lib);
  }

  // The master plane (page 5): every domain and the total, the quadrant letters, and the legend with each domain's
  // quadrant letter.
  function masterPlane(rows, lib) {
    const sz = 300, size = 12, inset = v => Math.max(12, Math.min(488, +v));   // a token at the edge stays whole inside the plane
    const items = rows.map(r => ({ id: r.id, x: inset(r.d.importance), y: inset(r.d.belief), size }));
    const legend = rows.map(r => `<div class="li">${tokenSvg(r.id, 11)}<span>${S.esc(r.label)} (${r.q})</span></div>`).join('');
    return `<div class="si-mp">${planeChart(sz, items, { grid: true, fs: 7.5, small: 7 }, lib)}<div class="si-leg" style="height:${sz}pt">${legend}</div></div>`;
  }

  // The donut (pages 6 to 23): importance percentile on the outer ring, belief on the inner ring, both from 12 o'clock
  // clockwise and running light to full along their length, each named along its ring (in white on the ring; in
  // the ring's colour on its pale track, just after the arc, when the arc is too short to hold it); the result class in the middle.
  function donut(d, label, lib) {
    const W = 250, c = W / 2, id = S.id('si-arc');
    const rings = [
      { key: 'i', r0: 92.5, r1: 125, v: +d.importancePct, txt: k_fmt(lib.labels.importance, { pct: pct(d.importancePct) }), c0: '#EBA97C', c1: '#E47C2D' },
      { key: 'b', r0: 58.5, r1: 91, v: +d.beliefPct, txt: k_fmt(lib.labels.belief, { pct: pct(d.beliefPct) }), c0: '#6CBDE4', c1: '#2F9DD5' }];
    let out = '';
    rings.forEach(g => {
      const v = Math.max(0, Math.min(100, g.v)), sweep = v * 3.6, fs = 12.4, ls = 1.6;
      out += S.el('path', { d: S.ring(c, c, g.r0, g.r1, 0, 360), fill: S.mix(g.c0, '#ffffff', 0.78) });
      out += S.arcGrad(c, c, g.r0, g.r1, 0, sweep, g.c0, g.c1);
      const rt = (g.r0 + g.r1) / 2 - fs * 0.36, need = (g.txt.length * (fs * 0.6 + ls)) / rt * 180 / Math.PI + 4;
      const fits = sweep >= need, a0 = fits ? 2.5 : Math.min(sweep + 3, 357 - need);
      out += `<path id="${id}-${g.key}" d="${S.arc(c, c, rt, a0, Math.min(a0 + need + 20, 359))}" fill="none"/>` +
        `<text font-family="${S.FONT_B}" font-weight="500" font-size="${fs}" letter-spacing="${ls}" fill="${fits ? '#fff' : g.c1}"><textPath href="#${id}-${g.key}">${S.esc(g.txt)}</textPath></text>`;
    });
    // the class in the middle, one word group a line, in Figma's title case ("Negative" / "Large" / "Left";
    // "On the Axis" / "of Symmetry" / "Right")
    const tc = w => (w === w.toUpperCase() ? w[0] + w.slice(1).toLowerCase() : w);
    const ax = /^On the Axis of Symmetry /.test(label);
    const lines = (ax ? ['On the Axis', 'of Symmetry', label.replace(/^On the Axis of Symmetry /, '')] : label.split('-')).map(tc);
    lines.forEach((t, i) => { out += S.text(c, c + (i - (lines.length - 1) / 2) * 18.5 + 5, t, { 'text-anchor': 'middle', 'font-size': 14.6, 'font-family': S.FONT_T, fill: '#000' }); });
    return S.root(W, W, out, `${rings[0].txt}, ${rings[1].txt}, ${label}`);
  }
  const k_fmt = (t, vars) => String(t).replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m));

  // The normed scores (page 3), in the Figma order: importance percentile bars on the left, belief on the right,
  // both growing out from the domain names; each bar runs light to full, top to bottom, in a white track with a soft inner shadow.
  function bars(rows, lib) {
    const t = lib.normed.table;
    const bar = (v, id, side) => `<span class="trk ${side}"><i style="width:${Math.max(0, Math.min(100, +v))}%;background:linear-gradient(180deg, ${PAL[id][0]}, ${PAL[id][1]})"></i></span>`;
    return `<div class="si-bars"><div class="h"><span>${S.esc(t.importance)}</span><span>${S.esc(t.domain)}</span><span>${S.esc(t.belief)}</span></div>` +
      rows.map(r => `<div class="r${r.id === 'total' ? ' tot' : ''}">${bar(r.d.importancePct, r.id, 'l')}<span class="pc">${pct(r.d.importancePct)}</span>` +
        `<span class="nm">${S.esc(r.label)}</span><span class="pc">${pct(r.d.beliefPct)}</span>${bar(r.d.beliefPct, r.id, 'r')}</div>`).join('') + '</div>';
  }

  RP.register('scanin', {
    name: 'Scan-In™',
    // the cover generator's Scan-In cover (report-covers/, theory "scanin"): belief and importance percentiles per
    // life domain (the 0-500 score scaled when a file has no percentile), the total belief percentile as its centre
    cover(data) {
      const pc = (p, raw) => (p != null ? p : raw != null ? Math.round(raw / 5) : null);
      const belief = {}, importance = {};
      (data.domains || []).forEach(d => { belief[d.name] = pc(d.beliefPct, d.belief); importance[d.name] = pc(d.importancePct, d.importance); });
      const t = data.total || {};
      return { reportTitle: 'Report', subtitle: '', theory: 'scanin', person: { belief, importance, global: pc(t.beliefPct, t.belief) } };
    },
    build(data, lib, k) {
      const { P, esc, fmt, add, head, card } = k;
      const list = lib.domains.list, byId = {};
      (data.domains || []).forEach(d => { const m = list.find(x => x.id === d.id || x.title === d.name); if (m) byId[m.id] = d; });
      const missing = list.filter(x => !byId[x.id]).map(x => x.title);
      if (missing.length) throw new Error('The Scan-In data file has no scores for: ' + missing.join(', '));
      list.forEach(x => { ['belief', 'importance'].forEach(f => RP.num(byId[x.id][f], `${x.title}: ${f}`, 0, 500)); ['beliefPct', 'importancePct'].forEach(f => RP.num(byId[x.id][f], `${x.title}: ${f}`, 0, 100)); });
      // the totals: the data file's, else the average of the 17 domains (the sample's totals are that average)
      const t0 = data.total || {}, avg = f => Math.round(list.reduce((s, x) => s + +byId[x.id][f], 0) / list.length);
      const total = Object.assign({}, t0, { belief: t0.belief != null ? +t0.belief : avg('belief'), importance: t0.importance != null ? +t0.importance : avg('importance') });
      ['beliefPct', 'importancePct'].forEach(f => RP.num(total[f], `The total ${f} (total.${f})`, 0, 100));
      ['belief', 'importance'].forEach(f => RP.num(total[f], `The total ${f} (total.${f})`, 0, 500));
      const rows = list.map(x => ({ id: x.id, label: x.title, text: x.text, d: byId[x.id] }));
      const totalRow = { id: 'total', label: lib.normed.table.total, d: total };

      k.cover(lib.cover_html, 'Scan-In™ Report');

      // introduction
      const I = lib.intro;
      add('intro', I.title, T.BLUE, [head(I.title), `<div>${I.paragraphs.map(t => P(t)).join('')}</div>`, `<div class="si-list">${I.list.map(t => P(t)).join('')}</div>`,
        `<div>${I.paragraphs2.map(t => P(t)).join('')}</div>`, `<div class="signoff">${I.signoff.map(t => P(t)).join('')}</div>`, P(I.url, 'si-url')]);

      // normed scores
      const fin = byId.fin, N = lib.normed;
      const nv = { bel_fin: Math.round(fin.belief), bel_fin_pct: pct(fin.beliefPct), imp_fin: Math.round(fin.importance), imp_fin_pct: pct(fin.importancePct),
        bel_total: Math.round(total.belief), bel_total_pct: pct(total.beliefPct), imp_total: Math.round(total.importance), imp_total_pct: pct(total.importancePct) };
      add('normed', N.title, T.BLUE, [head(N.title), `<div>${N.paragraphs.map(t => P(fmt(t, nv))).join('')}</div>`, bars(rows.concat([totalRow]), lib)]);

      // feedback counts: how many of the 17 domains fall in each quadrant
      const q = {};
      rows.forEach(r => { r.q = quadrant(r.id, r.d, lib); q[r.q] = (q[r.q] || 0) + 1; });
      totalRow.q = quadrant('total', total, lib);
      const cv = {};
      ['A', 'H', 'D', 'M'].forEach(x => { const c = q[x] || 0, key = x.toLowerCase(); cv[key] = c; cv[key + '_pct'] = Math.round(100 * c / list.length) + '%'; });
      const C = lib.counts;
      add('counts', C.title, T.BLUE, [head(C.title), `<div>${C.paragraphs.map((t, i) => P(i ? t : fmt(t, cv))).join('')}</div>`]);

      // the master plane chart
      const PL = lib.plane;
      add('plane', PL.title, T.BLUE, [head(PL.title), `<div class="card si-master">${masterPlane(rows.concat([Object.assign({}, totalRow, { label: PL.total })]), lib)}</div>`,
        `<div class="si-notes">${PL.notes.map(t => P(t)).join('')}</div>`], { noToc: true });

      // a result page: the class's text, the plane and the donut
      // the live platform's result text for this person (data.texts, sent by the bridge in teique_dev: LPL's rc
      // wording for the result's class, printed as the live report prints it), used before the library text
      // whenever it is there; the "LEFT" texts the live report prints beside every result are not result texts
      const live = {};
      ((data.texts && data.texts.items) || []).forEach(it => {
        if (!it || !it.param) return;
        const paras = Array.isArray(it.parts) ? it.parts.filter(x => x && !x.left).reduce((a, x) => a.concat(x.paragraphs || []), []) : it.paragraphs || [];
        const list = paras.filter(x => typeof x === 'string' && x.trim());
        if (list.length) live[it.param === 'mean' ? 'total' : it.param] = list;
      });
      const resultPage = (id, key, q, title, d, texts, name, what) => {
        const c = classOf(d, lib), label = lib.labels.classes[c.code], tx = texts[c.code], color = COL[key];
        const vars = { domain: name, share: d.axisShare != null && d.axisShare !== '' ? pct(d.axisShare) : lib.domains.share_default };
        // the server's text always comes first; the library text (copied from the old sample) only stands in
        // where no server text was sent, as in the sample files
        const body = live[key] ? live[key].map((t, i) => P(t, c.code.startsWith('AX') && i === 0 ? 'si-axis' : '')).join('')
          : tx ? tx.map((t, i) => P(fmt(t, vars), c.code.startsWith('AX') && i === 0 ? 'si-axis' : '')).join('')
          : k.needed(`the ${what} text for the ${label} result (${c.code}); the sample does not show this result`, 2);
        // under the plane, the quadrant the result falls in, in the domain's colour (Figma: "Motivation Quarter")
        const quarter = `<p class="si-quarter" style="color:${color}">${esc(fmt(PL.quarter, { name: PL.quadrant_names[q] }))}</p>`;
        add(id, title, color, [head(title), card(body), `<div class="si-row"><div class="si-pcol"><div class="card si-plot">${plane(key, d, lib)}</div>${quarter}</div><div class="si-donut">${donut(d, label, lib)}</div></div>`]);
      };
      resultPage('master', 'total', totalRow.q, lib.master.title, total, lib.master.texts, '', 'master plane');
      rows.forEach(r => resultPage('d-' + r.id, r.id, r.q, r.label, r.d, lib.domains.texts, r.text, `${r.label} page`));
      return k.finish();
    }
  });
})(window);

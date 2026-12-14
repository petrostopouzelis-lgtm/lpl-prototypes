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
(function (root) {
  const T = root.TEIQ, S = T.svg, RP = T.reports;
  // the domains' colours (RcBlocks::$belimp_colors: the sample's titles, bars and domain charts) and the second set
  // the sample's master plane chart uses for its dots (RcBlocksContent::drawBelimp facetTokens; Appearance has none
  // there and the sample draws it in the chart's fallback violet)
  const COL = { fin: '#ff8000', fam: '#8080c0', health: '#ffff00', lei: '#00cc66', app: '#0080ff', fnd: '#0000a0', work: '#fc03b1',
    parent: '#feb723', age: '#804000', spirit: '#4c2795', relp: '#2aafa0', legacy: '#00cc66', happ: '#85878b', moti: '#c79a69',
    habit: '#a22564', soc: '#372017', succ: '#c6dd75', total: '#ff2e17' };
  const DOT = { fin: '#e47c2d', fam: '#8080c0', health: '#f9e000', lei: '#3ba139', app: '#7c3aed', fnd: '#0000a0', work: '#fc03b1',
    parent: '#feb723', age: '#804000', spirit: '#8639a1', relp: '#03d9c1', legacy: '#00cc66', happ: '#f2917b', moti: '#c79a69',
    habit: '#a22564', soc: '#bc299c', succ: '#c6dd75', total: '#e42d2d' };
  // the legend abbreviations (drawBelimp) and the tokens whose letters are dark (light colours)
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

  // ---- charts
  // A domain's plane (pages 6 to 23): importance along the bottom, belief up the side, the line of convergence, the
  // domain's dot (drawn between 10 and 490, as LPL's code does).
  function plane(d, color, lib) {
    const W = 250, H = 232, x0 = 64, y0 = 18, sz = 156, lo = lib.scoring.plot_clamp[0], hi = lib.scoring.plot_clamp[1];
    const X = v => x0 + v / 500 * sz, Y = v => y0 + sz - v / 500 * sz, id = S.id('si-dot'), grey = '#9A9A9A';
    let out = `<defs><radialGradient id="${id}" cx="0.35" cy="0.35" r="0.75"><stop offset="0" stop-color="${S.mix(color, '#ffffff', 0.45)}"/><stop offset="1" stop-color="${color}"/></radialGradient></defs>`;
    out += S.el('line', { x1: x0, y1: Y(0), x2: n(X(540)), y2: n(Y(540)), stroke: '#CFCFCF', 'stroke-width': 0.8 });
    out += S.el('path', { d: `M${x0},${y0} L${x0},${n(Y(0))} L${n(X(500))},${n(Y(0))}`, fill: 'none', stroke: '#C8C8C8', 'stroke-width': 0.8 });
    for (let v = 0; v <= 500; v += 125) {
      out += S.el('line', { x1: x0 - 3, x2: x0, y1: n(Y(v)), y2: n(Y(v)), stroke: '#C8C8C8', 'stroke-width': 0.8 }) +
        S.text(x0 - 6, Y(v) + 3.2, String(v), { 'text-anchor': 'end', 'font-size': 9, 'font-family': S.FONT_B, fill: grey });
      out += S.el('line', { x1: n(X(v)), x2: n(X(v)), y1: n(Y(0)), y2: n(Y(0) + 3), stroke: '#C8C8C8', 'stroke-width': 0.8 }) +
        S.text(X(v), Y(0) + 15, String(v), { 'text-anchor': 'middle', 'font-size': 9, 'font-family': S.FONT_B, fill: grey });
    }
    out += S.text(28, y0 + 22, lib.plane.belief, { 'text-anchor': 'middle', 'font-size': 9, 'font-family': S.FONT_B, fill: '#666', transform: `rotate(-90 28 ${y0 + 22})` });
    out += S.text(X(320), Y(0) + 33, lib.plane.importance, { 'text-anchor': 'middle', 'font-size': 9, 'font-family': S.FONT_B, fill: '#666' });
    const cl = v => Math.max(lo, Math.min(hi, +v));
    out += S.el('circle', { cx: n(X(cl(d.importance))), cy: n(Y(cl(d.belief))), r: 4.6, fill: `url(#${id})` });
    return S.root(W, H, out, `${lib.plane.belief} ${Math.round(d.belief)}, ${lib.plane.importance} ${Math.round(d.importance)}`);
  }

  // The donut (pages 6 to 23): importance percentile on the outer ring, belief on the inner ring, both from 12 o'clock
  // clockwise, each labelled along its ring; the result class in the middle.
  function donut(d, label, lib) {
    const W = 232, c = W / 2, R = 113, r2 = 82, r1 = 52, id = S.id('si-arc');
    const imp = Math.max(0, Math.min(100, +d.importancePct)), bel = Math.max(0, Math.min(100, +d.beliefPct));
    let out = S.el('circle', { cx: c, cy: c, r: R + 1.5, fill: '#F1F1F1' }) + S.el('circle', { cx: c, cy: c, r: R, fill: '#F7F7F7' }) +
      S.el('circle', { cx: c, cy: c, r: r2 - 0.5, fill: '#FBFBFB' }) + S.el('circle', { cx: c, cy: c, r: r1, fill: '#fff' });
    const a0 = 1.2;
    out += S.arcGrad(c, c, r2, R, a0, a0 + imp * 3.576, '#FBC9A2', '#E8742E');
    out += S.arcGrad(c, c, r1, r2 - 1, a0, a0 + bel * 3.576, '#BFE5F8', '#1F8DD6');
    // curved labels along each ring
    const lab = (r, txt, key) => `<path id="${id}-${key}" d="${S.arc(c, c, r, 3, 300)}" fill="none"/>` +
      `<text font-family="${S.FONT_B}" font-size="8.6" letter-spacing="1.1" fill="#1F1F1F"><textPath href="#${id}-${key}" startOffset="0">${S.esc(txt)}</textPath></text>`;
    out += lab((R + r2) / 2 - 3, k_fmt(lib.labels.importance, { pct: pct(imp) }), 'i') + lab((r2 + r1) / 2 - 3, k_fmt(lib.labels.belief, { pct: pct(bel) }), 'b');
    // the class in the middle, one word group per line ("NEGATIVE-", "LARGE-", "LEFT"; "On the Axis of", "Symmetry", "RIGHT")
    const lines = /^On the Axis of Symmetry /.test(label) ? ['On the Axis of', 'Symmetry', label.replace(/^On the Axis of Symmetry /, '')] : label.split('-').map((w, i, a) => w + (i < a.length - 1 ? '-' : ''));
    lines.forEach((t, i) => { out += S.text(c, c + (i - (lines.length - 1) / 2) * 12 + 3.5, t, { 'text-anchor': 'middle', 'font-size': 9.6, 'font-family': S.FONT_B, 'letter-spacing': 0.4, fill: '#1F1F1F' }); });
    return S.root(W, W, out, `${k_fmt(lib.labels.importance, { pct: pct(imp) })}, ${k_fmt(lib.labels.belief, { pct: pct(bel) })}, ${label}`);
  }
  const k_fmt = (t, vars) => String(t).replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m));

  // The master plane (page 5): every domain and the total on one plane, quadrant letters in their corners, a legend
  // with each domain's quadrant letter.
  function masterPlane(rows, lib) {
    const W = 515, H = 352, x0 = 40, y0 = 10, sz = 300, P = lib.plane, lx = 362;
    const X = v => x0 + Math.max(0, Math.min(500, v)) / 500 * sz, Y = v => y0 + sz - Math.max(0, Math.min(500, v)) / 500 * sz;
    const gid = S.id('si-t');
    let out = `<defs>${S.vGrad(gid, '#EE8F8F', DOT.total)}</defs>`;
    out += S.el('rect', { x: x0, y: y0, width: sz, height: sz, rx: 9, fill: '#fff', stroke: '#E4E4E4', 'stroke-width': 0.8 });
    [125, 250, 375].forEach(v => {
      const st = v === 250 ? '#CFCFCF' : '#ECECEC';
      out += S.el('line', { x1: n(X(v)), x2: n(X(v)), y1: y0, y2: y0 + sz, stroke: st, 'stroke-width': 0.8 }) + S.el('line', { x1: x0, x2: x0 + sz, y1: n(Y(v)), y2: n(Y(v)), stroke: st, 'stroke-width': 0.8 });
    });
    out += S.el('line', { x1: x0, y1: y0 + sz, x2: x0 + sz, y2: y0, stroke: '#9B9B9B', 'stroke-width': 0.8, 'stroke-dasharray': '4 4' });
    out += S.text(X(62), Y(62) - 4, P.convergence, { 'text-anchor': 'middle', 'font-size': 7.5, 'font-family': S.FONT_B, fill: '#B7B6B7', transform: `rotate(-45 ${n(X(62))} ${n(Y(62) - 4)})` });
    // quadrant letters: H (low importance, high belief) top left, M top right, A bottom left, D bottom right
    [['H', 125, 375], ['M', 375, 375], ['A', 125, 125], ['D', 375, 125]].forEach(([q, i, b]) => {
      out += S.text(X(i), Y(b) + 7, P.quadrants[q], { 'text-anchor': 'middle', 'font-size': 20, 'font-weight': 600, 'font-family': S.FONT_B, fill: '#DBDBDB' });
    });
    // axes
    out += S.text(x0 - 6, y0 + 7, '500', { 'text-anchor': 'end', 'font-size': 8.5, 'font-family': S.FONT_B }) + S.text(x0 - 6, Y(250) + 3, '250', { 'text-anchor': 'end', 'font-size': 8.5, 'font-family': S.FONT_B }) +
      S.text(x0 - 6, y0 + sz, '0', { 'text-anchor': 'end', 'font-size': 8.5, 'font-family': S.FONT_B });
    out += S.text(x0, y0 + sz + 13, '0', { 'text-anchor': 'start', 'font-size': 8.5, 'font-family': S.FONT_B }) + S.text(X(250), y0 + sz + 13, '250', { 'text-anchor': 'middle', 'font-size': 8.5, 'font-family': S.FONT_B }) +
      S.text(x0 + sz, y0 + sz + 13, '500', { 'text-anchor': 'end', 'font-size': 8.5, 'font-family': S.FONT_B });
    out += S.text(10, Y(250), P.belief, { 'text-anchor': 'middle', 'font-size': 8, 'font-family': S.FONT_B, fill: '#9C9C9C', transform: `rotate(-90 10 ${n(Y(250))})` });
    out += S.text(X(250), y0 + sz + 30, P.importance, { 'text-anchor': 'middle', 'font-size': 8, 'font-family': S.FONT_B, fill: '#9C9C9C' });
    // the dots (the total as a square), then the legend
    const token = (r, cx, cy, rad) => {
      const fill = r.id === 'total' ? `url(#${gid})` : DOT[r.id], tc = DARK.has(r.id) ? '#333' : '#fff';
      const shape = r.id === 'total' ? S.el('rect', { x: n(cx - rad), y: n(cy - rad), width: n(rad * 2), height: n(rad * 2), rx: 1.5, fill }) : S.el('circle', { cx: n(cx), cy: n(cy), r: rad, fill, stroke: '#fff', 'stroke-width': 0.6 });
      return shape + S.text(cx, cy + rad * 0.36, ABBR[r.id], { 'text-anchor': 'middle', 'font-size': n(rad * 0.95), 'font-weight': 600, 'font-family': S.FONT_B, fill: tc });
    };
    const inset = v => Math.max(12, Math.min(488, +v));   // a dot at the edge stays whole inside the plane
    rows.forEach(r => { out += token(r, X(inset(r.d.importance)), Y(inset(r.d.belief)), 7); });
    const step = (sz - 6) / (rows.length - 1);
    rows.forEach((r, i) => {
      const y = y0 + 6 + i * step;
      out += token(r, lx + 7, y, 6.5);
      out += S.el('text', { x: lx + 18, y: n(y + 3), 'font-size': 7.6, 'font-family': S.FONT_B, fill: '#1F1F1F' }, `${S.esc(r.label)} <tspan fill="#8C8C8C">(${r.q})</tspan>`);
    });
    return S.root(W, H, out, P.title);
  }

  // The normed scores (page 3): belief percentile bars growing towards the domain names, importance bars away from them.
  function bars(rows, lib) {
    const t = lib.normed.table;
    const bar = (v, c, side) => `<span class="trk ${side}"><i style="width:${Math.max(1.2, Math.min(100, +v))}%;background:linear-gradient(90deg, ${side === 'l' ? c + '80, ' + c : c + ', ' + c + '80'})"></i></span>`;
    return `<div class="si-bars"><div class="h"><span>${S.esc(t.belief)}</span><span>${S.esc(t.domain)}</span><span>${S.esc(t.importance)}</span></div>` +
      rows.map(r => `<div class="r${r.id === 'total' ? ' tot' : ''}">${bar(r.d.beliefPct, COL[r.id], 'l')}<span class="pc">${pct(r.d.beliefPct)}</span>` +
        `<span class="nm">${S.esc(r.label)}</span><span class="pc">${pct(r.d.importancePct)}</span>${bar(r.d.importancePct, COL[r.id], 'r')}</div>`).join('') + '</div>';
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
      list.forEach(x => { ['belief', 'importance', 'beliefPct', 'importancePct'].forEach(f => { if (!isFinite(+byId[x.id][f]) || byId[x.id][f] === '') throw new Error(`The Scan-In data file has no ${f} for ${x.title}.`); }); });
      // the totals: the data file's, else the average of the 17 domains (the sample's totals are that average)
      const t0 = data.total || {}, avg = f => Math.round(list.reduce((s, x) => s + +byId[x.id][f], 0) / list.length);
      const total = Object.assign({}, t0, { belief: t0.belief != null ? +t0.belief : avg('belief'), importance: t0.importance != null ? +t0.importance : avg('importance') });
      if (!isFinite(+total.beliefPct) || !isFinite(+total.importancePct)) throw new Error('The Scan-In data file has no total percentiles (total.beliefPct, total.importancePct).');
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
      add('plane', PL.title, T.BLUE, [head(PL.title), `<div class="card si-master"><div class="chart">${masterPlane(rows.concat([Object.assign({}, totalRow, { label: PL.total })]), lib)}</div></div>`,
        `<div class="si-notes">${PL.notes.map(t => P(t)).join('')}</div>`], { noToc: true });

      // a result page: the class's text, the plane and the donut
      const resultPage = (id, title, color, d, texts, name, what) => {
        const c = classOf(d, lib), label = lib.labels.classes[c.code], tx = texts[c.code];
        const vars = { domain: name, share: d.axisShare != null && d.axisShare !== '' ? pct(d.axisShare) : lib.domains.share_default };
        const body = tx ? tx.map((t, i) => P(fmt(t, vars), c.code.startsWith('AX') && i === 0 ? 'si-axis' : '')).join('')
          : k.needed(`the ${what} text for the ${label} result (${c.code}); the sample does not show this result`, 2);
        add(id, title, color, [head(title), card(body), `<div class="si-row"><div class="card si-plot">${plane(d, color, lib)}</div><div class="si-donut">${donut(d, label, lib)}</div></div>`]);
      };
      resultPage('master', lib.master.title, COL.total, total, lib.master.texts, '', 'master plane');
      rows.forEach(r => resultPage('d-' + r.id, r.label, COL[r.id], r.d, lib.domains.texts, r.text, `${r.label} page`));
      return k.finish();
    }
  });
})(window);

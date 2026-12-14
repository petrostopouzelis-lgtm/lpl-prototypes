// TraitEI Group Sort Report, after the 2025 sample "TraitEI - Group Sort Report[SAMPLE].pdf": cover, contents,
// introduction with the areas of application and sign-off, the dataset overview with the summary statistics of
// the groups' Potential for Emotional Conflict, the optimal group compositions (the groups ranked, each with its
// index bar), one page per group (its Potential for Emotional Conflict circle and its candidate list), the
// people left over when the data has any ("Unsorted", teique_dev's wording), back cover. Wording: text.json.
//
// Data: { report: { product: 'group-sort', date, group, size }, subject: { name },
//         members: [{ name, score }],                      the candidates; score: Global TraitEI Score, %
//         groups: [{ conflict, members: [name, ...] }],    as teique_dev stores them (the index comes from LPL's
//         unsorted: [name, ...] }                           norms tables, so the data gives it)
//   report.group: the candidates' group (folder) name; report.size: the number of participants per group
(function (root) {
  const T = root.TEIQ, S = T.svg, RP = T.reports;
  const BLUE = '#2B9CD6', OR = '#F08A34';
  const n = S.n;

  // ---- small helpers (kept in this module: each product folder loads on its own)
  const wrap = (t, max) => String(t).split(' ').reduce((ls, w) => {
    const last = ls[ls.length - 1];
    if (last && (last + ' ' + w).length <= max) ls[ls.length - 1] = last + ' ' + w; else ls.push(w);
    return ls;
  }, []);
  // as teique_dev uses a group's value: kept between 1% and 99% (the circles also round it)
  const clamp = v => Math.max(1, Math.min(99, +v || 0));
  function arc(cx, cy, r, t, v, colour) {
    const light = S.mix(colour, '#ffffff', 0.62);
    if (v <= 0) return '';
    const a1 = v >= 100 ? 359.99 : v * 3.6, mid = r - t / 2, [x0, y0] = S.pt(cx, cy, mid, 0), [x1, y1] = S.pt(cx, cy, mid, a1);
    return S.el('circle', { cx: n(x0), cy: n(y0), r: n(t / 2), fill: light }) + S.arcGrad(cx, cy, r - t, r, 0, a1, light, colour) +
      S.el('circle', { cx: n(x1), cy: n(y1), r: n(t / 2), fill: colour });
  }
  const disc = (cx, cy, r) => [[3, '#F1F2F4'], [1.6, '#E9EBEE'], [0, '#FFFFFF']]
    .map(([d, c]) => S.el('circle', { cx: n(cx), cy: n(cy), r: n(r + d), fill: c })).join('');
  // a group's circle (sample pages 6 to 8): orange ring, the value in orange, the label below it
  function circle(v, label) {
    const W = 140, cx = 70, cy = 70, r = 66, t = 15, lines = wrap(label, 14), fs = 10.5, lh = fs * 1.18, vs = 15.5;
    const y0 = cy - (lines.length * lh) / 2 + vs * 0.55 + 3;
    let out = disc(cx, cy, r) + arc(cx, cy, r, t, v, OR) + disc(cx, cy, r - t - 3);
    out += S.text(cx, y0 - vs * 0.75 - 2, v + '%', { 'text-anchor': 'middle', 'font-family': S.FONT_B, 'font-size': vs, 'font-weight': 600, fill: OR });
    lines.forEach((l, i) => { out += S.text(cx, y0 + i * lh + fs * 0.4, l, { 'text-anchor': 'middle', 'font-family': S.FONT_B, 'font-size': fs, 'font-weight': 600, fill: '#000' }); });
    return S.root(W, W, out, `${label}: ${v}%`);
  }
  // a candidate's score bar: three tracks (30%, 40%, 30% of the width, as teique_dev's), reds deepening along
  function bar(score) {
    const W = 330, h = 11, gap = 6, inner = W - 2 * gap, id = S.id('gsbar'), v = Math.max(0, Math.min(100, +score || 0));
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
  // one orange bar from 0% to 100% (the group table)
  function indexBar(v) {
    const W = 300, h = 16;
    const rim = [[0, '#E2E4E8'], [0.7, '#EFF0F2'], [1.4, '#FFFFFF']].map(([d, c]) => S.el('rect', { x: d, y: d, width: n(W - 2 * d), height: n(h - 2 * d), rx: n(5 - d / 2), fill: c })).join('');
    return S.root(W, h, rim + S.el('rect', { x: 0, y: 0, width: n(Math.max(h, W * v / 100)), height: h, rx: 5, fill: OR }), `${v}%`);
  }
  // the dataset box's folder (teique_dev's folder_view: grey folder, red tab)
  const folder = () => S.root(60, 46, S.vGrad('gs-tab', '#EC6767', '#E24C4C') +
    S.el('rect', { x: 22, y: 0, width: 26, height: 30, rx: 2.5, fill: 'url(#gs-tab)' }) + S.el('rect', { x: 0, y: 0, width: 26, height: 30, rx: 2.5, fill: '#C4C4C4' }) +
    S.el('rect', { x: 0, y: 6, width: 56, height: 36, rx: 2.5, fill: '#C4C4C4' }), 'Folder');
  function list(names, members, L, esc) {
    const rows = names.map(nm => {
      const m = members.find(x => x.name === nm);
      if (!m) throw new Error(`A group lists "${nm}", who is not among the candidates (members).`);
      return `<tr><td class="nm">${esc(m.name)}</td><td class="sc"><div class="in"><span>${Math.round(+m.score)}%</span><div class="bar">${bar(m.score)}</div></div></td></tr>`;
    }).join('');
    return `<div class="card gs-list">${L.list_title ? `<h4>${esc(L.list_title)}</h4>` : ''}<table><thead><tr><th>${esc(L.candidate)}</th><th>${esc(L.score)}</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  }

  RP.register('group-sort', {
    name: 'TraitEI Group Sort',
    build(data, lib, k) {
      const { P, esc, fmt, add, head } = k, C = lib.contents, it = lib.intro, D = lib.dataset, St = lib.stats, O = lib.optimal, Tm = lib.teams;
      const members = data.members || [], groups = data.groups || [], rep = data.report || {};
      if (!groups.length) throw new Error('The Group Sort data file has no groups.');
      groups.forEach((g, i) => { if (!isFinite(+g.conflict)) throw new Error(`Group ${i + 1} has no Potential for Emotional Conflict value.`); });

      k.cover(lib.cover_html, 'Team TraitEI Group Sort Report');
      k.sections.push({ id: 'toc', kind: 'contents', title: C.title, color: BLUE, headHtml: head(C.title) });

      add('intro', it.title, BLUE, [head(it.title_html, true), `<div>${it.paragraphs.map(t => P(t)).join('')}</div>`,
        `<ul class="gs-areas">${it.areas.map(a => `<li>${esc(a)}</li>`).join('')}</ul>`, P(it.closing),
        `<div class="signoff gs-signoff">${it.signoff.map(t => P(t)).join('')}</div>`], { tocTitle: C.intro });

      // ---- dataset overview and summary statistics (teique_dev: each group's value kept between 1 and 99; the
      // average rounded, the standard deviation (n - 1) with two decimals, minimum and maximum as they are)
      const ix = groups.map(g => clamp(g.conflict)), avg = ix.reduce((a, b) => a + b, 0) / ix.length;
      const sd = ix.length > 1 ? Math.sqrt(ix.reduce((a, v) => a + (v - avg) ** 2, 0) / (ix.length - 1)) : 0;
      const num = v => String(+(+v).toFixed(6));
      const stat = [[St.rows.candidates, members.length], [St.rows.groups, groups.length], [St.rows.size, rep.size != null ? rep.size : (groups[0].members || []).length],
        [St.rows.average, Math.round(avg)], [St.rows.sd, sd.toFixed(2)], [St.rows.min, num(Math.min(...ix))], [St.rows.max, num(Math.max(...ix))]];
      add('dataset', D.title, BLUE, [head(D.title),
        `<div class="card gs-dataset"><div class="l"><h4>${esc(D.box_title)}</h4>${P(fmt(D.candidates, { n: members.length }))}</div>
          <div class="folder"><div class="ic">${folder()}</div><div class="nm">${esc(rep.group || D.no_group)}</div></div></div>`,
        `<h1 class="title gs-second">${esc(St.title)}</h1>`, P(St.paragraph),
        `<div class="card gs-stats"><table><thead><tr><th>${esc(St.statistic)}</th><th>${esc(St.value)}</th></tr></thead><tbody>${stat.map(([a, b]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</tbody></table></div>`],
        { tocTitle: C.dataset });

      // ---- the groups ranked by their value, lowest first (ties in data order), each with its group number
      const ranked = groups.map((g, i) => ({ g, i, v: ix[i] })).sort((a, b) => a.v - b.v || a.i - b.i);
      add('optimal', O.title, OR, [head(O.title), P(fmt(O.paragraph, { candidates: members.length, groups: groups.length })),
        `<div class="card gs-optimal"><table><thead><tr><th>${esc(O.ranking)}</th><th>${esc(O.group)}</th><th>${esc(O.index)}<div class="ends"><span>0%</span><span>100%</span></div></th></tr></thead>
          <tbody>${ranked.map((r, k2) => `<tr><td${k2 === 0 ? ' class="first"' : ''}>${k2 + 1}</td><td>${r.i + 1}</td><td class="b"><div class="bar">${indexBar(r.v)}</div></td></tr>`).join('')}</tbody></table></div>`]);

      // ---- one page per group, in group order
      groups.forEach((g, i) => {
        const title = fmt(Tm.title, { n: i + 1 });
        add('group-' + (i + 1), title, OR, [`<div class="gs-top">${head(title)}<div class="chart gs-circle">${circle(Math.round(ix[i]), Tm.circle)}</div></div>`,
          list(g.members || [], members, Tm, esc)], { tocTitle: title });
      });

      // ---- the people left over (teique_dev's page; not in the sample)
      const U = lib.unsorted, left = data.unsorted || [];
      if (left.length) add('unsorted', U.title, BLUE, [head(U.title), P(fmt(U.paragraph, { size: rep.size })), list(left, members, Object.assign({}, Tm, { list_title: '' }), esc)]);
      return k.finish();
    }
  });
})(window);

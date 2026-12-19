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
//   report.group: the candidates' group in the platform (its name); report.group_color: that group's colour,
//   optional ('#hex'; the brand blue otherwise); report.size: the number of participants per group
(function (root) {
  const T = root.TEIQ, S = T.svg, RP = T.reports;
  // section colours: the report blue and the design system's orange; charts and tables in the current report
  // style (RP.wheel, RP.table, RP.scoreBar in src/common.js), not the 2025 sample's (Petros, 2026-12-18)
  const BLUE = T.BLUE, OR = '#E47C2D';
  // as teique_dev uses a group's value: kept between 1% and 99% (the wheels also round it)
  const clamp = v => Math.max(1, Math.min(99, +v || 0));
  // a group's candidates with their Global TraitEI Score (red, the Global score's colour)
  function list(names, members, L, esc) {
    const rows = names.map(nm => {
      const m = members.find(x => x.name === nm);
      if (!m) throw new Error(`A group lists "${nm}", who is not among the candidates (members).`);
      return [esc(m.name), RP.scoreBar(m.score, 'red')];
    });
    return RP.table([esc(L.candidate), esc(L.score)], rows, { title: L.list_title ? esc(L.list_title) : '', cols: ['w', 'fill'], cls: 'gs-list', split: true });
  }

  RP.register('group-sort', {
    name: 'TraitEI Group Sort',
    cover: data => RP.groupCover(data, 'Group Sort Report'),
    coverWhy: () => RP.GROUP_COVER_WHY,
    build(data, lib, k) {
      const { P, esc, fmt, add, head } = k, C = lib.contents, it = lib.intro, D = lib.dataset, St = lib.stats, O = lib.optimal, Tm = lib.teams;
      const members = data.members || [], groups = data.groups || [], rep = data.report || {};
      if (!groups.length) throw new Error('The Group Sort data file has no groups.');
      groups.forEach((g, i) => RP.num(g.conflict, `Group ${i + 1}'s Potential for Emotional Conflict (conflict)`));
      RP.uniqueNames(members, 'Candidate');
      members.forEach(m => { RP.num(m.score, `${m.name}'s Global TraitEI Score (score)`); Object.keys(m.facets || {}).forEach(f => RP.num(m.facets[f], `${m.name}'s "${f}" score`)); });

      k.cover(lib.cover_html, 'Team TraitEI Group Sort Report');
      k.sections.push({ id: 'toc', kind: 'contents', title: C.title, color: BLUE, headHtml: head(C.title) });

      // the server's third paragraph writes 10<sup>98</sup>: everything is escaped, then <sup> and </sup> are let through
      const Psup = t => P(t).replace(/&lt;sup&gt;/g, '<sup style="line-height:0">').replace(/&lt;\/sup&gt;/g, '</sup>');
      add('intro', it.title, BLUE, [head(it.title_html, true), `<div>${it.paragraphs.map(t => Psup(t)).join('')}</div>`,
        `<ul class="gs-areas">${it.areas.map(a => `<li>${esc(a)}</li>`).join('')}</ul>`, P(it.closing),
        `<div class="signoff gs-signoff">${it.signoff.map(t => P(t)).join('')}</div>`], { tocTitle: C.intro });

      // ---- dataset overview and summary statistics (teique_dev: each group's value kept between 1 and 99; the
      // average rounded, the standard deviation (n - 1) with two decimals, minimum and maximum as they are)
      const ix = groups.map(g => clamp(g.conflict)), avg = ix.reduce((a, b) => a + b, 0) / ix.length;
      const sd = ix.length > 1 ? Math.sqrt(ix.reduce((a, v) => a + (v - avg) ** 2, 0) / (ix.length - 1)) : 0;
      // minimum and maximum unrounded, as PHP prints a number (14 significant digits)
      const num = v => String(+(+v).toPrecision(14));
      const stat = [[St.rows.candidates, members.length], [St.rows.groups, groups.length], [St.rows.size, rep.size != null ? rep.size : (groups[0].members || []).length],
        [St.rows.average, RP.round(avg)], [St.rows.sd, sd.toFixed(2)], [St.rows.min, num(Math.min(...ix))], [St.rows.max, num(Math.max(...ix))]];
      add('dataset', D.title, BLUE, [head(D.title),
        RP.groupCard({ name: rep.group || D.no_group, none: !rep.group, color: rep.group_color, count: fmt(D.candidates, { n: members.length }),
          body: `<h4 class="gs-dtitle">${esc(D.box_title)}</h4>`, names: members.map(m => m.name) }),
        `<h1 class="title gs-second">${esc(St.title)}</h1>`, P(St.paragraph),
        RP.table([esc(St.statistic), esc(St.value)], stat.map(([a, b]) => [esc(a), esc(b)]), { cols: ['', 'num w'] })],
        { tocTitle: C.dataset });

      // ---- the groups ranked by their value, lowest first (ties in data order), each with its group number
      const ranked = groups.map((g, i) => ({ g, i, v: ix[i] })).sort((a, b) => a.v - b.v || a.i - b.i);
      add('optimal', O.title, OR, [head(O.title), P(fmt(O.paragraph, { candidates: members.length, groups: groups.length })),
        RP.table([esc(O.ranking), esc(O.group), esc(O.index)], ranked.map((r, k2) => [`${k2 + 1}`, `${r.i + 1}`, RP.scoreBar(r.v, 'orange', Math.round(r.v) + '%')]),
          { cols: ['c w', 'c w', 'fill'], colour: 'orange', cls: 'gs-optimal', split: true })]);

      // ---- one page per group, in group order
      groups.forEach((g, i) => {
        const title = fmt(Tm.title, { n: i + 1 });
        add('group-' + (i + 1), title, OR, [`<div class="gs-top">${head(title)}${RP.wheel(ix[i], 'orange', { caption: Tm.circle, cls: 'gs-circle' })}</div>`,
          list(g.members || [], members, Tm, esc)], { tocTitle: title });
      });

      // ---- the people left over (teique_dev's page; not in the sample)
      const U = lib.unsorted, left = data.unsorted || [];
      if (left.length) add('unsorted', U.title, BLUE, [head(U.title), P(fmt(U.paragraph, { size: rep.size })), list(left, members, Object.assign({}, Tm, { list_title: '' }), esc)]);
      return k.finish();
    }
  });
})(window);

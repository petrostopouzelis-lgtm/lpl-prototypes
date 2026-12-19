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
  // section colour: the report blue; charts and tables in the current report style (RP.wheel, RP.table,
  // RP.scoreBar in src/common.js), not the 2025 sample's (Petros, 2026-12-18)
  const BLUE = T.BLUE;
  // as teique_dev shows a team's values: rounded, kept between 1% and 99%
  const shown = v => Math.max(1, Math.min(99, Math.round(+v || 0)));
  // a team's four wheels in a row (sample pages 4 to 7): Potential for Emotional Conflict first, larger and orange;
  // the other three blue
  const circles = (ix, Tm) => `<div class="ts-wheels">${Tm.order.map(id =>
    RP.wheel(shown(ix[id]), id === 'conflict' ? 'orange' : 'blue', { caption: Tm.names[id], cls: id === 'conflict' ? 'big' : '' })).join('')}</div>`;
  function list(names, members, Tm, esc) {
    const rows = names.map(nm => {
      const m = members.find(x => x.name === nm);
      if (!m) throw new Error(`A team lists "${nm}", who is not among the candidates (members).`);
      return [esc(m.name), RP.scoreBar(m.score, 'red')];
    });
    return RP.table([esc(Tm.candidate), esc(Tm.score)], rows, { title: esc(Tm.list_title), cols: ['w', 'fill'], cls: 'ts-list', split: true });
  }

  RP.register('team-selection', {
    name: 'TraitEI Team Selection',
    cover: data => RP.groupCover(data, 'Team Selection Report'),
    coverWhy: () => RP.GROUP_COVER_WHY,
    build(data, lib, k) {
      const { P, esc, fmt, add, head } = k, C = lib.contents, Tm = lib.teams, it = lib.intro;
      const members = data.members || [], teams = (data.teams || []).slice();
      if (!teams.length) throw new Error('The Team Selection data file has no teams.');
      teams.forEach((t, i) => Tm.order.forEach(id => RP.num((t.indices || {})[id], `Team ${i + 1}'s "${id}" index`)));
      RP.uniqueNames(members, 'Candidate');
      members.forEach(m => { RP.num(m.score, `${m.name}'s Global TraitEI Score (score)`); Object.keys(m.facets || {}).forEach(f => RP.num(m.facets[f], `${m.name}'s "${f}" score`)); });
      // the ideal team first: the lowest Potential for Emotional Conflict (as teique_dev's pickTeams), ties in data order
      teams.sort((a, b) => a.indices.conflict - b.indices.conflict);

      k.cover(lib.cover_html, 'Team TraitEI Team Selection Report');
      k.sections.push({ id: 'toc', kind: 'contents', title: C.title, color: BLUE, headHtml: head(C.title) });

      // teique_dev's note on a small pool (TeamIdealReports::rosterIsThin): fewer candidates than
      // teams × (team size + rotation), the rotation being a fifth of the team rounded up, at least one
      const size = +(data.report || {}).size || (teams[0].members || []).length, R = it.thin_pool_rule;
      const wanted = R.teams * (size + Math.max(1, Math.ceil(size * R.rotation_share)));
      const thin = members.length < wanted ? P(fmt(it.thin_pool, { pool: members.length, size, wanted })) : '';
      add('intro', it.title, BLUE, [head(it.title_html, true), `<div>${it.paragraphs.map((t, j) => P(t) + (j === 2 ? thin : '')).join('')}</div>`,
        `<ul class="ts-areas">${it.areas.map(a => `<li>${esc(a)}</li>`).join('')}</ul>`, P(it.closing),
        `<div class="signoff ts-signoff">${it.signoff.map(t => P(t)).join('')}</div>`], { tocTitle: C.intro });

      teams.forEach((t, i) => {
        const title = i === 0 ? Tm.ideal : fmt(Tm.alternative, { n: i });
        add('team-' + (i + 1), title, BLUE, [head(title), circles(t.indices, Tm), list(t.members || [], members, Tm, esc)]);
      });
      return k.finish();
    }
  });
})(window);

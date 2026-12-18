// TraitEI RoleSync report, after the 2025 sample "TraitEI - RoleSync Report [SAMPLE].pdf": cover, contents,
// introduction with sign-off, candidate ranking (the job profile, the number of candidates, the group, and every
// candidate's compatibility as a bar), then one page per candidate in rank order (compatibility, rank, and each
// facet's supply against the job profile, grouped by the facet's importance), back cover.
// Wording: text.json. Score logic: text.json "scoring" (from teique_dev's rolesync view.php; see its flags).
//
// Data: { report: { product: 'rolesync', date }, subject: { name },            the person who ordered the report
//         profile: { name, facets: { <facet>: { desired: 'low'|'average'|'high', importance: 'very'|'moderate'|'unimportant' } } },
//         group: 'the group in the platform (its name)',                        optional
//         group_color: '#hex', the group's colour in the platform,              optional (brand blue)
//         members: [{ name, scores: { <facet>: 0-100 } | supply: { <facet>: 'under'|'desired'|'over' }, compatibility }] }
//   supply: as read off a report; otherwise worked out from scores and the profile's desired levels.
//   compatibility: as LPL's system printed it (optional); otherwise worked out from supply and importance.
(function (root) {
  const T = root.TEIQ, S = T.svg, RP = T.reports;
  // the tick colours (the design system's blue and orange); tables and bars in the current report style (RP.table,
  // RP.scoreBar, RP.avatar in src/common.js), not the 2025 sample's (Petros, 2026-12-18)
  const BLUE = '#259DD5', OR = '#F3792A';
  const FACETS = ['happiness', 'optimism', 'self_esteem', 'emotion_regulation', 'impulse_control', 'stress_management', 'empathy',
    'emotion_perception', 'emotion_expression', 'relationships', 'emotion_management', 'assertiveness', 'social_awareness',
    'adaptability', 'self_motivation'];
  const TIERS = ['very', 'moderate', 'unimportant'], SUPPLY = ['under', 'desired', 'over'];
  const LEVEL = { low: 0, average: 1, high: 2 };
  const MID = { low: 15, average: 50, high: 85 };   // a desired level's place on the cover: the middle of its band

  // text with {placeholders} filled by values shown in blue (the samples' "Compatibility: 76%")
  const hot = (t, vars, esc) => String(t).split(/(\{\w+\}%?)/).map(p => {
    const m = p.match(/^\{(\w+)\}(%?)$/);
    return m && vars[m[1]] != null ? `<b>${esc(vars[m[1]] + m[2])}</b>` : esc(p);
  }).join('');

  // a tick box as the design system's checkbox: an empty rounded square, or filled with the colour's gradient and a
  // white tick (blue: undersupply, oversupply; orange: the desired level, as view.php's tick_blue.svg and tick.svg)
  function box(on, colour) {
    const id = S.id('rsbox'), light = colour === OR ? '#EBA97C' : '#66BAE2';
    const out = on ? S.vGrad(id, colour, light) + S.el('rect', { x: 0.5, y: 0.5, width: 15, height: 15, rx: 4, fill: `url(#${id})` }) +
        S.el('path', { d: 'M4.2,8.3 L6.9,11 L11.9,5.2', fill: 'none', stroke: '#fff', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })
      : S.el('rect', { x: 0.75, y: 0.75, width: 14.5, height: 14.5, rx: 4, fill: '#fff', stroke: '#D9D9D9', 'stroke-width': 1 });
    return S.root(16, 16, out, on ? 'ticked' : '');
  }

  RP.register('rolesync', {
    name: 'TraitEI RoleSync',
    // the cover: the candidates' average shape with the job profile's ideal shape over it as a white outline (each
    // desired level at the middle of its band: low 15, average 50, high 85); the results outside it whitened
    coverWhy: () => "the RoleSync cover needs the candidates' facet scores (members[].scores)",
    cover(data) {
      const pf = (data.profile || {}).facets || {}, ms = (data.members || []).filter(m => m.scores);
      if (!ms.length || !FACETS.every(f => pf[f] && pf[f].desired in MID)) return null;
      const scores = {}, ideal = {};
      FACETS.forEach(f => { scores[f] = ms.reduce((a, m) => a + (+m.scores[f] || 0), 0) / ms.length; ideal[f] = MID[pf[f].desired]; });
      return { reportTitle: 'RoleSync Report', subtitle: '', theory: 'teique', name: data.group || data.subject.name, scores, ideal };
    },
    build(data, lib, k) {
      const { P, esc, fmt, add, head } = k, C = lib.contents, R = lib.ranking, A = lib.analysis, sc = lib.scoring;
      const prof = data.profile || {}, pf = prof.facets || {};
      FACETS.forEach(f => {
        const p = pf[f];
        if (!p || !(p.importance in sc.weights)) throw new Error(`The job profile has no importance for "${f}" (very, moderate or unimportant).`);
      });
      // each candidate's supply on each facet: as given, or from the facet score against the desired level
      const level = v => v < sc.levels.low_below ? 0 : v < sc.levels.high_from ? 1 : 2;
      const people = (data.members || []).map((m, i) => {
        const supply = {};
        FACETS.forEach(f => {
          if (m.supply && SUPPLY.includes(m.supply[f])) { supply[f] = m.supply[f]; return; }
          const want = LEVEL[pf[f].desired];
          if ((m.scores || {})[f] == null) throw new Error(`${m.name} has no supply or score for "${f}".`);
          const v = RP.num(m.scores[f], `${m.name}'s "${f}" score`);
          if (want == null) throw new Error(`The job profile has no desired level for "${f}" (low, average or high).`);
          const l = level(v);
          supply[f] = l === want ? 'desired' : l > want ? 'over' : 'under';
        });
        // scores given beside the ticks feed the cover: they must be real percentiles too
        Object.keys(m.scores || {}).forEach(f => RP.num(m.scores[f], `${m.name}'s "${f}" score`));
        let total = 0, earned = 0;
        FACETS.forEach(f => { const w = sc.weights[pf[f].importance]; total += w; earned += w * sc.credit[supply[f]]; });
        const worked = total ? (100 * earned / total) * sc.scale.times - sc.scale.minus : 0;
        // the compatibility as LPL's system printed it, when the data gives it; otherwise worked out here
        const res = m.compatibility == null || m.compatibility === '' ? worked : RP.num(m.compatibility, `${m.name}'s compatibility`);
        return { name: m.name, supply, res, pct: RP.round(res), i };
      });
      if (!people.length) throw new Error('The RoleSync data file has no candidates (members).');
      // highest compatibility first; equal ones keep their order in the data
      people.sort((a, b) => b.res - a.res || a.i - b.i);
      const profile = prof.name || '';

      k.cover(lib.cover_html, 'TraitEI RoleSync™');
      k.sections.push({ id: 'toc', kind: 'contents', title: C.title, color: T.BLUE, headHtml: head(C.title) });

      const it = lib.intro;
      add('intro', it.title, T.BLUE, [head(it.title_html, true), `<div class="rs-intro">${it.paragraphs.map(t => P(t)).join('')}</div>`,
        `<div class="signoff rs-signoff">${it.signoff.map(t => P(t)).join('')}</div>`], { tocTitle: C.intro });

      // ---- candidate ranking
      const rows = people.map((p, r) => [`${r + 1}`, esc(p.name), RP.scoreBar(p.pct, 'blue', fmt(R.value, { pct: p.pct }))]);
      add('ranking', R.title, T.BLUE, [head(R.title),
        RP.groupCard({ name: data.group || R.no_group, none: !data.group, color: data.group_color, count: fmt(R.candidates, { n: people.length }),
          body: `<h2 class="rs-otitle">${esc(fmt(R.overview, { profile }))}</h2>`, names: people.map(p => p.name) }),
        RP.table(R.columns.map(c => esc(c)), rows, { title: esc(R.table_title), cols: ['c w', 'w', 'fill'], cls: 'rs-rank' + (people.length > 10 ? ' dense' : ''), split: true })],
        { tocTitle: C.ranking, tocSubs: [{ title: fmt(C.overview, { profile }) }] });

      // ---- one page per candidate
      people.forEach((p, r) => {
        const groups = TIERS.map(t => ({ t, facets: FACETS.filter(f => pf[f].importance === t) })).filter(g => g.facets.length);
        const body = groups.map(g => `<tbody>${g.facets.map((f, j) => `<tr>${j === 0 ? `<td class="tier" rowspan="${g.facets.length}"><span>${esc(A.tiers[g.t])}</span></td>` : ''}` +
          `<td class="fc">${esc(lib.facets[f])}</td>${SUPPLY.map(s => `<td class="bx">${box(p.supply[f] === s, s === 'desired' ? OR : BLUE)}</td>`).join('')}</tr>`).join('')}</tbody>`).join('');
        const table = `<div class="rp-table rs-ind" style="--tc:#259DD5"><h4 class="rp-ttitle">${esc(A.table_title)}</h4><table><thead>` +
          `<tr><th class="tier">${esc(A.columns[0])}</th><th class="fc">${esc(A.columns[1])}</th><th colspan="3">${esc(A.columns[2])}</th></tr>` +
          `<tr class="sub"><th></th><th></th>${SUPPLY.map(s => `<th>${esc(A.supply[s])}</th>`).join('')}</tr></thead>${body}</table></div>`;
        const card = `<div class="card rs-cand">${RP.avatar(p.name)}<div class="who"><h4 class="rp-ctitle">${esc(A.candidate)}</h4><p class="nm">${esc(p.name)}</p>` +
          `<p>${hot(A.compatibility, { pct: p.pct }, esc)}</p><p>${hot(A.rank, { rank: r + 1 }, esc)}</p></div></div>`;
        const extra = r === 0 ? { tocTitle: C.analysis, tocSubs: [{ title: p.name, numbered: true }] } : { parent: 'analysis', tocTitle: p.name };
        add(r === 0 ? 'analysis' : 'cand-' + (r + 1), A.title, T.BLUE, [head(A.title), card, table], extra);
      });
      return k.finish({ tocSubNumbers: true });
    }
  });
})(window);

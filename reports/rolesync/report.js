// TraitEI RoleSync report, after the 2025 sample "TraitEI - RoleSync Report [SAMPLE].pdf": cover, contents,
// introduction with sign-off, candidate ranking (the job profile, the number of candidates, the group, and every
// candidate's compatibility as a bar), then one page per candidate in rank order (compatibility, rank, and each
// facet's supply against the job profile, grouped by the facet's importance), back cover.
// Wording: text.json. Score logic: text.json "scoring" (from teique_dev's rolesync view.php; see its flags).
//
// Data: { report: { product: 'rolesync', date }, subject: { name },            the person who ordered the report
//         profile: { name, facets: { <facet>: { desired: 'low'|'average'|'high', importance: 'very'|'moderate'|'unimportant' } } },
//         group: 'the group (folder) name',                                     optional
//         members: [{ name, scores: { <facet>: 0-100 } | supply: { <facet>: 'under'|'desired'|'over' }, compatibility }] }
//   supply: as read off a report; otherwise worked out from scores and the profile's desired levels.
//   compatibility: as LPL's system printed it (optional); otherwise worked out from supply and importance.
(function (root) {
  const T = root.TEIQ, S = T.svg, RP = T.reports;
  const BLUE = '#48ACE8', OR = '#F2832C';
  const FACETS = ['happiness', 'optimism', 'self_esteem', 'emotion_regulation', 'impulse_control', 'stress_management', 'empathy',
    'emotion_perception', 'emotion_expression', 'relationships', 'emotion_management', 'assertiveness', 'social_awareness',
    'adaptability', 'self_motivation'];
  const TIERS = ['very', 'moderate', 'unimportant'], SUPPLY = ['under', 'desired', 'over'];
  const LEVEL = { low: 0, average: 1, high: 2 };

  // text with {placeholders} filled by values shown in blue (the samples' "Compatibility: 76%")
  const hot = (t, vars, esc) => String(t).split(/(\{\w+\}%?)/).map(p => {
    const m = p.match(/^\{(\w+)\}(%?)$/);
    return m && vars[m[1]] != null ? `<b>${esc(vars[m[1]] + m[2])}</b>` : esc(p);
  }).join('');

  // a tick box: a rounded square, ticked blue (undersupply, oversupply) or orange (desired level), as view.php's
  // tick_blue.svg and tick.svg
  function box(on, colour) {
    let out = S.el('rect', { x: 0.6, y: 0.6, width: 14.8, height: 14.8, rx: 4, fill: '#fff', stroke: '#D1D1D1', 'stroke-width': 0.8 });
    if (on) out += S.el('path', { d: 'M3.2,8.2 L6.6,11.6 L13,3.6', fill: 'none', stroke: colour, 'stroke-width': 1.3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    return S.root(16, 16, out, on ? 'ticked' : '');
  }
  // the grey person picture view.php shows when a candidate has no photo
  const avatar = () => S.root(60, 60, S.el('circle', { cx: 30, cy: 30, r: 30, fill: '#CFCFCF' }) +
    S.el('circle', { cx: 30, cy: 23, r: 8.5, fill: 'none', stroke: '#fff', 'stroke-width': 2.6 }) +
    S.el('path', { d: 'M15.5,45.5 C16.5,37 22.5,33 30,33 C37.5,33 43.5,37 44.5,45.5 Z', fill: 'none', stroke: '#fff', 'stroke-width': 2.6, 'stroke-linejoin': 'round' }), '');
  // the group's folder (view.php's folder_view): a grey folder shape
  const folder = () => S.root(68, 50, S.el('path', { d: 'M2,4 Q2,1 5,1 L28,1 Q31,1 31,4 L31,7 L63,7 Q66,7 66,10 L66,46 Q66,49 63,49 L5,49 Q2,49 2,46 Z', fill: '#C4C4C4' }), '');

  RP.register('rolesync', {
    name: 'TraitEI RoleSync',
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
          const v = +((m.scores || {})[f]), want = LEVEL[pf[f].desired];
          if (!isFinite(v)) throw new Error(`${m.name} has no supply or score for "${f}".`);
          if (want == null) throw new Error(`The job profile has no desired level for "${f}" (low, average or high).`);
          const l = level(v);
          supply[f] = l === want ? 'desired' : l > want ? 'over' : 'under';
        });
        let total = 0, earned = 0;
        FACETS.forEach(f => { const w = sc.weights[pf[f].importance]; total += w; earned += w * sc.credit[supply[f]]; });
        const worked = total ? (100 * earned / total) * sc.scale.times - sc.scale.minus : 0;
        const res = isFinite(+m.compatibility) && m.compatibility !== null && m.compatibility !== '' ? +m.compatibility : worked;
        return { name: m.name, supply, res, pct: Math.round(res), i };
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
      const rows = people.map((p, r) => `<tr><td class="rk${r === 0 ? ' first' : ''}">${r + 1}</td><td class="nm">${esc(p.name)}</td>` +
        `<td class="cp"><div class="in"><span>${esc(fmt(R.value, { pct: p.pct }))}</span><div class="track"><i style="width:${Math.max(0, Math.min(100, p.pct))}%"></i></div></div></td></tr>`).join('');
      add('ranking', R.title, T.BLUE, [head(R.title),
        `<div class="card rs-over${people.length > 10 ? ' dense' : ''}"><div class="txt"><h2>${esc(fmt(R.overview, { profile }))}</h2>${P(fmt(R.candidates, { n: people.length }))}</div>` +
          `<div class="folder">${folder()}<p>${esc(data.group || R.no_group)}</p></div></div>`,
        `<div class="card rs-rank${people.length > 10 ? ' dense' : ''}"><h2>${esc(R.table_title)}</h2><table><thead><tr>${R.columns.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`],
        { tocTitle: C.ranking, tocSubs: [{ title: fmt(C.overview, { profile }) }] });

      // ---- one page per candidate
      people.forEach((p, r) => {
        const groups = TIERS.map(t => ({ t, facets: FACETS.filter(f => pf[f].importance === t) })).filter(g => g.facets.length);
        const body = groups.map(g => `<tbody>${g.facets.map((f, j) => `<tr>${j === 0 ? `<td class="tier" rowspan="${g.facets.length}"><span>${esc(A.tiers[g.t])}</span></td>` : ''}` +
          `<td class="fc">${esc(lib.facets[f])}</td>${SUPPLY.map(s => `<td class="bx">${box(p.supply[f] === s, s === 'desired' ? OR : BLUE)}</td>`).join('')}</tr>`).join('')}</tbody>`).join('');
        const table = `<div class="card rs-ind"><h2>${esc(A.table_title)}</h2><table><thead>` +
          `<tr><th class="tier">${esc(A.columns[0])}</th><th class="fc">${esc(A.columns[1])}</th><th colspan="3">${esc(A.columns[2])}</th></tr>` +
          `<tr class="sub"><th></th><th></th>${SUPPLY.map(s => `<th>${esc(A.supply[s])}</th>`).join('')}</tr></thead>${body}</table></div>`;
        const card = `<div class="card rs-cand"><h2>${esc(A.candidate)}</h2><div class="who"><p class="nm">${esc(p.name)}</p>` +
          `<p>${hot(A.compatibility, { pct: p.pct }, esc)}</p><p>${hot(A.rank, { rank: r + 1 }, esc)}</p></div><div class="av">${avatar()}</div></div>`;
        const extra = r === 0 ? { tocTitle: C.analysis, tocSubs: [{ title: p.name, numbered: true }] } : { parent: 'analysis', tocTitle: p.name };
        add(r === 0 ? 'analysis' : 'cand-' + (r + 1), A.title, T.BLUE, [head(A.title), card, table], extra);
      });
      return k.finish({ tocSubNumbers: true });
    }
  });
})(window);

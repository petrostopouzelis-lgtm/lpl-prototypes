// TraitEI Compatibility report, after the 2025 sample "TraitEI - Compatibility report[SAMPLE].pdf": cover,
// contents, introduction with sign-off, three summary pages (the two candidates, then both people's 15 facet
// scores side by side, factor by factor), the summary graph (each person's TEIQue wheel), the four compatibility
// indices (elevation and scatter, shape and the Signature Match Score, each as a score wheel), back cover. Wording: text.json.
//
// Data: { report: { product: 'compatibility', date }, subject: { name },          the person who ordered the report
//         members: [{ name, global, facets: { <facet>: 0-100 } }, { ... }],      the two people, in order
//         indices: { elevation, scatter, shape, signature } }                     percentages, as LPL's system works
//   them out (percentiles against its table of 9,880 pairs of profiles, which is not in the code; see text.json)
(function (root) {
  const T = root.TEIQ, S = T.svg, RP = T.reports, C = T.charts;
  const n = S.n;

  // an index as a score wheel, the same wheel as the TEIQue reports' scores (C.gauge), in the design system's blue
  // (the Signature Match Score in orange, as in the sample); no low/average/high bands, which the indices do not have
  const INDEX_COLOURS = { blue: { fill: '#259DD5', light: '#66BAE2', text: '#259DD5' }, orange: { fill: '#E47C2D', light: '#EBA97C', text: '#E47C2D' } };
  const indexWheel = (v, colour, name) => C.gauge({ self: { [name]: v }, others: { [name]: v } }, name, { single: true, compact: true, bands: false, group: INDEX_COLOURS[colour], name });

  RP.register('compatibility', {
    name: 'TraitEI Compatibility',
    // the cover generator's two-person cover: both people's shapes from their facet percentiles, overlaid on one
    // scale; the name line reads "First & Second"
    cover(data) {
      const pair = (data.members || []).slice(0, 2);
      if (pair.length < 2) return null;
      return { reportTitle: 'Compatibility Report', subtitle: '', theory: 'teique', people: pair.map(m => ({ name: m.name, scores: m.facets || {} })) };
    },
    build(data, lib, k) {
      const { P, esc, fmt, add, head } = k, Ct = lib.contents, Sm = lib.summary, X = lib.indices, sc = lib.scoring;
      const pair = (data.members || []).slice(0, 2);
      if ((data.members || []).length !== 2) throw new Error(`The Compatibility report is about exactly two people; the data file has ${(data.members || []).length} (members).`);
      RP.uniqueNames(pair, 'Person');
      pair.forEach(m => T.FACET_ORDER.forEach(f => RP.num((m.facets || {})[f], `${m.name}'s "${f}" score`)));
      const ix = data.indices || {};
      ['elevation', 'scatter', 'shape', 'signature'].forEach(id => RP.num(ix[id], `The "${id}" index (indices.${id})`));
      const shown = v => Math.max(sc.min, Math.min(sc.max, Math.round(+v)));

      k.cover(lib.cover_html, 'TEIQue® Compatibility Report');
      k.sections.push({ id: 'toc', kind: 'contents', title: Ct.title, color: T.BLUE, headHtml: head(Ct.title) });

      const it = lib.intro;
      add('intro', it.title, T.BLUE, [head(it.title_html, true), `<div class="cp-intro">${it.paragraphs.map(t => P(t)).join('')}</div>`,
        `<div class="signoff cp-signoff">${it.signoff.map(t => P(t)).join('')}</div>`], { tocTitle: Ct.intro });

      // ---- summary: the two people, then their facet scores factor by factor, over three pages as in the sample
      // the current report style (RP.avatar, RP.scoreBar in src/common.js), not the 2025 sample's (Petros, 2026-12-18):
      // each person's initials, the first in blue and the second in orange, as the sample's candidate labels
      const who = ['', 'orange'];
      const people = `<div class="cp-people">${pair.map((m, i) => `<div class="card cp-person${i ? ' two' : ''}">${RP.avatar(m.name, who[i])}<div><p class="lab">${esc(Sm.candidate[i])}</p><p class="nm">${esc(m.name)}</p></div></div>`).join('')}</div>`;
      // a factor in a card: its name in its colour, then each facet with both people's scores as bars in that colour
      const group = gid => {
        const g = T.GROUPS.find(x => x.id === gid), col = { fill: g.fill, light: g.light, text: g.text };
        const facets = g.facets.map(f => `<div class="fc"><p class="fn" style="color:${g.text}">${esc(lib.facets[f])}</p>` +
          pair.map((m, i) => `<div class="r">${RP.avatar(m.name, 'sm ' + who[i])}<span class="nm">${esc(m.name)}</span>${RP.scoreBar(m.facets[f], col, fmt(Sm.value, { pct: Math.round(+m.facets[f]) }))}</div>`).join('') + '</div>').join('');
        return `<div class="card cp-group"><h4 class="rp-ctitle" style="color:${g.text}">${esc(Sm.groups[gid])}</h4>${facets}</div>`;
      };
      Sm.pages.forEach((gids, i) => {
        const blocks = [head(Sm.title)].concat(i === 0 ? [people] : [], [`<h2 class="cp-sub">${Sm.comparison_html}</h2>`], gids.map(group));
        add(i === 0 ? 'summary' : 'summary-' + (i + 1), Sm.title, T.BLUE, blocks, i === 0 ? { tocTitle: Ct.summary } : { noToc: true });
      });

      // ---- summary graph: each person's wheel with the Global score in the middle, the name beside it
      add('graph', Ct.summary, T.BLUE, pair.map(m => {
        const v = { self: Object.assign({ global: Math.round(+m.global) }, ...T.FACET_ORDER.map(f => ({ [f]: Math.round(+m.facets[f]) }))) };
        return `<div class="cp-wheel"><div class="chart">${C.wheel(v, { single: true, label: `${m.name}: TEIQue wheel chart` })}</div><p>${esc(m.name)}</p></div>`;
      }), { noToc: true });

      // ---- the four indices: two to a page; the chart beside its text, sides alternating as in the sample
      const block = (id, colour, rev, titleInside) => {
        const x = X[id], title = x.title_html ? head(x.title_html, true) : head(x.title);
        const chart = `<div class="wheel chart">${indexWheel(shown(ix[id]), colour, x.title)}</div>`;
        return `<div>${titleInside ? '' : title}<div class="cp-index${rev ? ' rev' : ''}"><div class="txt">${titleInside ? title : ''}${P(x.text)}</div>${chart}</div></div>`;
      };
      add('elevation', X.elevation.title, T.BLUE, [block('elevation', 'blue', false, true)], { tocTitle: Ct.elevation, mergeNext: true });
      add('scatter', X.scatter.title, T.BLUE, [block('scatter', 'blue', true, true)], { tocTitle: Ct.scatter });
      add('shape', X.shape.title, T.BLUE, [block('shape', 'blue', true, true)], { tocTitle: Ct.shape, mergeNext: true });
      add('signature', X.signature.title, T.BLUE, [block('signature', 'orange', false, false)], { tocTitle: Ct.signature });
      return k.finish();
    }
  });
})(window);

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
  const rgb = hex => { const h = hex.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)).join(', '); };

  // a facet score as report.php draws it: three tracks (30%, 40%, 30% of the width: low, average, high), each
  // filled in the factor's colour, lighter in the first track and full in the last
  function bar(v, colour) {
    const c = rgb(colour), s = Math.max(0, Math.min(100, +v || 0));
    const fill = [Math.min(100, s * 100 / 30), Math.max(0, Math.min(100, (s - 30) * 100 / 40)), Math.max(0, Math.min(100, (s - 70) * 100 / 30))];
    const grad = [[0.265, 0.5], [0.3975, 0.75], [0.53, 1]];
    return `<div class="cp-bar">${[30, 40, 30].map((w, i) => `<span style="flex:${w}"><i style="width:${n(fill[i])}%;background:linear-gradient(180deg, rgba(${c}, ${grad[i][0]}) 0%, rgba(${c}, ${grad[i][1]}) 100%)"></i></span>`).join('')}</div>`;
  }

  // an index as a score wheel, the same wheel as the TEIQue reports' scores (C.gauge), in the design system's blue
  // (the Signature Match Score in orange, as in the sample); no low/average/high bands, which the indices do not have
  const INDEX_COLOURS = { blue: { fill: '#259DD5', light: '#66BAE2', text: '#259DD5' }, orange: { fill: '#E47C2D', light: '#EBA97C', text: '#E47C2D' } };
  const indexWheel = (v, colour, name) => C.gauge({ self: { [name]: v }, others: { [name]: v } }, name, { single: true, compact: true, bands: false, group: INDEX_COLOURS[colour], name });

  // the grey person picture report.php shows when a person has no photo
  const avatar = () => S.root(60, 60, S.el('circle', { cx: 30, cy: 30, r: 30, fill: '#CFCFCF' }) +
    S.el('circle', { cx: 30, cy: 23, r: 8.5, fill: 'none', stroke: '#fff', 'stroke-width': 2.6 }) +
    S.el('path', { d: 'M15.5,45.5 C16.5,37 22.5,33 30,33 C37.5,33 43.5,37 44.5,45.5 Z', fill: 'none', stroke: '#fff', 'stroke-width': 2.6, 'stroke-linejoin': 'round' }), '');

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
      if (pair.length < 2) throw new Error('The Compatibility data file needs two people (members).');
      pair.forEach(m => T.FACET_ORDER.forEach(f => { if (!isFinite(+(m.facets || {})[f])) throw new Error(`${m.name} has no score for "${f}".`); }));
      const ix = data.indices || {};
      ['elevation', 'scatter', 'shape', 'signature'].forEach(id => { if (!isFinite(+ix[id])) throw new Error(`The data file has no "${id}" index.`); });
      const shown = v => Math.max(sc.min, Math.min(sc.max, Math.round(+v)));

      k.cover(lib.cover_html, 'TEIQue® Compatibility Report');
      k.sections.push({ id: 'toc', kind: 'contents', title: Ct.title, color: T.BLUE, headHtml: head(Ct.title) });

      const it = lib.intro;
      add('intro', it.title, T.BLUE, [head(it.title_html, true), `<div class="cp-intro">${it.paragraphs.map(t => P(t)).join('')}</div>`,
        `<div class="signoff cp-signoff">${it.signoff.map(t => P(t)).join('')}</div>`], { tocTitle: Ct.intro });

      // ---- summary: the two people, then their facet scores factor by factor, over three pages as in the sample
      const people = `<div class="cp-people">${pair.map((m, i) => `<div class="card cp-person${i ? ' two' : ''}"><div><p class="lab">${esc(Sm.candidate[i])}</p><p class="nm">${esc(m.name)}</p></div><div class="av">${avatar()}</div></div>`).join('')}</div><hr class="cp-rule">`;
      const group = gid => {
        const g = T.GROUPS.find(x => x.id === gid);
        const rows = g.facets.map(f => `<tr class="fc"><td style="color:${g.text}">${esc(lib.facets[f])}</td><td></td></tr>` +
          pair.map(m => `<tr><td class="nm">${esc(m.name)}</td><td><div class="in"><span style="color:${g.text}">${esc(fmt(Sm.value, { pct: Math.round(+m.facets[f]) }))}</span>${bar(m.facets[f], g.fill)}</div></td></tr>`).join('')).join('');
        return `<table class="cp-group"><thead><tr><th style="color:${g.text}">${esc(Sm.groups[gid])}</th><th></th></tr></thead><tbody>${rows}</tbody></table>`;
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

// TEIQue® Coaching Aid report. No sample report exists: pages, order, wording and logic follow teique_dev's
// common/modules/aid_report (views/default/index.php and its partials, controllers/DefaultController.php,
// models/AidReports.php::getReportErrors()), on the engine's look. Cover, introduction with sign-off, response
// style indices, prototypicality (the profile's commonality and its three most distinctive facets), complex facet
// formations (the rare two- and three-facet combinations the profile shows), the completed responses, back cover.
// Wording: text.json. Logic and decisions: text.json "scoring", "indices.rule", "formations.levels" and "flags".
//
// Data: { report: { product: 'coaching-aid', date }, subject: { name },
//         facets:  { happiness: 5.9, ... }      the 15 facet scores (1-7, the questionnaire's scale)
//         factors: { global, wellbeing, self_control, emotionality, sociability }   percentiles (for the Veracity Index)
//         responses: [ 153 answers, 1-7, null where missing ]   (for the other three indices)
//         percentiles: { happiness: 47, ... }   optional: the facet percentiles from LPL's norms table; by default
//                                               they are counted in the reference sample (see flags)
//         indices: [1, 4]                       optional: the response style indices already worked out
//         items: [ { question, response } x 153 ]   optional: the responses table's text (LPL's database) }
(function (root) {
  const T = root.TEIQ, RP = T.reports;
  const CODES = { happiness: 'hap', optimism: 'opt', self_esteem: 'est', emotion_regulation: 'con', impulse_control: 'imp',
    stress_management: 'str', empathy: 'emp', emotion_perception: 'per', emotion_expression: 'exp', relationships: 'rel',
    emotion_management: 'man', assertiveness: 'ass', social_awareness: 'soc', adaptability: 'ada', self_motivation: 'mot' };
  const IDS = Object.fromEntries(Object.entries(CODES).map(([id, c]) => [c, id]));
  const round2 = v => Math.sign(v) * Math.round(Math.abs(v) * 100 + 1e-9) / 100;   // PHP's round($v, 2)

  // ---- the calculation, as teique_dev's DefaultController and AidReports do it ----

  // the facet scores in the model's column order; teique_dev refuses a profile with a score missing or outside 1-7
  function vector(data, sc) {
    const f = data.facets || {};
    return sc.facet_cols.map(c => {
      const v = f[IDS[c]];
      if (v == null || v === '' || !isFinite(+v)) throw new Error(`The Coaching Aid data has no score for ${IDS[c]}.`);
      if (+v < 1 || +v > 7) throw new Error(`The Coaching Aid data's ${IDS[c]} score is outside 1-7: ${v}`);
      return +v;
    });
  }
  const mul = (A, v) => A.map(row => { let s = 0; for (let j = 0; j < v.length; j++) s += row[j] * v[j]; return s; });
  const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };

  // score_candidate(): the profile's distance from the reference sample's mean (Mahalanobis D²), its commonality
  // (100 minus its bin among the sample's 100 D² quantile bins), the category, and the three facets that add most
  // to the distance
  function commonality(x, sc) {
    const diff = x.map((v, i) => v - sc.mean[i]);
    const d2 = dot(diff, mul(sc.inv_cov, diff));
    const e = sc.qcut_edges, bins = Math.max(1, e.length - 1);
    let idx = bins - 1;
    for (let b = 0; b < bins; b++) {
      if (b === 0 ? d2 <= e[1] : d2 <= e[b + 1] && d2 > e[b]) { idx = b; break; }
    }
    const pct = Math.max(1, Math.min(100, 100 - idx));
    const category = pct < 15 ? 'low' : pct < 85 ? 'average' : 'high';
    const contrib = sc.facet_cols.map((c, i) => { const m = diff.slice(); m[i] = 0; return [c, d2 - dot(m, mul(sc.inv_cov, m))]; });
    const pos = contrib.filter(c => c[1] > 0).sort((a, b) => b[1] - a[1]);
    const neg = contrib.filter(c => !(c[1] > 0)).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
    const top = pos.slice(0, 3).concat(neg).slice(0, 3).map(c => c[0]);
    return { d2, pct, category, top };
  }

  // the facet percentiles: teique_dev's (2 x below + equal + 1) / (2 x N) x 100 against its norms table
  function percentiles(data, sc) {
    const given = data.percentiles, out = {};
    sc.facet_cols.forEach(c => {
      if (given && given[IDS[c]] != null) { out[c] = +given[IDS[c]]; return; }
      const v = round2(+data.facets[IDS[c]]);
      let lt = 0, eq = 0;
      sc.norms[c].forEach(([val, n]) => { if (val < v) lt += n; else if (val === v) eq += n; });
      out[c] = (2 * lt + eq + 1) / (2 * sc.n) * 100;
    });
    return out;
  }

  // the rare formations: every combination whose facet levels all hold (Low 30 or below, Average above 30 up to 70,
  // High above 70), the most extreme first (the mean distance of its percentiles from 50); the first two
  // two-facet ones and the first three three-facet ones
  const holds = (cond, p) => cond === 'Low' ? p <= 30 : cond === 'High' ? p > 70 : cond === 'Average' ? p > 30 && p <= 70 : false;
  function formations(rows, pct, max) {
    return rows.filter(r => r[1].every(([f, c]) => holds(c, pct[f])))
      .map((r, i) => ({ r, i, mean: r[1].reduce((s, [f]) => s + Math.abs(pct[f] - 50), 0) / r[1].length }))
      .sort((a, b) => b.mean - a.mean || a.i - b.i).slice(0, max).map(o => o.r);
  }

  // getReportErrors(): the four response style indices
  function indices(data) {
    if (Array.isArray(data.indices)) return data.indices.map(Number).filter(i => i >= 1 && i <= 4);
    const out = [], f = data.factors || {}, r = data.responses;
    let q = null;
    if (Array.isArray(r) && r.some(v => v != null)) {
      // one missing answer is counted as 4; with more missing, the three answer-based indices are not worked out
      const missing = [];
      q = Array.from({ length: 153 }, (_, i) => { const v = r[i]; if (v == null || v === '') { missing.push(i + 1); return 4; } return +v; });
      if (missing.length > 1) q = null;
    }
    if (q) {
      const a = n => q[n - 1];
      const er = [[79, 110], [62, 11], [128, 75], [9, 45], [12, 139]].reduce((s, [x, y]) => s + Math.pow(a(x) - a(y), 2), 0);
      if (er > 50) out.push(1);
      if (q.filter(v => v >= 3 && v <= 5).length / 153 > 0.8) out.push(2);
      if (f.global >= 90 && a(153) >= 6) out.push(3);
    }
    if (f.global >= 95 || (f.wellbeing >= 85 && f.sociability >= 85 && f.emotionality >= 85 && f.self_control >= 85)) out.push(4);
    return out;
  }

  RP.coachingAid = { vector, commonality, percentiles, formations, indices, CODES };

  // ---- the pages ----

  // a facet as a coloured pill: its factor's colour (teique_dev's .btn classes use the same colours)
  const pill = (code, label, k) => {
    const g = T.groupOf(IDS[code]);
    return `<span class="ca-pill" style="background:linear-gradient(0deg, ${g.fill}, ${g.light})">${k.esc(label)}</span>`;
  };

  RP.register('coaching-aid', {
    name: 'Coaching Aid',
    // the cover generator's TEIQue cover, drawn from the facet percentiles
    cover(data, lib) {
      const sc = lib.scoring, pct = percentiles(data, sc), scores = {};
      sc.facet_cols.forEach(c => { scores[IDS[c]] = Math.round(pct[c]); });
      return { reportTitle: 'Coaching Aid', subtitle: '', theory: 'teique', scores };
    },
    build(data, lib, k) {
      const { P, esc, fmt, add, head } = k, sc = lib.scoring, name = data.subject.name, N = lib.facet_names;
      const x = vector(data, sc), com = commonality(x, sc), pct = percentiles(data, sc);
      k.cover(lib.cover_html, 'TEIQue Coaching Aid Report');

      const I = lib.intro;
      add('intro', I.title, T.BLUE, [head(I.title), `<div>${I.paragraphs.map(t => P(t)).join('')}</div>`,
        `<div class="signoff">${I.signoff.map(t => P(t)).join('')}</div>`]);

      // response style indices: each one found, as a heading and a card; "None" when there are none
      const X = lib.indices, found = indices(data);
      add('indices', X.title, T.BLUE, [head(X.title), `<div>${X.paragraphs.map(t => P(t)).join('')}</div>`]
        .concat(found.length ? found.map(i => {
          const it = X.items[i];
          return { html: `<div class="ca-index"><h3>${esc(it.title)}</h3><div class="card">${it.paragraphs.map(t => P(fmt(t, { name }))).join('')}</div></div>`, split: '.card' };
        }) : [P(X.none)]));

      // prototypicality
      const R = lib.prototypicality, c = R.categories[com.category];
      add('prototypicality', R.title, T.BLUE, [head(R.title), `<div>${R.intro.map(t => P(t)).join('')}</div>`,
        `<h2 class="ca-h">${esc(c.title)}</h2>`, P(fmt(c.lead, { name })),
        `<div class="card ca-box">${P(c.implications)}<ul class="ca-list">${c.points.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>`,
        `<div class="card ca-box"><div class="ca-pills">${com.top.map(f => pill(f, N[f], k)).join('')}</div>${P(c.facets_text)}</div>`,
        `<h2 class="ca-h">${esc(c.tip_title)}</h2>`, `<div class="card ca-box">${P(c.tip)}</div>`]);

      // complex facet formations: the introduction (or "None"), then a card for each formation found
      const F = lib.formations;
      const list = formations(F.two, pct, F.max.two).concat(formations(F.three, pct, F.max.three));
      add('formations', F.title, T.BLUE, [head(F.title), list.length ? `<div>${F.paragraphs.map(t => P(t)).join('')}</div>` : P(F.none)]);
      if (list.length) add('formation-cards', F.page_title, T.BLUE, [head(F.page_title)].concat(list.map(r => ({
        html: `<div class="card ca-box ca-formation">${r[1].map(([f, cond]) => pill(f, `${cond} ${N[f]}`, k)).join('')}
          <ul class="ca-list dark">${r[2].map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>`, split: '.card' }))), { noToc: true });

      // the completed responses: the questions and answer labels are LPL's (its database), sent in data.items
      const Q = lib.responses, items = data.items;
      const table = rows => `<table><thead><tr>${Q.heads.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(([n, it]) =>
        `<tr><td>${n}</td><td>${esc(it.question)}</td><td>${esc(it.response)}</td></tr>`).join('')}</tbody></table>`;
      add('responses', Q.title, T.BLUE, [head(Q.title), Array.isArray(items) && items.length
        ? (() => { const rows = items.map((it, i) => [i + 1, it || {}]); return `<div class="ca-responses">${table(rows.slice(0, Q.split_after))}${table(rows.slice(Q.split_after))}</div>`; })()
        : k.needed('the 153 TEIQue questions and their answer labels are in LPL\'s database; the platform sends them with the data (items)', 0)]);

      return k.finish();
    }
  });
})(window);

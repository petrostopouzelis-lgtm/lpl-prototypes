// The report cover, drawn from the person's scores by the cover generator (report-covers/, LPLCovers).
// The generator draws the whole A4 cover: logo, title line, the contour illustration made from the facet
// scores, name and date, legal line. This file only turns a report's data into the generator's data and
// returns the cover as a picture the report pages can use.
//
//   T.coverArt.available()                         the generator's scripts are loaded
//   await T.coverArt.render(data, { reportTitle, subtitle, scores, layout, scale })   -> image URL (JPEG data URL)
//     data      the report data file (subject.name, report.date)
//     scores    { id: percentile } in the report's scale ids (data.self by default); facets are used, and the
//               factors where there are no facets (the short form),
//               the generator works out factors and Global from them
//     layout    'pill' (default) or 'plain', the generator's cover layouts
//     scale     pixels per point; 300/72 (300 dpi, 2480 x 3508) by default
//     theory    the generator's structure: teique (default), tsique, scanin
//     person    the generator's own person data, for a structure not on the TEIQue scales
//               (Scan-In: { belief: { domain: percentile }, importance: { ... }, global })
//     people    for a two-person cover (the Compatibility report): [{ name, scores }, { name, scores }] in the
//               report's scale ids; the generator overlays the two people's shapes on one shared scale, and the
//               name line reads "First & Second"
//     type      'group' with people (two or more): a team cover, every member's ring around the team's shape
//               (Group Sort, Team Selection, Team)
//     name      the name on the cover (the group's name); data.subject.name by default
//     ideal     RoleSync: { id: 0-100 } the job profile's desired level on each facet; the generator draws that
//               ideal shape as a white outline over the results shape and whitens the results outside it
// The covers' look (contours with facet spokes and spheres, the saved finish) is the generator's own default.
(function (root) {
  const T = root.TEIQ, CA = (T.coverArt = T.coverArt || {});
  // where the generator is, relative to the page: next to the report's folder in the repo, or (published hub)
  // inside it. The LPL logo is the design system's, found the same way.
  CA.bases = ['../report-covers/', 'report-covers/'];
  // The LPL logo comes as a data URL in src/cover-logo.js (written by tools/build-hub-embed.js from the design
  // system's lpl-logo-blue-horizontal.webp): an image file opened from disk would taint the canvas, and the
  // finished cover could not be exported.
  const HERE = document.currentScript ? document.currentScript.src.replace(/cover-art\.js.*$/, '') : '';
  CA.available = () => !!(root.LPLCovers && root.LPLCovers.renderCover && root.LPLCovers.THEORIES);

  // load the generator's scripts (theories, shapes, layout) once
  let loading = null;
  CA.load = () => loading || (loading = (async () => {
    if (CA.available()) return true;
    const v = root.HUB_V || '';
    const script = src => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src + v; s.onload = res; s.onerror = () => { s.remove(); rej(new Error('Could not load ' + src)); }; document.head.appendChild(s); });
    for (const base of CA.bases) {
      try { await script(base + 'src/theories.js'); } catch (e) { continue; }
      for (const f of ['src/cover.js', 'src/radial.js', 'src/layout.js']) await script(base + f);
      if (!root.TEIQ_COVER_LOGO) await script(HERE + 'cover-logo.js').catch(() => null);
      root.LPLCovers.LOGO_SRC = root.LPLCovers.LOGO_SRC || root.TEIQ_COVER_LOGO;
      return true;
    }
    throw new Error('The cover generator (report-covers/) was not found');
  })().catch(e => { loading = null; throw e; }));

  // the generator names facets in sentence case ("Self-esteem"); ours are ids ("self_esteem")
  const facetsOf = (scores, theory) => {
    const L = root.LPLCovers.THEORIES[theory] || root.LPLCovers.THEORIES.teique, out = {};
    const all = L.factors.flatMap(f => f.facets).concat(L.independent ? L.independent.facets : []);
    T.FACET_ORDER.forEach(id => {
      const name = all.find(n => n.toLowerCase() === T.nameOf(id).toLowerCase());
      if (name && scores[id] != null) out[name] = scores[id];
    });
    return out;
  };
  // the factor scores, used by the generator for a factor without facet scores (the short form has none)
  const factorsOf = scores => { const out = {}; T.GROUPS.filter(g => g.scored).forEach(g => { if (scores[g.id] != null) out[g.id] = scores[g.id]; }); return out; };
  const dmy = iso => { const d = String(iso || '').split('-'); return d.length === 3 ? `${d[2]}/${d[1]}/${d[0]}` : String(iso || ''); };

  const cache = new Map();
  CA.render = async (data, opt) => {
    opt = opt || {};
    await CA.load();
    const L = root.LPLCovers;
    await L.ready();
    const scores = opt.scores || data.self || {};
    const theory = opt.theory || 'teique';   // tsique: the cover generator's TSIQue structure
    const one = (name, sc) => ({ name, facets: facetsOf(sc, theory), factors: factorsOf(sc) });
    // opt.type 'group' (the team reports): every member's shape around the team's (opt.people, two or more; the cover
    // names opt.name, the group). Two people without a type: a compatibility pair. opt.ideal (RoleSync): the job
    // profile's desired level on each facet, 0-100 by facet id, drawn as a white outline over the results shape.
    const many = Array.isArray(opt.people) && opt.people.length >= 2;
    const group = many && opt.type === 'group', pair = many && !group && opt.people.length === 2;
    const who = opt.name || data.subject.name;
    const d = group
      ? { theory, type: 'group', name: who, date: dmy(data.report.date),
        reportTitle: opt.reportTitle, subtitle: opt.subtitle, people: opt.people.map(p => one(p.name, p.scores || {})) }
      : pair
      ? { theory, type: 'pair', name: opt.people.map(p => p.name).join(' & '), date: dmy(data.report.date),
        reportTitle: opt.reportTitle, subtitle: opt.subtitle, people: opt.people.map(p => one(p.name, p.scores || {})) }
      : { theory, type: 'individual', name: who, date: dmy(data.report.date),
        reportTitle: opt.reportTitle, subtitle: opt.subtitle, people: [opt.person ? Object.assign({ name: who }, opt.person) : one(who, scores)] };
    if (opt.ideal) d.ideal = facetsOf(opt.ideal, theory);
    const o = { shape: 'contours', guide: true, layout: opt.layout || 'pill', scale: opt.scale || 300 / 72 };
    const key = JSON.stringify([d, o]);
    if (cache.has(key)) return cache.get(key);
    const canvas = document.createElement('canvas');
    L.renderCover(canvas, d, o);
    const url = canvas.toDataURL('image/jpeg', 0.92);
    cache.set(key, url);
    return url;
  };
})(typeof window !== 'undefined' ? window : globalThis);

// The other report products (3Rs, Scan-In, TEIQue-DISC, RoleSync, Team, Team Selection, Group Sort,
// Compatibility...) on the same engine as the TEIQue reports: each product's module builds a list of sections
// and the 360's paginator (teique-360/src/report/paginate.js) lays them out on A4 with the same header, footer,
// page numbers, cards and type (teique-360/src/report/report.css, teique-ff/src/ff.css, src/reports.css).
//
// A product module (reports/<id>/report.js) registers itself:
//   T.reports.register('<id>', { name: '3Rs', build(data, lib, k) { ...; return k.finish(); } })
// and gets a kit (k) of helpers shared by every product: escaping, {placeholders}, paragraphs, page titles,
// cards, the "Text needed" marker, the cover, the back cover and the running header and footer.
// Its wording is in reports/<id>/text.json (window.TEIQ_REPORT_TEXT['<id>']), copied word for word from the
// product's 2025 sample report; its sample data in reports/<id>/data/.
//
//   T.reports.build(data, opt) -> { sections, meta, product }   (opt: fill, watermark, coverImage, assets)
(function (root) {
  const T = root.TEIQ, S = T.svg, RP = (T.reports = T.reports || {});
  RP.products = RP.products || {};
  RP.register = (id, def) => { RP.products[id] = Object.assign({ id }, def); };
  const esc = S.esc;
  const fmt = (t, vars) => String(t).replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m));
  const FILLER = 'This paragraph stands in for text that has not been written yet, so that the page shows a realistic amount of copy and the layout can be judged. It will be replaced by the approved wording.';
  // the product names set in two colours, as on the samples' titles and headers ("3RS": orange 3, blue RS;
  // "TEIQue": orange "ue")
  RP.brand = t => esc(t).replace(/T([ES])IQue/g, 'T$1IQ<i>ue</i>');

  RP.kit = (data, lib, opt = {}) => {
    const ASSETS = opt.assets || '../teique-360/assets/', fill = opt.fill || 'typical', st = data.settings || {};
    const year = String((data.report || {}).date || '').slice(0, 4) || new Date().getFullYear();
    const sections = [];
    const k = {
      data, lib, opt, esc, fmt, sections, year,
      P: (t, cls) => `<p${cls ? ` class="${cls}"` : ''}>${esc(t)}</p>`,
      paras: t => [].concat(t).flatMap(x => String(x).split(/\n\n+/)).map(x => k.P(x)).join(''),
      // a page title; html: the title is already marked up (coloured letters)
      head: (title, html) => `<h1 class="title">${html ? title : RP.brand(title)}</h1>`,
      // a white card; heading: the blue heading above it (the samples' card titles)
      card: (body, heading) => ({ html: `<div class="rp-card">${heading ? `<h4 class="sub">${esc(heading)}</h4>` : ''}<div class="card">${body}</div></div>`, split: '.card' }),
      add: (id, title, color, blocks, extra) => sections.push(Object.assign({ id, title, color: color || T.BLUE, blocks: blocks.filter(Boolean), kind: 'flow' }, extra)),
      needed: (what, n = 1) => {
        let out = `<div class="needed">Text needed: ${esc(what)}</div>`;
        const count = fill === 'none' ? 0 : fill === 'long' ? n * 4 : n;
        for (let i = 0; i < count; i++) out += `<p class="filler">${esc(FILLER)}</p>`;
        return out;
      },
      // the cover: drawn from the person's scores by the cover generator (report-covers/) when it has this
      // product's structure; until then (Petros, 2026-12-13: covers for these products come after the reports)
      // a plain page with the report title and the name, and a marker
      // A product that keeps its own cover picture (lib.cover_image, from <id>/cover.jpg: 3Rs) shows it with
      // overlay: the title, name and copyright the module sets in their places on it.
      cover: (titleHtml, alt, overlay) => sections.push({ id: 'cover', kind: 'cover', title: 'Cover', html: opt.coverImage
        ? `<img class="bg" src="${opt.coverImage}" alt="${esc(alt + ': ' + data.subject.name)}">`
        : lib.cover_image ? `<img class="bg own" src="${lib.cover_image}" alt="">${overlay || ''}`
        : `<div class="rp-cover"><div class="needed">Cover needed: the cover generator has no cover for this report yet</div>
            <div class="t">${titleHtml}</div><div class="n">${esc(data.subject.name)}</div></div>` }),
      // the end of every report: the back cover, then the running header and footer
      finish: (extra = {}) => {
        sections.push({ id: 'back', kind: 'back', title: 'Back cover', html: `<img class="bg" src="${ASSETS}back-cover.jpg" alt="">` });
        return { sections, meta: Object.assign({
          product: lib.header_html, name: data.subject.name, date: (data.report || {}).date,
          copyright: fmt(lib.footer.copyright, { year }), logo: ASSETS + 'logo-monogram.png', tocSubNumbers: false,
          watermark: !!st.watermark || !!opt.watermark, watermarkText: 'London Psychometric Laboratory Sample' }, extra) };
      }
    };
    return k;
  };

  RP.build = (data, opt = {}) => {
    const id = data && data.report && data.report.product, def = RP.products[id];
    if (!def) throw new Error(`No report module for product "${id}". Known: ${Object.keys(RP.products).join(', ')}`);
    const lib = (root.TEIQ_REPORT_TEXT || {})[id];
    if (!lib) throw new Error(`The wording for "${id}" is not loaded (reports/${id}/text.js).`);
    if (T.useModel) T.useModel('teique');
    const built = def.build(data, lib, RP.kit(data, lib, opt));
    built.product = id;
    return built;
  };
})(window);

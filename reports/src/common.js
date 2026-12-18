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

  // A group as the platforms show it (coach account, Groups: a card in the group's colour, a gradient head with a
  // white dot, the group's name and the member count, the members' initials below). Group reports are made from
  // platform groups, so their overview shows the group the same way.
  //   o: { name, count, names: [person names], body: html above the initials, color: '#hex' (the group's colour in
  //   the platform; the brand blue when not given), none: true for "without group" (the platform's grey) }
  const mixHex = (a, b, t) => '#' + [0, 2, 4].map(i => Math.round(parseInt(a.slice(1 + i, 3 + i), 16) * (1 - t) + parseInt(b.slice(1 + i, 3 + i), 16) * t).toString(16).padStart(2, '0')).join('');
  const initials = nm => {
    const w = String(nm || '').split(/\s+/).filter(x => x && !/^(dr|mr|mrs|ms|miss|prof)\.?$/i.test(x));
    return ((w[0] || '?')[0] + (w.length > 1 ? w[w.length - 1][0] : '')).toUpperCase();
  };
  RP.groupCard = (o, max = 10) => {
    const c = /^#[0-9a-f]{6}$/i.test(o.color || '') ? o.color : o.none ? '#A1A9BC' : '#259DD5';
    const light = o.color ? mixHex(c, '#FFFFFF', 0.4) : o.none ? '#CDD2DC' : '#66BAE2';
    const names = o.names || [], shown = names.length > max ? names.slice(0, max - 1) : names;
    const av = shown.map(nm => `<span class="av">${esc(initials(nm))}</span>`).join('') + (names.length > shown.length ? `<span class="av more">+${names.length - shown.length}</span>` : '');
    return `<div class="grp-card" style="--gc:${c};--gl:${light}"><div class="grp-head"><span class="dot"></span><span class="nm">${esc(o.name)}</span><span class="ct">${esc(o.count)}</span></div>` +
      `<div class="grp-body">${o.body || ''}${names.length ? `<div class="grp-avs">${av}</div>` : ''}</div></div>`;
  };

  // ---- the current report style (design system), shared by the products ported from the 2025 samples, so their
  // tables, bars and score wheels look like the TEIQue reports rather than the old samples (Petros, 2026-12-18)
  // colours: the design system's gradients (light to full) and text colours
  RP.COLOURS = {
    blue: { fill: '#259DD5', light: '#66BAE2', text: '#259DD5' },
    orange: { fill: '#F3792A', light: '#EBA97C', text: '#E47C2D' },
    red: { fill: '#EC1C24', light: '#F26065', text: '#EC1C24' }
  };
  const colourOf = c => (typeof c === 'string' ? RP.COLOURS[c] : c) || RP.COLOURS.blue;
  // a score wheel: the TEIQue reports' wheel (C.gauge), one score, in a colour, with its name under it (o.caption);
  // o.bands: keep the low / average / high marks (off by default: most of these indices have no bands);
  // o.labels: the Low / Average / High words around it
  RP.wheel = (v, colour, o = {}) => `<div class="rp-wheel${o.cls ? ' ' + o.cls : ''}"><div class="chart">${T.charts.gauge({ self: { x: Math.round(+v) }, others: { x: Math.round(+v) } }, 'x',
    { single: true, compact: !o.labels, bands: !!o.bands, group: colourOf(colour), name: o.name || o.caption || '' })}</div>${o.caption ? `<p class="cap">${esc(o.caption)}</p>` : ''}</div>`;
  // a score as a bar: the value, then a rounded track filled with the colour's gradient
  RP.scoreBar = (v, colour, label) => {
    const c = colourOf(colour), w = Math.max(0, Math.min(100, +v || 0));
    return `<div class="rp-score" style="--bf:${c.fill};--bl:${c.light};--bt:${c.text}"><b>${esc(label != null ? label : Math.round(w) + '%')}</b><div class="rp-bar"><i style="width:${S.n(w)}%"></i></div></div>`;
  };
  // a table as the design system draws it: a white card, the column names in Manrope in the colour, a soft shadow
  // under them, rows split by hairlines. heads and cells are HTML; o.title: a title inside the card; o.cols: a class
  // per column (num: a number, right; c: centred; w: as narrow as its content); o.colour: the heads' colour
  RP.table = (heads, rows, o = {}) => {
    const cl = i => (o.cols && o.cols[i] ? ` class="${o.cols[i]}"` : '');
    return `<div class="rp-table${o.cls ? ' ' + o.cls : ''}" style="--tc:${colourOf(o.colour).text}">${o.title ? `<h4 class="rp-ttitle">${o.title}</h4>` : ''}` +
      `<table><thead><tr>${heads.map((h, i) => `<th${cl(i)}>${h}</th>`).join('')}</tr></thead>` +
      `<tbody>${rows.map(r => `<tr>${r.map((c, i) => `<td${cl(i)}>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  };
  // a person's initials in a blue gradient circle (the platforms' avatars), for people without a photo
  RP.avatar = (nm, cls) => `<span class="rp-av${cls ? ' ' + cls : ''}">${esc(initials(nm))}</span>`;

  // The team reports' cover (Group Sort, Team Selection, Team): the cover generator's group cover, every member's
  // ring around the team's shape, from the members' facet scores (members: [{ name, facets: { id: 0-100 } }]).
  // The name on the cover is the platform group's (report.group), else the person who ordered the report. No
  // cover (the "Cover needed" page) when fewer than two members have facet scores.
  RP.groupCover = (data, title) => {
    const ms = (data.members || []).filter(m => m.facets && Object.keys(m.facets).length);
    if (ms.length < 2) return null;
    return { reportTitle: title, subtitle: '', theory: 'teique', type: 'group', name: (data.report || {}).group || data.subject.name,
      people: ms.map(m => ({ name: m.name, scores: m.facets })) };
  };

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

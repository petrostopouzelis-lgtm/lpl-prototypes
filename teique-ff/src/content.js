// TEIQue Full Form report: builds the pages' content from one data file and the text library.
// Output is the same list of sections the 360 report makes, so the 360's paginator
// (teique-360/src/report/paginate.js) lays it out on A4 and its charts draw the scores.
//
// The pages follow the 2025 Personal/Counselling sample and the Figma frames for the TEIQue report
// (file OABrZx0GBrroCvGFQfj89Z, page "TEIQue + TSIQue"): cover, contents, introduction, structure,
// uses, wheel chart, summary graph, Global score, then each factor and its facets, back cover.
// All wording comes from text/library.json; a missing band shows a "Text needed" marker.
(function (root) {
  const T = root.TEIQ, S = T.svg, C = T.charts, F = (T.ff = T.ff || {});
  const esc = S.esc;
  const fmt = (t, vars) => String(t).replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m));
  const P = (t, cls) => `<p${cls ? ` class="${cls}"` : ''}>${esc(t)}</p>`;
  const paras = t => String(t).split(/\n\n+/).map(x => P(x)).join('');
  // an interpretation card: its paragraphs, with the library's card headings ("Possible Positive") as headings.
  // A heading and the paragraph after it stay together, so a card split across pages never ends on a heading.
  const cardParas = (t, heads) => {
    const parts = String(t).split(/\n\n+/), out = [];
    for (let i = 0; i < parts.length; i++) {
      if (heads.includes(parts[i]) && i + 1 < parts.length) { out.push(`<div class="ch-group"><h5 class="ch">${esc(parts[i])}</h5>${P(parts[i + 1])}</div>`); i++; }
      else out.push(P(parts[i]));
    }
    return out.join('');
  };
  // "TEIQue" is set with an orange "ue" wherever it appears in a title (Figma)
  const brand = t => esc(t).replace(/T([ES])IQue/g, 'T$1IQ<i>ue</i>');   // TEIQue and TSIQue
  const FILLER = 'This paragraph stands in for text that has not been written yet, so that the page shows a realistic amount of copy and the layout can be judged. It will be replaced by the approved wording for this score.';

  // The structure diagram: the 15-4-1 tree (sample page 4, Figma 238:1481).
  const tree = top => `<div class="tree"><div class="chip top" style="--on:${T.colourCard({ fill: '#42A2DA', light: '#6FB9E4' }).color}">${esc(top)}</div><div class="cols">${T.GROUPS.map(g =>
    `<div class="col" style="--f:${g.fill};--l:${g.light};--on:${T.colourCard(g).color}"><div class="chip">${esc(g.name)}</div>${g.facets.map(f => `<div class="chip f">${esc(T.nameOf(f))}</div>`).join('')}</div>`).join('')}</div></div>`;

  // The uses of the report: overlapping circles in rows of 4, 5 and 6, blue and orange in turn
  // (sample page 5, Figma 238:1515).
  function bubbles(items) {
    const rows = [4, 5, 6], r = 43, dx = 80, dy = 70, W = 6 * dx + 2 * r - dx + 4, top = r + 2;
    const blue = ['#7CC3EC', '#3C9BD6'], orange = ['#F8B27E', '#EF8A45'];
    let out = '', k = 0, defs = '';
    const gid = S.id('bub');
    defs += `<radialGradient id="${gid}-b" cx="40%" cy="30%" r="80%"><stop offset="0" stop-color="${blue[0]}"/><stop offset="1" stop-color="${blue[1]}"/></radialGradient>`;
    defs += `<radialGradient id="${gid}-o" cx="40%" cy="30%" r="80%"><stop offset="0" stop-color="${orange[0]}"/><stop offset="1" stop-color="${orange[1]}"/></radialGradient>`;
    defs += `<filter id="${gid}-sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="2" stdDeviation="3" flood-opacity=".18"/></filter>`;
    // wrap a label into lines of at most ~13 characters, whole words only
    const wrap = t => t.split(' ').reduce((ls, w) => { const last = ls[ls.length - 1]; if (last && (last + ' ' + w).length <= 13) ls[ls.length - 1] = last + ' ' + w; else ls.push(w); return ls; }, []);
    rows.forEach((n, ri) => {
      const x0 = W / 2 - (n - 1) * dx / 2, cy = top + ri * dy;
      for (let i = 0; i < n && k < items.length; i++, k++) {
        const cx = x0 + i * dx, isBlue = (i + ri) % 2 === 0;
        out += S.el('circle', { cx, cy, r, fill: `url(#${gid}-${isBlue ? 'b' : 'o'})`, 'fill-opacity': 0.94, filter: `url(#${gid}-sh)` });
        const ls = wrap(items[k]), lh = 10.5, y0 = cy - (ls.length - 1) * lh / 2 + 3.4;
        out += ls.map((l, j) => S.text(cx, y0 + j * lh, l, { 'text-anchor': 'middle', 'font-size': 9, 'font-weight': 600, fill: '#fff' })).join('');
      }
    });
    return S.root(W, top + (rows.length - 1) * dy + r + 6, `<defs>${defs}</defs>${out}`, items.join(', '));
  }

  // The version (Personal, Corporate, Leadership...) picks the wording: opt.version, else the data file's
  // report.version, else the base version of the data file's form (Personal; SF Personal for a Short Form file).
  // Each version's pages, definitions and interpretations are in lib.versions[version]; the page design is the same.
  // The scores a version needs: global and the factors for the Short Form, and the facets too for every other version.
  F.needs = V => { const M = T.MODELS[V.model || 'teique'], ids = ['global'].concat(M.GROUPS.filter(g => g.scored).map(g => g.id));
    return V.template === 'short' ? ids : ids.concat(M.GROUPS.flatMap(g => g.facets)); };
  // the questionnaire (report.form) a version is made from: the Short Form's five scores, the TSIQue's 17, or the Full Form's 20
  F.FORMS = ['TEIQue-FF', 'TEIQue-SF', 'TSIQue'];
  F.formOf = V => (V.template === 'short' ? 'TEIQue-SF' : V.model === 'tsique' ? 'TSIQue' : 'TEIQue-FF');
  // whether a file of one form can make a version: its own form's versions, and a Full Form file the Short Form's
  // too (its global and factor scores are the five the Short Form reports)
  F.canMake = (form, V) => F.formOf(V) === form || (form === 'TEIQue-FF' && F.formOf(V) === 'TEIQue-SF');
  // A problem with the data file: its message is plain English for the person who made the file, and the page
  // shows it without a stack trace (report.html), so the PDF builder stops with it.
  const dataError = (problems, lead = 'The data file cannot make this report: ') => Object.assign(new Error(lead + [].concat(problems).join('; ') + '.'), { dataError: true });
  const known = (lib, x) => typeof x === 'string' && Object.prototype.hasOwnProperty.call(lib.versions, x);
  const versionList = lib => Object.keys(lib.versions).join(', ');
  // Which version to make. It is never guessed from which scores happen to be in the file: an unknown version, or a
  // file that says it is one form (report.form) but names a version its form cannot make, stops the report. (Before
  // 2026-12-18 a file missing one Full Form score was quietly made as a Short Form report instead.)
  // A version picked in a menu (opt.version: the Report Hub's buttons) that the file's form cannot make gives way to
  // the file's form, so a Short Form file is always made as a Short Form version: the same version of that form
  // (Corporate -> SF Corporate), else the file's own version, else the form's first. The callers see which version was
  // made (build().version); the page viewer and the PDF builder refuse when it is not the one asked for.
  F.versionOf = (data, lib, want) => {
    const rep = (data && typeof data.report === 'object' && data.report) || {}, own = rep.version;
    if (want != null && want !== '' && !known(lib, want)) throw dataError(`there is no "${want}" version (built: ${versionList(lib)})`, 'The version asked for cannot be made: ');
    if (own != null && own !== '' && !known(lib, own) && !want) throw dataError(`report.version "${own}" is not a version of this report (built: ${versionList(lib)})`);
    if (rep.form != null && rep.form !== '' && !F.FORMS.includes(rep.form)) throw dataError(`report.form "${rep.form}" is not a questionnaire this report is made from (${F.FORMS.join(', ')})`);
    const form = rep.form || (known(lib, own) ? F.formOf(lib.versions[own]) : null);   // null: the file does not say
    const ofForm = Object.keys(lib.versions).filter(k => F.formOf(lib.versions[k]) === (form || 'TEIQue-FF'));
    if (want) {
      if (!form || F.canMake(form, lib.versions[want])) return want;
      return ['sf_' + want, want.replace(/^sf_/, ''), own].find(x => ofForm.includes(x)) || ofForm[0];
    }
    if (known(lib, own)) {
      if (!F.canMake(form, lib.versions[own])) throw dataError(`report.version "${own}" is a ${F.formOf(lib.versions[own])} version, but report.form is "${form}"`);
      return own;
    }
    return ofForm[0];
  };
  // Everything the pages print from the data file, checked before any page is made: the version's scores (a percentile
  // from 1 to 99 each, data/DATA-FORMAT in README.md), the person's name and the date. Throws one message listing
  // every problem, each by its field, so "high%" or "150%" can never reach a page.
  F.check = (data, lib, ver) => {
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw dataError('it does not hold a report (expected an object with subject, report and self)');
    const V = lib.versions[ver], problems = [], self = data.self;
    if (!self || typeof self !== 'object' || Array.isArray(self)) problems.push(`self (the scores) is missing; the ${V.name} report needs ${F.needs(V).join(', ')}`);
    else {
      const missing = [], bad = [];
      F.needs(V).forEach(id => {
        const x = self[id];
        if (x == null || x === '') missing.push(`self.${id}`);
        else if (typeof x !== 'number' || !isFinite(x) || x < 1 || x > 99) bad.push(`self.${id} (${JSON.stringify(x)})`);
      });
      // say which questionnaire the report is for, and why when the file does not say (no report.form or report.version)
      const form = F.formOf(V), rep = data.report && typeof data.report === 'object' ? data.report : {};
      const hint = !rep.form && !rep.version ? ` (the file gives neither report.form nor report.version, so it is made as ${form})` : form === 'TEIQue-FF' ? '' : ` (a ${form} file)`;
      if (missing.length) problems.push(`the ${V.name} report${hint} needs a score for ${missing.join(', ')}`);
      if (bad.length) problems.push(`${bad.join(', ')} ${bad.length > 1 ? 'are' : 'is'} not a percentile from 1 to 99`);
    }
    const name = data.subject && typeof data.subject === 'object' ? data.subject.name : undefined;
    if (typeof name !== 'string' || !name.trim()) problems.push('subject.name is missing (the person\'s name goes on the cover and every page)');
    const date = data.report && typeof data.report === 'object' ? data.report.date : undefined;
    // the date is printed on the cover and every page, so it must be given, as a real YYYY-MM-DD date
    if (date == null || date === '') problems.push('report.date is missing (the date goes on the cover and every page), write it YYYY-MM-DD');
    else {
      const m = typeof date === 'string' && /^(\d{4})-(\d{2})-(\d{2})$/.exec(date), d = m && new Date(Date.UTC(+m[1], m[2] - 1, +m[3]));
      if (!d || d.getUTCMonth() !== m[2] - 1 || d.getUTCDate() !== +m[3]) problems.push(`report.date ${JSON.stringify(date)} is not a date in the form YYYY-MM-DD`);
    }
    if (problems.length) throw dataError(problems);
  };
  // opt.assets: where the 360's back cover and logo images are, seen from the page (the Report Hub sits next
  // to them); opt.fill and opt.watermark as in the 360
  // the cover generator's title line for a version: "TEIQue Personal Report • Full Form"
  // (it also sets the charts' structure, T.useModel, for the cover generator's facet names)
  // The server's text for the fixed wording (data.strings, sent by the bridge in teique_dev for a report in another
  // language): { "<place in text/library.json>": "<text>" }, the places listed in reports/strings.json under
  // "teique-ff". Each replaces the English at that place in a copy of the library; a place that is not a line of
  // words is ignored. Without strings the library is used as it is. (The same rule as reports/src/common.js.)
  F.serverText = (lib, strings) => {
    if (!strings || typeof strings !== 'object' || Array.isArray(strings) || !Object.keys(strings).length) return lib;
    const out = JSON.parse(JSON.stringify(lib));
    Object.entries(strings).forEach(([place, text]) => {
      if (typeof text !== 'string' || !text.trim()) return;
      const at = place.split('.'), last = at.pop();
      let node = out;
      for (const k of at) { node = node && typeof node === 'object' ? node[k] : undefined; }
      if (node && typeof node === 'object' && typeof node[last] === 'string') node[last] = text;
    });
    return out;
  };
  F.coverTitles = (data, lib, version) => { lib = F.serverText(lib, data.strings); const V = lib.versions[F.versionOf(data, lib, version)]; T.useModel(V.model || 'teique');
    // the generator sets the instrument's name itself ("TEIQue" / "TSIQue"), so a title that starts with it loses it
    return { reportTitle: V.cover.replace(/^T[ES]IQue\s+/, ''), subtitle: V.form || 'Full Form', theory: V.model || 'teique' }; };
  F.build = (data, lib, opt = {}) => {
    lib = F.serverText(lib, data.strings);
    const ASSETS = opt.assets || '../teique-360/assets/';
    const ver = F.versionOf(data, lib, opt.version), V = lib.versions[ver], pg = V.pages, SC = V.scales, heads = lib.card_headings || [];
    F.check(data, lib, ver);   // stops here, with the problems by field, rather than print "undefined" or "high%"
    const rep = data.report || {};
    T.useModel(V.model || 'teique');   // TEIQue, or another instrument's structure (TSIQue)
    const fill = opt.fill || 'typical', st = data.settings || {};
    const year = String(rep.date || '').slice(0, 4) || new Date().getFullYear();
    // the charts read a "view" of the scores; the Full Form has one score per scale, the person's own
    const v = { data, self: data.self, others: data.self, groups: [], shownGroups: [], responded: 0, gap: () => 0 };
    const sections = [];
    const add = (id, title, color, blocks, extra) => sections.push(Object.assign({ id, title, color, blocks: blocks.filter(Boolean), kind: 'flow' }, extra));
    const head = (title, cls) => `<h1 class="title${cls ? ' ' + cls : ''}">${brand(title)}</h1>`;
    const needed = (what, n) => {
      let out = `<div class="needed">Text needed: ${esc(what)}</div>`;
      const count = fill === 'none' ? 0 : fill === 'long' ? n * 4 : n;
      for (let i = 0; i < count; i++) out += `<p class="filler">${esc(FILLER + (i % 2 ? '' : ' ' + FILLER))}</p>`;
      return out;
    };
    // the live platform's wording for this person's score, when the data brings it (platform.js, "texts"),
    // else the library's wording for the score's band
    // the server's text for a scale as marked blocks ({ kind: 'p' | 'li' | 'h', text }): the bridge's "blocks";
    // when it sent paragraphs only, each is a 'p'. null when the server sent no text for the scale.
    const serverBlocks = id => {
      const b = data.db_blocks && data.db_blocks[id], t = data.db_texts && data.db_texts[id];
      if (Array.isArray(b) && b.length) return b;
      return Array.isArray(t) && t.length ? t.map(text => ({ kind: 'p', text })) : null;
    };
    const interpretation = id => {
      const blocks = data.db_blocks && data.db_blocks[id];
      if (Array.isArray(blocks) && blocks.some(b => b.kind !== 'p')) return blocks.map(b => b.kind === 'h' ? `<h5 class="ch">${esc(b.text)}</h5>`
        : b.kind === 'li' ? P('• ' + b.text) : P(b.text)).join('');
      const live = data.db_texts && data.db_texts[id];
      if (Array.isArray(live) && live.length) return cardParas(live.join('\n\n'), heads);
      const band = T.bandOf(data.self[id]), t = (SC[id].interpretation || {})[band.id];
      return t ? cardParas(t, heads) : needed(`interpretation for ${T.nameOf(id)} in the ${band.label} band`, 2);
    };

    // ---- cover: drawn from the person's scores by the cover generator (report-covers/, T.coverArt), passed in
    // as opt.coverImage; it carries its own title, name, date and legal line. (Petros, 2026-12-13: the generated
    // covers replace the design-system picture covers.) If the generator could not run, the page says so.
    sections.push({ id: 'cover', kind: 'cover', title: 'Cover', html: opt.coverImage
      ? `<img class="bg" src="${opt.coverImage}" alt="${esc(V.cover.replace(/^(?!T[ES]IQue)/, 'TEIQue ') + ': ' + data.subject.name)}">`
      : `<div class="needed" style="margin:300pt 40pt 0">Cover needed: the cover generator (report-covers/) did not run</div>` });

    if (V.template === 'recruitment') return recruitment();
    if (V.template === 'developmental') return developmental();
    const short = V.template === 'short';

    // ---- contents: filled in by the paginator. Entries as in the sample and Figma: Introduction,
    // Wheel Chart, Summary Graphs, Global Score, each factor with its facets, Independent Facets.
    const ct = pg.contents;
    sections.push({ id: 'toc', kind: 'contents', title: ct.title, color: T.BLUE, headHtml: head(ct.title) });

    // ---- introduction, structure, uses: one contents entry, "Introduction"
    add('intro', pg.intro.title, T.BLUE, [head(pg.intro.title), `<div>${pg.intro.paragraphs.map(t => P(t)).join('')}</div>`], { tocTitle: ct.intro });
    const st4 = pg.structure, examples = [25, 50, 75].map(s => `<div class="ex">${C.gauge({ self: { global: s }, others: { global: s } }, 'global', { single: true, compact: true })}<span>${esc(T.bandOf(s).label)}</span></div>`).join('');
    add('structure', st4.title, T.BLUE, [head(st4.title), P(st4.paragraph), tree(st4.diagram_top)].concat(st4.scores ? [
      `<h4 class="sub blue">${esc(st4.scores_title)}</h4>`,
      { html: `<div><div class="card scores-card"><div class="lead-row">${P(st4.scores[0])}<div class="examples">${examples}</div></div>${st4.scores.slice(1).map(t => P(t)).join('')}</div></div>`, split: '.card' }] : []),
      { noToc: true });
    // Corporate opens this page with "Factor and Facets", then the uses under their own title
    const uses = [head(pg.uses.title, pg.factors ? 'second' : ''), P(pg.uses.paragraph), `<div class="chart bubbles">${bubbles(pg.uses.items)}</div>`];
    if (pg.factors) add('uses', pg.factors.title, T.BLUE, [head(pg.factors.title), `<div>${pg.factors.paragraphs.map(t => P(t)).join('')}</div>`].concat(uses), { noToc: true });
    else add('uses', pg.uses.title, T.BLUE, uses, { noToc: true });

    // ---- wheel chart and summary graph
    // the Short Form's wheel has one sector per factor, its summary graph global and the factors only
    const wheel = short ? C.factorWheel(v, { label: 'TEIQue wheel chart' }) : C.wheel(v, { single: true, label: 'TEIQue wheel chart' });
    add('wheel', pg.wheel.title, T.BLUE, [head(pg.wheel.title), `<div class="chart wheel-chart">${wheel}</div>`,
      `<figure class="quote"><blockquote>${esc(pg.wheel.quote)}</blockquote><figcaption>${esc(pg.wheel.quote_by)}</figcaption></figure>`], { tocTitle: ct.wheel });
    add('summary', pg.summary.title, T.BLUE, [head(pg.summary.title), `<div class="chart">${C.summary(v, { single: true, width: 540, factors: short, label: 'TEIQue summary graph' })}</div>`], { tocTitle: ct.summary });

    // ---- one page per scale: title, lead line (Global and factors), definition beside the score wheel,
    // "Your Score", and the interpretation card for the person's band
    const scalePage = id => {
      const sc = SC[id];
      return [head(sc.title),
        `<div class="row can-tighten"><div class="txt">${sc.lead ? P(sc.lead, 'lead') : ''}${paras(sc.definition)}</div><div class="gauge chart">${C.gauge(v, id, { single: true })}</div></div>`,
        { html: `<div><h4 class="sub">${esc(pg.scale.your_score)}</h4><div class="card">${interpretation(id)}</div></div>`, split: '.card' }];
    };
    add('global', SC.global.title, T.GLOBAL.text, scalePage('global'), { tocTitle: ct.global });
    // the Short Form: one page per factor, contents entries as its sample names them ("Well-Being")
    if (short) {
      T.GROUPS.filter(g => g.scored).forEach(g => add(g.id, SC[g.id].title, g.text, scalePage(g.id), { tocTitle: ct.factors[g.id] }));
      return finish();
    }
    T.GROUPS.forEach(g => {
      if (g.scored) {
        add(g.id, SC[g.id].title, g.text, scalePage(g.id), ct.factors ? { tocTitle: ct.factors[g.id] } : {});
        g.facets.forEach(f => add(f, SC[f].title, g.text, scalePage(f), { parent: g.id }));
      } else {
        // the independent facets have no factor page: their first facet opens the entry
        const [first, ...rest] = g.facets;
        add(g.id, ct.independent, g.text, scalePage(first), { tocSubs: [{ title: SC[first].title }] });
        rest.forEach(f => add(f, SC[f].title, g.text, scalePage(f), { parent: g.id }));
      }
    });

    return finish();

    // ---- the end of every version: back cover, running header and footer
    function finish() {
      // the platform's central responding warning (its report's "error" element), at the top of the introduction
      const cr = (lib.notices || {}).central_responding, intro = sections.find(x => x.id === 'intro');
      if (st.central_responding && cr && intro) intro.blocks.splice(1, 0, `<div class="card notice"><h4 class="sub">${esc(cr.title)}</h4>${P(cr.text)}</div>`);
      sections.push({ id: 'back', kind: 'back', title: 'Back cover', html: `<img class="bg" src="${ASSETS}back-cover.jpg" alt="">` });
      return {
      sections,
      version: ver,
      meta: { product: `${brand(V.brand || 'TEIQue')} ${esc(V.header)}`, name: data.subject.name, date: rep.date, copyright: fmt(lib.footer.copyright, { year }),
        logo: ASSETS + 'logo-monogram.png', partnerLogo: data.partner_logo || '', tocSubNumbers: false,
        watermark: !!st.watermark || opt.watermark, watermarkText: 'London Psychometric Laboratory Sample' }
      };
    }

    // ---- Recruitment (its own template, sample "TEIQue-FF Recruitment Report"): introduction, summary graph,
    // Global Trait EI with the auxiliary facets, then one page per factor with all its facets. Each scale is a row:
    // a small score wheel beside a card (factor cards in the factor's colour). Seven score levels (V.levels).
    function recruitment() {
      const ct = pg.contents, levelOf = s => V.levels.find(l => s >= l.min && s <= l.max) || V.levels[0];
      const isAvg = l => ['low_average', 'average', 'high_average'].includes(l.id);
      const line = t => `<p class="${t.startsWith('•') ? 'rline bul' : 'rline'}">${esc(t)}</p>`;
      const card = id => {
        // the server's text, as the server wrote it (list items as bullet lines), in place of the library's
        const live = serverBlocks(id);
        if (live) return live.map(b => b.kind === 'li' ? `<p class="rline bul">• ${esc(b.text)}</p>` : b.kind === 'h' ? `<p class="rline rh2">${esc(b.text)}</p>` : line(b.text)).join('');
        const sc = SC[id], lv = levelOf(data.self[id]), own = sc.interpretation[lv.id] || [];
        const open = line(fmt(V.opening, { name: sc.card_name, level: lv.label }));
        if (own.length) return open + own.map(line).join('');
        if (isAvg(lv)) return open + line(fmt(V.average_text, { name: sc.card_name }));
        return open + needed(`interpretation for ${T.nameOf(id)} at the ${lv.label} level`, 1);
      };
      const row = (id, heading, fill) => {
        const g = id === 'global' ? T.GLOBAL : T.groupOf(id);
        return `<div class="rrow can-tighten" style="--c:${g.text};--f:${g.fill}"><div class="rwheel chart">${C.gauge(v, id, { single: true })}</div>
          <div class="rbody">${heading ? `<h5 class="rh">${esc(heading)}</h5>` : ''}<div class="rcard${fill ? ' fill' : ''}"${fill ? ` style="${T.colourCard(g).style}"` : ''}>${card(id)}</div></div></div>`;
      };
      sections.push({ id: 'toc', kind: 'contents', title: ct.title, color: T.BLUE, headHtml: head(ct.title) });
      add('intro', pg.intro.title, T.BLUE, [head(pg.intro.title), `<div>${pg.intro.paragraphs.map(t => P(t)).join('')}</div>`,
        `<div class="signoff">${pg.intro.signoff.map(t => P(t)).join('')}</div>`], { tocTitle: ct.intro });
      add('summary', pg.summary.title, T.BLUE, [head(pg.summary.title), `<div class="chart">${C.summary(v, { single: true, width: 540, label: 'TEIQue summary graph' })}</div>`], { tocTitle: ct.summary });
      add('global', pg.global.title, T.GLOBAL.text, [head(pg.global.title), P(pg.global.lead), row('global', '', true)], { tocTitle: ct.global, mergeNext: true });
      const ind = T.GROUPS.find(g => !g.scored);
      add('auxiliary', pg.auxiliary.title, ind.text, [head(pg.auxiliary.title, 'second')].concat(pg.auxiliary.facets.map((f, i) => row(f, pg.auxiliary.headings[i]))),
        { tocTitle: ct.auxiliary, tocSubs: ct.subs.auxiliary.map(title => ({ title })) });
      pg.factors.forEach(fp => {
        const g = T.groupOf(fp.id);
        add(fp.id, fp.title, g.text, [head(fp.title), P(fp.lead), row(fp.id, '', true)].concat(fp.facets.map(f => row(f, SC[f].heading))),
          { tocTitle: ct.factors[fp.id], tocSubs: ct.subs[fp.id].map(title => ({ title })) });
      });
      return finish();
    }

    // ---- Developmental (its own template, sample "TEIQue-FF Developmental Report", Figma 442:695 to 442:837):
    // introduction, wheel chart, summary graph, then each factor (a paragraph beside its score wheel, a card of
    // pointers) followed by its facets (the facet name beside its score wheel, then headed cards).
    function developmental() {
      const ct = pg.contents;
      const textFor = id => (SC[id].interpretation || {})[T.bandOf(data.self[id]).id];
      const gauge = id => `<div class="gauge chart">${C.gauge(v, id, { single: true })}</div>`;
      // the server's text in the Figma layout: a factor's opening paragraphs beside the score wheel, its list items
      // (and anything after them) in the card; a facet's opening paragraphs in a card, then a headed card per heading
      const liveFactor = (id, live) => {
        const first = live.findIndex(b => b.kind !== 'p'), lead = (first < 0 ? live.slice(0, 1) : live.slice(0, first)), rest = live.slice(lead.length);
        const items = rest.filter(b => b.kind === 'li'), other = rest.filter(b => b.kind !== 'li');
        const body = (items.length ? `<ul>${items.map(b => `<li>${esc(b.text)}</li>`).join('')}</ul>` : '') + other.map(b => P(b.text, b.kind === 'h' ? 'dev-h' : '')).join('');
        return [head(SC[id].title), `<div class="row"><div class="txt">${lead.map(b => P(b.text)).join('')}</div>${gauge(id)}</div>`]
          .concat(body ? [{ html: `<div><div class="card dev-list">${body}</div></div>`, split: items.length ? 'ul' : '.card' }] : []);
      };
      const liveFacet = (id, live, top) => {
        const groups = [{ heading: '', items: [] }];
        live.forEach(b => { if (b.kind === 'h') groups.push({ heading: b.text, items: [] }); else groups[groups.length - 1].items.push(b); });
        const html = items => { const li = items.filter(b => b.kind === 'li');
          return items.filter(b => b.kind === 'p').map(b => P(b.text)).join('') + (li.length ? `<ul class="dev-ul">${li.map(b => `<li>${esc(b.text)}</li>`).join('')}</ul>` : ''); };
        return [top].concat(groups.filter(g => g.heading || g.items.length).map(g => g.heading
          ? { html: `<div class="dev-sec"><h5 class="caps">${esc(g.heading)}</h5><div class="card">${html(g.items)}</div></div>`, split: '.card' }
          : `<div class="card">${html(g.items)}</div>`));
      };
      const factorPage = id => {
        const live = serverBlocks(id);
        if (live) return liveFactor(id, live);
        const t = textFor(id), band = T.bandOf(data.self[id]);
        if (!t) return [`<div class="dev-top factor"><h1 class="title">${brand(SC[id].title)}</h1>${gauge(id)}</div>`,
          { html: `<div><div class="card">${needed(`development pointers for ${T.nameOf(id)} in the ${band.label} band`, 2)}</div></div>`, split: '.card' }];
        return [head(SC[id].title), `<div class="row"><div class="txt">${P(t.intro)}</div>${gauge(id)}</div>`,
          { html: `<div><div class="card dev-list"><ul>${t.bullets.map(b => `<li>${esc(b)}</li>`).join('')}</ul></div></div>`, split: 'ul' }];
      };
      const facetPage = id => {
        const t = textFor(id), band = T.bandOf(data.self[id]);
        const top = `<div class="dev-top"><h1 class="title">${brand(SC[id].title)}</h1>${gauge(id)}</div>`;
        const live = serverBlocks(id);
        if (live) return liveFacet(id, live, top);
        if (!t) return [top, { html: `<div><div class="card">${needed(`development suggestions for ${T.nameOf(id)} in the ${band.label} band`, 2)}</div></div>`, split: '.card' }];
        return [top, t.intro ? `<div class="card">${paras(t.intro)}</div>` : '']
          .concat(t.sections.map(x => ({ html: `<div class="dev-sec"><h5 class="caps">${esc(x.heading)}</h5><div class="card">${x.paragraphs.map(q => P(q)).join('')}</div></div>`, split: '.card' })));
      };
      sections.push({ id: 'toc', kind: 'contents', title: ct.title, color: T.BLUE, headHtml: head(ct.title) });
      add('intro', pg.intro.title, T.BLUE, [head(pg.intro.title), `<div>${pg.intro.paragraphs.map(t => P(t)).join('')}</div>`,
        `<div class="signoff">${pg.intro.signoff.map(t => P(t)).join('')}</div>`], { tocTitle: ct.intro });
      add('wheel', pg.wheel.title, T.BLUE, [head(pg.wheel.title), `<div class="chart wheel-chart">${C.wheel(v, { single: true, label: 'TEIQue wheel chart' })}</div>`,
        `<figure class="quote"><blockquote>${esc(pg.wheel.quote)}</blockquote><figcaption>${esc(pg.wheel.quote_by)}</figcaption></figure>`], { tocTitle: ct.wheel });
      add('summary', pg.summary.title, T.BLUE, [head(pg.summary.title), `<div class="chart">${C.summary(v, { single: true, width: 540, label: 'TEIQue summary graph' })}</div>`], { tocTitle: ct.summary });
      T.GROUPS.forEach(g => {
        if (g.scored) {
          add(g.id, SC[g.id].title, g.text, factorPage(g.id), { tocTitle: T.nameOf(g.id) });
          g.facets.forEach(f => add(f, SC[f].title, g.text, facetPage(f), { parent: g.id }));
        } else {
          const [first, ...rest] = g.facets;
          add(g.id, ct.independent, g.text, facetPage(first), { tocSubs: [{ title: SC[first].title }] });
          rest.forEach(f => add(f, SC[f].title, g.text, facetPage(f), { parent: g.id }));
        }
      });
      return finish();
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = T;
})(typeof window !== 'undefined' ? window : globalThis);

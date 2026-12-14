// The Career Development Compass calculation, ported from teique_dev common/modules/cdc_report/models/CDC.php
// (derive_cdc_from_dob and the functions it calls), step for step. The report is a snapshot at its issue date:
// the current Development Phase (and with it the Development Focus) is worked out as of report.date, as
// CDC::calcCdc does with the report's created_at.
//
//   T.cdc.derive(birthDate, { asOf: 'YYYY-MM-DD', dayFirst, rejectAmbiguousNumeric, leapDayFallback })
//     -> { canonical_dob, as_of, development_pattern: {...}, development_focus_candidates: {...},
//          development_phase_schedule: {...}, current_development_phase: {...}, current_development_focus: {...},
//          flagged: [...] }   (throws an Error with PHP's message where PHP throws)
//   T.cdc.level(totTei)  -> 'Low' | 'Average' | 'High'   (the view's cut points: <=30 Low, <=70 Average, else High)
//
// Dates are plain { y, m, d } numbers: no time zones, no clock.
(function (root) {
  const ALLOWED = [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 22], RETAINED = [11, 22], FLAGGED_PRE = 33, FLAGGED_USED = 6;

  const leap = y => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const dim = (y, m) => [31, leap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
  const key = d => d.y * 10000 + d.m * 100 + d.d;
  const pad = (n, w) => String(n).padStart(w, '0');
  const iso = d => `${d.y < 0 ? '-' : ''}${pad(Math.abs(d.y), 4)}-${pad(d.m, 2)}-${pad(d.d, 2)}`;
  // PHP's createFromFormat rolls an out-of-range day or month over into the next ones (2001-02-29 -> 2001-03-01)
  const rollYMD = (y, m, d) => { const t = new Date(Date.UTC(2000, 0, 1)); t.setUTCFullYear(y, m - 1, d); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() }; };

  const digitSum = n => String(Math.abs(n)).split('').reduce((s, c) => s + +c, 0);
  // reduce_cdc_value: 11 and 22 are kept, 33 is flagged and used as 6, otherwise digits are summed down to 1-9
  function reduce(n, trace, location) {
    n = Math.abs(n);
    const source = n, path = [n];
    for (;;) {
      if (RETAINED.includes(n)) return n;
      if (n === FLAGGED_PRE) { if (trace) trace.push({ location, source_value: source, reduction_path: path.concat([FLAGGED_USED]).join(' -> '), used_value: FLAGGED_USED }); return FLAGGED_USED; }
      if (n <= 9) return n;
      n = digitSum(n); path.push(n);
    }
  }
  const validate = (v, field) => { if (!ALLOWED.includes(v)) throw new Error(`${field} produced unsupported CDC value: ${v}`); };

  // _make_date: a real calendar date or an error
  function makeDate(y, m, d) {
    if (!(m >= 1 && m <= 12 && d >= 1 && d <= dim(y, m))) throw new Error(`Invalid date: ${y}-${m}-${d}`);
    return { y, m, d };
  }

  const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
  const monthOf = w => { w = w.toLowerCase(); const i = MONTHS.findIndex(m => m === w || m.slice(0, 3) === w || (w === 'sept' && m === 'september')); return i < 0 ? 0 : i + 1; };

  // parse_dob: ISO and numeric dates (day first by default), month-name dates ("22 November 1985", "November 22nd, 1985")
  function parseDob(value, dayFirst = true, rejectAmbiguous = true, rejectFuture = true, asOf) {
    let dob;
    if (value && typeof value === 'object' && !Array.isArray(value) && value.year != null && value.month != null && value.day != null) dob = makeDate(+value.year | 0, +value.month | 0, +value.day | 0);
    else if (Array.isArray(value) && value.length === 3) {
      const [a, b, c] = value.map(x => parseInt(x, 10) || 0);
      if (a > 31) dob = makeDate(a, b, c);
      else if (c > 31) dob = makeDate(c, b, a);
      else throw new Error('Ambiguous DOB sequence. Use YYYY-MM-DD or an associative array.');
    } else if (typeof value === 'string') {
      let s = value.trim();
      if (s === '') throw new Error('DOB string is empty.');
      s = s.replace(/,/g, ' ').replace(/(\d)(st|nd|rd|th)\b/gi, '$1').trim().replace(/\s+/g, ' ');
      // the month-name formats, in PHP's order: 'Y F j', 'Y M j', 'j F Y', 'j M Y', 'F j Y', 'M j Y'
      const mn = '([A-Za-z]+)', yr = '(\\d{1,4})', dy = '(\\d{1,2})';
      const forms = [[new RegExp(`^${yr} ${mn} ${dy}$`), 1, 2, 3], [new RegExp(`^${dy} ${mn} ${yr}$`), 3, 2, 1], [new RegExp(`^${mn} ${dy} ${yr}$`), 3, 1, 2]];
      for (const [re, iy, im, id] of forms) {
        const m = s.match(re);
        if (m && monthOf(m[im])) { dob = rollYMD(+m[iy], monthOf(m[im]), +m[id]); break; }
      }
      if (!dob) {
        const m = s.match(/^(\d{1,4})[.\-\/ ](\d{1,2})[.\-\/ ](\d{1,4})$/);
        if (!m) throw new Error('Unsupported DOB format. Use YYYY-MM-DD, DD/MM/YYYY, or month-name formats.');
        const [p1, p2, p3] = [m[1], m[2], m[3]], [i1, i2, i3] = [+p1, +p2, +p3];
        let y, mo, d;
        if (p1.length === 4) { y = i1; mo = i2; d = i3; }
        else if (p3.length === 4) {
          if (i1 <= 12 && i2 <= 12 && rejectAmbiguous) throw new Error('Ambiguous numeric DOB. Use YYYY-MM-DD or a month-name format.');
          if (dayFirst) { d = i1; mo = i2; y = i3; } else { mo = i1; d = i2; y = i3; }
        } else throw new Error('Year must be four digits.');
        dob = makeDate(y, mo, d);
      }
    } else throw new Error('DOB must be a DateTimeInterface, string, or array.');
    if (rejectFuture && key(dob) > key(asOf)) throw new Error(`DOB ${iso(dob)} is in the future relative to ${iso(asOf)}.`);
    return dob;
  }

  // birthday_in_year: a 29 February birthday falls on 28 February (or 1 March) in other years
  function birthdayInYear(born, year, fallback = 'feb28') {
    if (born.d <= dim(year, born.m)) return { y: year, m: born.m, d: born.d };
    if (born.m === 2 && born.d === 29) {
      if (fallback === 'feb28') return makeDate(year, 2, 28);
      if (fallback === 'mar01') return makeDate(year, 3, 1);
    }
    throw new Error(`Cannot compute birthday in year ${year}.`);
  }
  const nthBirthday = (born, age, fb) => birthdayInYear(born, born.y + age, fb);
  const fullYearsBetween = (born, asOf, fb) => { let years = asOf.y - born.y; if (key(asOf) < key(birthdayInYear(born, asOf.y, fb))) years--; return years; };

  const reduceParts = (dob, trace, prefix) => ({
    month_reduced: reduce(dob.m, trace, `${prefix}_month`), day_reduced: reduce(dob.d, trace, `${prefix}_day`), year_reduced: reduce(dob.y, trace, `${prefix}_year`) });

  function pattern(dob, trace) {
    const p = reduceParts(dob, trace, 'development_pattern'), raw = p.month_reduced + p.day_reduced + p.year_reduced;
    return Object.assign(p, { raw_total: raw, used_value: reduce(raw, trace, 'development_pattern_total') });
  }
  function focusCandidates(dob, trace) {
    const p = reduceParts(dob, trace, 'development_focus'), M = p.month_reduced, D = p.day_reduced, Y = p.year_reduced;
    const r1 = M + D, u1 = reduce(r1, trace, 'development_focus_phase_1');
    const r2 = D + Y, u2 = reduce(r2, trace, 'development_focus_phase_2');
    const r3 = u1 + u2, u3 = reduce(r3, trace, 'development_focus_phase_3');
    const r4 = M + Y, u4 = reduce(r4, trace, 'development_focus_phase_4');
    return { phase_1: { raw_sum: r1, used_value: u1 }, phase_2: { raw_sum: r2, used_value: u2 }, phase_3: { raw_sum: r3, used_value: u3 }, phase_4: { raw_sum: r4, used_value: u4 } };
  }
  // the four Development Phases: the first ends at age 36 minus the Development Pattern, the next two last nine years each
  function schedule(dob, pat, fb) {
    const e1 = 36 - pat, e2 = e1 + 9, e3 = e2 + 9, b = a => iso(nthBirthday(dob, a, fb));
    return {
      phase_1: { phase_number: 1, start_age: 0, end_age_exclusive: e1, start_date: iso(dob), end_date_exclusive: b(e1) },
      phase_2: { phase_number: 2, start_age: e1, end_age_exclusive: e2, start_date: b(e1), end_date_exclusive: b(e2) },
      phase_3: { phase_number: 3, start_age: e2, end_age_exclusive: e3, start_date: b(e2), end_date_exclusive: b(e3) },
      phase_4: { phase_number: 4, start_age: e3, end_age_exclusive: null, start_date: b(e3), end_date_exclusive: null } };
  }
  function currentPhase(dob, asOf, pat, fb) {
    const age = fullYearsBetween(dob, asOf, fb), sc = schedule(dob, pat, fb);
    for (const k of ['phase_1', 'phase_2', 'phase_3', 'phase_4']) { const e = sc[k].end_age_exclusive; if (e === null || age < e) return sc[k].phase_number; }
    throw new Error('Could not determine current Development Phase.');
  }

  function parseAsOf(s) {
    const m = String(s || '').match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (m) return rollYMD(+m[1], +m[2], +m[3]);
    const t = new Date();
    return { y: t.getFullYear(), m: t.getMonth() + 1, d: t.getDate() };
  }

  function derive(dobInput, opt = {}) {
    const asOf = parseAsOf(opt.asOf), fb = opt.leapDayFallback || 'feb28', trace = [];
    const dob = parseDob(dobInput, opt.dayFirst !== false, opt.rejectAmbiguousNumeric !== false, true, asOf);
    const dp = pattern(dob, trace);
    validate(dp.used_value, 'Development Pattern');
    const fc = focusCandidates(dob, trace);
    Object.keys(fc).forEach(k => validate(fc[k].used_value, `Development Focus ${k}`));
    const ph = currentPhase(dob, asOf, dp.used_value, fb), sc = schedule(dob, dp.used_value, fb);
    const focus = fc['phase_' + ph].used_value;
    validate(focus, 'Current Development Focus');
    return {
      canonical_dob: iso(dob), as_of: iso(asOf),
      development_pattern: dp, development_focus_candidates: fc, development_phase_schedule: sc,
      current_development_phase: { phase_number: ph, start_date: sc['phase_' + ph].start_date, end_date_exclusive: sc['phase_' + ph].end_date_exclusive },
      current_development_focus: { used_value: focus },
      flagged: trace };
  }
  const level = t => (t <= 30 ? 'Low' : t <= 70 ? 'Average' : 'High');

  const CDC = { derive, level, reduce };
  if (root.TEIQ) root.TEIQ.cdc = CDC;
  if (typeof module !== 'undefined' && module.exports) module.exports = CDC;
})(typeof window !== 'undefined' ? window : globalThis);

// Career Development Compass (CDC) report. No sample report exists: pages, order and wording follow teique_dev's
// common/modules/cdc_report/views/default/index.php, on the engine's look. Cover, contents, 1. Context and
// application, 2. CDC primer (two pages), 3. CDC editorial plate, 4. Profile snapshot (the Global score wheel, the
// three layers and three paragraphs), 5. Optimal performance contributions, 6. Potential risks and blind spots and
// 7. Coaching and development priorities (one page), 8. Observable indicators, 9. Glossary (three pages), back cover.
// Wording: text.json (the view's wording, and the 1452 result texts of models/CDC.php getCdcTextLines).
// Logic: T.cdc above (models/CDC.php derive_cdc_from_dob), the level cut points in text.json "scoring".
//
// Data: { report: { product: 'cdc', date },   date: the issue date; the report is a snapshot at that date
//         subject: { name, birth_date },        birth_date: YYYY-MM-DD (as teique_dev stores it)
//         global }                              the TEIQue Global trait EI score (tot_tei, a percentile)
(function (root) {
  const T = root.TEIQ;
  if (!T || !T.reports) return;   // in Node (checks of the calculation) only T.cdc is wanted
  const S = T.svg, RP = T.reports, C = T.charts;
  const OR = '#F3792A', BLUE = T.BLUE;
  const esc = S.esc;
  // the three layer colours: the brand blue, from pale to full, as teique_dev's three layer cards deepen
  const LAYER = [{ fill: '#7CC3EC', light: '#A9D7F2' }, { fill: '#4FABE0', light: '#86C6EC' }, { fill: '#2B8FCB', light: '#5FAEDF' }];

  // The CDC Editorial Plate, drawn from the report's own description (LPL's picture is not in the code): Development
  // Pattern, Phase and Focus inside the Developmental Lens, joined by solid arrows (Pattern shapes Phase, Phase shapes
  // Focus); Global trait EI above as the stabiliser; Observable Indicators testing the Focus (dashed arrow); all
  // feeding the Profile Snapshot.
  function plate(D) {
    const W = 500, H = 340, uid = S.id('cdc');
    const grad = (k, c0, c1) => S.vGrad(`${uid}-${k}`, c0, c1);
    let defs = LAYER.map((c, i) => grad('l' + i, c.fill, c.light)).join('') + grad('ei', T.GLOBAL.fill, T.GLOBAL.light) + grad('oi', '#F3792A', '#EBA97C') + grad('ps', '#1F6FA3', '#2B8FCB') +
      `<marker id="${uid}-a" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L8,4 L0,8 Z" fill="#2B8FCB"/></marker>` +
      `<marker id="${uid}-o" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L8,4 L0,8 Z" fill="#E47C2D"/></marker>` +
      `<filter id="${uid}-sh" x="-10%" y="-20%" width="120%" height="140%"><feDropShadow dx="0" dy="1" stdDeviation="2.5" flood-opacity=".16"/></filter>`;
    const box = (x, y, w, h, fill, lines, size = 10.5) => S.el('rect', { x, y, width: w, height: h, rx: 9, fill, filter: `url(#${uid}-sh)` }) +
      lines.map((l, i) => S.text(x + w / 2, y + h / 2 + (i - (lines.length - 1) / 2) * (size + 2) + size * 0.36, l, { 'text-anchor': 'middle', 'font-size': size, 'font-weight': 600, fill: '#fff' })).join('');
    const line = (x1, y1, x2, y2, a) => S.el('line', Object.assign({ x1, y1, x2, y2, stroke: '#9AA3AE', 'stroke-width': 1.2 }, a || {}));
    let out = '';
    // the lens
    out += S.el('rect', { x: 14, y: 78, width: 472, height: 132, rx: 16, fill: '#EEF7FD', stroke: '#BFE0F4', 'stroke-width': 1 });
    out += S.text(30, 100, D.lens, { 'font-size': 11, 'font-weight': 600, fill: '#2B8FCB' });
    // the three layers and the solid arrows between them
    const bx = [34, 190, 346], by = 120, bw = 120, bh = 62;
    [D.pattern, D.phase, D.focus].forEach((t, i) => { out += box(bx[i], by, bw, bh, `url(#${uid}-l${i})`, t.split(' ')); });
    out += line(bx[0] + bw + 3, by + bh / 2, bx[1] - 4, by + bh / 2, { stroke: '#2B8FCB', 'stroke-width': 1.6, 'marker-end': `url(#${uid}-a)` });
    out += line(bx[1] + bw + 3, by + bh / 2, bx[2] - 4, by + bh / 2, { stroke: '#2B8FCB', 'stroke-width': 1.6, 'marker-end': `url(#${uid}-a)` });
    // Global trait EI, the stabiliser, above the lens
    out += line(250, 50, 250, 78);
    out += box(165, 12, 170, 38, `url(#${uid}-ei)`, [D.ei]);
    // Observable Indicators below, testing the Focus (dashed arrow)
    const ox = 346, oy = 236;
    out += line(ox + bw / 2, oy - 2, ox + bw / 2, by + bh + 4, { stroke: '#E47C2D', 'stroke-width': 1.6, 'stroke-dasharray': '5 4', 'marker-end': `url(#${uid}-o)` });
    out += box(ox, oy, bw, 44, `url(#${uid}-oi)`, D.indicators.split(' '));
    // everything feeds the Profile Snapshot
    out += line(170, 210, 170, 300) + line(170, 300, 182, 300) + line(ox, oy + 22, 330, oy + 22) + line(330, oy + 22, 330, 300) + line(330, 300, 318, 300);
    out += box(182, 282, 136, 38, `url(#${uid}-ps)`, [D.snapshot]);
    return S.root(W, H, `<defs>${defs}</defs>${out}`, `${D.lens}: ${D.pattern}, ${D.phase}, ${D.focus}; ${D.ei}; ${D.indicators}; ${D.snapshot}`);
  }

  RP.register('cdc', {
    name: 'Career Development Compass',
    build(data, lib, k) {
      const { P, add, card } = k, X = lib.texts;
      const total = +data.global;
      if (!isFinite(total)) throw new Error('The CDC data file has no Global trait EI score ("global").');
      if (!data.subject || !data.subject.birth_date) throw new Error('The CDC data file has no birth date (subject.birth_date).');
      // the calculation, as of the report's issue date
      const r = T.cdc.derive(data.subject.birth_date, { asOf: (data.report || {}).date });
      const level = T.cdc.level(total), lv = { Low: 0, Average: 1, High: 2 }[level];
      const pat = r.development_pattern.used_value, foc = r.current_development_focus.used_value, ph = r.current_development_phase.phase_number;
      const item = X.items.find(x => x[1] === lv && x[2] === pat && x[3] === foc && x[4] === ph);
      const L = item ? item[5].map(i => X.pool[i]) : null;
      const line = i => (L ? esc(L[i]) : k.needed(`text item for Global trait EI ${level}, Development Pattern ${pat}, Development Focus ${foc}, Development Phase ${ph}`));

      const head = t => `<h1 class="title caps">${esc(t)}</h1>`, head2 = t => `<h1 class="title caps second">${esc(t)}</h1>`;
      const sub = (h, body) => `<div class="cdc-sub"><h4 class="sub">${esc(h)}</h4>${body || ''}</div>`;
      const ul = items => `<ul>${items.map(t => `<li>${t}</li>`).join('')}</ul>`;
      const ol = items => `<ol>${items.map(t => `<li>${t}</li>`).join('')}</ol>`;
      const lead = ([b, t]) => `<b>${esc(b)}</b> ${esc(t)}`;
      const CT = lib.contents.entries;

      k.cover(esc(lib.cover_html), lib.cover_html);
      k.sections.push({ id: 'toc', kind: 'contents', title: lib.contents.title, color: OR, headHtml: `<h1 class="title">${esc(lib.contents.title)}</h1>` });

      // 1. context and application
      const Cx = lib.context;
      add('context', Cx.title, OR, [head(Cx.title), sub(Cx.purpose.heading, P(Cx.purpose.text)), sub(Cx.use.heading, P(Cx.use.text)),
        `<div class="card cdc-list">${ul(Cx.use.items.map(esc))}</div>`, sub(Cx.boundaries.heading, P(Cx.boundaries.text)), sub(Cx.apply.heading, P(Cx.apply.text))], { tocTitle: CT[0] });

      // 2. the primer, two pages
      const P1 = lib.primer1, P2 = lib.primer2;
      add('primer', P1.title, OR, [head(P1.title), P(P1.lead), card(`<div class="cdc-list">${ol(P1.steps.map(lead))}</div>`, P1.steps_heading),
        `<div class="rp-card"><h4 class="sub">${esc(P1.built_heading)}</h4>${P(P1.built_text)}<div class="card cdc-list" style="margin-top:10pt">${ol(P1.built.map(lead))}</div></div>`], { tocTitle: CT[1] });
      add('primer-2', P2.title, OR, [head(P2.title), sub(P2.points_heading, `<div class="cdc-list plain">${ol(P2.points.map(esc))}</div>`),
        card(P2.questions.map(([h, q]) => `<div class="cdc-q"><p class="qh">${esc(h)}</p>${P(q)}</div>`).join(''), P2.questions_heading)], { noToc: true });

      // 3. the editorial plate
      const Pl = lib.plate;
      add('plate', Pl.title, OR, [head(Pl.title), sub(Pl.heading, P(Pl.text)),
        `<div class="cdc-plate"><div class="needed">Picture needed: ${esc(Pl.picture_needed)}</div><div class="chart">${plate(Pl.diagram)}</div></div>`,
        `<p class="cdc-caption">${esc(Pl.caption)}</p>`, `<div class="cdc-legend"><hr><h4 class="sub">${esc(Pl.legend_heading)}</h4>${Pl.legend.map(t => P(t)).join('')}</div>`], { tocTitle: CT[2] });

      // 4. the profile snapshot: the Global score wheel, the three layers, the three paragraphs
      const Sn = lib.snapshot, v = { self: { global: total }, others: { global: total } };
      const names = [lib.patterns[pat], lib.phases[ph], lib.focuses[foc]];
      const layers = Sn.layers.map((l, i) => `<div class="cdc-layer" style="${T.colourCard(LAYER[i]).style}"><div class="ltag">${esc(l.tag)}</div><div class="lt">${esc(l.title)}</div>
        <div class="ld">${esc(l.desc)}</div><div class="pill">${esc(names[i] || '')}</div></div>`).join('');
      add('snapshot', Sn.title, OR, [head(Sn.title), `<div class="cdc-snap"><div class="gauge chart">${C.gauge(v, 'global', { single: true })}</div><div class="cdc-layers">${layers}</div></div>`,
        { html: `<div><div class="cdc-paras">${[1, 2, 3].map(i => L ? P(L[i]) : line(i)).join('')}</div></div>`, split: '.cdc-paras' }], { tocTitle: CT[3] });

      // 5, 6 and 7 on one page
      add('contributions', lib.contributions.title, OR, [head(lib.contributions.title), L ? P(L[5]) : line(5), `<div class="card cdc-list">${ul([6, 7, 8].map(line))}</div>`], { tocTitle: CT[4], mergeNext: true });
      add('risks', lib.risks.title, OR, [head2(lib.risks.title), `<div class="card cdc-list">${ul([10, 11, 12].map(line))}</div>`], { tocTitle: CT[5], mergeNext: true });
      // the start of each priority in bold blue (teique_dev's page meant to bold all three, see text.json flags)
      const bold = t => { const b = lib.priorities.bold.find(x => t.startsWith(x)); return b ? `<b class="blue">${esc(b)}</b>${esc(t.slice(b.length))}` : esc(t); };
      add('priorities', lib.priorities.title, OR, [head2(lib.priorities.title), `<div class="card cdc-list">${ul([14, 15, 16].map(i => (L ? bold(L[i]) : line(i))))}</div>`], { tocTitle: CT[6] });

      // 8. observable indicators: three headed cards of two lines each
      add('indicators', lib.indicators.title, OR, [head(lib.indicators.title)].concat([18, 21, 24].map(i =>
        L ? card(`<div class="cdc-list">${ul([i + 1, i + 2].map(line))}</div>`, L[i]) : line(i))), { tocTitle: CT[7] });

      // 9. glossary, three pages
      const G = lib.glossary, table = rows => `<div class="card cdc-gloss"><table><thead><tr>${G.columns.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${
        rows.map(r => `<tr>${r.map((c, i) => `<td>${i ? esc(c) : `<b>${esc(c)}</b>`}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
      G.pages.forEach((g, i) => add(i ? 'glossary-' + (i + 1) : 'glossary', g.title, OR, [head(g.title), g.lead ? `<p class="cdc-glead">${g.lead.map(esc).join('<br>')}</p>` : '',
        `<h4 class="sub cdc-gh">${esc(g.heading)}</h4>`, table(g.rows), g.close ? P(g.close) : ''], i ? { noToc: true } : { tocTitle: CT[8] }));
      return k.finish();
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);

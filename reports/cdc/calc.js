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

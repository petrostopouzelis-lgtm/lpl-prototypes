# Continue here

**Where it stopped (2026-11-28):** the contour illustration is the chosen direction, with facet spokes and 3D spheres, and two brand cover layouts (`pill`, `plain`) follow the reference cover's design language (the magazine layouts were rejected as too far from the brand). The viewer is published at https://claude.ai/artifact/G1ERB6wRVNkfsLBo8THYmt (rebuild with `python report-covers/viewer/build.py`, publish `viewer/viewer.html`).

**2026-12-17:** compatibility (two-person) covers: `type: 'pair'` overlays both people's contour shapes on one scale (README, Decisions). Viewer Version 39 has a Compatibility type button and an Overlay slider; the Compatibility report uses it.

**2026-12-18:** RoleSync covers: `data.ideal` (the job profile's desired levels) is drawn as a white outline over the shape, and the shape is whitened outside it (`opts.outside`). Viewer Version 41 has a RoleSync type with a Low / Avg / High switch per facet and an "Outside the role" slider. The team reports (Group Sort, Team Selection, Team) use the group cover; RoleSync uses the ideal outline.

**Files**

- `src/theories.js`: factors, facets, domains, colours (TSIQue proposed; Scan-In domain colours from Figma frame 648:1440)
- `src/cover.js`: data normalising, ribbon shape, shared finish
- `src/radial.js`: contours (blended, sharp silhouette, density shading, blue core), group rings, facet spokes and spheres, saved preset
- `src/layout.js`: cover typography and layouts
- `src/samples.js`: made-up people (facet scores only; factors and global are derived)
- `viewer/`: the published single-file viewer (`viewer.src.html` + `build.py`)

**Next**

1. User picks a cover layout (or a mix) and refines it.
2. Confirm TSIQue colours and the sampled Scan-In hex values.
3. Decide whether facet scores should appear on the cover (currently names only).
4. A headless export (PNG/PDF at 300 dpi) for the report generators.

# Tan branch — bug-fix changelog

The original `main` branch and its published Pages deployment are unchanged. The following areas are fixed in independently reviewable commits.

| Fix | Previous behavior | New behavior |
| --- | --- | --- |
| Import validation | String `"false"` became true, duplicate IDs and malformed geometries were accepted, and point-only imports retained simulated polygons. | Explicit boolean/enum parsing, unique IDs, bounded EPSG:4326 points, simple closed polygons, atomic imports, explicit replacement confirmation. |
| CSV and rendering | Case mismatches, multiline CSV records, duplicate or unmatched rows could corrupt or partially change data. Imported text was interpolated into HTML. | Case-normalized, quoted multiline CSV parsing, strict IDs and zones, transactional join, escaped HTML and formula-safe CSV export. |
| GIS | The grid claimed 20 m cells; polygon areas were unrelated to coordinates. An arbitrary image was stretched to Bangkok, and TMS was treated as XYZ. | Grid labelled ~49 × 44 m; zones derived from coordinates; area calculated from polygon geometry; invalid rings rejected; explicit image extent; TMS/XYZ selection; synthetic overlay identified as schematic. |
| Scientific metrics | Recall was hard-coded, unknown larvae checks were effectively negative, resolution and detection were mixed, and a changing denominator distorted clearance. | Dated first-check confirmation, no false recall claim, dated tested-wet denominator, stable baseline wet cohort, exclusion of resolved prior detections, unavailable rates display N/A. |
| Interventions | A checkbox could mark unchecked or escalated sites cleared without an action or dates. | Requires first inspection, detection and completion dates and a genuinely completed action; escalation does not qualify. Later-than-7-day completion stays complete without inflating the 7-day metric. |
| Storage and privacy | Reload discarded edits; Reset immediately deleted both flights; operational data had no privacy warning; boundary suggested PDPA approval. | Opt-in local storage for imported data, demo persistence, unsaved warning, reset confirmation, protected operational exports, coordinate-free aggregate summary and honest boundary label. |
| Fixtures | QGIS sample points were near a different location, CSV pin/zone pairs mismatched, and real and demo data were hard to distinguish. | GeoPackage sample aligned with the web boundary and zones, spatial-index/extent metadata updated, explicit simulation provenance, blank log template plus a combined sample GeoJSON. |
| Field and QGIS workflow | Unknown access defaulted to ground, prior imagery carried into new flight, and invalid QGIS inputs could silently fail. | Unknown access and inaccessible status, editable access class, new wet observation resets the larvae status, flight changes clear old imagery, bounded import size, QGIS setup errors shown, combined export script. |
| Regression tests | No reproducible automated tests. | 24 dependency-free Node tests covering core logic, fixture loading, state transitions, imports, storage and escaped output. Run `npm test`. |

## Remaining limitations (not silently simulated as production features)

- No validated automated detection model, independent ground-truth survey, or real health-impact evidence.
- No authenticated server or secure multi-user storage, data synchronization, field GPS navigation, audit trail, independently verified photos, or password-protected exports.
- No offline basemap, bundled CDN dependencies, or service worker. Mobile interface is a prototype.
- Local browser storage is not encrypted and is not appropriate for sensitive field data or shared devices.
- The current fixed demonstration boundary is not a legal approval or a general-purpose GIS clipping engine. Imported geometry is limited to points and simple polygons without holes; polygon areas are approximate and overlapping polygons are not dissolved.
- The simulated fixture dates are illustrative. A recorded action and date do not independently prove an intervention was completed.
- PyQGIS scripts were syntax-checked and the updated SQLite/GeoPackage passed integrity checking; runtime QGIS processing and real-world orthophoto accuracy still need local validation.

See **README.md** for setup, metric definitions and the field workflow.

# Canalytics — UAV-Assisted Dengue & Canal Bottleneck Mapping

**Live Pitch Demo (main):** https://sirawicha.github.io/canalytics-demo/

Prototype geospatial workflow and interactive ground-truthing KPI dashboard for **Generation Hope Goals 2027**. Canalytics pairs nadir RGB UAV orthophotos with community ground-truthing (OrSorMor & youth volunteers) to identify potentially water-holding containers and canal waste accumulations.

**This is a demonstration, not a validated dengue detection or public-health monitoring system.** Default data are simulated. Imported GIS data are labelled unverified. An RGB image flags potential habitats; an appropriate field inspection is needed to verify water and larvae. The map's simulated pilot boundary does not establish consent.

## Run and test

Serve the repository from a static HTTP server:

```sh
python -m http.server 8000
# Open http://localhost:8000
npm test
```

Tests use Node.js 18+ and its built-in test runner; no npm dependencies are needed. The full map uses Leaflet, Tailwind and imagery from online services. The app shell can be cached on HTTPS or localhost; see offline instructions below. The test suite uses mocked Leaflet/DOM objects and tests validation, persistence, KPI logic, imports, field assignments, evidence and GPS calculations.

## Field workflow

1. **WebODM:** Orthorectify nadir RGB imagery into a georeferenced orthophoto (EPSG:32647).
2. **QGIS:** Manually digitize Layer A (`suspect_containers` points) and Layer B (`canal_bottlenecks` simple polygons). Keep simulation and actual pilot datasets separate.
3. **Export:** Use `qgis/export_dashboard_geojson.py` for one combined EPSG:4326 GeoJSON. First load the appropriate flight, then import it. Import replaces both layers after confirmation; use the sample fixture for demo testing only.
4. **Field log:** Export the active CSV (preferred over the blank template) to establish the correct pin IDs, zone IDs and flight metadata. Record detections, first inspection, water, larvae, interventions, inaccessible sites and verified completion dates.
5. **Join:** Import the completed CSV back into the same flight. Invalid or unmatched rows cause the entire import to be rejected. The active data remain unchanged on rejection.
6. **Prioritize and assign:** Open a container or canal record (desktop queue or Field log), enter a volunteer team code and due date, then save. Lists are ranked within each layer: confirmed larvae/high-severity canal sites first, confirmed wet or unverified containers/medium severity next, dry or low-severity sites last, and completed records at the bottom. Due dates break ties; this is an operational rule, not an epidemiological score.
7. **Intervene and document:** Record the verification and action, then attach up to three photos per site with stage (Before, After, Inspection), date and caption. Photos are resized to JPEG for local use; do not collect identifying imagery. Save evidence locally only on an authorized device, or export the separate photo package.
8. **Re-survey:** Switch to Flight 2 and import its own GIS dataset. Compare imagery using two actual, aligned, north-up images of the same extent/aspect ratio; confirm alignment and drag the slider. Comparison is visual, not automatic image registration or measured change.
9. **Report:** Print the active flight's report or save as PDF from the browser print dialog. It includes counts, denominators, source, priorities and assignment/evidence totals. Use aggregate JSON for non-operational sharing. Exact coordinates, team codes and notes in GIS/CSV exports and photo packages are for authorized staff only.

### Metrics

- **Flagged water confirmation:** First-check wet sites / flagged sites with a dated Yes/No first check. Resolved historical records are excluded. This is not detector sensitivity/recall; an independent ground survey is needed to measure recall.
- **7-day baseline cohort clearance:** Baseline confirmed-wet records with a matching identifier, approximately matching location and identical detection date, recorded completed action and valid completion date no later than 7 calendar days after detection / baseline confirmed-wet records with a recorded first inspection. Missing or unmatched follow-up evidence is not a success. Different simulation/import provenance cannot be compared.
- **Larvae-positive rate:** Positive / dated, tested wet flagged sites. Pending and inaccessible samples are excluded. This is not a population-level vector index.
- **Mapped canal area cleared:** Approximate area of polygons recorded cleared, not measured plastic mass or proof of dengue risk reduction. Overlapping footprints can double-count and must be avoided when digitizing.

## GPS guidance and offline field mode

- On a site, select **Measure from my location** to request browser GPS permission. It displays straight-line distance, true-north bearing, and reported device accuracy. The device position is not stored or sent to a routing service. The optional walking-directions link sends the site's coordinates to Google Maps when opened. The target is the survey location (a polygon vertex for canal sites), not a verified access point; never enter canals, climb roofs or trespass.
- Open the deployed page online over HTTPS (or localhost during development) and wait for **Offline mode ready**. Before going into the field, import your dataset and explicitly opt into local storage if authorized. Reload once and test with airplane mode. A cached app shell supports record viewing, field edits, photo attachments and export offline; external basemaps/tile layers and routing require connectivity. The fallback checklist remains usable if CDN map libraries fail. Files and imagery overlays are not cached.
- **ไทย / English** switches the primary dashboard, field workflow and report labels while retaining original GIS fields, IDs, notes and captions. The pre-existing bilingual mobile option remains available in English mode. Source descriptions, external map-provider content and some technical alerts remain in English.
- To update the cached app after changing static files, increment the cache name in `sw.js` and reload after the new worker installs. Browser storage and cached files can be evicted; offline access is not guaranteed until tested on the actual device.

## Storage and privacy

Simulated edits are saved locally when browser storage is available. Imported records are session-only unless the user explicitly opts into unencrypted local storage. Photos require a separate consent checkbox; imported photos require both opt-ins. Evidence is limited to three images per record, 160,000 data-URL characters per JPEG and 2.4 million photo characters across both flights. JPEG conversion removes original metadata; visual content can still identify people or places. Photo export is a separate JSON package scoped to the active flight and dataset provenance, with exact record ID and geometry matching at import; this is an integrity check, not cryptographic authentication. GeoJSON and CSV preserve assignments and dates but exclude attached photos. The printable report omits exact coordinates, names, photos and notes, but still contains site IDs. Export backups before resetting, replacing a flight or closing. The prototype is single-browser and has no backend, authentication, volunteer notifications, secure multi-user synchronization or offline basemap. Do not use it for sensitive personal data, unconsented imagery or real public-health records on shared devices.

## Repository contents

- `index.html` — Interactive English/Thai dashboard, field task management, evidence, comparison and printable reporting.
- `ui.css` — Responsive workbench and print/offline fallback styles.
- `sw.js` — Versioned app-shell cache; excludes private survey data and map tiles.
- `core.js` — Validation, CSV parsing, GIS calculations, dated clearance, KPIs, operational triage, evidence-package validation and GPS calculations.
- `qgis/` — Demo GeoPackage, combined simulated GeoJSON, QGIS setup/export scripts and blank CSV template.
- `tests/` — Regression tests.
- [Bug-fix changelog](BUG_FIXES.md) — Before/after behavior and remaining limitations.

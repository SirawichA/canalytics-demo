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

Tests use Node.js 18+ and its built-in test runner; no npm dependencies are needed. The web map requires Leaflet and Tailwind from CDNs as well as internet access for basemap tiles. The test suite uses mocked Leaflet/DOM objects and tests validation, persistence, KPI logic, and imports.

## Field workflow

1. **WebODM:** Orthorectify nadir RGB imagery into a georeferenced orthophoto (EPSG:32647).
2. **QGIS:** Manually digitize Layer A (`suspect_containers` points) and Layer B (`canal_bottlenecks` simple polygons). Keep simulation and actual pilot datasets separate.
3. **Export:** Use `qgis/export_dashboard_geojson.py` for one combined EPSG:4326 GeoJSON. First load the appropriate flight, then import it. Import replaces both layers after confirmation; use the sample fixture for demo testing only.
4. **Field log:** Export the active CSV (preferred over the blank template) to establish the correct pin IDs, zone IDs and flight metadata. Record detections, first inspection, water, larvae, interventions, inaccessible sites and verified completion dates.
5. **Join:** Import the completed CSV back into the same flight. Invalid or unmatched rows cause the entire import to be rejected. The active data remain unchanged on rejection.
6. **Export results:** Use the aggregate summary for non-operational sharing. Exact coordinates and free-text notes in operational exports should only be shared with authorized staff.

### Metrics

- **Flagged water confirmation:** First-check wet sites / flagged sites with a dated Yes/No first check. Resolved historical records are excluded. This is not detector sensitivity/recall; an independent ground survey is needed to measure recall.
- **7-day baseline cohort clearance:** Baseline confirmed-wet records with a matching identifier, approximately matching location and identical detection date, recorded completed action and valid completion date no later than 7 calendar days after detection / baseline confirmed-wet records with a recorded first inspection. Missing or unmatched follow-up evidence is not a success. Different simulation/import provenance cannot be compared.
- **Larvae-positive rate:** Positive / dated, tested wet flagged sites. Pending and inaccessible samples are excluded. This is not a population-level vector index.
- **Mapped canal area cleared:** Approximate area of polygons recorded cleared, not measured plastic mass or proof of dengue risk reduction. Overlapping footprints can double-count and must be avoided when digitizing.

## Storage and privacy

Simulated edits are saved locally when browser storage is available. Imported records are session-only unless the user explicitly opts into unencrypted local storage. Export a backup before resetting or closing. The prototype is single-browser and has no backend, authentication, secure multi-user synchronization or offline basemap. Do not use it for sensitive personal data, unconsented imagery or real public-health records on shared devices.

## Repository contents

- `index.html` — Interactive dashboard and bilingual mobile-field interface.
- `core.js` — Validation, CSV parsing, GIS calculations, dated clearance and KPI functions.
- `qgis/` — Demo GeoPackage, combined simulated GeoJSON, QGIS setup/export scripts and blank CSV template.
- `tests/` — Regression tests.
- [Bug-fix changelog](BUG_FIXES.md) — Before/after behavior and remaining limitations.

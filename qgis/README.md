# Canalytics — QGIS + GeoPackage Starter Kit

The demo uses **EPSG:32647** (WGS 84 / UTM Zone 47N) for local GIS work. Export the dashboard's points and polygons in EPSG:4326 (longitude/latitude order).

## Included files

- `canalytics_schema.gpkg` — Synthetic Khlong Phra Khanong sample, five points, two simple polygons, and demo boundary. The sample coordinates and zone IDs have been aligned with the browser's 4 × 4, approximately 49 × 44 m grid. The stored polygon areas use projected geometry; the dashboard calculates its own approximate local area from EPSG:4326 geometry. All example features are simulated. The boundary does not establish consent.
- `simulated_baseline.geojson` — Combined browser demonstration dataset, ten flagged points and three polygons, explicitly labelled simulated.
- `setup_canalytics_qgis.py` — Load layers, validate paths and CRS, optionally calculate RGB Excess Green (2G − R − B) and DSM slope. These are screening proxies, not proof of standing water or larvae.
- `export_dashboard_geojson.py` — Export both point and polygon layers in a single EPSG:4326 file. It rejects invalid geometries, duplicate IDs, and contradictory dataset provenance.
- `ground_truthing_log_template.csv` — Blank header-only template. Prefer the dashboard CSV export, which includes the active flight's pin IDs, correct derived zones and provenance. Do not use the old hard-coded sample pin IDs as a field log.

## Quickstart

1. Work on a local copy of the GeoPackage. Run the setup script in the QGIS Python Console editor. If QGIS uses a different working directory, set `PROJECT_DIR` to this folder manually.
2. To test the browser, import `simulated_baseline.geojson` directly on Flight 1. It replaces both active layers. To work from QGIS, use the export script and set `OUTPUT`, `SOURCE` and `FLIGHT` as appropriate. It will not overwrite an existing output file.
3. For real work, create a separate dataset with *no synthetic records*. Assign `dataset_source=imported` to real features, and set the export script SOURCE to imported. Verify applicable permissions independently. The browser validates against its fixed demonstration boundary; a different pilot location requires an explicitly reviewed configuration change. Do not force points into the demo area.
4. For image overlay, export a north-up EPSG:3857 PNG/JPG. Obtain the image's true geographic extent in WGS84 and supply **south, west, north, east** in the web UI. The image must be within the demonstration boundary. Do not georeference arbitrary imagery to Bangkok.
5. For a local high-resolution imagery benchmark, consider OpenAerialMap ([catalog](https://imagery.hotosm.org/)), OpenDroneMap sample data ([repository](https://github.com/OpenDroneMap/ODMdata)), or the cited [Zenodo dataset](https://zenodo.org/records/22083452). Confirm individual licences, CRS, location and acquisition date; imagery from another city is a resolution benchmark only.

## CSV conventions

`Yes`, `No`, `Pending`, `Inaccessible` are distinct observation states. Dates are ISO `YYYY-MM-DD`. An action of `Escalated_to_Khet` is not completion. Use `Emptied`, `Covered`, or `Bti_Applied` only when appropriate under local guidance and physically verified. A completion date after 7 calendar days is recorded as completed but not counted in the 7-day KPI. A date without an action and first inspection is rejected. Do not mark unobserved larvae as negative.

The QGIS scripts require QGIS and its processing providers; they are not standalone Python command-line tools.

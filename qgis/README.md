# Canalytics — Local QGIS + GeoPackage Starter Kit

This starter kit sets up your local Survey Engineering GIS environment (`EPSG:32647` — WGS 84 / UTM Zone 47N) for testing Canalytics with an open-source high-resolution orthophoto before your Bangkok M4TD flights.

## Included Files
1. `canalytics_schema.gpkg` — Pre-built GeoPackage containing:
   - `suspect_containers` (Point layer: `pin_id`, `zone_id`, `habitat_type`, `access_tier`, `confidence`, `notes`)
   - `canal_bottlenecks` (Polygon layer: `bottleneck_id`, `severity`, `area_m2`, `notes`)
   - `pilot_boundary` (Polygon layer for Thailand PDPA boundary clipping)
2. `setup_canalytics_qgis.py` — PyQGIS script to set CRS `EPSG:32647`, load the GeoPackage, compute the RGB **Excess Green (ExG)** vegetation proxy (`2G - R - B`), and compute DSM slope.
3. `ground_truthing_log_template.csv` — 4-field volunteer log ready to join back to `suspect_containers` on `pin_id` in QGIS.

## Recommended High-Resolution Open-Source Orthophotos (< 3 cm/px)
1. **Zenodo Record 22083452** (`https://zenodo.org/records/22083452`) — ~2.3 cm/px informal settlement orthophoto GeoTIFFs (1/1.3" CMOS sensor, stitched in OpenDroneMap). Best visual match for dense tin-roof settlements.
2. **OpenAerialMap (HOTOSM)** (`https://imagery.hotosm.org/` | STAC: `https://api.imagery.hotosm.org/stac`) — CC BY 4.0 drone orthophotos (filter by Thailand / Southeast Asia + < 5 cm resolution).
3. **OpenDroneMap Sample Datasets** (`https://github.com/OpenDroneMap/ODMdata`) — Raw drone photo sets for testing local WebODM stitching.

## 5-Minute Quickstart
1. Download one GeoTIFF tile (e.g., from Zenodo 22083452) and rename/save it into this folder as `odm_orthophoto.tif`.
2. Open **QGIS 3.x** -> `Plugins` -> `Python Console` -> `Show Editor` -> open `setup_canalytics_qgis.py` and click **Run**.
3. Digitize additional container points and canal polygons directly into `canalytics_schema.gpkg`.
4. To use your orthophoto in the **Canalytics Live Pitch Web Demo** (`canalytics_pitch_demo.html`), export a cropped PNG from QGIS (`Project -> Import/Export -> Export Map to Image`) and load it via the **Load High-Res Orthophoto** button.

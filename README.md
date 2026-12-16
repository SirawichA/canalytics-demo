# Canalytics — UAV-Assisted Dengue & Canal Bottleneck Mapping

**Live Pitch Demo:** https://sirawicha.github.io/canalytics-demo/

Prototype geospatial workflow and live ground-truthing KPI dashboard built for **Generation Hope Goals 2027**. Canalytics pairs nadir RGB UAV orthophotos with community ground-truthing (*OrSorMor* & youth volunteers) to map elevated/backyard *Aedes* breeding containers and canal plastic drainage bottlenecks.

## Post-Processing & Field Workflow
1. **WebODM:** Orthorectify nadir RGB drone imagery into a georeferenced orthophoto (`EPSG:32647`).
2. **QGIS:** Manually digitise **Layer A** (`suspect_containers` points) and **Layer B** (`canal_bottlenecks` polygons).
3. **Field Deliverables:** Export an A3 Street Action Map (PDF), Mobile GPS Pin Package (GeoJSON), and Blank Ground-Truthing Log (CSV).
4. **Post-Action Join:** Join the 4-field completed CSV log back to Layer A by `pin_id` to compute Drone Precision, 7-Day Clearance, WHO Container/Breteau Index, and canal plastic area cleared.

## What's Inside
- `index.html` — Self-contained live dashboard & Mobile Field UI prototype (Leaflet + Esri World Imagery; accepts local orthophotos, GeoJSON exports, and CSV logs).
- `qgis/` — GeoPackage schema (`canalytics_schema.gpkg`), PyQGIS loader script (`setup_canalytics_qgis.py`), and blank 4-field CSV template.

> **Prototype Note:** Default map pins and metrics represent a simulated Khlong Phra Khanong reference block demonstrating the post-processing and volunteer verification workflow.

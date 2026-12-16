# Canalytics — UAV-Assisted Dengue & Canal Bottleneck Mapping

**Live Pitch Demo:** https://sirawicha.github.io/canalytics-demo/

Prototype geospatial workflow and interactive ground-truthing KPI dashboard built for **Generation Hope Goals 2027**. Canalytics pairs nadir RGB UAV orthophotos with community ground-truthing (*OrSorMor* & youth volunteers) to map hidden rooftop/backyard *Aedes* breeding containers and canal plastic drainage bottlenecks.

## Post-Processing & Field Workflow
1. **WebODM:** Orthorectify nadir RGB drone imagery into a georeferenced orthophoto (`EPSG:32647`).
2. **QGIS:** Manually digitize **Layer A** (`suspect_containers` points) and **Layer B** (`canal_bottlenecks` polygons).
3. **Field Deliverables:** Export an A3 Street Action Map (PDF), Mobile GPS Pin Package (GeoJSON), and Blank Ground-Truthing Log (CSV).
4. **Post-Action Join:** Join the 4-field completed CSV log back to Layer A by `pin_id` to compute Drone Precision (alongside reference recall), 7-Day Clearance, Larvae-Positive Rate among flagged wet containers, and canal plastic area cleared.

## What's Inside
- `index.html` — Self-contained prototype dashboard & bilingual (`EN + ไทย`) Mobile Field UI (Leaflet + Esri World Imagery; supports Flight 1 Baseline vs. Flight 2 Day 30 Re-Survey, built-in 2 cm/px resolution stand-in, local orthophotos, GeoJSON exports, and CSV log joins).
- `qgis/` — GeoPackage schema (`canalytics_schema.gpkg`), PyQGIS loader script (`setup_canalytics_qgis.py`), and blank 4-field CSV template.

> **Prototype Note:** Default map pins and metrics use simulated Khlong Phra Khanong reference data to demonstrate the post-processing and volunteer verification workflow.
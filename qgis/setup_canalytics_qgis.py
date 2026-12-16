"""
Canalytics PyQGIS Project Setup Script
Run inside QGIS Python Console (Plugins -> Python Console -> Show Editor -> Run)
"""
import os
from qgis.core import (
    QgsProject,
    QgsCoordinateReferenceSystem,
    QgsVectorLayer,
    QgsRasterLayer,
)
import processing

# --- CONFIGURE PATHS ---
PROJECT_DIR = os.path.dirname(os.path.abspath(__file__)) if "__file__" in globals() else os.getcwd()
GPKG_PATH = os.path.join(PROJECT_DIR, "canalytics_schema.gpkg")
ORTHO_PATH = os.path.join(PROJECT_DIR, "odm_orthophoto.tif")  # Replace with Zenodo 22083452 or WebODM GeoTIFF
DSM_PATH = os.path.join(PROJECT_DIR, "dsm.tif")               # Optional WebODM DSM GeoTIFF

project = QgsProject.instance()
project.setCrs(QgsCoordinateReferenceSystem("EPSG:32647"))
print("[Canalytics] Project CRS set to EPSG:32647 (WGS 84 / UTM Zone 47N)")

# 1. Load GeoPackage Schema Layers
for layer_name in ["pilot_boundary", "canal_bottlenecks", "suspect_containers"]:
    uri = f"{GPKG_PATH}|layername={layer_name}"
    vlayer = QgsVectorLayer(uri, layer_name, "ogr")
    if vlayer.isValid():
        project.addMapLayer(vlayer)
        print(f"[Canalytics] Loaded vector layer: {layer_name}")

# 2. Load Orthophoto (if present) and compute RGB Excess Green (ExG) Vegetation Proxy
if os.path.exists(ORTHO_PATH):
    ortho = QgsRasterLayer(ORTHO_PATH, "UAV_Orthophoto_RGB")
    if ortho.isValid():
        project.addMapLayer(ortho)
        print("[Canalytics] Loaded RGB Orthophoto.")
        exg_out = os.path.join(PROJECT_DIR, "exg_vegetation_proxy.tif")
        processing.run("qgis:rastercalculator", {
            "EXPRESSION": '2 * "UAV_Orthophoto_RGB@2" - "UAV_Orthophoto_RGB@1" - "UAV_Orthophoto_RGB@3"',
            "LAYERS": [ortho],
            "OUTPUT": exg_out
        })
        project.addMapLayer(QgsRasterLayer(exg_out, "ExG_Vegetation_Proxy"))
        print("[Canalytics] Generated RGB Excess Green (ExG) layer.")
else:
    print("[Canalytics] No odm_orthophoto.tif found yet. Place your Zenodo/OpenAerialMap GeoTIFF in this folder.")

# 3. Load DSM (if present) and compute Slope for Roof/Yard Depression Screening
if os.path.exists(DSM_PATH):
    dsm = QgsRasterLayer(DSM_PATH, "UAV_DSM")
    if dsm.isValid():
        project.addMapLayer(dsm)
        slope_out = os.path.join(PROJECT_DIR, "dsm_slope_deg.tif")
        processing.run("native:slope", {"INPUT": dsm, "Z_FACTOR": 1.0, "OUTPUT": slope_out})
        project.addMapLayer(QgsRasterLayer(slope_out, "DSM_Slope_Deg"))
        print("[Canalytics] Generated DSM Slope layer.")

print("[Canalytics] Setup complete. Next: Export A3 Action Map PDF via Print Layout.")

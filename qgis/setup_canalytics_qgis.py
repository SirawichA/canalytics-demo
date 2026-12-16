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
if not os.path.isfile(GPKG_PATH):
    raise FileNotFoundError(f"GeoPackage not found at {GPKG_PATH}. Set PROJECT_DIR to the qgis folder explicitly.")
ORTHO_PATH = os.path.join(PROJECT_DIR, "odm_orthophoto.tif")  # Replace with Zenodo 22083452 or WebODM GeoTIFF
DSM_PATH = os.path.join(PROJECT_DIR, "dsm.tif")               # Optional WebODM DSM GeoTIFF

project = QgsProject.instance()
project.setCrs(QgsCoordinateReferenceSystem("EPSG:32647"))
print("[Canalytics] Project CRS set to EPSG:32647 (WGS 84 / UTM Zone 47N)")

# 1. Load GeoPackage Schema Layers
for layer_name in ["pilot_boundary", "canal_bottlenecks", "suspect_containers"]:
    uri = f"{GPKG_PATH}|layername={layer_name}"
    vlayer = QgsVectorLayer(uri, layer_name, "ogr")
    if not vlayer.isValid():
        raise RuntimeError(f"Invalid or missing vector layer: {layer_name}")
    if not vlayer.crs().isValid():
        raise RuntimeError(f"Layer has unknown CRS: {layer_name}")
    if not project.mapLayersByName(layer_name):
        project.addMapLayer(vlayer)
    print(f"[Canalytics] Ready: {layer_name}")

# 2. Load Orthophoto (if present) and compute RGB Excess Green (ExG) Vegetation Proxy
if os.path.exists(ORTHO_PATH):
    ortho = QgsRasterLayer(ORTHO_PATH, "UAV_Orthophoto_RGB")
    if not ortho.isValid() or ortho.bandCount() < 3 or not ortho.crs().isValid():
        raise RuntimeError("Orthophoto must be a valid georeferenced RGB raster with at least three bands")
    if ortho.isValid():
        project.addMapLayer(ortho)
        print("[Canalytics] Loaded RGB Orthophoto.")
        exg_out = os.path.join(PROJECT_DIR, "exg_vegetation_proxy.tif")
        processing.run("qgis:rastercalculator", {
            "EXPRESSION": '2 * "UAV_Orthophoto_RGB@2" - "UAV_Orthophoto_RGB@1" - "UAV_Orthophoto_RGB@3"',
            "LAYERS": [ortho],
            "OUTPUT": exg_out
        })
        exg_layer = QgsRasterLayer(exg_out, "ExG_Vegetation_Proxy")
        if not exg_layer.isValid():
            raise RuntimeError("ExG calculation did not produce a valid raster")
        project.addMapLayer(exg_layer)
        print("[Canalytics] Generated RGB Excess Green (ExG) layer.")
else:
    print("[Canalytics] No odm_orthophoto.tif found yet. Place your Zenodo/OpenAerialMap GeoTIFF in this folder.")

# 3. Load DSM (if present) and compute Slope for Roof/Yard Depression Screening
if os.path.exists(DSM_PATH):
    dsm = QgsRasterLayer(DSM_PATH, "UAV_DSM")
    if not dsm.isValid() or dsm.crs().authid() != "EPSG:32647":
        raise RuntimeError("DSM must be valid and projected in EPSG:32647 with metre elevations for slope calculation")
    if dsm.isValid():
        project.addMapLayer(dsm)
        slope_out = os.path.join(PROJECT_DIR, "dsm_slope_deg.tif")
        processing.run("native:slope", {"INPUT": dsm, "Z_FACTOR": 1.0, "OUTPUT": slope_out})
        slope_layer = QgsRasterLayer(slope_out, "DSM_Slope_Deg")
        if not slope_layer.isValid():
            raise RuntimeError("Slope calculation did not produce a valid raster")
        project.addMapLayer(slope_layer)
        print("[Canalytics] Generated DSM Slope layer.")

print("[Canalytics] Setup complete. Next: Export A3 Action Map PDF via Print Layout.")

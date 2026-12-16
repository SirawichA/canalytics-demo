"""Run in the QGIS Python Console after loading the Canalytics layers.
Exports both feature types in a single RFC 7946 GeoJSON collection (EPSG:4326).
Set OUTPUT and SOURCE explicitly. This does not certify consent or field observations.
"""
import json
from pathlib import Path
from qgis.core import QgsProject, QgsCoordinateReferenceSystem, QgsCoordinateTransform, QgsGeometry

OUTPUT = Path.home() / "canalytics_dashboard.geojson"
SOURCE = "simulation"  # Change to "imported" only for a separate, real dataset (never relabel the sample).
FLIGHT = "baseline"  # or post30
if SOURCE not in {"simulation", "imported"} or FLIGHT not in {"baseline", "post30"}:
    raise ValueError("Invalid SOURCE or FLIGHT")
project = QgsProject.instance()
features = []
for name, expected_type, id_field in (
    ("suspect_containers", "Point", "pin_id"),
    ("canal_bottlenecks", "Polygon", "bottleneck_id"),
):
    matches = project.mapLayersByName(name)
    if len(matches) != 1 or not matches[0].isValid():
        raise RuntimeError(f"Expected exactly one valid layer named {name}")
    layer = matches[0]
    if not layer.crs().isValid():
        raise RuntimeError(f"{name}: unknown CRS")
    transform = QgsCoordinateTransform(layer.crs(), QgsCoordinateReferenceSystem("EPSG:4326"), project)
    used = set()
    for feature in layer.getFeatures():
        props = {}
        for field in feature.fields():
            val = feature[field.name()]
            props[field.name()] = None if val is None or str(val) == "NULL" else val
        fid = str(props.get(id_field) or "").strip()
        if not fid or fid in used:
            raise ValueError(f"{name}: missing or duplicate ID {fid!r}")
        used.add(fid)
        if props.get("dataset_source") and props["dataset_source"] != SOURCE:
            raise ValueError(f"{fid}: dataset_source conflicts with SOURCE")
        geom = QgsGeometry(feature.geometry())
        if geom.isEmpty() or not geom.isGeosValid():
            raise ValueError(f"{fid}: missing or invalid geometry")
        geom.transform(transform)
        geo = json.loads(geom.asJson())
        if geo["type"] != expected_type:
            raise ValueError(f"{fid}: expected {expected_type}, got {geo['type']}")
        if expected_type == "Polygon" and len(geo["coordinates"]) != 1:
            raise ValueError(f"{fid}: dashboard supports simple polygons without holes only")
        props["layer"] = name
        props["dataset_source"] = SOURCE
        features.append({"type":"Feature", "properties":props, "geometry":geo})
payload = {"type":"FeatureCollection", "canalytics":{"source":SOURCE,"flight":FLIGHT},"features":features}
if OUTPUT.exists():
    raise FileExistsError(f"Will not overwrite {OUTPUT}; rename it or pick a new path")
OUTPUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2, default=str), encoding="utf-8")
print(f"[Canalytics] Exported {len(features)} features to {OUTPUT}. Dashboard will validate bounds and geometry.")

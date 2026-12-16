// Pure validation and calculation helpers shared by the dashboard and Node tests.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Canalytics = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  const BOUNDS = [[13.70877, 100.59468], [13.71037, 100.59648]];
  const WATER = ['Pending', 'Yes', 'No', 'Inaccessible'];
  const LARVAE = ['Pending', 'Yes', 'No', 'Inaccessible'];
  const ACTION = ['Pending', 'Emptied', 'Covered', 'Bti_Applied', 'Escalated_to_Khet'];
  const ACCESS = ['Ground_Accessible', 'Elevated_Roof', 'Unknown'];
  const CONFIDENCE = ['Low', 'Medium', 'High'];
  const SEVERITY = ['Low', 'Medium', 'High'];
  function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }
  function asText(value, fallback = '') {
    if (value === null || value === undefined || value === '') return fallback;
    if (typeof value !== 'string' && typeof value !== 'number') throw new Error('Expected text property');
    return String(value).trim();
  }
  function enumValue(value, allowed, fallback, name) {
    const v = asText(value, fallback);
    const match = allowed.find(x => x.toLowerCase() === v.toLowerCase());
    if (!match) throw new Error('Invalid ' + name + ': ' + v);
    return match;
  }
  function boolValue(value) {
    if (value === true || value === false) return value;
    const v = String(value ?? '').trim().toLowerCase();
    if (['true','yes','1'].includes(v)) return true;
    if (['false','no','0',''].includes(v)) return false;
    throw new Error('Invalid boolean: ' + v);
  }
  function inBounds(lat, lng, bounds = BOUNDS) {
    return Number.isFinite(lat) && Number.isFinite(lng) &&
      lat >= bounds[0][0] && lat <= bounds[1][0] && lng >= bounds[0][1] && lng <= bounds[1][1];
  }
  function readPoint(coords, bounds = BOUNDS) {
    if (!Array.isArray(coords) || coords.length < 2) throw new Error('Invalid point coordinates');
    const [lng, lat] = coords;
    if (!inBounds(lat, lng, bounds)) throw new Error('Coordinate outside pilot boundary or invalid (expected EPSG:4326)');
    return [lat, lng];
  }
  function nextId(items, key, prefix) {
    const used = new Set(items.map(x => x[key]));
    let i = 1;
    while (used.has(prefix + String(i).padStart(3, '0'))) i++;
    return prefix + String(i).padStart(3, '0');
  }
  function validId(raw, fallback, name) {
    const id = asText(raw, fallback);
    if (!/^[A-Za-z0-9][A-Za-z0-9_.-]{0,79}$/.test(id)) throw new Error('Invalid ' + name + ': ' + id);
    return id;
  }
  const COMPLETED_ACTIONS=['Emptied','Covered','Bti_Applied'];
  function dateValue(value) {
    if (!value) return '';
    const v=String(value).trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) throw new Error('Use date format YYYY-MM-DD');
    const d=new Date(v+'T00:00:00Z');
    if (!Number.isFinite(+d) || d.toISOString().slice(0,10)!==v) throw new Error('Invalid calendar date');
    return v;
  }
  function today() {
    const d=new Date();
    return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  }
  function isCleared(c) {
    return !!c.cleared_at && !!c.detected_at && !!c.inspected_at &&
      c.cleared_at>=c.detected_at && c.cleared_at>=c.inspected_at && ['Yes','No'].includes(c.water_present) && COMPLETED_ACTIONS.includes(c.action_taken);
  }
  function withinSevenDays(c) {
    return isCleared(c) && (Date.parse(c.cleared_at)-Date.parse(c.detected_at))/86400000<=7;
  }
  function validateDates(c) {
    if(c.inspected_at && c.detected_at && c.inspected_at<c.detected_at) throw new Error('Inspection predates detection');
    if(c.cleared_at && !isCleared(c)) throw new Error('Clearance requires detection and inspection dates and a completed action');
    return c;
  }
  function setField(c, key, value, now=today()) {
    const next={...c};
    if(['detected_at','inspected_at','cleared_at'].includes(key)) {
      next[key]=dateValue(value);
    } else if(key==='initial_water_present') {
      next.initial_water_present=enumValue(value,WATER,'Pending','initial_water_present');
      if(['Yes','No'].includes(next.initial_water_present)) next.inspected_at ||= now;
    } else if(key==='access_tier') {
      next.access_tier=enumValue(value,ACCESS,'Unknown','access_tier');
    } else if(key==='water_present') {
      const oldWater=next.water_present;
      next.water_present=enumValue(value,WATER,'Pending','water_present');
      if(next.water_present==='Yes' && oldWater!=='Yes') next.larvae_confirmed='Pending';
      if(next.water_present==='No') next.larvae_confirmed='No';
      if(['Pending','Inaccessible'].includes(next.water_present)) { next.larvae_confirmed=next.water_present; next.cleared_at=''; }
      if(['Yes','No'].includes(next.water_present)) {
        next.inspected_at ||= now;
        if(!['Yes','No'].includes(next.initial_water_present)) next.initial_water_present=next.water_present;
      }
    } else if(key==='larvae_confirmed') {
      next.larvae_confirmed=enumValue(value,LARVAE,'Pending','larvae_confirmed');
      if(next.larvae_confirmed==='No' && next.water_present==='Yes') next.inspected_at ||= now;
      if(next.larvae_confirmed==='Yes') {
        next.water_present='Yes'; next.inspected_at ||= now; if(!['Yes','No'].includes(next.initial_water_present)) next.initial_water_present='Yes';
      }
    } else if(key==='action_taken') {
      next.action_taken=enumValue(value,ACTION,'Pending','action_taken');
      if(!COMPLETED_ACTIONS.includes(next.action_taken)) next.cleared_at='';
    } else if(key==='cleared') {
      next.cleared_at=value?(next.cleared_at||now):'';
    } else throw new Error('Unknown field');
    validateDates(next);
    next.cleared_7d=withinSevenDays(next);
    Object.assign(c,next);
  }
  function kpis(scenario, baseline, mode) {
    const items=scenario.containers;
    // Detection confirmation is not equivalent to precision/recall: only freshly flagged and checked sites.
    const detections=items.filter(c=>!String(c.flight_tag).startsWith('Resolved'));
    const checked=detections.filter(c=>c.inspected_at && ['Yes','No'].includes(c.initial_water_present));
    const wet=checked.filter(c=>c.initial_water_present==='Yes');
    const wetNow=items.filter(c=>c.water_present==='Yes');
    const tested=wetNow.filter(c=>c.inspected_at && ['Yes','No'].includes(c.larvae_confirmed));
    const positive=tested.filter(c=>c.larvae_confirmed==='Yes');
    const comparable=mode==='baseline'||scenario.source===baseline.source;
    const cohort=comparable?baseline.containers.filter(c=>c.detected_at && c.inspected_at && c.initial_water_present==='Yes'):[];
    const completed=cohort.filter(original=>{
      const current=items.find(c=>c.pin_id===original.pin_id && Math.abs(c.lat-original.lat)<0.00005 && Math.abs(c.lng-original.lng)<0.00005);
      return current && current.detected_at===original.detected_at && withinSevenDays(current);
    });
    return {verified:checked.length,detectedWet:wet.length,tested:tested.length,positive:positive.length,
      wetNow:wetNow.length,cohort:cohort.length,completed:completed.length,comparable,
      canalTotal:scenario.bottlenecks.reduce((n,b)=>n+b.area_m2,0),
      canalCleared:scenario.bottlenecks.filter(b=>b.cleared).reduce((n,b)=>n+b.area_m2,0)};
  }
  function normalizeContainer(props, lat, lng, fallbackId) {
    const water_present = enumValue(props.water_present, WATER, 'Pending', 'water_present');
    const larvae_confirmed = enumValue(props.larvae_confirmed ?? props.larvae_confirmed_dipper, LARVAE, 'Pending', 'larvae_confirmed');
    if (larvae_confirmed === 'Yes' && water_present !== 'Yes') throw new Error('Larvae positive requires confirmed water');
    const c = {
      pin_id: validId(props.pin_id, fallbackId, 'pin_id'),
      zone_id: zoneFor(lat, lng),
      flight_tag: asText(props.flight_tag, 'QGIS Import'),
      lat, lng,
      habitat_type: asText(props.habitat_type, 'Unknown'),
      access_tier: enumValue(props.access_tier, ACCESS, 'Unknown', 'access_tier'),
      confidence: enumValue(props.confidence, CONFIDENCE, 'Medium', 'confidence'),
      water_present, larvae_confirmed,
      action_taken: enumValue(props.action_taken, ACTION, 'Pending', 'action_taken'),
      detected_at: dateValue(props.detected_at),
      inspected_at: dateValue(props.inspected_at),
      cleared_at: dateValue(props.cleared_at),
      initial_water_present: enumValue(props.initial_water_present, WATER, ['Yes','No'].includes(water_present)?water_present:'Pending','initial_water_present'),
      notes: asText(props.notes ?? props.field_notes, '')
    };
    validateDates(c);
    if (boolValue(props.cleared_7d ?? props.cleared_within_7d) && !withinSevenDays(c)) throw new Error('Claimed 7-day clearance requires dates and a completed action');
    c.cleared_7d=withinSevenDays(c);
    return c;
  }
  function zoneFor(lat, lng, bounds = BOUNDS) {
    if (!inBounds(lat, lng, bounds)) throw new Error('Point outside pilot boundary');
    const row = Math.min(3, Math.floor(4 * (bounds[1][0] - lat) / (bounds[1][0] - bounds[0][0])));
    const col = Math.min(3, Math.floor(4 * (lng - bounds[0][1]) / (bounds[1][1] - bounds[0][1])));
    return 'ABCD'[row] + '-' + String(col + 1).padStart(2, '0');
  }
  // Local equirectangular projection, appropriate for this ~200m pilot, not global polygons.
  function polygonArea(coords) {
    if (coords.length < 3 || coords.length > 1000) throw new Error('Polygon needs 3–1000 vertices');
    const lat0=coords[0][0], lng0=coords[0][1], rad=Math.PI/180, R=6371008.8;
    const xy=coords.map(([lat,lng])=>[(lng-lng0)*rad*R*Math.cos(lat0*rad),(lat-lat0)*rad*R]);
    const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
    // Reject self-intersections and repeated vertices, rather than publishing invalid areas.
    if(new Set(coords.map(p=>p.join(','))).size!==coords.length) throw new Error('Polygon has repeated vertices');
    for(let i=0;i<xy.length;i++) for(let j=i+2;j<xy.length;j++) {
      if(i===0 && j===xy.length-1) continue;
      const a=xy[i],b=xy[(i+1)%xy.length],c=xy[j],d=xy[(j+1)%xy.length];
      const overlap=(Math.max(Math.min(a[0],b[0]),Math.min(c[0],d[0]))<=Math.min(Math.max(a[0],b[0]),Math.max(c[0],d[0]))) &&
        (Math.max(Math.min(a[1],b[1]),Math.min(c[1],d[1]))<=Math.min(Math.max(a[1],b[1]),Math.max(c[1],d[1])));
      if(overlap && cross(a,b,c)*cross(a,b,d)<=0 && cross(c,d,a)*cross(c,d,b)<=0) throw new Error('Self-intersecting polygon');
    }
    const area=Math.abs(xy.reduce((sum,p,i)=>{const q=xy[(i+1)%xy.length];return sum+p[0]*q[1]-q[0]*p[1];},0))/2;
    if (!Number.isFinite(area)||area<0.05) throw new Error('Invalid polygon area');
    return Math.round(area*10)/10;
  }
  function imageBounds(value) {
    const parts=String(value).split(',').map(v=>v.trim());
    if(parts.length!==4 || parts.some(v=>!v)) throw new Error('Enter south, west, north, east coordinates');
    const [s,w,n,e]=parts.map(Number);
    if(!inBounds(s,w)||!inBounds(n,e)||s>=n||w>=e) throw new Error('Image extent must be inside the pilot boundary and ordered south, west, north, east');
    return [[s,w],[n,e]];
  }
  function parseGeoJSON(parsed, bounds = BOUNDS) {
    if (!parsed || parsed.type !== 'FeatureCollection' || !Array.isArray(parsed.features)) throw new Error('Expected a GeoJSON FeatureCollection');
    if (parsed.features.length > 10000) throw new Error('Maximum 10,000 features per import');
    const containers = [], bottlenecks = [], ids = new Set(), sources=new Set();
    for (const [idx, feature] of parsed.features.entries()) {
      if (!feature || feature.type !== 'Feature' || !feature.geometry) throw new Error('Invalid feature ' + (idx + 1));
      const p = feature.properties ?? {};
      if (typeof p !== 'object' || Array.isArray(p)) throw new Error('Invalid feature properties');
      if(p.dataset_source) sources.add(String(p.dataset_source));
      else sources.add('unlabelled');
      const g = feature.geometry;
      if (g.type === 'Point') {
        if (p.layer && p.layer !== 'suspect_containers') throw new Error('Point layer is not suspect_containers');
        const [lat, lng] = readPoint(g.coordinates, bounds);
        const item = normalizeContainer(p, lat, lng, 'QGIS-' + String(idx + 1).padStart(3, '0'));
        if (ids.has('P:' + item.pin_id)) throw new Error('Duplicate pin ID: ' + item.pin_id);
        ids.add('P:' + item.pin_id); containers.push(item);
      } else if (g.type === 'Polygon') {
        if (p.layer && p.layer !== 'canal_bottlenecks') throw new Error('Polygon layer is not canal_bottlenecks');
        if (!Array.isArray(g.coordinates) || g.coordinates.length !== 1 || !Array.isArray(g.coordinates[0])) throw new Error('Only simple canal polygons without holes are supported');
        const ring = g.coordinates[0].map(pt => readPoint(pt, bounds));
        if (ring.length < 4 || ring[0][0] !== ring.at(-1)[0] || ring[0][1] !== ring.at(-1)[1]) throw new Error('Polygon must have a closed ring with at least 3 vertices');
        ring.pop();
        const area = polygonArea(ring);
        const b = {bottleneck_id:validId(p.bottleneck_id, 'CNL-' + String(idx+1).padStart(3,'0'), 'bottleneck_id'), area_m2:area,
          severity:enumValue(p.severity, SEVERITY, 'Medium', 'severity'), cleared:boolValue(p.cleared), notes:asText(p.notes), coords:ring};
        if (ids.has('B:' + b.bottleneck_id)) throw new Error('Duplicate bottleneck ID: ' + b.bottleneck_id);
        ids.add('B:' + b.bottleneck_id); bottlenecks.push(b);
      } else throw new Error('Unsupported geometry: ' + g.type + ' (export points or simple polygons)');
    }
    if(sources.has('simulation') && sources.size>1) throw new Error('Do not mix simulated and unlabelled/imported features');
    const source=parsed.canalytics?.source==='simulation'||(sources.size===1&&sources.has('simulation'))?'simulation':'imported';
    if((parsed.canalytics?.source==='imported' && source==='simulation') || (parsed.canalytics?.source==='simulation' && sources.has('imported'))) throw new Error('Conflicting dataset provenance');
    return {containers, bottlenecks, source};
  }
  // RFC-style CSV quoting, escaped quotes, CRLF and quoted multiline cells.
  function parseCSV(text) {
    text = String(text).replace(/^\uFEFF/, '');
    const rows = []; let row = [], cell = '', quoted = false, closed = false;
    const pushCell = () => { row.push(cell); cell = ''; closed = false; };
    const pushRow = () => { pushCell(); if (row.some(x => x.trim())) rows.push(row); row = []; };
    for (let i=0;i<text.length;i++) {
      const c=text[i];
      if (quoted) {
        if (c === '"') { if (text[i+1] === '"') { cell+='"'; i++; } else { quoted=false; closed=true; } }
        else cell+=c;
      } else if (c === ',') pushCell();
      else if (c === '\r' || c === '\n') { if(c==='\r' && text[i+1]==='\n') i++; pushRow(); }
      else if (c === '"' && !cell && !closed) quoted=true;
      else if(c === '"' || closed) throw new Error('Invalid CSV quoting');
      else cell+=c;
    }
    if (quoted) throw new Error('Unclosed CSV quote');
    if (cell || row.length || closed) pushRow();
    return rows;
  }
  function csvCell(value) {
    // Prevent spreadsheet formulas in text fields; keep signed numeric values numeric.
    let s = String(value ?? '');
    if (/^\s*[=+@-]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s.trim())) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  }
  function joinCSV(text, containers, source, flight) {
    const rows = parseCSV(text);
    if (rows.length < 2) throw new Error('CSV has no records');
    const headers = rows.shift().map(h => h.trim().toLowerCase());
    if (new Set(headers).size !== headers.length) throw new Error('Duplicate CSV column');
    const pos = names => headers.findIndex(h => names.includes(h));
    const idCol = pos(['pin_id']);
    if (idCol < 0) throw new Error('CSV missing pin_id column');
    const updates = new Map(), known = new Map(containers.map(c=>[c.pin_id,c]));
    const unmatched = [];
    for (const row of rows) {
      if (row.length !== headers.length) throw new Error('CSV record has incorrect column count');
      const id = row[idCol].trim();
      if (!id) throw new Error('CSV missing pin ID');
      if (updates.has(id)) throw new Error('Duplicate CSV pin ID: ' + id);
      const current = known.get(id);
      if (!current) { unmatched.push(id); updates.set(id,null); continue; }
      const next = {...current};
      const read = (names) => { const i=pos(names); return i<0?'':row[i].trim(); };
      let v=read(['dataset_source']); if(v && source && v!==source) throw new Error('CSV dataset source differs from active dataset');
      v=read(['flight']); if(v && flight && v!==flight) throw new Error('CSV belongs to another flight');
      v=read(['zone_id']);
      if (v && v !== current.zone_id) throw new Error('Zone mismatch for ' + id);
      v=read(['water_present']); if(v) next.water_present=enumValue(v,WATER,'Pending','water_present');
      v=read(['larvae_confirmed','larvae_confirmed_dipper']);
      if(v) next.larvae_confirmed=enumValue(v,LARVAE,'Pending','larvae_confirmed');
      else if(next.water_present!==current.water_present) next.larvae_confirmed=next.water_present==='No'?'No':next.water_present==='Yes'?'Pending':next.water_present;
      v=read(['action_taken']); if(v) next.action_taken=enumValue(v,ACTION,'Pending','action_taken');
      for (const key of ['detected_at','inspected_at','cleared_at']) {
        const col=pos([key]);
        if(col>=0) next[key]=dateValue(row[col]);
      }
      v=read(['initial_water_present']); if(v) next.initial_water_present=enumValue(v,WATER,'Pending','initial_water_present');
      if(!['Yes','No'].includes(next.initial_water_present)&&['Yes','No'].includes(next.water_present)) next.initial_water_present=next.water_present;
      v=read(['cleared_7d','cleared_within_7d']);
      validateDates(next);
      if(v && boolValue(v)!==withinSevenDays(next)) throw new Error('7-day clearance flag disagrees with dates for '+id);
      next.cleared_7d=withinSevenDays(next);
      v=read(['notes','field_notes']); if(v) next.notes=v;
      if(next.larvae_confirmed==='Yes' && next.water_present!=='Yes') throw new Error('Larvae positive requires confirmed water for '+id);
      updates.set(id,next);
    }
    return {containers:containers.map(c=>updates.get(c.pin_id)||c),matched:[...updates.values()].filter(Boolean).length,unmatched};
  }
  return {BOUNDS,WATER,LARVAE,ACTION,ACCESS,escapeHTML,inBounds,nextId,zoneFor,polygonArea,imageBounds,dateValue,today,isCleared,withinSevenDays,setField,kpis,parseGeoJSON,parseCSV,csvCell,joinCSV};
});

const {test}=require('node:test');
const assert=require('node:assert/strict');
const C=require('../core.js');
const fs=require('node:fs');
const point=(id,props={},coordinates=[100.59522,13.71014])=>({type:'Feature',properties:{pin_id:id,...props},geometry:{type:'Point',coordinates}});
const featureCollection=(...features)=>({type:'FeatureCollection',features});
const ring=[[100.59482,13.70908],[100.59506,13.70912],[100.59509,13.70897],[100.59485,13.70893],[100.59482,13.70908]];
const polygon=(p={},coords=ring)=>({type:'Feature',properties:{bottleneck_id:'CNL-01',...p},geometry:{type:'Polygon',coordinates:[coords]}});
test('normalizes explicit false strings and unknown access safely',()=>{
  const c=C.parseGeoJSON(featureCollection(point('KLT-001',{cleared_7d:'false',water_present:'yes'}))).containers[0];
  assert.equal(c.cleared_7d,false); assert.equal(c.water_present,'Yes'); assert.equal(c.access_tier,'Unknown');
});
test('rejects duplicates, invalid IDs, conflicting observations and invalid enumerations',()=>{
  for(const f of [
    featureCollection(point('DUP'),point('DUP')),
    featureCollection(point('<bad>')),
    featureCollection(point('A',{water_present:'No',larvae_confirmed:'Yes'})),
    featureCollection(point('A',{water_present:'invalid'})),
    featureCollection(point('A',{cleared_7d:'maybe'}))
  ]) assert.throws(()=>C.parseGeoJSON(f));
});
test('boundary rejects invalid coordinates, including UTM or out-of-area points',()=>{
  for(const coords of [[0,0],[669000,1516000],['100.595',13.71],[100.56,13.71]])
    assert.throws(()=>C.parseGeoJSON(featureCollection(point('A',{},coords))),/outside pilot|invalid/);
});
test('manual pin ID collision protection',()=>{
  assert.equal(C.nextId([{pin_id:'KLT-002'},{pin_id:'KLT-001'}],'pin_id','KLT-'),'KLT-003');
});
test('grid zones derive from geometry and include boundary edge',()=>{
  assert.equal(C.zoneFor(13.71014,100.59522),'A-02');
  assert.equal(C.zoneFor(C.BOUNDS[0][0],C.BOUNDS[1][1]),'D-04');
});
test('polygon area is geographic footprint rather than arbitrary property',()=>{
  const b=C.parseGeoJSON(featureCollection(polygon({area_m2:15,cleared:'false'}))).bottlenecks[0];
  assert.ok(Math.abs(b.area_m2-446.8)<1);assert.equal(b.cleared,false);
});
test('rejects open, degenerate, crossing and unsupported polygons',()=>{
  assert.throws(()=>C.parseGeoJSON(featureCollection(polygon({},ring.slice(0,-1)))),/closed ring/);
  assert.throws(()=>C.parseGeoJSON(featureCollection(polygon({},[ring[0],ring[1],ring[0],ring[0]]))));
  assert.throws(()=>C.parseGeoJSON(featureCollection(polygon({},[ring[0],ring[2],ring[1],ring[3],ring[0]]))));
  assert.throws(()=>C.parseGeoJSON(featureCollection({...polygon(),geometry:{type:'MultiPolygon',coordinates:[[ring]]}})));
});
test('orthophoto bounds require explicit ordered WGS84 extent in pilot boundary',()=>{
  assert.deepEqual(C.imageBounds('13.70877,100.59468,13.71037,100.59648'),C.BOUNDS);
  assert.throws(()=>C.imageBounds('0,0,1,1'));
  assert.throws(()=>C.imageBounds('13.71037,100.59648,13.70877,100.59468'));
});
test('CSV parser handles BOM, commas, quotes, CRLF and line breaks',()=>{
  assert.deepEqual(C.parseCSV('\uFEFFpin_id,notes\r\nX,"a,b\n""quoted"""\r\n'),[['pin_id','notes'],['X','a,b\n"quoted"']]);
  assert.throws(()=>C.parseCSV('a,"open'));
  assert.throws(()=>C.parseCSV('a,"closed"junk'));
});
test('CSV protects formula-like cells and escapes HTML',()=>{
  assert.equal(C.csvCell('=1+1'),'"\'=1+1"');
  assert.equal(C.escapeHTML('<img src="a">'),'&lt;img src=&quot;a&quot;&gt;');
});
test('CSV normalization, unknown IDs, duplicate detection, zone checking and atomicity',()=>{
  const list=C.parseGeoJSON(featureCollection(point('X'))).containers;
  const result=C.joinCSV('pin_id,water_present,larvae_confirmed\nX,yes,pending',list);
  assert.equal(result.containers[0].water_present,'Yes');assert.equal(list[0].water_present,'Pending');
  assert.deepEqual(C.joinCSV('pin_id,water_present\nY,yes',list).unmatched,['Y']);
  assert.throws(()=>C.joinCSV('pin_id,water_present\nX,yes\nX,no',list),/Duplicate/);
  assert.throws(()=>C.joinCSV('pin_id,zone_id\nX,Z-99',list),/Zone mismatch/);
  assert.throws(()=>C.joinCSV('pin_id,water_present,larvae_confirmed\nX,yes',list),/column count/);
});
test('dataset metadata prevents mixed sources and wrong-flight CSV joins',()=>{
  assert.throws(()=>C.parseGeoJSON(featureCollection(point('X',{dataset_source:'simulation'}),point('Y',{dataset_source:'imported'}))),/mix/);
  const c=C.parseGeoJSON(featureCollection(point('X'))).containers;
  assert.throws(()=>C.joinCSV('pin_id,dataset_source,flight\nX,simulation,baseline',c,'imported','baseline'),/source/);
  assert.throws(()=>C.joinCSV('pin_id,flight\nX,post30',c,'imported','baseline'),/flight/);
});
test('clearance requires dates, inspection and completed action; after seven days is not a 7-day success',()=>{
  const c=C.parseGeoJSON(featureCollection(point('X'))).containers[0];
  assert.throws(()=>C.setField(c,'cleared',true,'2026-01-01'),/Clearance/);
  C.setField(c,'detected_at','2026-01-01');
  C.setField(c,'water_present','Yes','2026-01-02');
  C.setField(c,'action_taken','Escalated_to_Khet');
  assert.throws(()=>C.setField(c,'cleared',true,'2026-01-03'),/Clearance/);
  C.setField(c,'action_taken','Emptied');
  C.setField(c,'cleared',true,'2026-01-09');
  assert.equal(C.isCleared(c),true);assert.equal(C.withinSevenDays(c),false);
  C.setField(c,'cleared_at','2026-01-08');
  assert.equal(C.withinSevenDays(c),true);
  assert.throws(()=>C.setField(c,'cleared_at','2026-02-30'));
  C.setField(c,'action_taken','Pending');assert.equal(C.isCleared(c),false);
});
test('when previously dry site becomes wet, larvae remains pending until checked',()=>{
  const c=C.parseGeoJSON(featureCollection(point('X',{water_present:'No',larvae_confirmed:'No'}))).containers[0];
  C.setField(c,'water_present','Yes','2026-01-02');
  assert.equal(c.larvae_confirmed,'Pending');
});
test('clearance claims without dates cannot be imported',()=>{
  assert.throws(()=>C.parseGeoJSON(featureCollection(point('X',{cleared_7d:true,water_present:'Yes',action_taken:'Covered'}))),/clearance/i);
});
test('pending or inaccessible larvae checks do not dilute tested denominator; no fake precision for unverified data',()=>{
  const scenario=C.parseGeoJSON(featureCollection(point('A',{water_present:'Yes',larvae_confirmed:'Yes',detected_at:'2026-01-01',inspected_at:'2026-01-02'}),point('B',{water_present:'Yes',larvae_confirmed:'Pending',detected_at:'2026-01-01',inspected_at:'2026-01-02'}),point('C',{water_present:'Yes'})));
  const k=C.kpis(scenario,scenario,'baseline');
  assert.equal(k.verified,2);assert.equal(k.wetNow,3);assert.equal(k.tested,1);assert.equal(k.positive,1);assert.equal(k.cohort,2);
});
test('simulated fixture parses and contains no unlabelled mixed data',()=>{
  const fixture=C.parseGeoJSON(JSON.parse(fs.readFileSync('qgis/simulated_baseline.geojson','utf8')));
  assert.equal(fixture.source,'simulation');assert.equal(fixture.containers.length,10);assert.equal(fixture.bottlenecks.length,3);
});

test('triage ranks positives, unknown/wet, dry, then completed, with due-date tie break',()=>{
  const items=[
    {pin_id:'dry',water_present:'No'},
    {pin_id:'p2',water_present:'Yes',larvae_confirmed:'Yes',due_date:'2026-12-19'},
    {pin_id:'p1',water_present:'Yes',larvae_confirmed:'Yes',due_date:'2026-12-18'},
    {pin_id:'unknown',water_present:'Inaccessible'},
    {bottleneck_id:'done',severity:'High',cleared:true}
  ];
  assert.deepEqual(C.rank(items).map(x=>x.pin_id||x.bottleneck_id),['p1','p2','unknown','dry','done']);
  assert.equal(C.priority({bottleneck_id:'canal',severity:'High',cleared:false}),'High');
  assert.equal(items[0].pin_id,'dry');
});
test('GPS computes metres and true-north bearing, rejects invalid points',()=>{
  const north=C.navigation([0,0],[.001,0]),east=C.navigation([0,0],[0,.001]);
  assert.ok(Math.abs(north.distance-111.195)<.1);assert.equal(north.bearing,0);assert.equal(east.bearing,90);
  assert.throws(()=>C.navigation([91,0],[0,0]),/Invalid GPS/);
});
test('photo metadata bounds, stages, dates, distinct IDs and JPEG-only validation',()=>{
  const p={id:'P1',data_url:'data:image/jpeg;base64,/9j/AAAA',caption:'caption',captured_at:'2026-12-17',stage:'After'};
  assert.equal(C.taskFields({assigned_team:'A',due_date:'2026-12-18',evidence:[p]}).evidence[0].stage,'After');
  assert.throws(()=>C.taskFields({due_date:'2026-02-30'}),/calendar/);
  assert.throws(()=>C.taskFields({evidence:[p,p]}),/Duplicate/);
  assert.throws(()=>C.taskFields({evidence:[{...p,data_url:'data:image/svg+xml,<svg>'}]}),/JPEG/);
  assert.throws(()=>C.taskFields({evidence:[{...p,data_url:'data:image/jpeg;base64,/9j/'+'A'.repeat(C.MAX_PHOTO)}]}),/JPEG/);
});
test('evidence portable package checks source, flight and exact site geometry atomically',()=>{
  const photo={id:'P1',data_url:'data:image/jpeg;base64,/9j/AAAA',stage:'Before',captured_at:'2026-12-17'};
  const site={pin_id:'A',lat:13.709,lng:100.595,evidence:[photo]};
  const src={source:'imported',containers:[site],bottlenecks:[]};
  const target={...src,containers:[{...site,evidence:[]}]};
  const pkg=C.photoPackage(src,'baseline');
  const next=C.importPhotos(pkg,target,'baseline');
  assert.equal(next.containers[0].evidence[0].id,'P1');assert.equal(target.containers[0].evidence.length,0);
  assert.throws(()=>C.importPhotos(pkg,target,'post30'),/flight/);
  assert.throws(()=>C.importPhotos(pkg,{...target,source:'simulation'},'baseline'),/source/);
  assert.throws(()=>C.importPhotos(pkg,{...target,containers:[{...site,lat:13.71}]},'baseline'),/geometry/);
});

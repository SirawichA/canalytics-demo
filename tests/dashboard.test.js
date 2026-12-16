const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('fs'),C=require('../core.js');
const html=fs.readFileSync('index.html','utf8');
function dashboard(storage={v:null,getItem(){return this.v},setItem(k,v){this.v=v},removeItem(){this.v=null}}){
 const elements={};
 function elem(id){return elements[id]??={textContent:'',innerHTML:'',className:'',style:{},classList:{add(){},remove(){}},click(){this.handlers.click?.()},querySelectorAll(){return []},handlers:{},addEventListener(e,f){this.handlers[e]=f}}}
 const document={getElementById:elem};
 let mapHandlers={};const chain={addTo(){return this},bindTooltip(){return this},on(){return this},clearLayers(){return this},setView(){return this},fitBounds(){return this},removeLayer(){return this},addLayer(){return this},getContainer(){return {style:{}}},panTo(){return this}};
 const map={...chain,on(e,f){mapHandlers[e]=f;return this}};
 const L={map:()=>map,tileLayer:()=>chain,layerGroup:()=>chain,rectangle:()=>chain,marker:()=>chain,divIcon:()=>({}),polygon:()=>chain};
 const window={confirm:()=>true,addEventListener(){}};
 class FR{readAsText(f){this.onload({target:{result:f.content}})}}
 const src=html.split('<script>').at(-1).split('</script>')[0];
 const app=new Function('document','L','window','FileReader','setTimeout','clearTimeout','Canalytics','localStorage',src+'\nreturn {state,currentContainers,currentBottlenecks,renderAll};')(document,L,window,FR,()=>1,()=>{},C,storage);
 const click=id=>elem(id).handlers.click();
 const upload=(id,text)=>elem(id).handlers.change({target:{files:[{name:'test',content:text,size:text.length}]}});
 const geo=(features)=>upload('input-geojson-file',JSON.stringify({type:'FeatureCollection',features}));
 const csv=content=>upload('input-csv-file',content);
 return {app,elem,click,geo,csv,storage,mapHandlers,window};
}
const point=(id,props={})=>({type:'Feature',properties:{pin_id:id,...props},geometry:{type:'Point',coordinates:[100.595,13.709]}});
test('default demo loads; day-30 stable cohort instead of changing denominator',()=>{
 const d=dashboard();assert.equal(d.elem('kpi-precision').textContent,'75%');assert.equal(d.elem('kpi-clearance').textContent,'0%');
 d.click('btn-post30');assert.equal(d.elem('kpi-clearance').textContent,'83%');assert.equal(d.elem('kpi-clearance-sub').textContent,'5/6 baseline wet sites verified within 7 days');
});
test('point-only import replaces both layers, does not retain simulated canal polygons',()=>{
 const d=dashboard();d.geo([point('KLT-002',{cleared_7d:'false'})]);
 assert.equal(d.app.currentContainers().length,1);assert.equal(d.app.currentBottlenecks().length,0);assert.equal(d.app.state.scenarios.baseline.source,'imported');
 d.geo([point('bad'),point('bad')]);assert.equal(d.app.currentContainers()[0].pin_id,'KLT-002');
});
test('manual drop outside boundary rejected, inside pin never duplicates',()=>{
 const d=dashboard();d.geo([point('KLT-002')]);d.click('btn-drop-pin');d.mapHandlers.click({latlng:{lat:0,lng:0}});
 assert.equal(d.app.currentContainers().length,1);
 d.mapHandlers.click({latlng:{lat:13.709,lng:100.595}});
 assert.equal(new Set(d.app.currentContainers().map(c=>c.pin_id)).size,2);
});
test('CSV negative case, unknown and duplicate IDs do not partially mutate',()=>{
 const d=dashboard();d.geo([point('KLT-002')]);d.csv('pin_id,water_present\nKLT-002,yes\nMISSING,no');
 assert.equal(d.app.currentContainers()[0].water_present,'Pending');
 d.csv('pin_id,water_present\nKLT-002,yes');assert.equal(d.app.currentContainers()[0].water_present,'Yes');
});
test('local session persists simulation edits; imported records are not persisted without consent',()=>{
 const d=dashboard();d.click('btn-drop-pin');d.mapHandlers.click({latlng:{lat:13.709,lng:100.595}});
 assert.equal(dashboard(d.storage).app.currentContainers().length,11);
 d.geo([point('PRIVATE')]);assert.equal(d.app.currentContainers()[0].pin_id,'PRIVATE');
 assert.equal(d.app.state.unsavedImported,true);assert.notEqual(dashboard(d.storage).app.currentContainers()[0].pin_id,'PRIVATE');
});
test('opt-in persists validated imported dataset; reset asks before deleting',()=>{
 const d=dashboard();d.geo([point('PRIVATE')]);d.elem('save-imported').handlers.change({target:{checked:true}});
 const reopened=dashboard(d.storage);assert.equal(reopened.app.currentContainers()[0].pin_id,'PRIVATE');
 reopened.window.confirm=()=>false;reopened.click('btn-reset-demo');assert.equal(reopened.app.currentContainers()[0].pin_id,'PRIVATE');
 reopened.window.confirm=()=>true;reopened.click('btn-reset-demo');assert.equal(reopened.app.currentContainers().length,10);
});
test('rendered text escapes imported note markup',()=>{
 const d=dashboard();d.geo([point('X',{notes:'<img src=x onerror=alert(1)>',habitat_type:'<b>Unsafe</b>'})]);
 d.app.state.selectedType='container';d.app.state.selectedId='X';d.app.renderAll();
 const body=d.elem('inspector-body').innerHTML;assert.ok(body.includes('&lt;img'));assert.ok(body.includes('&lt;b&gt;Unsafe&lt;/b&gt;'));assert.ok(!body.includes('<img src=x'));
});

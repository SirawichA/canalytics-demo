// Static application shell only; never cache survey exports, user photos or map tiles.
const CACHE='canalytics-shell-v3';
const SHELL=['./index.html','./core.js','./ui.css'];
const CDN=[
  'https://cdn.tailwindcss.com/3.4.17',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css',
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js',
  'https://unpkg.com/lucide@0.460.0/dist/umd/lucide.min.js'
];
const shellUrls=SHELL.map(path=>new URL(path,self.registration.scope).href);
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    await cache.addAll(SHELL);
    // CDN libraries are optional. Network errors must not prevent offline field logs.
    await Promise.allSettled(CDN.map(async url=>{
      const response=await fetch(url,{mode:'no-cors',signal:AbortSignal.timeout(8000)});
      if(response.ok||response.type==='opaque')await cache.put(url,response);
    }));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const name of await caches.keys())if(name.startsWith('canalytics-shell-')&&name!==CACHE)await caches.delete(name);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url),scope=new URL(self.registration.scope);
  const navigation=req.mode==='navigate'&&url.origin===scope.origin&&(url.pathname===scope.pathname||url.pathname===new URL('./index.html',scope).pathname);
  if(!navigation&&!shellUrls.includes(req.url)&&!CDN.includes(req.url))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const key=navigation?new URL('./index.html',scope).href:req.url;
    const cached=await cache.match(key);
    // Keep a consistent shell version until the next service-worker installation.
    if(cached)return cached;
    const response=await fetch(req);
    if(response.ok||response.type==='opaque')await cache.put(key,response.clone());
    return response;
  })());
});

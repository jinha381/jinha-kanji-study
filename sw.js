const cacheName='jinha-kanji-'+new URL(self.registration.scope).pathname+'-release-1';
const files=['./','index.html','style.css','app.js','data/cards.js','manifest.webmanifest','assets/jp.ttf','assets/parts0.woff2','assets/icon.svg','assets/icon-192.png','assets/icon-512.png'];
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(c=>c.addAll(files)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const prefix='jinha-kanji-'+new URL(self.registration.scope).pathname+'-';
 for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==cacheName)await caches.delete(k);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||!event.request.url.startsWith(self.registration.scope))return;
 event.respondWith((async()=>{const cache=await caches.open(cacheName);
 if(event.request.mode==='navigate')return await cache.match('index.html')||fetch(event.request);
 return await cache.match(event.request)||fetch(event.request);})());
});

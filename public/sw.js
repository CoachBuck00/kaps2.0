// Network first; falls back to the last saved copy when offline. Database calls are not cached.
self.addEventListener('install',()=>self.skipWaiting())
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return
e.respondWith(fetch(r).then(res=>{if(res.ok){const c=res.clone();caches.open('kaps').then(k=>k.put(r,c))}return res}).catch(async()=>(await caches.match(r))||(await caches.match('/'))))})

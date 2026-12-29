/* Service worker: makes the app open offline. HTML and the manifest are network-first and always re-checked with the server (a new version shows up as soon as you are online),
   everything else is cache-first. Bump VERSION to force an update.
   It reads ONLY its own cache (never caches.match across all caches), so an older app's cached files on the same github.io address can never be served by mistake.
   Cache names start with "mfa-" and cleanup touches only those, so other apps on the same github.io address are never affected. */
const VERSION='5',CORE='mfa-core-'+VERSION,FONTS='mfa-fonts-v1';
const SHELL=['./','./index.html','./mfa.webmanifest','./icon-192.png','./icon-512.png','./icon-maskable-512.png','./apple-touch-icon.png'];
const own=r=>caches.open(CORE).then(c=>c.match(r));
self.addEventListener('install',e=>{e.waitUntil(caches.open(CORE).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('mfa-')&&k!==CORE&&k!==FONTS).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.origin===location.origin){
    if(u.searchParams.has('chk')){e.respondWith(fetch(r,{cache:'no-store'}));return;}  /* the app's own "is there a newer version" check: always from the network, never cached */
    if(r.mode==='navigate'){
      e.respondWith(fetch(r,{cache:'no-cache'}).then(x=>{if(x.ok){const c=x.clone();caches.open(CORE).then(k=>k.put('./index.html',c))}return x}).catch(()=>own('./index.html')));
      return;
    }
    if(u.pathname.endsWith('.webmanifest')){
      e.respondWith(fetch(r,{cache:'no-cache'}).then(x=>{if(x.ok){const c=x.clone();caches.open(CORE).then(k=>k.put(r,c))}return x}).catch(()=>own(r)));
      return;
    }
    e.respondWith(own(r).then(h=>h||fetch(r).then(x=>{if(x.ok){const c=x.clone();caches.open(CORE).then(k=>k.put(r,c))}return x})));
    return;
  }
  if(u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com'){
    e.respondWith(caches.open(FONTS).then(c=>c.match(r).then(h=>{const n=fetch(r).then(x=>{if(x.ok||x.type==='opaque')c.put(r,x.clone());return x}).catch(()=>h);return h||n})));
  }
});

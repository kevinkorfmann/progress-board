// answers every request below this folder with the decrypted content of NAME.enc
const SCOPE = new URL('./', self.location).pathname, GATE = [SCOPE, SCOPE + 'index.html', SCOPE + 'sw3.js', SCOPE + 'sw.js', SCOPE + 'salt.txt'];
const SHARED = {"detail": "h2"};
const MIME = { js: 'text/javascript', html: 'text/html; charset=utf-8', json: 'application/json', css: 'text/css', png: 'image/png', jpg: 'image/jpeg', svg: 'image/svg+xml' };
let KEY = null, HKEY = null;
function idbKey(name) { return new Promise((res, rej) => { const r = indexedDB.open('wc', 1); r.onupgradeneeded = () => r.result.createObjectStore('k');
  r.onsuccess = () => { const g = r.result.transaction('k').objectStore('k').get(name); g.onsuccess = () => res(g.result || null); g.onerror = () => rej(g.error); }; r.onerror = () => rej(r.error); }); }
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('message', e => { if (e.data === 'newkey') KEY = HKEY = null; });
self.addEventListener('fetch', e => { const u = new URL(e.request.url); if (u.origin !== self.location.origin || !u.pathname.startsWith(SCOPE) || GATE.includes(u.pathname) || u.pathname.startsWith(SCOPE + 'd/')) return;
  e.respondWith((async () => { try { if (!KEY) KEY = await idbKey('key'); if (!HKEY) HKEY = await idbKey('hkey'); if (!KEY || !HKEY) throw 0;
      let path = u.pathname; if (path.endsWith('/')) path += 'index.html';
      let rel = decodeURIComponent(path.slice(SCOPE.length)); const m = rel.match(/^[^\/]+\/([^\/]+)\/(.*)$/); if (m && SHARED[m[1]]) rel = SHARED[m[1]] + '/' + m[1] + '/' + m[2];
      const h = hex(await crypto.subtle.sign('HMAC', HKEY, new TextEncoder().encode(rel))).slice(0, 40);
      const r = await fetch(SCOPE + 'd/' + h.slice(0, 2) + '/' + h.slice(2) + '.enc', { cache: 'default' }); if (!r.ok) return new Response('', { status: 404 });
      const b = new Uint8Array(await r.arrayBuffer()), pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12) }, KEY, b.subarray(12));
      return new Response(pt, { headers: { 'Content-Type': MIME[path.split('.').pop()] || 'application/octet-stream', 'Cache-Control': 'no-store' } });
    } catch (err) { return e.request.mode === 'navigate' ? Response.redirect(SCOPE + '?locked', 302) : new Response('', { status: 403 }); } })()); });

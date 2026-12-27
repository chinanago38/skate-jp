/* 実況タイムラインの通知だけ（2026-12-20）。ページの読み込みには手を出さない・何も溜めない。fetch の横取りを足さないこと */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('push', function (e) {
  var d = {}; try { d = e.data.json(); } catch (x) {}
  // 音を出す・出さない（12/20 運営者）：登録した人のスマホの中の小さい覚え書き（/jikkyo/sound）だけを見る
  e.waitUntil(caches.open('jkp').then(function (c) { return c.match('/jikkyo/sound'); }).then(function (r) { return r ? r.text() : 'on'; }).catch(function () { return 'on'; }).then(function (v) { return self.registration.showNotification(d.t || '実況タイムライン', { body: d.b || '新しい情報が入りました。', icon: '/assets/icon-192.png', tag: d.g || 'jk', renotify: true, silent: v === 'off', lang: 'ja', data: { u: d.u || '/' } }); }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var u = new URL((e.notification.data || {}).u || '/', self.location.origin); if (u.origin !== self.location.origin) return;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (cs) {
    for (var i = 0; i < cs.length; i++) if (new URL(cs[i].url).pathname === u.pathname) { if (u.hash) cs[i].postMessage({ jkp: u.hash }); return cs[i].focus(); }
    return self.clients.openWindow(u.href);
  }));
});

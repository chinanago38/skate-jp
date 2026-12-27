/* 実況タイムラインの通知の登録（2026-12-20）。作り：D:/claudecode-work/jikkyo-common/push。行事の一覧と公開の鍵は up.js が events.json から入れる */
(function () {
  'use strict'; if (window.__jkp) return; window.__jkp = 1;
  var D = document, W = window, N = navigator, KEY = 'BG7B55HRJjMIADbVXSdosrSuBht7sEI3qP9KxsgwZXX-KFIbST6OtkGyatcZjLphe42aEzJLzTE3pTK6ZUg1dOY', EV = [{"id":"t-skt","name":"スケートの知らせ","page":"/","end":"2027-12-31"}], UA = N.userAgent, API = '/jikkyo/push.php', BT = "🔔 スケートの知らせを受け取る";
  var ios = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && N.maxTouchPoints > 1), home = N.standalone === true || (W.matchMedia && matchMedia('(display-mode: standalone)').matches);
  var can = 'serviceWorker' in N && 'PushManager' in W && 'Notification' in W;
  /* アプリの中のブラウザ。iPhone のアプリの中はどれも「Safari/」の字が無い。Android は、通知が使える物は止めない */
  var X = /Twitter/i.test(UA), INA = /Line\/|FBAN|FBAV|Instagram|MicroMessenger|BytedanceWebview|musical_ly|Twitter|; wv\)/i.test(UA), app = ios ? !home && (INA || !/Safari\//.test(UA)) : INA && !can;
  function st(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; }
  if (can) N.serviceWorker.addEventListener('message', function (e) { if (e.data && e.data.jkp) location.hash = e.data.jkp; });
  /* 通知から開いた時（#jk-…）：あとから入る物で場所がずれたら、触っていない間だけ合わせ直す */
  if (/^#jk-[a-z]+$/.test(location.hash)) { var mv = 0; ['touchstart', 'wheel', 'keydown', 'pointerdown'].forEach(function (t) { addEventListener(t, function () { mv = 1; }, { passive: true, once: true }); }); [700, 2000].forEach(function (t) { setTimeout(function () { var e = !mv && D.getElementById(location.hash.slice(1)); if (e && Math.abs(e.getBoundingClientRect().top) > 60) e.scrollIntoView({ block: 'start', behavior: 'instant' }); }, t); }); }
  /* 置く所：大きい札（いちばん新しい情報）の箱のすぐ下 */
  var fl = D.querySelector('[data-part="flash"],[data-part="top"]'), at = D.querySelector("#new-box"), slot = D.getElementById('sm-push') /* 12/23 サンタの地図のそば（/live/santa/ と /live/ の一番上） */; if (!at && !slot) return;
  /* 12/24 投票・通知の置き場が表の箱（data-part）の中に入っているページは、表の書き直しで一緒に消える。先に箱の外（すぐ後ろ）へ出す */
  ['jv-bell', 'jv-vote'].forEach(function (i) { var e = D.getElementById(i), h = e && e.closest('[data-part]'); if (h) h.parentNode.insertBefore(e, h.nextSibling); });
  var PG = slot ? '/live/santa/' : window.JKPG || location.pathname;
  var today = new Date(Date.now() + 324e5).toISOString().slice(0, 10), LIVE = EV.filter(function (x) { return x.end >= today; }), me = LIVE.filter(function (x) { return x.page === PG; })[0], first = me || LIVE[0]; if (!first || (slot && !me)) return;
  /* 12/23 grp＝1つの行事で、届く時刻を選べる物（サンタ）。その行事の面では先頭に並べ、ほかの面の一覧には出さない（選んでいる人には出す） */
  var GR = me && me.grp ? LIVE.filter(function (x) { return x.grp === me.grp; }) : []; LIVE = GR.concat(LIVE.filter(function (x) { return GR.indexOf(x) < 0 && (!x.grp || mine().indexOf(x.id) >= 0); })); if (GR.length) BT = '🔔 ' + me.btn; else if (first.grp) first = LIVE[0];
  { var l = D.querySelector('link[rel=manifest]') || D.createElement('link'); l.rel = 'manifest'; l.href = '/jikkyo/app-' + first.id + '.json'; D.head.appendChild(l); }
  function el(t, c, x) { var e = D.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  D.head.appendChild(el('style', '', '.jkp{box-sizing:border-box;max-width:940px;margin:10px auto 14px;padding:10px;border:2px solid #f5b800;border-radius:12px;background:#fffbea;color:#13233f;font-size:1rem;line-height:1.6;text-align:left}.jkp *{box-sizing:border-box;max-width:none}.jkp p{margin:6px 0 0;padding:0;color:#13233f;font-size:1rem}.jkp button{display:block;width:100%;min-height:56px;margin:0;padding:8px 12px;border:0;border-radius:10px;background:#0b3d7a;color:#fff;font:inherit;font-size:1.15rem;font-weight:800;line-height:1.35;cursor:pointer;touch-action:manipulation;word-break:auto-phrase;text-wrap:balance}.jkp button[disabled]{opacity:.6}.jkp button.s{background:#fff;color:#0b3d7a;border:2px solid #0b3d7a;min-height:48px;margin-top:10px;font-size:1rem}.jkp button.a{margin-top:8px}.jkp small{display:block;margin:6px 0 0;font-size:.88rem;color:#13233f}.jkp small a{color:#0b3d7a;text-decoration:underline}.jkp .k{display:block;width:auto;height:auto;float:none;margin:0;font-size:1.1rem;font-weight:800;color:#14662f}.jkp label{display:flex;gap:10px;align-items:flex-start;margin:8px 0 0;padding:10px;border:1px solid #c9d6e8;border-radius:10px;background:#fff;color:#13233f;cursor:pointer}.jkp input{flex:none;width:22px;height:22px;margin:2px 0 0}.jkp label b{display:block}.jkp ol{margin:8px 0 0;padding:0 0 0 1.5em;list-style:decimal}.jkp ol li{margin:6px 0;padding:0;border:0;font-size:1rem;color:#13233f}.jkp li:before{content:none}.jkp .n{font-weight:800;color:#0b3d7a;text-align:center}.jkp .m{font-weight:700;color:#b00020}.jkp .u{word-break:break-all;user-select:all;-webkit-user-select:all}'));
  var box = el('div', 'jkp google-anno-skip google-auto-ads-ignore'), msg = null, CNT = 0; box.id = 'jk-push'; if (slot) slot.appendChild(box); else at.parentNode.insertBefore(box, at.nextSibling);
  /* 共有（12/22）：LINE・X・リンクのコピー。押した時だけ相手のサイトが開く。投票の箱は通知のすぐ下に入るので、これはその下に出る */
  (function () { if (D.getElementById('jk-share')) return; var u = location.origin + location.pathname, t = D.title.split('｜')[0], s = el('div', 'jks google-anno-skip google-auto-ads-ignore'); s.id = 'jk-share';
    D.head.appendChild(el('style', '', '.jks{box-sizing:border-box;max-width:940px;margin:10px auto 14px;display:grid;grid-template-columns:repeat(3,1fr);gap:8px;text-align:center}.jks p{grid-column:1/-1;margin:0;padding:0;font-size:1rem;font-weight:700;color:inherit}.jks a,.jks button{box-sizing:border-box;display:flex;align-items:center;justify-content:center;width:100%;min-height:48px;margin:0;padding:6px;border:2px solid #0b3d7a;border-radius:10px;background:#fff;color:#0b3d7a;font:inherit;font-size:1rem;font-weight:800;line-height:1.3;text-decoration:none;touch-action:manipulation;cursor:pointer}'));
    function lk(n, h) { var x = el('a', '', n); x.href = h; x.target = '_blank'; x.rel = 'noopener nofollow'; s.appendChild(x); } s.appendChild(el('p', '', 'このページを共有する')); lk('LINE', 'https://line.me/R/share?text=' + encodeURIComponent(t + ' ' + u)); lk('X', 'https://twitter.com/intent/tweet?text=' + encodeURIComponent(t) + '&url=' + encodeURIComponent(u));
    var b = el('button', '', 'リンクをコピー'); b.type = 'button'; b.addEventListener('click', function () { var ok = function () { b.textContent = 'コピーしました'; setTimeout(function () { b.textContent = 'リンクをコピー'; }, 2500); }, ng = function () { W.prompt('このリンクをコピーしてください', u); }; if (N.clipboard && N.clipboard.writeText) N.clipboard.writeText(u).then(ok, ng); else ng(); }); s.appendChild(b); box.parentNode.insertBefore(s, box.nextSibling); })();
  function num(n) { CNT = typeof n === 'number' && n >= 10 ? n : 0; var p = box.querySelector('.n'); if (p) { p.textContent = CNT ? 'いま' + CNT.toLocaleString('ja-JP') + '人が登録しています' : ''; p.hidden = !CNT; } } // 10人になるまで出さない（受け口も数を返さない）
  function nl() { var p = el('p', 'n'); p.hidden = true; return p; }
  function bt(c, t, f) { var b = el('button', c, t); b.type = 'button'; b.setAttribute('data-google-vignette', 'false'); b.addEventListener('click', f); return b; }
  function note(t) { var s = el('small', '', "スケート.jp に、スケートの新しい記事や公式の発表が入った時に、スマホやパソコンへお知らせします。多くて週に1回です。夜9時〜朝7時は送りません。いつでも止められます。名前やメールは聞きません。"), a = el('a', '', '預かる物のくわしい説明'); a.href = "/privacy/#push"; if (GR.length) s.textContent = t + '送るのは、選んだ時刻だけです。いつでも止められます。名前やメールは聞きません。'; s.appendChild(a); return s; }
  function say(t, good, list) { if (!msg) { msg = el('div'); msg.setAttribute('role', 'status'); box.insertBefore(msg, box.querySelector('small')); } msg.textContent = ''; if (t) msg.appendChild(el('p', good ? '' : 'm', t)); if (list) { var o = el('ol'); list.forEach(function (x) { o.appendChild(el('li', '', x)); }); msg.appendChild(o); } }
  function out() { // アプリの中：リンクをコピーして、Safari・Chrome で開いてもらう
    var w = ios ? 'Safari' : 'Chrome'; say((X ? 'X' : /Line\//i.test(UA) ? 'LINE' : 'このアプリ') + ' の中では登録できません。' + w + ' で開いてから押してください。', 0, ['下の「リンクをコピー」を押す', w + ' を開いて、アドレスの所に貼り付けて開く', '開いたページで、もう一度「' + BT + '」を押す']);
    var u = location.origin + location.pathname, c = bt('s', 'リンクをコピー', function () { var ok = function () { c.textContent = '✓ コピーしました'; }, ng = function () { var t = el('textarea'), r = false; t.value = u; t.readOnly = true; t.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px'; D.body.appendChild(t); t.focus({ preventScroll: true }); t.setSelectionRange(0, u.length); try { r = D.execCommand('copy'); } catch (e) {} t.remove(); if (r) ok(); else { c.textContent = '長く押してコピーしてください'; if (!msg.querySelector('.u')) msg.appendChild(el('p', 'u', u)); } }; if (N.clipboard && N.clipboard.writeText) N.clipboard.writeText(u).then(ok, ng); else ng(); });
    msg.appendChild(c); msg.appendChild(el('small', '', 'アプリのメニューに「' + (ios ? 'Safari で開く' : 'ブラウザで開く') + '」があれば、それでも開けます。'));
  }
  function post(j) { return fetch(API, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(j) }).then(function (r) { return r.json(); }).then(function (r) { if (!r.ok) throw new Error(r.why || 'ng'); num(r.n); return r; }); }
  function mine() { return (st('jkp-m') || '').split(',').filter(Boolean); }
  function send(s, m) { var k = s.toJSON().keys; return post({ a: 'sub', e: s.endpoint, p: k.p256dh, k: k.auth, m: m, x: st('jkp-x') === '1' ? 1 : 0 }).then(function () { st('jkp-m', m.join(',')); st('jkp-d', String(Date.now())); }); }
  function raw(s) { s = atob(s.replace(/-/g, '+').replace(/_/g, '/')); var a = new Uint8Array(s.length), i; for (i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
  var DENY = ios ? '通知が止められています。iPhone の「設定」→「通知」→ このアイコンの名前で、通知を許可してください。' : '通知が止められています。アドレスの左の印を押す →「権限」→「通知」を許可にして、もう一度押してください。';
  function pick() { return [].filter.call(box.querySelectorAll('input[value]'), function (i) { return i.checked; }).map(function (i) { return i.value; }); }
  function off() {
    box.textContent = ''; msg = null; var rest = LIVE.filter(function (x) { return x !== first; }), b = bt('', BT, function () {
      if (app) return out();
      if (ios && !home) return say('iPhone は、ホーム画面に足すと通知を受け取れます（iOS 16.4 以上）。', 0, ['「共有」の印（□に↑。見えない時は「…」の中）を押す', '「ホーム画面に追加」を押す', 'ホーム画面にできたアイコンから開いて、もう一度このボタンを押す']);
      if (!can) return say('このブラウザでは通知を使えません。Chrome か Safari で開いてください。');
      if (Notification.permission === 'denied') return say(DENY);
      var want = GR.length ? pick() : [first.id]; if (!want.length) return say('届く時刻を1つ以上選んでください。');
      b.disabled = true; say('');
      Promise.resolve(Notification.requestPermission()).then(function (p) {
        if (p !== 'granted') throw new Error(p === 'denied' ? 'deny' : 'close');
        return N.serviceWorker.register('/jikkyo/sw.js', { scope: '/jikkyo/', updateViaCache: 'none' }).then(function (g) { var w = g.installing || g.waiting || g.active; return !w || w.state === 'activated' ? g : new Promise(function (ok) { w.addEventListener('statechange', function () { if (w.state === 'activated') ok(g); }); }); }).then(function (r) { return r.pushManager.getSubscription().then(function (s) { return s || r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: raw(KEY) }); }); });
      }).then(function (s) { return send(s, want).then(function () { on(s); }, function (e) { return s.unsubscribe().then(function () { throw e; }); }); }).catch(function (e) { b.disabled = false; if (e.message === 'close' && !ios && /Android/i.test(UA)) return say('まだ登録できていません。「許可」の画面が出なかった時は、次の順でお試しください。', 0, ['画面の左上に「×」がある時は、右上の「︙」→「Chrome で開く」を押す（アプリの中の画面では、許可の画面が出ないことがあります）', '開き直したページで、もう一度「' + BT + '」を押して「許可」を選ぶ', 'それでも出ない時は、スマホの「設定」→「アプリ」→「Chrome」→「通知」をオンにする']); say(e.message === 'deny' ? DENY : e.message === 'close' ? '許可の画面が閉じられました。受け取る時は、もう一度押して「許可」を選んでください。' : '登録できませんでした。少し後で、もう一度押してください。'); });
    });
    if (GR.length) { var NX = GR.filter(function (x) { return !x.by || Date.now() < Date.parse(x.by); }).sort(function (x, y) { return x.by < y.by ? -1 : 1; }), df = NX.indexOf(me) >= 0 ? me : NX[NX.length - 1]; box.hidden = !NX.length; box.appendChild(b); box.appendChild(el('p', '', '届く時刻（いくつでも選べます）')); NX.forEach(function (x) { var l = el('label'), i = el('input'), t = el('span'); i.type = 'checkbox'; i.value = x.id; i.checked = x === df; t.appendChild(el('b', '', x.name)); t.appendChild(D.createTextNode(x.say || '')); l.appendChild(i); l.appendChild(t); box.appendChild(l); }); box.appendChild(nl()); num(CNT); if (me.grp === 'santa') /* サンタだけの文。ほかの時刻を選べる通知では出さない（12/24） */ box.appendChild(el('p', '', '公式の地図で、ちんあなご編集部が確かめた場所をお知らせします。NORAD からの通知ではありません。')); return box.appendChild(note('')); }
    box.appendChild(b); box.appendChild(nl()); num(CNT); box.appendChild(note(first.name + 'の新しい情報をスマホにお知らせします。' + (rest.length ? 'ほかの行事は、その行事のページで受け取れます。' : '')));
  }
  function on(s, t) { box.hidden = false;
    box.textContent = ''; msg = null; box.appendChild(el('p', 'k', '🔔 通知を登録しました')); box.appendChild(nl()); num(CNT);
    function change(m, t) { [].forEach.call(box.querySelectorAll('input,button'), function (i) { i.disabled = true; }); send(s, m).then(function () { on(s, t); }, function () { on(s); say('替えられませんでした。少し後でもう一度お試しください。'); }); }
    var cur = mine(), live = LIVE.filter(function (x) { return cur.indexOf(x.id) >= 0; });
    if (me && (!me.by || Date.now() < Date.parse(me.by)) && !(GR.length ? GR : [me]).some(function (x) { return cur.indexOf(x.id) >= 0; })) box.appendChild(bt('a', GR.length ? BT : '🔔 ' + me.name + 'の通知も受け取る', function () { change(cur.concat(me.id), '「' + me.name + '」を足しました。'); }));
    /* 12/24 運営者「受け取る行事の一覧は長いので書かない」：出すのは今のページの行事だけ。ほかの行事の登録は残したまま（その行事のページで受け取る・外す） */
    var addB = !!box.querySelector('button.a'), rows = GR.length ? (addB ? [] : GR.filter(function (x) { return !x.by || Date.now() < Date.parse(x.by) || cur.indexOf(x.id) >= 0; })) /* 足すボタンがある間は時刻を出さない（長くなるため） */ : LIVE.filter(function (x) { return x.page === PG && cur.indexOf(x.id) >= 0; });
    if (GR.length && rows.length) box.appendChild(el('p', '', '届く時刻（いくつでも選べます）'));
    rows.forEach(function (x) {
      var l = el('label'), i = el('input'), t = el('span'); i.type = 'checkbox'; i.value = x.id; i.checked = cur.indexOf(x.id) >= 0; t.appendChild(el('b', '', x.name + (GR.length ? '' : 'の通知を受け取る'))); if (GR.length && x.say) t.appendChild(D.createTextNode(x.say)); l.appendChild(i); l.appendChild(t); box.appendChild(l);
      i.addEventListener('change', function () { if (!i.checked && live.length < 2) { i.checked = true; return say('全部やめる時は、下の「通知を止める」を押してください。'); } change(i.checked ? cur.concat(x.id) : cur.filter(function (y) { return y !== x.id; }), '「' + x.name + '」を' + (i.checked ? '足しました。' : '外しました。')); });
    });
    if (W.caches) { var sl = el('label'), si = el('input'), sp = el('span'); si.type = 'checkbox'; si.checked = st('jkp-s') !== 'off'; sp.appendChild(el('b', '', '通知の音を出す')); sp.appendChild(D.createTextNode('外すと、音を出さずに届きます（スマホの設定が先になります）。')); sl.appendChild(si); sl.appendChild(sp); box.appendChild(sl);
      si.addEventListener('change', function () { var v = si.checked ? 'on' : 'off'; caches.open('jkp').then(function (c) { return c.put('/jikkyo/sound', new Response(v)); }).then(function () { st('jkp-s', v); say(v === 'on' ? '音を出す設定にしました。' : '音を出さない設定にしました。', 1); }, function () { si.checked = !si.checked; say('替えられませんでした。'); }); }); }
    box.appendChild(bt('s', '通知を止める', function () { var b = this; b.disabled = true; post({ a: 'unsub', e: s.endpoint }).catch(function () {}).then(function () { return s.unsubscribe(); }).then(function () { st('jkp-m', ''); off(); say('通知を止めました。', 1); }, function () { b.disabled = false; say('止められませんでした。もう一度押してください。'); }); }));
    box.appendChild(note('')); if (t) say(t, 1);
  }
  off();
  (function ask() { fetch(API + '?a=n').then(function (r) { return r.json(); }).then(function (j) { num(j.n); }).catch(function () {}); })();
  if (can && Notification.permission === 'granted') N.serviceWorker.getRegistration('/jikkyo/').then(function (r) { return r && r.pushManager.getSubscription(); }).then(function (s) { if (!s) return; on(s); var m = mine(); if (m.length && Date.now() - +(st('jkp-d') || 0) > 864e5) send(s, m).catch(function () {}); }).catch(function () {});
})();

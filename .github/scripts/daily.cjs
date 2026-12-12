'use strict';
// スケート.jp の毎朝の更新（GitHub Actions・Claude は使わない）
//   1. ISU の大会一覧（日程・会場・結果のコード）、ISU の公式結果、日本スケート連盟の新着（フィギュア）を読む
//   2. data/live.json（取れた事実）を更新する。事実が変わらなければ書かない（日付だけの書き換えはしない）
//   3. 面の data-live の欄を差し替え、中身が変わった面だけ sitemap の lastmod を今日にする
//   4. 変わった URL を data/changed.txt に書く（workflow が IndexNow に送る）
//   ISU の一覧が1件も読めなければ失敗で終わる（Actions が赤になり、tower-board の report-all.js が拾う）
const fs = require('node:fs'), path = require('node:path');
const S = require('./src.cjs'), R = require('./render.cjs');
const ROOT = process.env.SITE_ROOT ? path.resolve(process.env.SITE_ROOT) : path.resolve(__dirname, '..', '..');
const SITE = 'https://xn--rckp0c1m.jp/';
const read = (f, d) => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')); } catch { return d; } };
const write = (f, v) => { fs.mkdirSync(path.dirname(path.join(ROOT, f)), { recursive: true }); fs.writeFileSync(path.join(ROOT, f), v); };
const fileOf = p => p === '/' ? 'index.html' : p.slice(1) + 'index.html';
// ISU の一覧のカードに出ない大会（開催中のカードなど）の予備。ISU のカレンダーと結果の目次で確かめ済み
const BASE = [
  { name: 'Grand Prix NHK Trophy 2026', start: '2026-11-27', end: '2026-11-29', city: 'Tokyo', nat: 'JPN', code: 'gpjpn2026' },
  // 2026-12-12 ISU の一覧は開催初日（12/10）にグランプリファイナルのカードを外した。日程は 11/28 の一覧で確かめ済み（重慶・12/10〜12/12）
  { name: 'Grand Prix Final 2026', start: '2026-12-10', end: '2026-12-12', city: 'Chongqing', nat: 'CHN', code: 'gpf2026' },
];

(async () => {
  const today = R.todayJST();
  const old = read('data/live.json', { events: [], results: {}, news: [], notes: [] });
  let events = await S.events();
  if (!events.length) throw new Error('ISU の大会一覧から大会が1件も読めなかった');
  for (const b of BASE) if (!events.some(e => e.code === b.code)) events.push(b);
  // ISU の一覧から消えた大会でも、前に持っていた日程の「開始日〜終了日＋1日」の間は残す（開催中の大会が「今週の大会」から消えるのを防ぐ）。過ぎた大会は今までどおり外れる
  const dayAfter = R.todayJST(new Date(Date.now() - 864e5));
  for (const o of (old.events || [])) if (o.code && o.end >= dayAfter && !events.some(e => e.code === o.code)) { events.push(o); console.log('一覧に無いが日程どおり残した: ' + o.name); }
  events.sort((a, b) => a.start.localeCompare(b.start));
  const notes = [...(old.notes || [])];
  // 日程・会場の変更はお知らせに残す
  for (const e of events) { const p = (old.events || []).find(x => x.code && x.code === e.code); if (p && (p.start !== e.start || p.end !== e.end || p.city !== e.city)) notes.push({ date: today, text: R.evJa(e) + 'の日程・会場が ISU の大会一覧で ' + R.jrange(e.start, e.end) + '・' + e.city + ' になりました。' }); }
  // 結果：始まった大会だけ。総合が出そろって終わりから3日を過ぎた大会は読み直さない
  const results = { ...(old.results || {}) };
  const settle = R.todayJST(new Date(Date.now() - 3 * 864e5));
  for (const e of events) {
    if (!e.code || e.start > today) continue;
    const prev = results[e.code];
    if (prev && Object.values(prev.cats).every(c => c.final) && e.end < settle) continue;
    const res = await S.results(e).catch(err => { console.error('結果', e.code, err.message); return null; });
    if (!res) continue;
    const wasFinal = prev ? Object.values(prev.cats).filter(c => c.final).length : 0, nowFinal = Object.values(res.cats).filter(c => c.final).length;
    if (nowFinal > wasFinal) notes.push({ date: today, text: R.evJa(e) + 'の結果（' + Object.entries(res.cats).filter(([, c]) => c.final).map(([k]) => ({ men: '男子', women: '女子', pairs: 'ペア', dance: 'アイスダンス' })[k] || 'ジュニア').filter((v, i, a) => a.indexOf(v) === i).join('・') + '）を載せました。' });
    results[e.code] = res;
  }
  let news = old.news || [];
  try { const n = await S.jsfNews(); if (n.length) news = n.slice(0, 20); } catch (err) { console.error('連盟の新着', err.message); }
  const facts = { events, results, news, notes: notes.slice(-30) };
  const same = JSON.stringify(facts) === JSON.stringify({ events: old.events, results: old.results, news: old.news, notes: old.notes });
  const live = { ...facts, updated: same && old.updated ? old.updated : today };
  if (!same) write('data/live.json', JSON.stringify(live, null, 1) + '\n');

  // 面の欄を差し替える
  const bl = R.blocks(live, today);
  const lastmod = read('data/lastmod.json', {});
  const changed = [];
  for (const p of Object.keys(R.PAGES)) {
    const f = path.join(ROOT, fileOf(p));
    if (!fs.existsSync(f)) continue;
    const html = fs.readFileSync(f, 'utf8'), next = R.apply(html, bl);
    if (next !== html) { fs.writeFileSync(f, next); lastmod[p] = today; changed.push(p); }
  }
  if (changed.length) {
    write('data/lastmod.json', JSON.stringify(lastmod, null, 1) + '\n');
    const paths = [...fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => new URL(m[1]).pathname);
    write('sitemap.xml', R.sitemap(SITE, paths, lastmod));
  }
  write('data/changed.txt', changed.map(p => new URL(p, SITE).href).join('\n') + (changed.length ? '\n' : ''));
  console.log('大会 ' + events.length + '・結果あり ' + Object.keys(results).length + '・連盟の新着 ' + news.length + '・事実 ' + (same ? '変わらず' : '更新') + '・変わった面 ' + changed.length);
})().catch(e => { console.error('失敗:', e.message); process.exit(1); });

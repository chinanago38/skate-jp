'use strict';
// 公式の元を読む（ISU の大会一覧・ISU の結果・日本スケート連盟の新着）。取れた事実だけを返す。推測で埋めない。
//   取得は curl（日本スケート連盟は node の fetch が通らないことがある）。名乗る UA は bot。1本ごとに1秒あける
const { execFileSync } = require('node:child_process');
const UA = 'chinanago-henshubu-bot (skate-jp; daily update; +https://xn--rckp0c1m.jp/about/)';
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function get(url) {
  await sleep(1000);
  const out = execFileSync('curl', ['-sL', '--max-time', '40', '-A', UA, '-w', '\n__HTTP__%{http_code}', url], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const i = out.lastIndexOf('\n__HTTP__');
  return { status: Number(out.slice(i + 9)), body: out.slice(0, i) };
}
const ent = s => String(s).replace(/&#x27;/g, "'").replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();

// 結果のコードが一覧の埋め込みデータで取れない大会の予備（ISU の結果の住所で確かめ済み・2026-11-28）
const CODE_FALLBACK = {
  "Junior Grand Prix Xi'An 2026": 'jgpchn2026', 'Junior Grand Prix Ljubljana 2026': 'jgpslo2026', 'NHK Trophy 2026': 'gpjpn2026',
  'European Championships 2027': 'ec2027', 'World Team Trophy 2027': 'wtt2027',
};
// ISU の大会一覧（フィギュアスケート）。カードの日付（競技の日程）・名前・都市・国、埋め込みデータの結果コード
async function events() {
  const r = await get('https://isu-skating.com/en/figure-skating/events/');
  if (r.status !== 200) throw new Error('ISU の大会一覧 HTTP ' + r.status);
  const h = r.body, J = h.replace(/\\"/g, '"');
  const odf = {};
  for (const m of J.matchAll(/"name":"([^"]+)","from_date":"[^"]+","to_date":"[^"]+"[\s\S]{0,400}?"city":"([^"]*)"[\s\S]{0,300}?"odf_code":"([^"]*)"/g)) odf[ent(m[1]) + '|' + ent(m[2])] = m[3];
  const out = [];
  for (const m of h.matchAll(/>(\d\d)\.(\d\d)-(\d\d)\.(\d\d), (\d{4})<\/h5><\/div><h3[^>]*>([^<]+)<\/h3>[\s\S]{0,400}?<span class="text-xs[^"]*">([^<]+) \/ ([A-Z0-9]{3})<\/span>/g)) {
    const name = ent(m[6]).replace(/^ISU Figure Skating /, ''), city = ent(m[7]);
    // 年をまたぐ大会（12月→1月）は終わりの年を1つ上げる
    const y = Number(m[5]), endY = Number(m[4]) < Number(m[2]) ? y + 1 : y;
    const code = odf[ent(m[6]) + '|' + city] || CODE_FALLBACK[name.replace(/^Grand Prix /, '')] || CODE_FALLBACK[name] || '';
    out.push({ name, start: y + '-' + m[2] + '-' + m[1], end: endY + '-' + m[4] + '-' + m[3], city, nat: m[8], code });
  }
  return out;
}
// 季節の文字（2026/27 → season2627）
const seasonDir = start => { const [y, mo] = start.split('-').map(Number); const a = mo >= 7 ? y : y - 1; return 'season' + String(a).slice(2) + String(a + 1).slice(2); };
const CATS = { CAT001: 'men', CAT002: 'women', CAT003: 'pairs', CAT004: 'dance', CAT005: 'jmen', CAT006: 'jwomen', CAT007: 'jpairs', CAT008: 'jdance' };
// ISU の結果（大会の目次 → 種目ごとの総合）。まだ無ければ null
async function results(ev) {
  if (!ev.code) return null;
  const base = 'https://results.isu.org/results/' + seasonDir(ev.start) + '/' + ev.code + '/';
  const idx = await get(base + 'index.htm');
  if (idx.status !== 200) return null;
  const cats = {};
  const present = [...new Set([...idx.body.matchAll(/(CAT\d{3})RS\.htm/g)].map(m => m[1]))];
  for (const c of present) {
    const r = await get(base + c + 'RS.htm');
    if (r.status !== 200) continue;
    const t = r.body.replace(/[\r\n\t]+/g, ' ');
    const label = (t.match(/<tr class="caption2"><td>([^<]+)<\/td>/) || [])[1] || c;
    const rows = [];
    for (const m of t.matchAll(/<tr class="Line[12][A-Za-z]*">\s*<td>([^<]*)<\/td>\s*<td class="CellLeft">(?:<a[^>]*>)?([^<]+)(?:<\/a>)?<\/td>\s*<td><table><tr[^>]*>[\s\S]*?<td>([A-Z0-9]{3,4})<\/td><\/tr><\/table><\/td>\s*<td>([^<]*)<\/td>\s*<td>([^<]*)<\/td>\s*<td>([^<]*)<\/td>/g)) {
      rows.push({ pl: ent(m[1]), name: ent(m[2]), nat: m[3], pts: ent(m[4]), s1: ent(m[5]), s2: ent(m[6]) });
    }
    if (!rows.length) continue;
    // 全員に後半の順位があれば総合が出そろった（無ければ前半の時点）
    const final = rows.filter(x => /^\d+$/.test(x.pl)).every(x => /^\d+$/.test(x.s2));
    cats[CATS[c] || c] = { label: ent(label), final, top: rows.filter(x => /^\d+$/.test(x.pl)).slice(0, 3), jpn: rows.filter(x => x.nat === 'JPN'), n: rows.length };
  }
  return Object.keys(cats).length ? { url: base + 'index.htm', cats } : null;
}
// 日本スケート連盟の新着（フィギュアだけ）
async function jsfNews() {
  const r = await get('https://www.skatingjapan.or.jp/whatsnew/');
  if (r.status !== 200) throw new Error('連盟の新着 HTTP ' + r.status);
  const out = [];
  for (const m of r.body.matchAll(/<a href="\.\/detail\.php\?id=(\d+)">\s*<div class="c-post_status">\s*<p class="c-post_status_date">(\d{4})\.(\d\d)\.(\d\d)<\/p>[\s\S]*?<span class="c-label[^"]*">([A-Z]+)<\/span>[\s\S]*?<p class="c-post_ttl">([^<]+)<\/p>/g)) {
    if (m[5] !== 'FIGURE') continue;
    out.push({ id: m[1], date: m[2] + '-' + m[3] + '-' + m[4], title: ent(m[6]).replace(/\s+/g, ' '), url: 'https://www.skatingjapan.or.jp/whatsnew/detail.php?id=' + m[1] });
  }
  return out;
}
module.exports = { events, results, jsfNews, seasonDir };

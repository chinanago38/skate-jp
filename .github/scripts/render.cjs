'use strict';
// 毎日変わる欄（data-live）の中身を data/live.json から作る。build.js（手元）と daily.cjs（Actions）の両方が使う。
//   書くのは取れた事実だけ。終わった大会は「予定」から外して結果の欄へ。日付は必ず年つき。「開催されました」とは書かない。
const JA_EVENT = [
  [/^Grand Prix de France/, 'グランプリ フランス大会'], [/Skate Canada/, 'グランプリ カナダ大会'], [/Cup of China/, 'グランプリ 中国杯'],
  [/Skate America/, 'グランプリ スケートアメリカ'], [/Finlandia/, 'グランプリ フィンランディア杯'], [/NHK Trophy/, 'NHK杯'],
  [/^Grand Prix Final/, 'グランプリファイナル'], [/^Junior Grand Prix Final/, 'ジュニアグランプリファイナル'], [/^Junior Grand Prix/, 'ジュニアグランプリ'],
  [/European/, '欧州選手権'], [/Four Continents/, '四大陸選手権'], [/Junior World/, '世界ジュニア選手権'], [/^World Championships/, '世界選手権'],
  [/World Team Trophy/, '世界国別対抗戦'],
];
const CITY = {
  Angers: 'アンジェ', 'Kelowna, BC': 'ケロウナ', Kelowna: 'ケロウナ', Shenzhen: '深圳', 'Everett, WA': 'エバレット', Everett: 'エバレット', Helsinki: 'ヘルシンキ',
  Tokyo: '東京', Chongqing: '重慶', Lausanne: 'ローザンヌ', Almaty: 'アルマトイ', Astana: 'アスタナ', Sofia: 'ソフィア', Tampere: 'タンペレ',
  "XI'AN": '西安', "Xi'An": '西安', Riga: 'リガ', Bangkok: 'バンコク', Ankara: 'アンカラ', Batumi: 'バトゥミ', Ljubljana: 'リュブリャナ', Gdansk: 'グダニスク',
};
const NATION = {
  JPN: '日本', USA: 'アメリカ', CAN: 'カナダ', FRA: 'フランス', ITA: 'イタリア', GER: 'ドイツ', KOR: '韓国', CHN: '中国', KAZ: 'カザフスタン', GEO: 'ジョージア',
  EST: 'エストニア', SUI: 'スイス', ESP: 'スペイン', FIN: 'フィンランド', POL: 'ポーランド', CZE: 'チェコ', BEL: 'ベルギー', LTU: 'リトアニア', LAT: 'ラトビア',
  HUN: 'ハンガリー', GBR: 'イギリス', AUS: 'オーストラリア', ISR: 'イスラエル', UKR: 'ウクライナ', SWE: 'スウェーデン', NED: 'オランダ', AUT: 'オーストリア',
  SVK: 'スロバキア', ROU: 'ルーマニア', BUL: 'ブルガリア', TPE: 'チャイニーズタイペイ', PHI: 'フィリピン', MEX: 'メキシコ', BRA: 'ブラジル', ARM: 'アルメニア',
  AIN1: '個人の中立選手', AIN2: '個人の中立選手', AIN: '個人の中立選手', SLO: 'スロベニア', CRO: 'クロアチア', TUR: 'トルコ', THA: 'タイ', NOR: 'ノルウェー', DEN: 'デンマーク',
};
// 日本の選手（ISU の表記 → 日本語）。日本スケート連盟・ISU の資料で確かめた人だけ。載っていない人は ISU の表記のまま出す
const JA_NAME = {
  'Shun SATO': '佐藤駿', 'Yuma KAGIYAMA': '鍵山優真', 'Mone CHIBA': '千葉百音', 'Kaori SAKAMOTO': '坂本花織', 'Ami NAKAI': '中井亜美',
  'Rio NAKATA': '中田璃士', 'Nozomu YOSHIOKA': '吉岡希', 'Yuna AOKI': '青木祐奈', 'Mako YAMASHITA': '山下真瑚', 'Kao MIURA': '三浦佳生',
  'Sota YAMAMOTO': '山本草太', 'Kazuki TOMONO': '友野一希', 'Mao SHIMADA': '島田麻央', 'Rinka WATANABE': '渡辺倫果', 'Rino MATSUIKE': '松生理乃',
  'Ikura KUSHIDA / Koshiro SHIMADA': '櫛田育良／島田高志郎', 'Rika KIHIRA / Shingo NISHIYAMA': '紀平梨花／西山真瑚',
  'Utana YOSHIDA / Masaya MORITA': '吉田唄菜／森田真沙也', 'Yuna NAGAOKA / Sumitada MORIGUCHI': '長岡柚奈／森口澄士', 'Riku MIURA / Ryuichi KIHARA': '三浦璃来／木原龍一',
};
const PLAYERS = { 'kagiyama-yuma': 'Yuma KAGIYAMA', 'sato-shun': 'Shun SATO', 'chiba-mone': 'Mone CHIBA' };
const CAT_JA = { men: '男子', women: '女子', pairs: 'ペア', dance: 'アイスダンス', jmen: 'ジュニア男子', jwomen: 'ジュニア女子', jpairs: 'ジュニアペア', jdance: 'ジュニアアイスダンス' };
const WD = ['日', '月', '火', '水', '木', '金', '土'];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const todayJST = (now = new Date()) => new Date(now.getTime() + 9 * 3600e3).toISOString().slice(0, 10);
const addDays = (iso, n) => new Date(Date.parse(iso + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const jdate = iso => { const [y, m, d] = iso.split('-').map(Number); return y + '年' + m + '月' + d + '日（' + WD[new Date(Date.UTC(y, m - 1, d)).getUTCDay()] + '）'; };
const jrange = (a, b) => { const [y1, m1, d1] = a.split('-').map(Number), [y2, m2, d2] = b.split('-').map(Number); return y1 + '年' + m1 + '月' + d1 + '日〜' + (y2 !== y1 ? y2 + '年' : '') + m2 + '月' + d2 + '日'; };
const evJa = ev => { for (const [re, ja] of JA_EVENT) if (re.test(ev.name)) return ja === 'ジュニアグランプリ' ? 'ジュニアグランプリ（' + (CITY[ev.city] || ev.city) + '）' : ja; return ev.name; };
const city = ev => (CITY[ev.city] || ev.city) + '（' + (NATION[ev.nat] || ev.nat) + '）';
const who = (n, nat) => (JA_NAME[n] || n) + (nat && nat !== 'JPN' ? '（' + (NATION[nat] || nat) + '）' : '');
// サイトの中の大会の面
const evPage = ev => /^Junior/.test(ev.name) ? '/junior/' : /^Grand Prix Final/.test(ev.name) ? '/grand-prix-final/' : /^Grand Prix|NHK/.test(ev.name) ? '/grand-prix/'
  : /Four Continents/.test(ev.name) ? '/four-continents/' : /^World Championships/.test(ev.name) ? '/worlds/' : /World Team/.test(ev.name) ? '/world-team-trophy/' : '';
const rel = u => ' rel="nofollow noopener" target="_blank"';
const tbl = (cap, head, rows, card) => '<div class="tbl"><table' + (card ? ' class="cardify"' : '') + '><caption>' + esc(cap) + '</caption><thead><tr>' + head.map(h => '<th>' + esc(h) + '</th>').join('') +
  '</tr></thead><tbody>' + rows.map(r => '<tr>' + r.map((c, k) => '<td data-label="' + esc(head[k]) + '">' + c + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
const src = (live) => '<p class="src">出典：<a href="https://isu-skating.com/en/figure-skating/events/"' + rel() + '>ISU 大会一覧</a>・<a href="https://results.isu.org/"' + rel() + '>ISU 公式結果</a>（' + esc(jdate(live.updated || todayJST())) + 'に確かめた内容・毎朝更新）</p>';
// 1大会の結果の表（種目ごとに1〜3位と日本の選手）
function resultTable(ev, res, opt = {}) {
  const rows = [];
  for (const [k, c] of Object.entries(res.cats)) {
    if (opt.junior === false && /^j/.test(k)) continue;
    const pod = c.top.map(x => esc(x.pl) + '位 ' + esc(who(x.name, x.nat)) + ' ' + esc(x.pts)).join('<br>');
    const jp = c.jpn.length ? c.jpn.map(x => (/^\d+$/.test(x.pl) ? esc(x.pl) + '位 ' : esc(x.pl) + ' ') + esc(who(x.name)) + (x.pts ? ' ' + esc(x.pts) : '')).join('<br>') : '出場なし';
    rows.push([esc((CAT_JA[k] || c.label) + (c.final ? '' : '（前半まで）')), pod, jp]);
  }
  return tbl(evJa(ev) + '（' + jrange(ev.start, ev.end) + '・' + city(ev) + '）', ['種目', '1〜3位（点）', '日本の選手'], rows, true) +
    '<p class="src"><a href="' + esc(res.url) + '"' + rel() + '>ISU の公式結果（' + esc(evJa(ev)) + '）</a>。「前半まで」はショート（リズムダンス）の後の順位です。</p>';
}
function blocks(live, today = todayJST()) {
  const ev = live.events || [], R = live.results || {};
  const done = ev.filter(e => R[e.code]).sort((a, b) => b.end.localeCompare(a.end));
  const B = {};
  // トップ：今日・今週の大会
  const week = ev.filter(e => e.end >= today && e.start <= addDays(today, 7));
  if (week.length || ev.length) {
    const nx = week.length ? week : ev.filter(e => e.start > today).slice(0, 2);
    B['home-week'] = { title: week.length ? '今日・今週の大会（' + jdate(today) + '）' : '次の大会', html: '<div class="next">' + nx.map(e => {
      const on = e.start <= today && e.end >= today; const p = evPage(e);
      const inner = '<div class="d"><b>' + Number(e.start.slice(5, 7)) + '/' + Number(e.start.slice(8)) + '</b><small>' + e.start.slice(0, 4) + '年</small></div><div class="t"><b>' + esc(evJa(e)) + (on ? '<span class="badge">開催中</span>' : '<span class="badge soon">まもなく</span>') + '</b><span>' + esc(jrange(e.start, e.end)) + '・' + esc(city(e)) + '</span></div>';
      return p ? '<a class="ev" href="' + p + '">' + inner + '</a>' : '<div class="ev">' + inner + '</div>';
    }).join('') + '</div>' + src(live) };
  }
  // トップ：これからの国内の大会（日本スケート連盟の日程・毎朝、過ぎた大会を外す）
  const dm = DOMESTIC.filter(x => x.e >= today).sort((a, b) => a.s.localeCompare(b.s) || a.e.localeCompare(b.e));
  if (dm.length) {
    const card = x => {
      const on = x.s <= today && x.e >= today; const soon = !on && (Date.parse(x.s) - Date.parse(today)) / 864e5 <= 21;
      return '<a class="ev" href="' + esc(x.u) + '"' + rel() + '><div class="d"><b>' + Number(x.s.slice(5, 7)) + '/' + Number(x.s.slice(8)) + '</b><small>' + x.s.slice(0, 4) + '年</small></div><div class="t"><b>' + esc(x.n) + (on ? '<span class="badge">開催中</span>' : soon ? '<span class="badge soon">まもなく</span>' : '') + '</b><span>' + esc(jrange(x.s, x.e)) + '・' + esc(x.p) + '</span></div></a>';
    };
    const md2 = t => esc(t).replace(/\[([^\]]+)\]\((\/[^)]+)\)/g, '<a href="$2">$1</a>');
    B['home-domestic'] = { title: 'これからの国内の大会（フィギュア・スピード）', html: '<div class="next">' + dm.slice(0, 4).map(card).join('') + '</div>' +
      tbl('国内の大会の日程と会場（日本スケート連盟の日程表より）', ['大会', '種別', '日程', '会場', '放送・観戦の案内'], dm.map(x => [esc(x.n), esc(x.k), esc(jrange(x.s, x.e)), esc(x.p), x.tv ? md2(x.tv) : '—']), true) +
      '<p class="src">出典：<a href="' + JSF + '/figure/event/"' + rel() + '>日本スケート連盟 イベントスケジュール（フィギュア）</a>・<a href="' + JSF + '/speed/event/"' + rel() + '>同（スピード）</a>・<a href="https://www.fujitv.co.jp/sports/skate/japan/index.html"' + rel() + '>フジテレビ 全日本フィギュア2026</a>（' + esc(jdate(DOMESTIC_CHECKED)) + 'に確かめた内容）。「—」は、放送・観戦の公式の案内を確認できていない大会です。日程は変わることがあるので、大会名のリンク先の公式の案内でご確認ください。</p>' };
  }
  // トップ：最新の結果（新しい2大会）
  if (done.length) B['home-latest'] = { title: '最新の結果', html: done.slice(0, 2).map(e => resultTable(e, R[e.code], { junior: !/^Junior/.test(e.name) ? false : true })).join('') };
  // トップ：お知らせ（連盟の新着とサイトの更新）
  const news = (live.news || []).slice(0, 8), notes = (live.notes || []).slice(-5).reverse();
  if (news.length || notes.length) B['home-news'] = { title: 'お知らせ', html: (news.length ? '<ul class="chk">' + news.map(n => '<li>' + esc(jdate(n.date)) + '：<a href="' + esc(n.url) + '"' + rel() + '>' + esc(n.title) + '</a></li>').join('') + '</ul><p class="src">出典：<a href="https://www.skatingjapan.or.jp/whatsnew/"' + rel() + '>日本スケート連盟 新着情報（フィギュア）</a></p>' : '') +
    (notes.length ? '<ul class="chk">' + notes.map(n => '<li>' + esc(jdate(n.date)) + '：' + esc(n.text) + '</li>').join('') + '</ul>' : '') };
  // トップ：シーズンの大会の一覧
  if (ev.length) B['home-season'] = { title: '2026-27シーズンの国際大会（ISU の大会一覧）', html: tbl('ISU の大会一覧の日程（競技の日）', ['大会', '日程', '開催地', '結果'], ev.filter(e => !/^Junior Grand Prix [^F]/.test(e.name)).map(e => {
    const p = evPage(e); return [p ? '<a href="' + p + '">' + esc(evJa(e)) + '</a>' : esc(evJa(e)), esc(jrange(e.start, e.end)), esc(city(e)), R[e.code] ? '<a href="' + esc(R[e.code].url) + '"' + rel() + '>結果</a>' : (e.start <= today ? '—' : '予定')];
  }), true) + src(live) };
  // 大会の面
  const group = (id, title, f) => { const es = done.filter(f); if (es.length) B[id] = { title, html: es.map(e => resultTable(e, R[e.code])).join('') + src(live) }; };
  group('gp-results', 'グランプリシリーズ2026の結果（ISU 公式結果）', e => /^Grand Prix (?!Final)|NHK/.test(e.name));
  group('gpf-results', 'グランプリファイナル2026の結果（ISU 公式結果）', e => /^Grand Prix Final/.test(e.name));
  group('fc-results', '四大陸選手権2027の結果（ISU 公式結果）', e => /Four Continents/.test(e.name));
  group('wc-results', '世界選手権2027の結果（ISU 公式結果）', e => /^World Championships/.test(e.name));
  group('wtt-results', '世界国別対抗戦2027の結果（ISU 公式結果）', e => /World Team/.test(e.name));
  group('junior-results', 'ジュニアグランプリ・世界ジュニアの結果（ISU 公式結果）', e => /^Junior/.test(e.name));
  // 選手：今季の日本の選手の成績・各選手の最近の成績
  const jrows = [], per = {};
  for (const e of [...done].reverse()) for (const [k, c] of Object.entries(R[e.code].cats)) for (const x of c.jpn) {
    const row = [esc(jrange(e.start, e.end)), esc(evJa(e)), esc((CAT_JA[k] || c.label) + (c.final ? '' : '（前半まで）')), (/^\d+$/.test(x.pl) ? esc(x.pl) + '位' : esc(x.pl)), esc(x.pts || '—')];
    if (!/^j/.test(k)) jrows.push([esc(who(x.name))].concat(row.slice(1)));
    for (const [slug, nm] of Object.entries(PLAYERS)) if (x.name === nm) (per[slug] = per[slug] || []).push(row);
  }
  if (jrows.length) B['jpn-season'] = { title: '日本の選手の今季の成績（シニアの国際大会）', html: tbl('ISU の公式結果より（新しい順）', ['選手', '大会', '種目', '順位', '点'], jrows.reverse(), true) + src(live) };
  for (const slug of Object.keys(PLAYERS)) if (per[slug]) B['player-' + slug] = { title: JA_NAME[PLAYERS[slug]] + '選手の最近の成績（2026-27シーズン）', html: tbl('ISU の公式結果より（新しい順）', ['日程', '大会', '種目', '順位', '点'], per[slug].reverse(), true) + src(live) };
  return B;
}
// 国内の大会（日本スケート連盟 イベントスケジュールの表・2026-12-12 確認）。過ぎた大会は毎朝の更新で自動的に外れる。足すときは公式の日程だけ
const DOMESTIC_CHECKED = "2026-12-12";
const JSF = "https://www.skatingjapan.or.jp";
const DOMESTIC = [
  { n: "第46回 全日本学生スピードスケート距離別選手権大会", k: "スピード", s: "2026-12-12", e: "2026-12-13", p: "群馬県渋川市（高崎健康福祉大学伊香保リンク）", u: JSF + "/speed/event/detail.php?id=2357" },
  { n: "第95回 全日本フィギュアスケート選手権大会", k: "フィギュア", s: "2026-12-24", e: "2026-12-27", p: "大阪府門真市（東和薬品RACTABドーム）", u: JSF + "/figure/event/detail.php?id=2419", tv: "フジテレビ（地上波）・FOD（全競技ライブ配信）。入場料は3日間共通で6,000円〜20,000円（税込）。くわしくは[放送の面](/tv/)" },
  { n: "第94回 全日本スピードスケート選手権大会", k: "スピード", s: "2026-12-28", e: "2026-12-30", p: "青森県八戸市（YSアリーナ八戸）", u: JSF + "/speed/event/detail.php?id=2358", tv: "BSフジ（12月28日〜30日 18:00〜19:00）・フジテレビ（12月30日 27:10〜28:10・関東ローカル）・FOD（全距離ライブ配信・無料）。くわしくは[放送の面](/tv/)" },
  { n: "第99回 日本学生氷上競技選手権大会（フィギュア）", k: "フィギュア", s: "2027-01-07", e: "2027-01-10", p: "北海道苫小牧市（nepiaアイスアリーナ）", u: JSF + "/figure/event/detail.php?id=2340" },
  { n: "第99回 日本学生氷上競技選手権大会（スピード）", k: "スピード", s: "2027-01-08", e: "2027-01-10", p: "北海道苫小牧市（苫小牧市ハイランドスポーツセンター）", u: JSF + "/speed/event/detail.php?id=2341" },
  { n: "JOCジュニアオリンピックカップ 第50回 全日本ジュニアスピードスケート選手権大会", k: "スピード", s: "2027-01-15", e: "2027-01-17", p: "北海道釧路市（釧路市柳町スピードスケート場）", u: JSF + "/speed/event/detail.php?id=2361" },
  { n: "第76回 全国高等学校スケート選手権大会（スピード）", k: "スピード", s: "2027-01-21", e: "2027-01-23", p: "群馬県渋川市（高崎健康福祉大学伊香保リンク）", u: JSF + "/speed/event/detail.php?id=2342" },
  { n: "第76回 全国高等学校スケート選手権大会（フィギュア）", k: "フィギュア", s: "2027-01-23", e: "2027-01-25", p: "東京都江東区（田中貴金属アイスアリーナ）", u: JSF + "/figure/event/detail.php?id=2343" },
  { n: "第81回 国民スポーツ大会冬季大会 スケート競技会（スピード）", k: "スピード", s: "2027-01-27", e: "2027-01-30", p: "岐阜県恵那市（岐阜県クリスタルパーク恵那スケート場）", u: JSF + "/speed/event/detail.php?id=2344" },
  { n: "第47回 全国中学校スケート大会（スピード）", k: "スピード", s: "2027-01-30", e: "2027-02-02", p: "長野県長野市（エムウェーブ）", u: JSF + "/speed/event/detail.php?id=2347" },
  { n: "第47回 全国中学校スケート大会（フィギュア）", k: "フィギュア", s: "2027-01-31", e: "2027-02-03", p: "長野県長野市（長野市若里多目的スポーツアリーナ）", u: JSF + "/figure/event/detail.php?id=2348" },
  { n: "第81回 国民スポーツ大会冬季大会 スケート競技会（フィギュア）", k: "フィギュア", s: "2027-02-05", e: "2027-02-08", p: "山梨県甲府市（小瀬スポーツ公園アイスアリーナ）", u: JSF + "/figure/event/detail.php?id=2345" },
  { n: "2026/27 全日本選抜スピードスケート競技会 渋川伊香保大会", k: "スピード", s: "2027-02-06", e: "2027-02-07", p: "群馬県渋川市（高崎健康福祉大学伊香保リンク）", u: JSF + "/speed/event/detail.php?id=2356" },
  { n: "第33回 全日本シンクロナイズドスケーティング選手権大会", k: "フィギュア（シンクロ）", s: "2027-02-13", e: "2027-02-14", p: "東京都江東区（田中貴金属アイスアリーナ）", u: JSF + "/figure/event/detail.php?id=2420" },
  { n: "第17回 全国高等学校選抜スピードスケート競技会", k: "スピード", s: "2027-02-20", e: "2027-02-21", p: "北海道帯広市（明治北海道十勝オーバル）", u: JSF + "/speed/event/detail.php?id=2363" },
];
// どの面にどの欄を置くか
const PAGES = {
  '/': ['home-week', 'home-domestic', 'home-latest', 'home-news', 'home-season'], '/grand-prix/': ['gp-results'], '/grand-prix-final/': ['gpf-results'],
  '/four-continents/': ['fc-results'], '/worlds/': ['wc-results'], '/world-team-trophy/': ['wtt-results'], '/junior/': ['junior-results'],
  '/players/': ['jpn-season'], ...Object.fromEntries(Object.keys(PLAYERS).map(s => ['/players/' + s + '/', ['player-' + s]])),
};
// 中身が無い欄は hidden のまま置いておき、事実が入った日に daily.cjs が表に出す
const section = (id, b) => '<section class="live" id="live-' + id + '" data-live="' + id + '"' + (b && b.html ? '' : ' hidden') + '><h2>' + esc(b && b.title || '') + '</h2>' + (b && b.html || '') + '</section>';
// HTML の中の data-live の欄を差し替える（中に section は入れない決まり）
function apply(html, bl) {
  return html.replace(/<section class="live" id="live-([a-z0-9-]+)" data-live="[a-z0-9-]+"(?: hidden)?>[\s\S]*?<\/section>/g, (m, id) => bl[id] && bl[id].html ? section(id, bl[id]) : m);
}
function sitemap(siteUrl, paths, lastmod) {
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    paths.map(p => '<url><loc>' + esc(new URL(p, siteUrl).href) + '</loc>' + (lastmod[p] ? '<lastmod>' + lastmod[p] + '</lastmod>' : '') + '</url>').join('\n') + '\n</urlset>\n';
}
module.exports = { blocks, apply, section, sitemap, PAGES, todayJST, jdate, jrange, evJa };

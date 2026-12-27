<?php
// 12/20 実況タイムラインの通知の登録（宛先の文字だけ預かる・公開の場所の外に置く）。送るのは PC。作り：D:/claudecode-work/jikkyo-common/push
declare(strict_types=1);
header('Cache-Control: no-store, private'); header('Content-Type: application/json; charset=utf-8'); header('X-Robots-Tag: noindex');
function out(array $j, int $c = 200): void { http_response_code($c); echo json_encode($j, JSON_UNESCAPED_SLASHES); exit; }
$dir = dirname(__DIR__, 2) . '/_jikkyo_push'; $C = json_decode((string)@file_get_contents($dir . '/conf.json'), true); // 合言葉はここだけ（公開の外）
if (!is_array($C) || strlen((string)($C['key'] ?? '')) < 32 || strlen((string)($C['salt'] ?? '')) < 32 || !is_writable($dir)) { out(['ok' => 0], 503); }
function editj(string $f, callable $fn) { $h = fopen($f, 'c+'); if (!$h) { out(['ok' => 0], 503); } @chmod($f, 0600); flock($h, LOCK_EX); $t = (string)stream_get_contents($h); $j = $t === '' ? [] : json_decode($t, true); if (!is_array($j)) { out(['ok' => 0], 503); } $r = $fn($j); $n = json_encode($j, JSON_UNESCAPED_SLASHES); if ($n !== $t) { rewind($h); fwrite($h, $n); fflush($h); ftruncate($h, strlen($n)); } flock($h, LOCK_UN); fclose($h); return $r; }
$F = $dir . '/subs.json'; $NF = $dir . '/n.json'; $pub = fn(int $n): int => $n >= 10 ? $n : 0; // 10人になるまで、数は外に出さない
$cnt = function (array $j) use ($NF): int { $n = 0; foreach ($j as $v) { if (empty($v['x'])) { $n++; } } @file_put_contents($NF, json_encode(['n' => $n]), LOCK_EX); return $n; }; // 試しの登録（x）は数えない
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'GET' && ($_GET['a'] ?? '') === 'n') {
  $r = json_decode((string)@file_get_contents($NF), true); $n = is_array($r) && is_int($r['n'] ?? null) ? $r['n'] : editj($F, fn(array &$j) => $cnt($j));
  header('Cache-Control: public, max-age=30'); out(['n' => $pub($n)]);
}
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') { out(['ok' => 0], 405); }
$raw = (string)file_get_contents('php://input', false, null, 0, 200001); if (strlen($raw) > 200000) { out(['ok' => 0], 413); }
$q = json_decode($raw, true); if (!is_array($q)) { out(['ok' => 0], 400); }
$s = fn(string $k): string => is_string($q[$k] ?? null) ? $q[$k] : ''; $a = $s('a');
if ($a === 'list' || $a === 'drop') { // PC だけ（合言葉つき）
  if (!hash_equals($C['key'], $s('key'))) { out(['ok' => 0], 403); }
  if ($a === 'list') { out(['ok' => 1, 'subs' => (object)editj($F, fn(array &$j) => $j)]); }
  out(['ok' => 1, 'n' => editj($F, function (array &$j) use ($q, $cnt) { $n = 0; foreach ((array)($q['ids'] ?? []) as $i) { if (is_string($i) && isset($j[$i])) { unset($j[$i]); $n++; } } $cnt($j); return $n; })]);
}
// ここから見た人の画面から。自分のサイトの画面からだけ受ける
if (!in_array($_SERVER['HTTP_ORIGIN'] ?? '', $C['origins'] ?? ['https://chinanago.jp', 'https://www.chinanago.jp'], true) || ($_SERVER['HTTP_SEC_FETCH_SITE'] ?? 'same-origin') !== 'same-origin' || strncmp((string)($_SERVER['CONTENT_TYPE'] ?? ''), 'application/json', 16) !== 0) { out(['ok' => 0], 403); }
$ip = substr(hash('sha256', $C['salt'] . 'p' . ($_SERVER['REMOTE_ADDR'] ?? '')), 0, 16); // IP は残さない（10分で消える短い印だけ）
if (editj($dir . '/rate.json', function (array &$r) use ($ip) { $t = time(); foreach ($r as $k => $v) { $r[$k] = array_values(array_filter($v, fn($x) => $x > $t - 600)); if (!$r[$k]) { unset($r[$k]); } } if (count($r[$ip] ?? []) >= 20) { return true; } $r[$ip][] = $t; return false; })) { out(['ok' => 0, 'why' => 'many'], 429); }
$e = $s('e'); $id = substr(hash('sha256', $e), 0, 24);
if ($a === 'unsub') { $n = editj($F, function (array &$j) use ($id, $cnt) { unset($j[$id]); return $cnt($j); }); out(['ok' => 1, 'n' => $pub($n)]); }
if ($a !== 'sub') { out(['ok' => 0], 400); }
$u = strlen($e) <= 1024 && preg_match('#^https://([a-z0-9.-]+)/[\x21-\x7e]+$#', $e, $m) ? $m[1] : '';
if ($u === '' || !preg_match('/^(fcm\.googleapis\.com|jmt17\.google\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)+push\.apple\.com|([a-z0-9-]+\.)+notify\.windows\.com)$/', $u)) { out(['ok' => 0, 'why' => 'host'], 400); }
$b = fn(string $x): string => preg_match('/^[A-Za-z0-9_-]{10,100}$/', $x) ? (string)base64_decode(strtr($x, '-_', '+/'), true) : '';
$p = $s('p'); $k = $s('k'); $pb = $b($p); if (strlen($pb) !== 65 || $pb[0] !== "\x04" || strlen($b($k)) !== 16) { out(['ok' => 0, 'why' => 'key'], 400); }
$ev = array_values(array_unique(array_filter(is_array($q['m'] ?? null) ? array_slice($q['m'], 0, 40) : [], fn($x) => is_string($x) && preg_match('/^[a-z0-9-]{1,24}$/D', $x)))); if (!$ev) { out(['ok' => 0, 'why' => 'event'], 400); } // 選んだ行事
$x = ($q['x'] ?? 0) === 1; $ok = editj($F, function (array &$j) use ($id, $e, $p, $k, $ev, $x, $cnt) { if (!isset($j[$id]) && count($j) >= 20000) { return false; } $j[$id] = ['e' => $e, 'p' => $p, 'k' => $k, 'm' => $ev, 'd' => $j[$id]['d'] ?? gmdate('Y-m-d')] + ($x ? ['x' => 1] : []); return $cnt($j); });
out($ok === false ? ['ok' => 0] : ['ok' => 1, 'n' => $pub($ok)], $ok === false ? 503 : 200);

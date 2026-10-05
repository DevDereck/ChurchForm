<?php
require_once __DIR__ . '/_helpers.php';

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
  send_json(['ok' => true], 200);
}

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
  send_json(['error' => 'Method not allowed'], 405);
}

$channelId = $_GET['channelId'] ?? DEFAULT_YOUTUBE_CHANNEL;
if (!$channelId) {
  send_json(['error' => 'channelId required'], 400);
}

function fetch_url(string $url, int $timeout = 8) {
  $headers = "User-Agent: icpa-web/1.0\r\nAccept-Language: es-CR,es;q=0.9,en;q=0.8\r\n";
  $context = stream_context_create([
    'http' => [
      'method' => 'GET',
      'timeout' => $timeout,
      'header' => $headers,
    ]
  ]);
  $data = @file_get_contents($url, false, $context);
  if ($data !== false) return $data;

  if (function_exists('curl_init')) {
    $ch = curl_init();
    curl_setopt($ch, CURLOPT_URL, $url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_TIMEOUT, $timeout);
    curl_setopt($ch, CURLOPT_HTTPHEADER, [
      'User-Agent: icpa-web/1.0',
      'Accept-Language: es-CR,es;q=0.9,en;q=0.8'
    ]);
    $data = curl_exec($ch);
    curl_close($ch);
    if ($data !== false) return $data;
  }

  return false;
}

function get_video_flags(string $videoId): array {
  $watchUrl = "https://www.youtube.com/watch?v={$videoId}";
  $html = fetch_url($watchUrl, 6);
  if (!$html) return ['isLive' => false, 'isUpcoming' => false, 'isUnknown' => true, 'title' => ''];
  $isLive = preg_match('/"isLive"\s*:\s*true/', $html);
  $isUpcoming = preg_match('/"isUpcoming"\s*:\s*true/', $html);
  $title = '';
  if (preg_match('/<meta name="title" content="([^"]+)"/', $html, $match)) {
    $title = html_entity_decode($match[1], ENT_QUOTES | ENT_HTML5, 'UTF-8');
  }
  return ['isLive' => $isLive, 'isUpcoming' => $isUpcoming, 'isUnknown' => false, 'title' => $title];
}

$entries = [];
if (strncmp($channelId, 'UC', 2) === 0) {
  $uploadsPlaylistId = 'UU' . substr($channelId, 2);
  $playlistUrl = 'https://www.youtube.com/playlist?list=' . urlencode($uploadsPlaylistId);
  $playlistHtml = fetch_url($playlistUrl, 15);
  if ($playlistHtml && preg_match_all('/"videoId":"([A-Za-z0-9_-]{11})"/', $playlistHtml, $matches)) {
    foreach (array_slice(array_values(array_unique($matches[1])), 0, 5) as $videoId) {
      $entries[] = ['videoId' => $videoId, 'title' => '', 'publishedAt' => ''];
    }
  }
}

if (!count($entries)) {
  send_json(['error' => 'uploads playlist unavailable'], 200);
}

$inspect = array_slice($entries, 0, 5);
$latestCompleted = null;
foreach ($inspect as $entry) {
  $flags = get_video_flags($entry['videoId']);
  if ($flags['isLive'] || $flags['isUpcoming'] || $flags['isUnknown']) {
    continue;
  }
  $latestCompleted = array_merge($entry, [
    'title' => $entry['title'] ?: $flags['title'],
  ]);
  break;
}

if ($latestCompleted) {
  send_json(array_merge(['channelId' => $channelId, 'source' => 'uploads-playlist'], $latestCompleted), 200);
}

send_json(['error' => 'completed video not found'], 200);

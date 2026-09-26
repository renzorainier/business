const { TikTokLiveConnection, WebcastEvent, ControlEvent } = require('tiktok-live-connector');
// WebcastEvent.LIKE is used below to forward the live "like" (double-tap)
// counter to the game so it can drive the "likes until free ball" HUD.
const WebSocket = require('ws');

const TIKTOK_USERNAME = process.env.TIKTOK_USERNAME || 'renz.rainier';
// const TIKTOK_USERNAME = process.env.TIKTOK_USERNAME || '_papanan';

const PORT = Number(process.env.PORT || 8080);

// Set to false (or run with DEBUG_LIKES=0) to silence the like/tap logging.
const DEBUG_LIKES = process.env.DEBUG_LIKES !== '0';

/* ============================================================
   GIFT -> ACTION CONFIG
   This is the ONE place you edit to change what a TikTok gift does
   in the game. Keys are TikTok gift names exactly as they arrive in
   data.gift.name (case-sensitive — check the console log the first
   time you see a gift you want to remap). Values must be one of the
   six actions the game understands:

     'light'  -> NUDGE  (tiny single ball)
     'medium' -> HIT    (medium single ball)
     'heavy'  -> SLAM   (big single ball)
     'swarm'  -> SWARM  (5 tiny balls)
     'duo'    -> DUO    (2 mid-size balls)
     'mega'   -> MEGA   (one huge ball)

   Any gift NOT listed here falls back to DEFAULT_ACTION below.
============================================================ */
const GIFT_ACTION_MAP = {
  'Rose': 'light',
  'Rosa': 'medium',
  'Doughnut': 'heavy',
  'Hand Hearts': 'swarm',
  'Sunglasses': 'duo',
  'Money Gun': 'mega',
};

// Used for any gift name that isn't in GIFT_ACTION_MAP above.
const DEFAULT_ACTION = 'medium';

// Optional: force every gift above (or below) this diamond cost into
// a specific action regardless of GIFT_ACTION_MAP, e.g. always MEGA
// for anything worth 500+ diamonds. Leave the array empty to disable.
// Checked in order; first match wins; falls through to the map above
// if nothing matches.
const DIAMOND_COST_OVERRIDES = [
  // { minCost: 500, action: 'mega' },
  // { minCost: 100, action: 'heavy' },
];

// Cap on how many times one gift combo can trigger the action — the
// game also caps this client-side, but capping here too keeps the
// websocket payload itself small.
const MAX_AMOUNT_PER_EVENT = 20;

/* ============================================================
   LIKE -> FREE BALL CONFIG
   Every LIKES_PER_BALL taps/likes the room sends, the game spawns one
   free "like ball" on its own — no gift needed — to reward viewers
   for just tapping the screen. The game itself owns the countdown and
   the HUD; this server only forwards the raw like counts it receives
   from TikTok so the game can add them up.
============================================================ */
const LIKES_PER_BALL = 1000; // kept in sync with LIKE_CONFIG.threshold in index.html

function resolveAction(giftName, diamondCost){
  for (const rule of DIAMOND_COST_OVERRIDES){
    if (typeof diamondCost === 'number' && diamondCost >= rule.minCost) return rule.action;
  }
  return GIFT_ACTION_MAP[giftName] || DEFAULT_ACTION;
}

const wss = new WebSocket.Server({ port: PORT }, () => {
  console.log(`[WebSocket] Server running on ws://localhost:${PORT}`);
});

wss.on('connection', () => {
  console.log(`[WebSocket] Game client connected (${wss.clients.size} total)`);
});

function sendToGame(data) {
  const payload = JSON.stringify(data);
  let sent = 0;
  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
      sent++;
    }
  });
  return sent;
}

const connection = new TikTokLiveConnection(TIKTOK_USERNAME, { processInitialData: false });
connection.connect()
  .then(state => console.info(`[TikTok] Connected to room ${state.roomId}`))
  .catch(error => console.error('[TikTok] Connection failed:', error));

connection.on(ControlEvent.DISCONNECTED, () => console.log('[TikTok] Disconnected'));
connection.on(ControlEvent.ERROR, ({ info, exception }) => console.error('[TikTok] Error:', info, exception));

// Running count of likes received by THIS server process, so you can
// compare it against what the game HUD shows.
let likesSeenSinceStart = 0;
let dumpedRawLike = false;

connection.on(WebcastEvent.LIKE, data => {
  // Field names differ between connector versions, so check the known
  // alternatives. `likeCount` / `count` = likes added by THIS event;
  // `totalLikeCount` / `total` = TikTok's running total for the stream.
  const nickname = data.user?.uniqueId || data.user?.nickname || 'Someone';
  const likeCount = data.likeCount ?? data.count ?? 1;
  const totalLikeCount = data.totalLikeCount ?? data.total;

  likesSeenSinceStart += likeCount;

  const delivered = sendToGame({ event: 'like', likeCount, totalLikeCount, username: nickname });

  if (DEBUG_LIKES) {
    // Dump the first raw like event once so the real field names are visible.
    if (!dumpedRawLike) {
      dumpedRawLike = true;
      const { user, ...rest } = data;
      console.log('[LIKE RAW - first event, user omitted]', JSON.stringify(rest, null, 2));
    }
    console.log(
      `[LIKE] ${nickname} +${likeCount} | TikTok total: ${totalLikeCount} | ` +
      `server-seen total: ${likesSeenSinceStart} | sent to ${delivered} game client(s)`
    );
  }
});

connection.on(WebcastEvent.GIFT, data => {
  const nickname = data.user?.uniqueId || data.user?.nickname || 'Someone';
  const giftName = data.gift?.name;
  if (!giftName) return;

  // Streak gifts (e.g. holding down a rose) fire repeatedly mid-combo;
  // only act once the combo finishes so `amount` reflects the real total.
  if (data.gift?.combo && !data.repeatEnd) return;

  const amount = Math.min(MAX_AMOUNT_PER_EVENT, data.repeatCount || 1);
  const diamondCost = data.gift?.diamondCount;
  const action = resolveAction(giftName, diamondCost);

  console.log(`Gift: ${nickname} sent ${giftName} x${amount} -> action "${action}"`);
  sendToGame({ event: 'gift', giftName, action, username: nickname, amount, diamondCost });
});
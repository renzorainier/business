const { TikTokLiveConnection } = require('tiktok-live-connector');
const WebSocket = require('ws');

// --- CONFIGURATION ---
const TIKTOK_USERNAME = process.env.TIKTOK_USERNAME || 'renz.rainier';
const PORT = Number(process.env.PORT || 8080);

// --- WEBSOCKET SERVER ---
const wss = new WebSocket.Server({ port: PORT }, () => {
  console.log(`[WebSocket] Server running on ws://localhost:${PORT}`);
});

wss.on('connection', (ws) => {
  console.log('[WebSocket] Game client connected!');
  ws.on('close', () => console.log('[WebSocket] Game client disconnected.'));
});

function sendToGame(data) {
  const payload = JSON.stringify(data);
  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  });
}

// --- TIKTOK LIVE CONNECTOR ---
const connection = new TikTokLiveConnection(TIKTOK_USERNAME, {
  enableExtendedGiftInfo: false 
});

connection.connect()
  .then(state => {
    console.info(`[TikTok] Successfully connected to room ${state.roomId}`);
  })
  .catch(error => {
    console.error('[TikTok] Connection failed:', error);
  });

// --- CONNECTION EVENTS ---
connection.on('disconnected', () => {
  console.warn('[TikTok] Disconnected from stream.');
});

connection.on('error', (err) => {
  console.error('[TikTok] Error:', err);
});

// --- STREAM EVENTS ---

// 1. Chats
connection.on('chat', (data) => {
  // Use displayId (usually the @username) or fallback to nickname
  const nickname = data.user?.displayId || data.user?.uniqueId || data.user?.nickname || 'Someone';
  
  // The actual message is in data.content!
  const comment = data.content || data.comment || '';
  
  if (!comment) return;

  console.log(`[Chat] ${nickname}: ${comment}`);

  sendToGame({
    event: 'chat',
    username: nickname,
    comment
  });
});

// 2. Likes
connection.on('like', (data) => {
  const nickname = data.user?.displayId || data.user?.uniqueId || data.user?.nickname || 'Someone';
  console.log(`[Like] ${nickname} tapped the screen!`);
});

// 3. Gifts
connection.on('gift', (data) => {
  const nickname = data.user?.displayId || data.user?.uniqueId || data.user?.nickname || 'Someone';
  
  const giftName = data.giftName || data.gift?.name || `Gift (ID: ${data.giftId})`;

  // Ignore gifts that are part of a rapid-fire combo until the combo ends
  if (data.giftType === 1 && !data.repeatEnd) {
    return;
  }

  const amount = data.repeatCount || 1;

  console.log(`[Gift] ${nickname} sent ${giftName} x${amount}`);

  sendToGame({
    event: 'gift',
    giftName,
    username: nickname,
    amount
  });
});
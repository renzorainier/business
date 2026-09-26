const { TikTokLiveConnection, WebcastEvent, ControlEvent } = require('tiktok-live-connector');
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
// Added {} to prevent the 'undefined' options error
const connection = new TikTokLiveConnection(TIKTOK_USERNAME, {});

// Connect to the stream
connection.connect()
  .then(state => {
    console.info(`[TikTok] Successfully connected to room ${state.roomId}`);
  })
  .catch(error => {
    console.error('[TikTok] Connection failed:', error);
  });

// --- CONNECTION EVENTS ---
connection.on(ControlEvent.DISCONNECTED, () => {
  console.warn('[TikTok] Disconnected from stream.');
});

connection.on(ControlEvent.ERROR, ({ info, exception }) => {
  console.error('[TikTok] Error:', info, exception);
});

// --- STREAM EVENTS ---

// 1. Chats
connection.on(WebcastEvent.CHAT, (data) => {
  const nickname = data.user?.uniqueId || data.user?.nickname || 'Someone';
  console.log(`[Chat] ${nickname}: ${data.comment}`);
});

// 2. Likes
connection.on(WebcastEvent.LIKE, (data) => {
  const nickname = data.user?.uniqueId || data.user?.nickname || 'Someone';
  console.log(`[Like] ${nickname} tapped the screen!`);
});

// 3. Gifts
connection.on(WebcastEvent.GIFT, (data) => {
  const nickname = data.user?.uniqueId || data.user?.nickname || 'Someone';
  const giftName = data.gift?.name;
  
  // Ignore gifts that are part of a rapid-fire combo until the combo ends
  if (!giftName || (data.gift?.combo && !data.repeatEnd)) {
      return; 
  }
  
  const amount = data.repeatCount || 1;
  
  console.log(`[Gift] ${nickname} sent ${giftName} x${amount}`);
  
  // Forward to your game engine over WebSocket
  sendToGame({ 
    event: 'gift', 
    giftName, 
    username: nickname, 
    amount 
  });
});
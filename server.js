import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import express from 'express';
import { Server as SocketServer } from 'socket.io';

import { CFG } from './config.js';
import { Database } from './database.js';
import { createAuthRouter, authenticateToken } from './authentication.js';
import { PlayerManager } from './playerManager.js';
import { FriendsService } from './friends.js';
import { PartyManager } from './party.js';
import { Matchmaker } from './matchmaking.js';
import { registerHandlers } from './handlers.js';
import { GAME } from '../shared/config.js';

const db = new Database(CFG.dataDir);
db.purgeExpiredSessions();
setInterval(() => db.purgeExpiredSessions(), 3_600_000).unref();

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1); // Render terminates TLS in front of the app

const server = http.createServer(app);
const io = new SocketServer(server, {
  // WebSocket first, long-polling as a fallback. Works behind Render's proxy.
  transports: ['websocket', 'polling'],
  pingInterval: 10_000,
  pingTimeout: 15_000,
  maxHttpBufferSize: 64 * 1024,
  cors: CFG.clientOrigin ? { origin: CFG.clientOrigin, credentials: false } : undefined,
});

const players = new PlayerManager(io, db);

let matchmaker;
let parties;
const statusOf = (userId) => {
  if (!players.isOnline(userId)) return 'offline';
  if (matchmaker?.isQueued(userId)) return 'queue';
  if (parties?.get(userId)) return 'party';
  return 'online';
};
const friends = new FriendsService(db, players, statusOf);

parties = new PartyManager(players, {
  isQueued: (uid) => matchmaker.isQueued(uid),
  onLeaveQueue: (uid) => matchmaker.leave(uid, 'party-changed'),
  onChange: (uids) => uids.forEach((u) => friends.notifyFriendsOf(u)),
});

matchmaker = new Matchmaker({
  players,
  parties,
  cfg: CFG,
  onMatchReady: (match) => {
    // Phase 4 replaces this with GameRoom creation. For now we log the formed match.
    console.log(`[match] ${match.id} ${match.mode}/${match.env}: ${match.players.length} real + ${match.botCount} bots`);
    match.players.forEach((p) => friends.notifyFriendsOf(p.userId));
  },
});
matchmaker.start();

// ---------- HTTP ----------
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});

app.get('/healthz', (req, res) => {
  res.json({ ok: true, game: GAME.NAME, version: GAME.VERSION, online: players.onlineCount, queued: matchmaker.queuedPlayers });
});

app.use('/api/auth', createAuthRouter(express, db));
app.use('/api', (req, res) => res.status(404).json({ ok: false, error: 'Not found' }));

const clientDir = path.join(CFG.root, 'client');
const sharedDir = path.join(CFG.root, 'shared');
const threeDir = path.join(CFG.root, 'node_modules', 'three');
if (!fs.existsSync(path.join(threeDir, 'build', 'three.module.js'))) {
  console.warn('[warn] three.js not found in node_modules. Run "npm install" or the 3D lobby will not load.');
}
const staticOpts = { maxAge: CFG.isProd ? '1h' : 0, etag: true };
app.use('/shared', express.static(sharedDir, staticOpts));
app.use('/vendor/three', express.static(threeDir, { maxAge: CFG.isProd ? '7d' : 0 }));
app.use(express.static(clientDir, staticOpts));
app.get('*', (req, res) => res.sendFile(path.join(clientDir, 'index.html')));

// ---------- Sockets ----------
io.use((socket, next) => {
  const user = authenticateToken(db, socket.handshake.auth?.token);
  if (!user) return next(new Error('AUTH_REQUIRED'));
  socket.data.userId = user.id;
  return next();
});

// Per-socket token bucket: protects against event flooding.
io.use((socket, next) => {
  let tokens = 40;
  let last = Date.now();
  socket.use((packet, nxt) => {
    const now = Date.now();
    tokens = Math.min(40, tokens + ((now - last) / 1000) * 15);
    last = now;
    if (tokens < 1) return nxt(new Error('RATE_LIMITED'));
    tokens -= 1;
    return nxt();
  });
  next();
});

io.on('connection', (socket) => {
  const userId = socket.data.userId;
  const row = db.getUserById(userId);
  if (!row) { socket.disconnect(true); return; }

  players.attach(socket, row);
  registerHandlers(io, socket, { db, players, parties, friends, matchmaker });
  friends.notifyFriendsOf(userId);

  socket.on('disconnect', () => {
    const wasActive = players.detach(socket);
    if (!wasActive) return;
    matchmaker.leave(userId, 'disconnected');
    parties.onDisconnect(userId);
    friends.notifyFriendsOf(userId);
  });
});

server.listen(CFG.port, () => {
  console.log(`${GAME.NAME} v${GAME.VERSION} listening on :${CFG.port} (${CFG.nodeEnv})`);
  console.log(`[config] data=${CFG.dataDir} target=${CFG.targetPlayers} minReal=${CFG.minRealPlayers} wait=${CFG.maxWaitSec}s bots=${CFG.botsEnabled}`);
});

function shutdown(signal) {
  console.log(`[server] ${signal} received, shutting down`);
  matchmaker.stop();
  io.close(() => {
    server.close(() => { db.close(); process.exit(0); });
  });
  setTimeout(() => process.exit(0), 5000).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('unhandledRejection', (e) => console.error('[unhandledRejection]', e));

const express = require('express');
const http = require('http');
const path = require('path');
const { ExpressPeerServer } = require('peer');

const app = express();
app.use(express.json({ limit: '16kb' }));

// Lightweight in-memory lobby for the free single-instance web service.
const lobbyPlayers = new Map();
const lobbyInvites = new Map();
const PRESENCE_TTL = 30000;
const cleanName = value => String(value || '').trim().replace(/\\s+/g, ' ').slice(0, 20);
const cleanPeerId = value => String(value || '').trim().slice(0, 100);
function pruneLobby() {
  const now = Date.now();
  for (const [id, player] of lobbyPlayers) if (now - player.lastSeen > PRESENCE_TTL) lobbyPlayers.delete(id);
  for (const [id, invite] of lobbyInvites) if (now - invite.createdAt > 120000 || invite.status !== 'pending') lobbyInvites.delete(id);
}

app.set('trust proxy', true);

const server = http.createServer(app);
const PORT = Number(process.env.PORT) || 10000;

// Render terminates HTTPS at its proxy. Tell PeerJS to trust forwarded headers.
const peerServer = ExpressPeerServer(server, {
  path: '/',
  proxied: true,
  debug: true
});

app.use('/peerjs', peerServer);

app.post('/api/presence', (req, res) => {
  pruneLobby();
  const peerId = cleanPeerId(req.body?.peerId);
  const name = cleanName(req.body?.name);
  if (!peerId || name.length < 2) return res.status(400).json({ error: 'نام یا شناسه بازیکن معتبر نیست.' });
  lobbyPlayers.set(peerId, { peerId, name, lastSeen: Date.now() });
  res.json({ ok: true });
});

app.get('/api/lobby', (req, res) => {
  pruneLobby();
  const peerId = cleanPeerId(req.query.peerId);
  const players = [...lobbyPlayers.values()].map(({ peerId, name }) => ({ peerId, name }));
  const invites = [...lobbyInvites.values()].filter(x => x.toPeerId === peerId || x.fromPeerId === peerId);
  res.json({ players, invites });
});

app.post('/api/invite', (req, res) => {
  pruneLobby();
  const fromPeerId = cleanPeerId(req.body?.fromPeerId);
  const toPeerId = cleanPeerId(req.body?.toPeerId);
  const fromName = cleanName(req.body?.fromName);
  if (!lobbyPlayers.has(fromPeerId) || !lobbyPlayers.has(toPeerId) || fromPeerId === toPeerId)
    return res.status(404).json({ error: 'بازیکن موردنظر دیگر آنلاین نیست.' });
  if ([...lobbyInvites.values()].some(x => x.fromPeerId === fromPeerId && x.toPeerId === toPeerId && x.status === 'pending'))
    return res.status(409).json({ error: 'درخواست قبلاً ارسال شده است.' });
  const id = require('crypto').randomBytes(12).toString('hex');
  lobbyInvites.set(id, { id, fromPeerId, toPeerId, fromName: fromName || lobbyPlayers.get(fromPeerId).name, status: 'pending', createdAt: Date.now() });
  res.status(201).json({ ok: true, id });
});

app.post('/api/invite/:id/respond', (req, res) => {
  pruneLobby();
  const invite = lobbyInvites.get(req.params.id);
  const peerId = cleanPeerId(req.body?.peerId);
  if (!invite || invite.toPeerId !== peerId || invite.status !== 'pending')
    return res.status(404).json({ error: 'این درخواست دیگر معتبر نیست.' });
  invite.status = req.body?.accepted === true ? 'accepted' : 'declined';
  res.json({ ok: true, status: invite.status });
});

app.get('/health', (_req, res) => {
  res.status(200).json({ ok: true, service: 'chess-arena' });
});

app.use(express.static(__dirname));

app.get('/', (_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Chess Arena listening on port ${PORT}`);
});

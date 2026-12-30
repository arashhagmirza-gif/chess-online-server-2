const express = require('express');
const http = require('http');
const path = require('path');
const { ExpressPeerServer } = require('peer');

const app = express();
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

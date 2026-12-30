const express = require('express');
const http = require('http');
const path = require('path');
const { ExpressPeerServer } = require('peer');

const app = express();
const server = http.createServer(app);
const PORT = Number(process.env.PORT) || 10000;

// The browser game connects to this same domain at /peerjs.
const peerServer = ExpressPeerServer(server, {
  path: '/',
  debug: process.env.NODE_ENV !== 'production'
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
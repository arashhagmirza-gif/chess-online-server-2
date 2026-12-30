# Chess Arena

Online chess game with a Node.js/Express host and a PeerJS signaling endpoint.

## Files
- `index.html` — the browser game (upload the supplied Chess Arena HTML file here).
- `server.js` — serves the game and hosts PeerJS signaling at `/peerjs`.
- `render.yaml` — Render web service configuration.

## Run locally
```bash
npm install
npm start
```
Open http://localhost:10000.

## Deploy on Render
Connect this GitHub repository to Render and deploy it as a Web Service. Render can also detect `render.yaml` as a Blueprint. The service uses the assigned `PORT` automatically.

The game expects PeerJS on the same hostname at `/peerjs`; do not deploy it as a static-only site.

# Screenlink

Screenlink is a low-latency screen mirroring app built with WebRTC mesh streaming, a Next.js host/viewer frontend, and a Socket.io signaling service.

## Stack

- Frontend: Next.js (App Router), React, Tailwind CSS, Lucide
- Signaling: Node.js, Express, Socket.io
- Streaming: WebRTC peer-to-peer (host creates one peer connection per viewer)

## Local Setup

1. Copy env values:

```bash
cp .env.example .env
```

2. Install all workspace dependencies:

```bash
npm install
```

3. Run both apps:

```bash
npm run dev
```

Frontend: `http://localhost:3000`  
Signaling: `http://localhost:4000`

## Environment Variables

- `NEXT_PUBLIC_SIGNALING_URL` - signaling server URL used by the frontend.
- `PORT` - signaling server listen port (default `4000`).
- `CORS_ORIGIN` - allowed frontend origin for signaling CORS.

## Deployment

- Deploy `frontend` to Vercel or Netlify.
- Deploy `signaling` to Render, Railway, or Fly.io.
- Set `NEXT_PUBLIC_SIGNALING_URL` in frontend deployment to your deployed signaling URL.
- Set `CORS_ORIGIN` in signaling deployment to your frontend URL.

## Notes On Latency And Scale

- Default host capture requests up to 60 FPS with audio off by default to reduce overhead.
- Optional audio toggle is available for sessions that need it.
- Mesh WebRTC is best for small audiences. Recommended ceiling is around 4-6 viewers depending on host uplink and hardware.
- For stricter NAT/firewall conditions, add TURN in production.

## Validation Checklist

- Host can start/stop sharing and generates a watcher link.
- Viewers joining the link see live stream and preserved aspect ratio.
- Viewer count updates on host as clients join/leave.
- Denied screen permissions are surfaced with retry guidance.
- Native browser "Stop Sharing" cleanly ends viewer sessions.
- Cross-browser smoke test in latest Chrome/Edge.

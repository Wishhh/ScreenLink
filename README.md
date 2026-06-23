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

## Test On Another Device (Same Wi-Fi)

`localhost` only works on the computer running the app. For phone/tablet testing on your LAN:

1. Find your computer LAN IP (example: `192.168.1.25`)
2. Start both services with `npm run dev`
3. On the host computer, open: `http://192.168.1.25:3000`
4. Share the generated watch link (it will use the same LAN host automatically)
5. On your phone, open that link while connected to the same Wi-Fi
6. Keep signaling running with `ALLOW_LAN_CORS=true` (default in `.env.example`)

## Environment Variables

### Frontend (Vercel)

- `NEXT_PUBLIC_SIGNALING_URL` - **required in production**. Public HTTPS URL of your signaling server.
  - Example: `https://screenlink-signaling.onrender.com`
  - Do **not** use `http://localhost:4000` in Vercel

### Signaling (Render / Railway / Fly.io)

- `PORT` - listen port (platform usually sets this)
- `CORS_ORIGIN` - your Vercel frontend URL
  - Example: `https://screenlink.vercel.app`
- `ALLOW_LAN_CORS` - set `true` only for LAN testing; use `false` in production

## Production Deployment (Required For Mobile / Other Devices)

Vercel hosts only the frontend. You must deploy signaling separately.

### 1) Deploy signaling (Render example)

1. Push this repo to GitHub
2. Create a new **Web Service** on Render
3. Point it to the `signaling/` folder (or use `signaling/render.yaml`)
4. Set env vars:
   - `CORS_ORIGIN=https://YOUR-VERCEL-APP.vercel.app`
   - `ALLOW_LAN_CORS=false`
5. Deploy and copy the public URL (example: `https://screenlink-signaling.onrender.com`)

### 2) Configure Vercel frontend

In Vercel project settings → Environment Variables:

- `NEXT_PUBLIC_SIGNALING_URL=https://screenlink-signaling.onrender.com`

Redeploy Vercel after saving.

### 3) Verify

- Open your Vercel app on mobile
- Start mirroring on desktop
- Open the watch link on mobile
- You should **not** see `ws://localhost:4000` in the browser console

## Notes On Latency And Scale

- Default host capture requests up to 60 FPS with audio off by default to reduce overhead.
- Optional audio toggle is available for sessions that need it.
- Mesh WebRTC is best for small audiences. Recommended ceiling is around 4-6 viewers depending on host uplink and hardware.
- For strict NAT/firewall conditions across different networks, add a TURN server in production.

## Validation Checklist

- Host can start/stop sharing and generates a watcher link.
- Viewers joining the link see live stream and preserved aspect ratio.
- Viewer count updates on host as clients join/leave.
- Denied screen permissions are surfaced with retry guidance.
- Native browser "Stop Sharing" cleanly ends viewer sessions.
- Cross-device test: phone on LTE/Wi-Fi can connect when signaling URL is public HTTPS.
- Cross-browser smoke test in latest Chrome/Edge.

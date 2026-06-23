import "dotenv/config";
import express from "express";
import cors from "cors";
import { createServer } from "http";
import { Server } from "socket.io";
import { getOrCreateRoom, getRoom, removeViewerFromRooms, setHostDisconnected } from "./rooms";
import { IceMessage, SdpMessage } from "./types";
import { createCorsOriginChecker } from "./cors";

const app = express();
const httpServer = createServer(app);

const corsOrigins = (process.env.CORS_ORIGIN ?? "http://localhost:3000")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const corsOriginChecker = createCorsOriginChecker(corsOrigins);

app.use(cors({ origin: corsOriginChecker }));
app.get("/", (_, res) => {
  res.json({
    service: "screenlink-signaling",
    status: "ok",
    health: "/health",
    socket: "/socket.io/"
  });
});
app.get("/health", (_, res) => {
  res.json({ ok: true, service: "screenlink-signaling" });
});

const io = new Server(httpServer, {
  cors: {
    origin: corsOriginChecker,
    methods: ["GET", "POST"]
  },
  pingTimeout: 60000,
  pingInterval: 25000
});

io.on("connection", (socket) => {
  socket.on("host:create_room", ({ roomId }: { roomId: string }) => {
    const room = getOrCreateRoom(roomId);
    room.hostSocketId = socket.id;
    room.active = true;
    socket.join(roomId);
    socket.emit("room:viewer_count", { roomId, viewerCount: room.viewers.size });

    room.viewers.forEach((viewerId) => {
      io.to(room.hostSocketId!).emit("viewer:joined", { roomId, viewerId });
    });

    io.to(roomId).emit("room:host_available", { roomId });
  });

  socket.on("viewer:join_room", ({ roomId }: { roomId: string }) => {
    const room = getOrCreateRoom(roomId);
    room.viewers.add(socket.id);
    socket.join(roomId);

    if (!room.hostSocketId || !room.active) {
      socket.emit("room:waiting_for_host", { roomId });
      return;
    }

    io.to(room.hostSocketId).emit("viewer:joined", { roomId, viewerId: socket.id });
    io.to(room.hostSocketId).emit("room:viewer_count", { roomId, viewerCount: room.viewers.size });
  });

  socket.on("webrtc:offer", (payload: SdpMessage) => {
    io.to(payload.targetId).emit("webrtc:offer", payload);
  });

  socket.on("webrtc:answer", (payload: SdpMessage) => {
    io.to(payload.targetId).emit("webrtc:answer", payload);
  });

  socket.on("webrtc:ice_candidate", (payload: IceMessage) => {
    io.to(payload.targetId).emit("webrtc:ice_candidate", payload);
  });

  socket.on("room:host_stopped", ({ roomId }: { roomId: string }) => {
    const room = getRoom(roomId);
    if (!room) return;
    room.active = false;
    room.hostSocketId = null;
    io.to(roomId).emit("room:host_stopped", { roomId });
  });

  socket.on("disconnect", () => {
    const hostRooms = setHostDisconnected(socket.id);
    hostRooms.forEach((roomId) => {
      io.to(roomId).emit("room:host_stopped", { roomId });
    });

    const viewerRooms = removeViewerFromRooms(socket.id);
    viewerRooms.forEach((roomId) => {
      const room = getRoom(roomId);
      if (room?.hostSocketId) {
        io.to(room.hostSocketId).emit("viewer:left", { roomId, viewerId: socket.id });
        io.to(room.hostSocketId).emit("room:viewer_count", { roomId, viewerCount: room.viewers.size });
      }
    });
  });
});

const port = Number(process.env.PORT ?? 4000);
const host = "0.0.0.0";

httpServer.listen(port, host, () => {
  console.log(`signaling listening on ${host}:${port}`);
  console.log(`allowed CORS origins: ${corsOrigins.join(", ") || "(none configured)"}`);
  console.log(`allow vercel origins: ${process.env.ALLOW_VERCEL_ORIGINS !== "false"}`);
});

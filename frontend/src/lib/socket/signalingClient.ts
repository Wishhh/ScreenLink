import { io, Socket } from "socket.io-client";
import { appConfig } from "../config";

let socketInstance: Socket | null = null;

export function getSignalingSocket(): Socket {
  if (!socketInstance) {
    socketInstance = io(appConfig.signalingUrl, {
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 500
    });
  }
  return socketInstance;
}

export function disconnectSignalingSocket() {
  socketInstance?.disconnect();
  socketInstance = null;
}

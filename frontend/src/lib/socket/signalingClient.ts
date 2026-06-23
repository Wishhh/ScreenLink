import { io, Socket } from "socket.io-client";
import { getSignalingConfigError, getSignalingUrl } from "../config";

let socketInstance: Socket | null = null;
let connectedUrl: string | null = null;

export function getSignalingSocket(): Socket | null {
  const configError = getSignalingConfigError();
  if (configError) {
    return null;
  }

  const url = getSignalingUrl();
  if (!url) {
    return null;
  }

  if (socketInstance && connectedUrl === url) {
    return socketInstance;
  }

  socketInstance?.disconnect();
  socketInstance = io(url, {
    transports: ["polling", "websocket"],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 500,
    timeout: 20000
  });
  connectedUrl = url;

  return socketInstance;
}

export function disconnectSignalingSocket() {
  socketInstance?.disconnect();
  socketInstance = null;
  connectedUrl = null;
}

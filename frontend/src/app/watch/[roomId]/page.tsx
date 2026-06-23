"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { ViewerPlayer } from "@/components/viewer/ViewerPlayer";
import { getSignalingConfigError } from "@/lib/config";
import { getSignalingSocket } from "@/lib/socket/signalingClient";
import { IcePayload, SdpPayload, StreamStatus } from "@/types/signaling";
import { ViewerPeerClient } from "@/lib/webrtc/viewerPeerClient";
import { flushIceCandidates, queueOrAddIceCandidate } from "@/lib/webrtc/iceCandidates";

export default function WatchPage() {
  const params = useParams<{ roomId: string }>();
  const roomId = params.roomId;
  const socketRef = useRef<ReturnType<typeof getSignalingSocket>>(null);
  const peerClientRef = useRef<ViewerPeerClient | null>(null);
  const iceQueueRef = useRef<RTCIceCandidateInit[]>([]);

  const [stream, setStream] = useState<MediaStream | null>(null);
  const [status, setStatus] = useState<StreamStatus>("idle");
  const [error, setError] = useState<string | null>(null);

  const statusText = useMemo(() => {
    if (status === "live") return "Live";
    if (status === "ended") return "Stream Ended";
    if (status === "disconnected") return "Disconnected";
    return "Waiting for host...";
  }, [status]);

  useEffect(() => {
    if (!roomId) return;

    const configError = getSignalingConfigError();
    if (configError) {
      setError(configError);
      setStatus("error");
      return;
    }

    const socket = getSignalingSocket();
    if (!socket) {
      setError("Signaling server is not configured.");
      setStatus("error");
      return;
    }
    socketRef.current = socket;

    const peerClient = new ViewerPeerClient((remoteStream) => {
      setStream(remoteStream);
      setStatus("live");
    });
    peerClientRef.current = peerClient;

    const joinRoom = () => {
      socket.emit("viewer:join_room", { roomId });
      setStatus((prev) => (prev === "ended" ? prev : "idle"));
    };

    const onConnectError = (connectError: Error) => {
      setError(`Cannot reach signaling server. (${connectError.message})`);
      setStatus("error");
    };

    if (socket.connected) joinRoom();
    socket.on("connect", joinRoom);
    socket.on("connect_error", onConnectError);
    socket.on("disconnect", () => {
      setStatus((prev) => (prev === "live" ? "disconnected" : prev));
    });

    socket.on("room:host_stopped", () => {
      setStatus("ended");
      setStream(null);
      peerClient.close();
    });
    socket.on("room:waiting_for_host", () => {
      setStatus("idle");
    });
    socket.on("room:host_available", () => {
      socket.emit("viewer:join_room", { roomId });
    });

    socket.on("room:error", ({ message }: { message: string }) => {
      setError(message);
    });

    socket.on("webrtc:offer", async (payload: SdpPayload) => {
      if (payload.roomId !== roomId) return;

      iceQueueRef.current = [];
      const pc = peerClient.resetPeer();

      pc.onicecandidate = (event) => {
        if (!event.candidate) return;
        if (!socket.id) return;
        socket.emit("webrtc:ice_candidate", {
          roomId,
          targetId: payload.fromId,
          fromId: socket.id,
          candidate: event.candidate.toJSON()
        } satisfies IcePayload);
      };

      try {
        await pc.setRemoteDescription(payload.sdp);
        await flushIceCandidates(pc, iceQueueRef.current);
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        if (!socket.id) return;
        socket.emit("webrtc:answer", {
          roomId,
          targetId: payload.fromId,
          fromId: socket.id,
          sdp: answer
        } satisfies SdpPayload);
      } catch (negotiationError) {
        console.error("Failed to handle host offer", negotiationError);
        setError("Failed to connect to host stream.");
      }
    });

    socket.on("webrtc:ice_candidate", async (payload: IcePayload) => {
      const pc = peerClient.getPeer();
      if (!pc) return;
      await queueOrAddIceCandidate(pc, payload.candidate, iceQueueRef.current);
    });

    return () => {
      socket.off("connect", joinRoom);
      socket.off("connect_error", onConnectError);
      socket.off("disconnect");
      socket.off("room:host_stopped");
      socket.off("room:waiting_for_host");
      socket.off("room:host_available");
      socket.off("room:error");
      socket.off("webrtc:offer");
      socket.off("webrtc:ice_candidate");
      peerClient.close();
    };
  }, [roomId]);

  return (
    <main className="relative h-screen w-screen bg-black">
      <div className="absolute left-4 top-4 z-10 rounded-full bg-black/60 px-3 py-1 text-xs text-slate-100">
        {statusText}
      </div>
      {error ? (
        <div className="absolute left-4 top-14 z-10 rounded-md bg-rose-900/80 px-3 py-2 text-xs text-rose-100">
          {error}
        </div>
      ) : null}
      {stream ? (
        <ViewerPlayer stream={stream} />
      ) : (
        <div className="flex h-full items-center justify-center text-slate-300">{statusText}</div>
      )}
    </main>
  );
}

"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { HostControls } from "@/components/host/HostControls";
import { LivePreview } from "@/components/host/LivePreview";
import { getSignalingConfigError } from "@/lib/config";
import { getSignalingSocket } from "@/lib/socket/signalingClient";
import { HostPeerManager } from "@/lib/webrtc/hostPeerManager";
import { flushIceCandidates, queueOrAddIceCandidate } from "@/lib/webrtc/iceCandidates";
import { IcePayload, SdpPayload, StreamStatus, ViewerJoinedPayload } from "@/types/signaling";

export default function HomePage() {
  const socketRef = useRef<ReturnType<typeof getSignalingSocket>>(null);
  const managerRef = useRef<HostPeerManager | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const roomIdRef = useRef<string | null>(null);
  const iceQueuesRef = useRef<Map<string, RTCIceCandidateInit[]>>(new Map());

  const [status, setStatus] = useState<StreamStatus>("idle");
  const [viewerCount, setViewerCount] = useState(0);
  const [includeAudio, setIncludeAudio] = useState(false);
  const [optimizeMotion, setOptimizeMotion] = useState(false);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [roomIdState, setRoomIdState] = useState<string | null>(null);
  const [isBrowserSupported, setIsBrowserSupported] = useState(false);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  const shareUrl = useMemo(() => {
    if (!roomIdState || typeof window === "undefined") return "";
    return `${window.location.origin}/watch/${roomIdState}`;
  }, [roomIdState]);

  useEffect(() => {
    setIsBrowserSupported(
      Boolean(window.RTCPeerConnection) && Boolean(navigator.mediaDevices?.getDisplayMedia)
    );
  }, []);

  useEffect(() => {
    const configError = getSignalingConfigError();
    if (configError) {
      setError(configError);
      setStatus("error");
      return;
    }

    const socket = getSignalingSocket();
    if (!socket) return;
    socketRef.current = socket;

    const onConnectError = (connectError: Error) => {
      setError(`Cannot reach signaling server. Check NEXT_PUBLIC_SIGNALING_URL. (${connectError.message})`);
      setStatus("error");
    };

    socket.on("connect", () => {
      setError(null);
      if (streamRef.current && roomIdRef.current) {
        socket.emit("host:create_room", { roomId: roomIdRef.current });
        setStatus("live");
      }
    });

    socket.on("connect_error", onConnectError);

    socket.on("disconnect", () => {
      setStatus((prev) => (prev === "live" ? "disconnected" : prev));
    });

    socket.on("room:viewer_count", ({ viewerCount: nextCount }: { viewerCount: number }) => {
      setViewerCount(nextCount);
    });

    socket.on("viewer:joined", async ({ viewerId }: ViewerJoinedPayload) => {
      if (!managerRef.current || !roomIdRef.current) return;
      if (!socket.id) return;
      const currentRoomId = roomIdRef.current;

      managerRef.current.closePeer(viewerId);
      iceQueuesRef.current.delete(viewerId);

      const pc = managerRef.current.createPeer(viewerId);
      const iceQueue: RTCIceCandidateInit[] = [];
      iceQueuesRef.current.set(viewerId, iceQueue);

      pc.onicecandidate = (event) => {
        if (!event.candidate) return;
        if (!socket.id) return;
        const socketId = socket.id;
        socket.emit("webrtc:ice_candidate", {
          roomId: currentRoomId,
          targetId: viewerId,
          fromId: socketId,
          candidate: event.candidate.toJSON()
        } satisfies IcePayload);
      };

      try {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        if (!socket.id) return;
        const socketId = socket.id;
        socket.emit("webrtc:offer", {
          roomId: currentRoomId,
          targetId: viewerId,
          fromId: socketId,
          sdp: offer
        } satisfies SdpPayload);
      } catch (negotiationError) {
        console.error("Failed to negotiate with viewer", negotiationError);
        setError("Failed to connect to a viewer.");
      }
    });

    socket.on("webrtc:answer", async (payload: SdpPayload) => {
      const viewerId = payload.fromId;
      const pc = managerRef.current?.getPeer(viewerId);
      const iceQueue = iceQueuesRef.current.get(viewerId);
      if (!pc || !iceQueue) return;

      try {
        await pc.setRemoteDescription(payload.sdp);
        await flushIceCandidates(pc, iceQueue);
      } catch (negotiationError) {
        console.error("Failed to apply viewer answer", negotiationError);
      }
    });

    socket.on("webrtc:ice_candidate", async (payload: IcePayload) => {
      const pc = managerRef.current?.getPeer(payload.fromId);
      const iceQueue = iceQueuesRef.current.get(payload.fromId);
      if (!pc || !iceQueue) return;
      await queueOrAddIceCandidate(pc, payload.candidate, iceQueue);
    });

    socket.on("viewer:left", ({ viewerId }: { viewerId: string }) => {
      managerRef.current?.closePeer(viewerId);
      iceQueuesRef.current.delete(viewerId);
    });

    socket.on("room:error", ({ message }: { message: string }) => {
      setError(message);
      setStatus("error");
    });

    return () => {
      socket.off("connect");
      socket.off("connect_error", onConnectError);
      socket.off("disconnect");
      socket.off("room:viewer_count");
      socket.off("viewer:joined");
      socket.off("webrtc:answer");
      socket.off("webrtc:ice_candidate");
      socket.off("viewer:left");
      socket.off("room:error");
    };
  }, []);

  const stopMirroring = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    managerRef.current?.closeAll();
    managerRef.current = null;
    iceQueuesRef.current.clear();
    if (roomIdRef.current) {
      socketRef.current?.emit("room:host_stopped", { roomId: roomIdRef.current });
    }
    roomIdRef.current = null;
    setRoomIdState(null);
    setLocalStream(null);
    setViewerCount(0);
    setStatus("ended");
  };

  const startMirroring = async () => {
    setError(null);

    const configError = getSignalingConfigError();
    if (configError) {
      setStatus("error");
      setError(configError);
      return;
    }

    const socket = getSignalingSocket();
    if (!socket) {
      setStatus("error");
      setError("Signaling server is not configured.");
      return;
    }
    socketRef.current = socket;

    if (!isBrowserSupported) {
      setStatus("error");
      setError("Your browser does not support WebRTC screen sharing.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          frameRate: { ideal: 60, max: 60 }
        },
        audio: includeAudio
          ? {
              echoCancellation: false,
              noiseSuppression: false,
              autoGainControl: false
            }
          : false
      });

      const [screenTrack] = stream.getVideoTracks();
      if (screenTrack) {
        screenTrack.contentHint = optimizeMotion ? "motion" : "detail";
        screenTrack.onended = () => {
          stopMirroring();
        };
      }

      const roomId = crypto.randomUUID();
      roomIdRef.current = roomId;
      setRoomIdState(roomId);
      streamRef.current = stream;
      managerRef.current = new HostPeerManager(stream);
      setLocalStream(stream);
      setStatus("live");
      socket.emit("host:create_room", { roomId });
    } catch (err) {
      setStatus("error");
      if (err instanceof DOMException && err.name === "NotAllowedError") {
        setError("Screen share permission denied. Please allow access and retry.");
        return;
      }
      setError("Failed to start mirroring. Please retry.");
    }
  };

  const copyLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopyState("copied");
      setTimeout(() => setCopyState("idle"), 1400);
    } catch {
      setCopyState("error");
    }
  };

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-6 p-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">Screenlink</h1>
        <p className="text-sm text-slate-400">
          Ultra-low-latency screen mirroring for quick one-to-many sessions.
        </p>
      </header>

      <HostControls
        onStart={startMirroring}
        onStop={stopMirroring}
        onCopy={copyLink}
        canStart={isBrowserSupported}
        isSharing={Boolean(localStream)}
        includeAudio={includeAudio}
        onToggleAudio={setIncludeAudio}
        optimizeMotion={optimizeMotion}
        onToggleMotion={setOptimizeMotion}
        viewerCount={viewerCount}
        status={status}
        shareUrl={shareUrl}
        copyState={copyState}
        error={error}
      />

      <section>
        <h2 className="mb-3 text-sm text-slate-400">Live preview</h2>
        <LivePreview stream={localStream} />
      </section>
    </main>
  );
}

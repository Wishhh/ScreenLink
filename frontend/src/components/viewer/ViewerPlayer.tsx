"use client";

import { useEffect, useRef } from "react";

type Props = {
  stream: MediaStream | null;
};

export function ViewerPlayer({ stream }: Props) {
  const ref = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;

    if (!stream) {
      video.srcObject = null;
      return;
    }

    video.srcObject = stream;
    void video.play().catch((error) => {
      console.error("Viewer video playback failed", error);
    });
  }, [stream]);

  return (
    <video
      ref={ref}
      autoPlay
      muted
      playsInline
      controls={false}
      className="h-screen w-screen bg-black object-contain"
    />
  );
}

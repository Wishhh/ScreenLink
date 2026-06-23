"use client";

import { useEffect, useRef } from "react";

type Props = {
  stream: MediaStream | null;
};

export function ViewerPlayer({ stream }: Props) {
  const ref = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    ref.current.srcObject = stream;
  }, [stream]);

  return (
    <video
      ref={ref}
      autoPlay
      playsInline
      controls={false}
      className="h-screen w-screen bg-black object-contain"
    />
  );
}

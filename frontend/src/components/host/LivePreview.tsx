"use client";

import { useEffect, useRef } from "react";

type Props = {
  stream: MediaStream | null;
};

export function LivePreview({ stream }: Props) {
  const ref = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    ref.current.srcObject = stream;
  }, [stream]);

  return (
    <div className="w-full overflow-hidden rounded-xl border border-slate-800 bg-slate-950/70">
      <video
        ref={ref}
        autoPlay
        muted
        playsInline
        className="h-full max-h-[420px] w-full object-contain"
      />
    </div>
  );
}

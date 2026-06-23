"use client";

import { Copy, Radio, ScreenShare, Volume2 } from "lucide-react";
import { StreamStatus } from "@/types/signaling";

type Props = {
  onStart: () => void;
  onStop: () => void;
  onCopy: () => void;
  canStart: boolean;
  isSharing: boolean;
  includeAudio: boolean;
  onToggleAudio: (next: boolean) => void;
  optimizeMotion: boolean;
  onToggleMotion: (next: boolean) => void;
  viewerCount: number;
  status: StreamStatus;
  shareUrl: string;
  copyState: "idle" | "copied" | "error";
  error: string | null;
};

const badgeColorMap: Record<StreamStatus, string> = {
  idle: "bg-slate-700",
  live: "bg-emerald-600",
  disconnected: "bg-amber-600",
  ended: "bg-slate-600",
  error: "bg-rose-700"
};

export function HostControls(props: Props) {
  const {
    onStart,
    onStop,
    onCopy,
    canStart,
    isSharing,
    includeAudio,
    onToggleAudio,
    optimizeMotion,
    onToggleMotion,
    viewerCount,
    status,
    shareUrl,
    copyState,
    error
  } = props;

  return (
    <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/80 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className={`rounded-full px-3 py-1 text-xs ${badgeColorMap[status]}`}>
          {status.toUpperCase()}
        </span>
        <span className="inline-flex items-center gap-2 rounded-full bg-slate-800 px-3 py-1 text-xs">
          <Radio className="h-3 w-3" />
          Viewers: {viewerCount}
        </span>
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={!canStart || isSharing}
          onClick={onStart}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:bg-slate-700"
        >
          <ScreenShare className="h-4 w-4" />
          Start Mirroring
        </button>
        <button
          type="button"
          disabled={!isSharing}
          onClick={onStop}
          className="rounded-lg border border-slate-700 px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"
        >
          Stop
        </button>
      </div>

      <div className="grid gap-2 text-sm sm:grid-cols-2">
        <label className="flex items-center justify-between rounded-lg border border-slate-700 p-3">
          <span className="inline-flex items-center gap-2">
            <Volume2 className="h-4 w-4" /> Include audio
          </span>
          <input
            type="checkbox"
            checked={includeAudio}
            onChange={(e) => onToggleAudio(e.target.checked)}
          />
        </label>
        <label className="flex items-center justify-between rounded-lg border border-slate-700 p-3">
          <span>Optimize for motion</span>
          <input
            type="checkbox"
            checked={optimizeMotion}
            onChange={(e) => onToggleMotion(e.target.checked)}
          />
        </label>
      </div>

      <div className="space-y-2">
        <p className="text-xs text-slate-400">Share link</p>
        <div className="flex gap-2">
          <input
            readOnly
            value={shareUrl}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 p-2 text-sm"
          />
          <button
            type="button"
            disabled={!shareUrl}
            onClick={onCopy}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm disabled:opacity-50"
          >
            <Copy className="h-4 w-4" />
            {copyState === "copied" ? "Copied" : copyState === "error" ? "Retry" : "Copy"}
          </button>
        </div>
      </div>

      {error ? (
        <p className="rounded-lg border border-rose-700 bg-rose-950/40 p-2 text-sm text-rose-200">{error}</p>
      ) : null}
    </div>
  );
}

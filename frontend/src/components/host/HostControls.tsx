"use client";

import { Camera, Copy, Monitor, Radio, Share2, Volume2 } from "lucide-react";
import { CaptureMode, MediaCapabilities, getCaptureModeLabel } from "@/lib/media/captureCapabilities";
import { StreamStatus } from "@/types/signaling";

type Props = {
  onStart: () => void;
  onStop: () => void;
  onCopy: () => void;
  canStart: boolean;
  isSharing: boolean;
  captureMode: CaptureMode;
  onCaptureModeChange: (mode: CaptureMode) => void;
  capabilities: MediaCapabilities | null;
  useFrontCamera: boolean;
  onToggleFrontCamera: (next: boolean) => void;
  includeAudio: boolean;
  onToggleAudio: (next: boolean) => void;
  optimizeMotion: boolean;
  onToggleMotion: (next: boolean) => void;
  viewerCount: number;
  status: StreamStatus;
  shareUrl: string;
  copyState: "idle" | "copied" | "shared" | "error";
  capabilityHint: string | null;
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
    captureMode,
    onCaptureModeChange,
    capabilities,
    useFrontCamera,
    onToggleFrontCamera,
    includeAudio,
    onToggleAudio,
    optimizeMotion,
    onToggleMotion,
    viewerCount,
    status,
    shareUrl,
    copyState,
    capabilityHint,
    error
  } = props;

  const showModePicker =
    capabilities?.hasScreenShare && capabilities?.hasCamera && !isSharing;
  const showFrontCameraToggle = captureMode === "camera" && !isSharing;
  const showMotionToggle = captureMode === "screen" && !isSharing;
  const StartIcon = captureMode === "screen" ? Monitor : Camera;

  return (
    <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/80 p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className={`rounded-full px-3 py-1 text-xs ${badgeColorMap[status]}`}>
          {status.toUpperCase()}
        </span>
        <span className="inline-flex items-center gap-2 rounded-full bg-slate-800 px-3 py-1 text-xs">
          <Radio className="h-3 w-3" />
          Viewers: {viewerCount}
        </span>
      </div>

      {capabilityHint ? (
        <p className="rounded-lg border border-slate-700 bg-slate-950/60 p-3 text-sm text-slate-300">
          {capabilityHint}
        </p>
      ) : null}

      {showModePicker ? (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onCaptureModeChange("screen")}
            className={`rounded-lg border px-3 py-3 text-sm ${
              captureMode === "screen"
                ? "border-indigo-500 bg-indigo-600/20 text-white"
                : "border-slate-700 text-slate-300"
            }`}
          >
            <Monitor className="mx-auto mb-1 h-4 w-4" />
            Screen
          </button>
          <button
            type="button"
            onClick={() => onCaptureModeChange("camera")}
            className={`rounded-lg border px-3 py-3 text-sm ${
              captureMode === "camera"
                ? "border-indigo-500 bg-indigo-600/20 text-white"
                : "border-slate-700 text-slate-300"
            }`}
          >
            <Camera className="mx-auto mb-1 h-4 w-4" />
            Camera
          </button>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={!canStart || isSharing}
          onClick={onStart}
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-3 text-sm font-medium disabled:cursor-not-allowed disabled:bg-slate-700 sm:flex-none sm:py-2"
        >
          <StartIcon className="h-4 w-4" />
          {getCaptureModeLabel(captureMode)}
        </button>
        <button
          type="button"
          disabled={!isSharing}
          onClick={onStop}
          className="min-h-11 rounded-lg border border-slate-700 px-4 py-3 text-sm disabled:cursor-not-allowed disabled:opacity-50 sm:py-2"
        >
          Stop
        </button>
      </div>

      <div className="grid gap-2 text-sm sm:grid-cols-2">
        {showFrontCameraToggle ? (
          <label className="flex items-center justify-between rounded-lg border border-slate-700 p-3">
            <span className="inline-flex items-center gap-2">
              <Camera className="h-4 w-4" /> Front camera
            </span>
            <input
              type="checkbox"
              checked={useFrontCamera}
              onChange={(e) => onToggleFrontCamera(e.target.checked)}
            />
          </label>
        ) : null}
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
        {showMotionToggle ? (
          <label className="flex items-center justify-between rounded-lg border border-slate-700 p-3">
            <span>Optimize for motion</span>
            <input
              type="checkbox"
              checked={optimizeMotion}
              onChange={(e) => onToggleMotion(e.target.checked)}
            />
          </label>
        ) : null}
      </div>

      <div className="space-y-2">
        <p className="text-xs text-slate-400">Share link</p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            readOnly
            value={shareUrl}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-sm"
          />
          <button
            type="button"
            disabled={!shareUrl}
            onClick={onCopy}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-slate-700 px-4 py-3 text-sm disabled:opacity-50 sm:py-2"
          >
            {typeof navigator !== "undefined" && typeof navigator.share === "function" ? (
              <Share2 className="h-4 w-4" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
            {copyState === "copied"
              ? "Copied"
              : copyState === "shared"
                ? "Shared"
                : copyState === "error"
                  ? "Retry"
                  : typeof navigator !== "undefined" && typeof navigator.share === "function"
                    ? "Share"
                    : "Copy"}
          </button>
        </div>
      </div>

      {error ? (
        <p className="rounded-lg border border-rose-700 bg-rose-950/40 p-3 text-sm text-rose-200">{error}</p>
      ) : null}
    </div>
  );
}

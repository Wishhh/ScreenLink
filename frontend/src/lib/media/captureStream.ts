import { CaptureMode } from "./captureCapabilities";

type CaptureOptions = {
  mode: CaptureMode;
  includeAudio: boolean;
  optimizeMotion: boolean;
  useFrontCamera: boolean;
  isMobile: boolean;
};

export async function captureHostStream(options: CaptureOptions): Promise<MediaStream> {
  const { mode, includeAudio, optimizeMotion, useFrontCamera, isMobile } = options;

  if (mode === "screen") {
    if (!navigator.mediaDevices?.getDisplayMedia) {
      throw new DOMException("Screen sharing is not supported on this device.", "NotSupportedError");
    }

    return navigator.mediaDevices.getDisplayMedia({
      video: {
        frameRate: { ideal: isMobile ? 30 : 60, max: isMobile ? 30 : 60 }
      },
      audio: includeAudio
        ? {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false
          }
        : false
    });
  }

  if (!navigator.mediaDevices?.getUserMedia) {
    throw new DOMException("Camera sharing is not supported on this device.", "NotSupportedError");
  }

  return navigator.mediaDevices.getUserMedia({
    video: {
      facingMode: useFrontCamera ? "user" : "environment",
      width: { ideal: 1280 },
      height: { ideal: 720 },
      frameRate: { ideal: 30, max: 30 }
    },
    audio: includeAudio
      ? {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      : false
  });
}

export function applyVideoTrackHints(
  stream: MediaStream,
  mode: CaptureMode,
  optimizeMotion: boolean,
  onEnded: () => void
) {
  const [videoTrack] = stream.getVideoTracks();
  if (!videoTrack) return;

  if (mode === "screen") {
    videoTrack.contentHint = optimizeMotion ? "motion" : "detail";
  }

  videoTrack.onended = onEnded;
}

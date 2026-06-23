export type CaptureMode = "screen" | "camera";

export type MediaCapabilities = {
  hasWebRTC: boolean;
  hasScreenShare: boolean;
  hasCamera: boolean;
  isMobile: boolean;
  isIOS: boolean;
  isAndroid: boolean;
  defaultMode: CaptureMode;
  canHost: boolean;
};

function isMobileUserAgent() {
  if (typeof navigator === "undefined") return false;
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
}

function isIOSUserAgent() {
  if (typeof navigator === "undefined") return false;
  return /iPhone|iPad|iPod/i.test(navigator.userAgent);
}

function isAndroidUserAgent() {
  if (typeof navigator === "undefined") return false;
  return /Android/i.test(navigator.userAgent);
}

export function detectMediaCapabilities(): MediaCapabilities {
  const hasWebRTC = typeof window !== "undefined" && Boolean(window.RTCPeerConnection);
  const hasScreenShare = Boolean(navigator.mediaDevices?.getDisplayMedia);
  const hasCamera = Boolean(navigator.mediaDevices?.getUserMedia);
  const isMobile = isMobileUserAgent();
  const isIOS = isIOSUserAgent();
  const isAndroid = isAndroidUserAgent();

  let defaultMode: CaptureMode = "screen";
  if (hasScreenShare && !isMobile) {
    defaultMode = "screen";
  } else if (hasScreenShare && isAndroid) {
    defaultMode = "screen";
  } else if (hasCamera) {
    defaultMode = "camera";
  }

  return {
    hasWebRTC,
    hasScreenShare,
    hasCamera,
    isMobile,
    isIOS,
    isAndroid,
    defaultMode,
    canHost: hasWebRTC && (hasScreenShare || hasCamera)
  };
}

export function getCaptureModeLabel(mode: CaptureMode) {
  return mode === "screen" ? "Share Screen" : "Share Camera";
}

export function getCapabilityHint(capabilities: MediaCapabilities) {
  if (!capabilities.canHost) {
    return "This browser cannot host a stream. Try Chrome or Edge on Android/desktop.";
  }

  if (capabilities.isIOS && !capabilities.hasScreenShare) {
    return "iPhone/iPad cannot share the device screen in the browser. Use Share Camera, or host from a desktop/Android device.";
  }

  if (capabilities.isMobile && capabilities.hasScreenShare) {
    return "On Android, you can share your screen or camera. Use Chrome for best results.";
  }

  if (capabilities.isMobile && capabilities.hasCamera) {
    return "Share your phone camera live. Viewers open the link on any device.";
  }

  return "Share from desktop, phone, or tablet. Viewers only need the watch link.";
}

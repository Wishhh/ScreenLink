const LOCAL_SIGNALING_URL = "http://localhost:4000";

function isLocalhostHostname(hostname: string) {
  return hostname === "localhost" || hostname === "127.0.0.1";
}

function isPrivateNetworkHostname(hostname: string) {
  if (isLocalhostHostname(hostname)) return true;
  if (hostname.startsWith("192.168.")) return true;
  if (hostname.startsWith("10.")) return true;

  const [first, second] = hostname.split(".");
  if (first === "172") {
    const secondOctet = Number(second);
    return secondOctet >= 16 && secondOctet <= 31;
  }

  return false;
}

function isLocalhostUrl(url: string) {
  try {
    return isLocalhostHostname(new URL(url).hostname);
  } catch {
    return false;
  }
}

function normalizeUrl(url: string) {
  return url.replace(/\/$/, "");
}

export function getSignalingUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SIGNALING_URL?.trim();

  if (typeof window === "undefined") {
    return configured && !isLocalhostUrl(configured) ? normalizeUrl(configured) : LOCAL_SIGNALING_URL;
  }

  if (configured && !isLocalhostUrl(configured)) {
    return normalizeUrl(configured);
  }

  const { hostname, protocol } = window.location;

  // Another device on your Wi-Fi opens http://192.168.x.x:3000
  if (isPrivateNetworkHostname(hostname) && !isLocalhostHostname(hostname)) {
    return `${protocol}//${hostname}:4000`;
  }

  if (isLocalhostHostname(hostname)) {
    return configured ? normalizeUrl(configured) : LOCAL_SIGNALING_URL;
  }

  return configured ? normalizeUrl(configured) : "";
}

export function getSignalingConfigError(): string | null {
  if (typeof window === "undefined") return null;

  const url = getSignalingUrl();
  const { protocol } = window.location;

  if (!url) {
    return "Signaling server is not configured. Set NEXT_PUBLIC_SIGNALING_URL in Vercel to your public signaling URL.";
  }

  if (isLocalhostUrl(url) && !isLocalhostHostname(window.location.hostname)) {
    return "This app is trying to use localhost for signaling, which only works on the host computer. Set NEXT_PUBLIC_SIGNALING_URL to a public HTTPS URL.";
  }

  if (protocol === "https:" && url.startsWith("http://")) {
    return "Signaling URL must use HTTPS (wss://) when the app is served over HTTPS.";
  }

  return null;
}

export const appConfig = {
  get signalingUrl() {
    return getSignalingUrl();
  }
};

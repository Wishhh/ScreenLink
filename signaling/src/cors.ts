function isPrivateNetworkHostname(hostname: string) {
  if (hostname === "localhost" || hostname === "127.0.0.1") return true;
  if (hostname.startsWith("192.168.")) return true;
  if (hostname.startsWith("10.")) return true;

  const [first, second] = hostname.split(".");
  if (first === "172") {
    const secondOctet = Number(second);
    return secondOctet >= 16 && secondOctet <= 31;
  }

  return false;
}

function isPrivateNetworkOrigin(origin: string) {
  try {
    const { hostname } = new URL(origin);
    return isPrivateNetworkHostname(hostname);
  } catch {
    return false;
  }
}

export function createCorsOriginChecker(allowedOrigins: string[]) {
  const allowLanCors = process.env.ALLOW_LAN_CORS === "true";

  return (origin: string | undefined, callback: (error: Error | null, allow?: boolean) => void) => {
    if (!origin) {
      callback(null, true);
      return;
    }

    if (allowedOrigins.includes(origin) || allowedOrigins.includes("*")) {
      callback(null, true);
      return;
    }

    if (allowLanCors && isPrivateNetworkOrigin(origin)) {
      callback(null, true);
      return;
    }

    callback(new Error(`Origin not allowed by CORS: ${origin}`));
  };
}

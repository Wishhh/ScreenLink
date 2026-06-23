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

function isVercelOrigin(origin: string) {
  try {
    const { protocol, hostname } = new URL(origin);
    return protocol === "https:" && (hostname.endsWith(".vercel.app") || hostname === "vercel.app");
  } catch {
    return false;
  }
}

function isRenderOrigin(origin: string) {
  try {
    const { protocol, hostname } = new URL(origin);
    return protocol === "https:" && hostname.endsWith(".onrender.com");
  } catch {
    return false;
  }
}

function matchesOriginPattern(origin: string, pattern: string) {
  if (pattern === "*") return true;
  if (pattern === origin) return true;
  if (!pattern.includes("*")) return false;

  const regex = new RegExp(
    `^${pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*")}$`
  );
  return regex.test(origin);
}

export function createCorsOriginChecker(allowedOrigins: string[]) {
  const allowLanCors = process.env.ALLOW_LAN_CORS === "true";
  const allowVercelOrigins = process.env.ALLOW_VERCEL_ORIGINS !== "false";
  const allowRenderOrigins = process.env.ALLOW_RENDER_ORIGINS !== "false";

  return (origin: string | undefined, callback: (error: Error | null, allow?: boolean) => void) => {
    if (!origin) {
      callback(null, true);
      return;
    }

    if (allowedOrigins.includes(origin) || allowedOrigins.includes("*")) {
      callback(null, true);
      return;
    }

    if (allowedOrigins.some((pattern) => matchesOriginPattern(origin, pattern))) {
      callback(null, true);
      return;
    }

    if (allowLanCors && isPrivateNetworkOrigin(origin)) {
      callback(null, true);
      return;
    }

    if (allowVercelOrigins && isVercelOrigin(origin)) {
      callback(null, true);
      return;
    }

    if (allowRenderOrigins && isRenderOrigin(origin)) {
      callback(null, true);
      return;
    }

    console.warn(`Blocked CORS origin: ${origin}`);
    callback(null, false);
  };
}

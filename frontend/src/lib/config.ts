const defaultSignalingUrl = "http://localhost:4000";

export const appConfig = {
  signalingUrl: process.env.NEXT_PUBLIC_SIGNALING_URL ?? defaultSignalingUrl
};

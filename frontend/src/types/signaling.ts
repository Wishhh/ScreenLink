export type StreamStatus = "idle" | "live" | "disconnected" | "ended" | "error";

export type SdpPayload = {
  roomId: string;
  targetId: string;
  fromId: string;
  sdp: RTCSessionDescriptionInit;
};

export type IcePayload = {
  roomId: string;
  targetId: string;
  fromId: string;
  candidate: RTCIceCandidateInit;
};

export type RoomMessage = {
  roomId: string;
  message: string;
};

export type ViewerJoinedPayload = {
  roomId: string;
  viewerId: string;
};

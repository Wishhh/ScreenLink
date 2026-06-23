export type RoomRecord = {
  roomId: string;
  hostSocketId: string | null;
  viewers: Set<string>;
  active: boolean;
};

export type SdpMessage = {
  roomId: string;
  targetId: string;
  fromId: string;
  sdp: RTCSessionDescriptionInit;
};

export type IceMessage = {
  roomId: string;
  targetId: string;
  fromId: string;
  candidate: RTCIceCandidateInit;
};

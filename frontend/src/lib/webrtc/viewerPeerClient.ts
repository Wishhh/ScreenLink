type RemoteTrackHandler = (stream: MediaStream) => void;

export class ViewerPeerClient {
  private pc: RTCPeerConnection | null = null;
  private readonly onRemoteTrack: RemoteTrackHandler;
  private readonly iceServers: RTCIceServer[];

  constructor(onRemoteTrack: RemoteTrackHandler) {
    this.onRemoteTrack = onRemoteTrack;
    this.iceServers = [{ urls: "stun:stun.l.google.com:19302" }];
  }

  ensurePeer() {
    if (this.pc) return this.pc;
    this.pc = new RTCPeerConnection({
      iceServers: this.iceServers,
      bundlePolicy: "balanced",
      rtcpMuxPolicy: "require"
    });

    this.pc.ontrack = (event) => {
      const [stream] = event.streams;
      if (stream) this.onRemoteTrack(stream);
    };
    return this.pc;
  }

  getPeer() {
    return this.pc;
  }

  close() {
    this.pc?.close();
    this.pc = null;
  }
}

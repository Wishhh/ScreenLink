type RemoteTrackHandler = (stream: MediaStream) => void;

export class ViewerPeerClient {
  private pc: RTCPeerConnection | null = null;
  private readonly onRemoteTrack: RemoteTrackHandler;
  private readonly iceServers: RTCIceServer[];

  constructor(onRemoteTrack: RemoteTrackHandler) {
    this.onRemoteTrack = onRemoteTrack;
    this.iceServers = [{ urls: "stun:stun.l.google.com:19302" }];
  }

  private createConnection() {
    const pc = new RTCPeerConnection({
      iceServers: this.iceServers,
      bundlePolicy: "balanced",
      rtcpMuxPolicy: "require"
    });

    pc.ontrack = (event) => {
      const stream =
        event.streams.length > 0 ? event.streams[0] : new MediaStream([event.track]);
      this.onRemoteTrack(stream);
    };

    return pc;
  }

  ensurePeer() {
    if (this.pc && this.pc.connectionState !== "closed") {
      return this.pc;
    }

    this.pc = this.createConnection();
    return this.pc;
  }

  resetPeer() {
    this.close();
    this.pc = this.createConnection();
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

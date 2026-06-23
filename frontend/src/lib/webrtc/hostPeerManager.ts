type PeerCreatedCallback = (viewerId: string, pc: RTCPeerConnection) => void;

export class HostPeerManager {
  private readonly peers = new Map<string, RTCPeerConnection>();
  private readonly stream: MediaStream;
  private readonly iceServers: RTCIceServer[];
  private readonly onPeerCreated?: PeerCreatedCallback;

  constructor(stream: MediaStream, onPeerCreated?: PeerCreatedCallback) {
    this.stream = stream;
    this.onPeerCreated = onPeerCreated;
    this.iceServers = [{ urls: "stun:stun.l.google.com:19302" }];
  }

  getPeer(viewerId: string) {
    return this.peers.get(viewerId);
  }

  createPeer(viewerId: string): RTCPeerConnection {
    const existing = this.peers.get(viewerId);
    if (existing && existing.connectionState !== "closed") {
      return existing;
    }

    if (existing) {
      this.peers.delete(viewerId);
    }

    const pc = new RTCPeerConnection({
      iceServers: this.iceServers,
      bundlePolicy: "balanced",
      rtcpMuxPolicy: "require"
    });

    this.stream.getTracks().forEach((track) => {
      pc.addTrack(track, this.stream);
    });

    this.peers.set(viewerId, pc);
    this.onPeerCreated?.(viewerId, pc);
    return pc;
  }

  closePeer(viewerId: string) {
    const pc = this.peers.get(viewerId);
    if (!pc) return;
    pc.close();
    this.peers.delete(viewerId);
  }

  closeAll() {
    this.peers.forEach((pc) => pc.close());
    this.peers.clear();
  }
}

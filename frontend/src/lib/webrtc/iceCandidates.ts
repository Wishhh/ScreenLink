export async function queueOrAddIceCandidate(
  pc: RTCPeerConnection,
  candidate: RTCIceCandidateInit,
  queue: RTCIceCandidateInit[]
) {
  if (!pc.remoteDescription) {
    queue.push(candidate);
    return;
  }

  try {
    await pc.addIceCandidate(candidate);
  } catch (error) {
    console.error("Failed to add ICE candidate", error);
  }
}

export async function flushIceCandidates(pc: RTCPeerConnection, queue: RTCIceCandidateInit[]) {
  if (!pc.remoteDescription) return;

  while (queue.length > 0) {
    const candidate = queue.shift();
    if (!candidate) continue;

    try {
      await pc.addIceCandidate(candidate);
    } catch (error) {
      console.error("Failed to flush ICE candidate", error);
    }
  }
}

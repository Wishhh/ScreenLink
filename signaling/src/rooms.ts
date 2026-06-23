import { RoomRecord } from "./types";

const rooms = new Map<string, RoomRecord>();

export function getOrCreateRoom(roomId: string) {
  if (!rooms.has(roomId)) {
    rooms.set(roomId, {
      roomId,
      hostSocketId: null,
      viewers: new Set<string>(),
      active: false
    });
  }
  return rooms.get(roomId)!;
}

export function getRoom(roomId: string) {
  return rooms.get(roomId);
}

export function removeViewerFromRooms(viewerSocketId: string) {
  const affectedRoomIds: string[] = [];
  rooms.forEach((room) => {
    if (room.viewers.delete(viewerSocketId)) {
      affectedRoomIds.push(room.roomId);
    }
  });
  return affectedRoomIds;
}

export function setHostDisconnected(hostSocketId: string) {
  const affectedRoomIds: string[] = [];
  rooms.forEach((room) => {
    if (room.hostSocketId === hostSocketId) {
      room.active = false;
      room.hostSocketId = null;
      affectedRoomIds.push(room.roomId);
    }
  });
  return affectedRoomIds;
}

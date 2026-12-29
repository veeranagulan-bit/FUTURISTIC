import { io } from 'socket.io-client';
import { getBackendBaseUrl } from './api';

let socket = null;

export function connectSocket(token) {
  if (socket) {
    socket.disconnect();
  }
  const base = getBackendBaseUrl();
  const url = import.meta.env.VITE_SOCKET_URL || base || window.location.origin;
  socket = io(url, {
    auth: { token },
    transports: ['websocket', 'polling'],
  });
  return socket;
}

export function getSocket() {
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

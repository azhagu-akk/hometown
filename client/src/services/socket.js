import { io } from 'socket.io-client';
import { getAccessToken } from './api.js';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || window.location.origin;

if (import.meta.env.PROD && !import.meta.env.VITE_SOCKET_URL) {
  console.warn('[Hometown Hub] VITE_SOCKET_URL is not set; falling back to window.location.origin.');
}

let socketInstance = null;

export function connectSocket() {
  if (socketInstance?.connected) return socketInstance;

  socketInstance = io(SOCKET_URL, {
    withCredentials: true,
    auth: {
      token: getAccessToken() || undefined,
    },
    transports: ['websocket', 'polling'],
    reconnectionAttempts: 5,
    reconnectionDelay: 2000,
  });

  return socketInstance;
}

export function disconnectSocket() {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}

export function getSocket() {
  return socketInstance;
}

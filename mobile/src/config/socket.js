import { io } from 'socket.io-client';
import { getApiServerUrl } from './api';

let socket = null;
let lastUrl = null;

// Lazily (re)creates the socket whenever the configured server URL changes,
// e.g. after the user edits it in Server Settings.
export function getSocket() {
  const url = getApiServerUrl();
  if (!url) return null;

  if (!socket || lastUrl !== url) {
    if (socket) socket.disconnect();
    socket = io(url, { transports: ['websocket', 'polling'], autoConnect: true });
    lastUrl = url;
  }
  return socket;
}

export function authSocket(token) {
  const s = getSocket();
  if (s && token) s.emit('auth', token);
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
    lastUrl = null;
  }
}

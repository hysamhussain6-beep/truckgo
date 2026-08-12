import { io } from 'socket.io-client';
import { API_URL } from './api';

let socket = null;

export function getSocket() {
  if (!socket) {
    // An empty API_URL means "same origin that served this page" — passing
    // no URL to io() does exactly that.
    socket = API_URL
      ? io(API_URL, { autoConnect: true, transports: ['websocket', 'polling'] })
      : io({ autoConnect: true, transports: ['websocket', 'polling'] });
    const token = localStorage.getItem('truckgo_token');
    if (token) socket.emit('auth', token);
    socket.on('connect', () => {
      const t = localStorage.getItem('truckgo_token');
      if (t) socket.emit('auth', t);
    });
  }
  return socket;
}

export function reauth() {
  const token = localStorage.getItem('truckgo_token');
  if (socket && token) socket.emit('auth', token);
}

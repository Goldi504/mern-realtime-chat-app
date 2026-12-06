import { io } from 'socket.io-client';

const rawApiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const SOCKET_URL = rawApiUrl.replace(/^VITE_API_URL=/, '').replace(/\/api\/?$/, '');

export const socket = io(SOCKET_URL, {
  autoConnect: false,
  transports: ['websocket'],
  withCredentials: true,
  auth: (cb) => {
    const token = localStorage.getItem('token');
    cb({ token: token && token !== 'cookie-session' ? token : '' });
  },
});
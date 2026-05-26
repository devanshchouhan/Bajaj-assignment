import { io } from 'socket.io-client';

// In development, the Vite proxy directs '/socket.io' requests to the backend server.
// In production, it connects to the window's current origin automatically.
const socket = io(window.location.origin, {
  autoConnect: true
});

socket.on('connect', () => {
  console.log('Connected to real-time sync server');
});

socket.on('disconnect', () => {
  console.log('Disconnected from real-time sync server');
});

export default socket;

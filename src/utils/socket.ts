import { io, type Socket } from 'socket.io-client';
import type { OrderStatusUpdate } from '../types/index.ts';
import { getStoredToken } from './apiClient.ts';

let socketInstance: Socket | null = null;

export function getOrderSocket(): Socket {
  if (typeof window === 'undefined') {
    return {} as Socket;
  }

  if (!socketInstance) {
    const origin = window.location.origin;
    socketInstance = io(origin, {
      path: '/socket.io',
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 20,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      autoConnect: Boolean(getStoredToken()),
      auth: (callback) => callback({ token: getStoredToken() }),
    });

    socketInstance.on('connect', () => {
      // connected
    });

    socketInstance.on('disconnect', () => {
      // disconnected
    });
  }

  return socketInstance;
}

export function refreshOrderSocketAuth(): void {
  if (!socketInstance) return;
  const token = getStoredToken();
  socketInstance.disconnect();
  if (!token) return;
  socketInstance.connect();
}

export function joinOrderTrackingRoom(orderId: string): void {
  if (!orderId) return;
  const socket = getOrderSocket();
  if (socket && typeof socket.emit === 'function') {
    socket.emit('order:join', orderId);
  }
}

export function leaveOrderTrackingRoom(orderId: string): void {
  if (!orderId) return;
  const socket = getOrderSocket();
  if (socket && typeof socket.emit === 'function') {
    socket.emit('order:leave', orderId);
  }
}

export function subscribeToOrderStatus(
  callback: (payload: { order: OrderStatusUpdate }) => void,
): () => void {
  const socket = getOrderSocket();
  if (!socket || typeof socket.on !== 'function') {
    return () => {};
  }

  socket.on('order:status_updated', callback);
  return () => {
    socket.off('order:status_updated', callback);
  };
}

export function subscribeToOrderCreated(
  callback: (payload: { order: { id: string } }) => void,
): () => void {
  const socket = getOrderSocket();
  if (!socket || typeof socket.on !== 'function') {
    return () => {};
  }

  socket.on('order:created', callback);
  return () => {
    socket.off('order:created', callback);
  };
}

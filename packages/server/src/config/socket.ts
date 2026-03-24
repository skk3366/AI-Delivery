import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';

let io: Server;

export function setupSocket(httpServer: any) {
  io = new Server(httpServer, { cors: { origin: '*' } });

  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) return next(new Error('No token'));
    try {
      jwt.verify(token, process.env.JWT_SECRET!);
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id}`);

    socket.on('join_merchant', (merchantId: number) => {
      socket.join(`merchant_${merchantId}`);
    });

    socket.on('join_user', (userId: number) => {
      socket.join(`user_${userId}`);
    });

    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${socket.id}`);
    });
  });

  return io;
}

export function getIO(): Server | null {
  return io || null;
}

export default io;

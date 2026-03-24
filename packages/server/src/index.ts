import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import dotenv from 'dotenv';
import { sequelize } from './config/database.js';
import { setupSocket } from './config/socket.js';
import { errorHandler } from './middleware/error.js';
import authRoutes from './routes/auth.js';
import merchantPublicRoutes from './routes/merchants.js';
import userRoutes from './routes/users.js';
import orderRoutes from './routes/orders.js';
import reviewRoutes from './routes/reviews.js';
import paymentRoutes from './routes/payment.js';
import merchantRoutes from './routes/merchant/index.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/merchants', merchantPublicRoutes);
app.use('/api/users', userRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/merchant', merchantRoutes);

// Global error handler
app.use(errorHandler);

// Create HTTP server with Socket.IO
const server = createServer(app);
setupSocket(server);

async function start() {
  try {
    await sequelize.authenticate();
    console.log('Database connected.');
    await sequelize.sync({ force: false });
    console.log('Models synced.');
    server.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Startup failed:', err);
    process.exit(1);
  }
}

start();

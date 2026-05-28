import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer } from 'http';
import { env } from './config/env.js';
import { sequelize } from './config/database.js';
import { autoCancelExpiredOrders } from './utils/orderStatus.js';
import { swaggerSpec, swaggerUi, serveSwaggerJson } from './config/swagger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
import { setupSocket } from './config/socket.js';
import { errorHandler } from './middleware/error.js';
import { globalLimiter } from './middleware/rateLimit.js';
import authRoutes from './routes/auth.js';
import merchantPublicRoutes from './routes/merchants.js';
import userRoutes from './routes/users.js';
import orderRoutes from './routes/orders.js';
import reviewRoutes from './routes/reviews.js';
import paymentRoutes from './routes/payment.js';
import merchantRoutes from './routes/merchant/index.js';
import adminRoutes from './routes/admin/index.js';

const app = express();
const PORT = env.PORT;

// Security headers
app.use(helmet({ contentSecurityPolicy: false }));

// CORS - allow only frontend origins
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:5175'],
  credentials: true,
}));

// Rate limiting
app.use('/api/', globalLimiter);

app.use(express.json());
app.use(cookieParser());

// Static files - uploaded images
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Swagger docs
app.get('/api-docs.json', serveSwaggerJson);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/merchants', merchantPublicRoutes);
app.use('/api/users', userRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/merchant', merchantRoutes);
app.use('/api/admin', adminRoutes);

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
      console.log(`Environment: ${env.NODE_ENV}`);
    });

    // Auto-cancel paid orders older than 30 minutes (check every minute)
    setInterval(async () => {
      try {
        const count = await autoCancelExpiredOrders();
        if (count > 0) console.log(`[AutoCancel] Cancelled ${count} expired order(s)`);
      } catch (err) {
        console.error('[AutoCancel] Error:', err);
      }
    }, 60 * 1000);
  } catch (err) {
    console.error('Startup failed:', err);
    process.exit(1);
  }
}

start();

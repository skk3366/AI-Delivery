import { Router } from 'express';
import profileRoutes from './profile.js';
import dishesRoutes from './dishes.js';
import ordersRoutes from './orders.js';
import statsRoutes from './stats.js';

const router = Router();
router.use('/profile', profileRoutes);
router.use('/dishes', dishesRoutes);
router.use('/orders', ordersRoutes);
router.use('/stats', statsRoutes);

export default router;

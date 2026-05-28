import { Router } from 'express';
import loginRoutes from './login.js';
import usersRoutes from './users.js';
import merchantsRoutes from './merchants.js';
import ordersRoutes from './orders.js';
import statsRoutes from './stats.js';
import settingsRoutes from './settings.js';

const router = Router();

router.use('/', loginRoutes);
router.use('/users', usersRoutes);
router.use('/merchants', merchantsRoutes);
router.use('/orders', ordersRoutes);
router.use('/stats', statsRoutes);
router.use('/settings', settingsRoutes);

export default router;

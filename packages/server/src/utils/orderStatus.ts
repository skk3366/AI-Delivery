/**
 * Order status flow definitions and validation.
 *
 * Valid transitions:
 *   pending_payment → paid → accepted → preparing → delivering → completed
 *   pending_payment → cancelled
 *   paid → cancelled
 */

const STATUS_FLOW: string[][] = [
  ['pending_payment', 'paid', 'accepted', 'preparing', 'delivering', 'completed'],
  ['pending_payment', 'cancelled'],
  ['paid', 'cancelled'],
];

export function canTransition(from: string, to: string): boolean {
  return STATUS_FLOW.some(flow => {
    const idx = flow.indexOf(from);
    return idx !== -1 && flow[idx + 1] === to;
  });
}

/** Minutes before a paid order is auto-cancelled */
const AUTO_CANCEL_MINUTES = 30;

/**
 * Auto-cancel orders that have been in 'paid' status for too long.
 * Call this on an interval (e.g. every minute).
 */
export async function autoCancelExpiredOrders() {
  const { Order } = await import('../models/index.js');
  const { Op } = await import('sequelize');
  const { getIO } = await import('../config/socket.js');

  const threshold = new Date(Date.now() - AUTO_CANCEL_MINUTES * 60 * 1000);

  const orders = await Order.findAll({
    where: {
      status: 'paid',
      createdAt: { [Op.lt]: threshold },
    },
  });

  for (const order of orders) {
    await order.update({ status: 'cancelled' });
    const io = getIO();
    if (io) {
      io.to(`user_${order.userId}`).emit('order_status_changed', {
        orderId: order.id,
        orderNo: order.orderNo,
        status: 'cancelled',
        reason: 'auto_cancel_timeout',
      });
      io.to(`merchant_${order.merchantId}`).emit('order_cancelled', {
        orderId: order.id,
        orderNo: order.orderNo,
        reason: 'auto_cancel_timeout',
      });
    }
    console.log(`[AutoCancel] Order #${order.orderNo} cancelled (paid timeout)`);
  }

  return orders.length;
}

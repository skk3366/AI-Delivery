export const ORDER_STATUS: Record<string, string> = {
  pending_payment: '待支付',
  paid: '已支付',
  accepted: '已接单',
  preparing: '制作中',
  delivering: '配送中',
  completed: '已完成',
  cancelled: '已取消',
};

export const ORDER_STATUS_FLOW: string[][] = [
  ['pending_payment', 'paid', 'accepted', 'preparing', 'delivering', 'completed'],
  ['pending_payment', 'cancelled'],
  ['paid', 'cancelled'],
];

export const MERCHANT_CATEGORIES = [
  '快餐', '烧烤', '奶茶', '火锅', '西餐', '日料', '甜点', '其他',
];

export const MERCHANT_CATEGORY_ICONS: Record<string, string> = {
  '快餐': '🍔', '烧烤': '🍖', '奶茶': '🧋', '火锅': '🍲',
  '西餐': '🍕', '日料': '🍣', '甜点': '🍰', '其他': '🍽️',
};

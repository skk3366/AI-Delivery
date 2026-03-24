export interface User {
  id: number;
  phone: string;
  nickname: string;
  avatar: string;
  addresses: UserAddress[];
  createdAt: Date;
  updatedAt: Date;
}

export interface UserAddress {
  id: string;
  label: string;
  detail: string;
  phone: string;
  isDefault: boolean;
}

export interface Merchant {
  id: number;
  name: string;
  category: string;
  description: string;
  image: string;
  address: string;
  phone: string;
  openTime: string;
  closeTime: string;
  deliveryRange: number;
  minOrder: number;
  deliveryFee: number;
  rating: number;
  status: 'open' | 'closed';
  createdAt: Date;
  updatedAt: Date;
}

export interface Category {
  id: number;
  merchantId: number;
  name: string;
  sortOrder: number;
  dishes?: Dish[];
}

export interface Dish {
  id: number;
  merchantId: number;
  categoryId: number;
  name: string;
  description: string;
  price: number;
  image: string;
  stock: number;
  status: 'on' | 'off';
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

export type OrderStatus =
  | 'pending_payment'
  | 'paid'
  | 'accepted'
  | 'preparing'
  | 'delivering'
  | 'completed'
  | 'cancelled';

export interface Order {
  id: number;
  orderNo: string;
  userId: number;
  merchantId: number;
  status: OrderStatus;
  totalAmount: number;
  deliveryFee: number;
  address: UserAddress;
  remark: string;
  paidAt: Date;
  completedAt: Date;
  createdAt: Date;
  updatedAt: Date;
  items?: OrderItem[];
  merchant?: Merchant;
}

export interface OrderItem {
  id: number;
  orderId: number;
  dishId: number;
  dishName: string;
  price: number;
  quantity: number;
}

export interface Review {
  id: number;
  orderId: number;
  userId: number;
  merchantId: number;
  rating: number;
  content: string;
  images: string[];
  createdAt: Date;
  user?: { nickname: string; avatar: string };
}

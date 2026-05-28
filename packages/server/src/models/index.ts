import { User } from './User.js';
import { Merchant } from './Merchant.js';
import { Category } from './Category.js';
import { Dish } from './Dish.js';
import { Order } from './Order.js';
import { OrderItem } from './OrderItem.js';
import { Review } from './Review.js';
import { SmsCode } from './SmsCode.js';
import { Admin } from './Admin.js';
import { PlatformSetting } from './PlatformSetting.js';

// Merchant -> Category -> Dish
Merchant.hasMany(Category, { foreignKey: 'merchantId', as: 'categories' });
Category.belongsTo(Merchant, { foreignKey: 'merchantId' });

Merchant.hasMany(Dish, { foreignKey: 'merchantId', as: 'dishes' });
Dish.belongsTo(Merchant, { foreignKey: 'merchantId' });

Category.hasMany(Dish, { foreignKey: 'categoryId', as: 'dishes' });
Dish.belongsTo(Category, { foreignKey: 'categoryId' });

// User -> Order -> OrderItem
Order.belongsTo(User, { foreignKey: 'userId', as: 'user' });
User.hasMany(Order, { foreignKey: 'userId', as: 'orders' });

Order.belongsTo(Merchant, { foreignKey: 'merchantId', as: 'merchant' });
Merchant.hasMany(Order, { foreignKey: 'merchantId', as: 'orders' });

Order.hasMany(OrderItem, { foreignKey: 'orderId', as: 'items' });
OrderItem.belongsTo(Order, { foreignKey: 'orderId' });

// Review
Review.belongsTo(User, { foreignKey: 'userId', as: 'user' });
Review.belongsTo(Order, { foreignKey: 'orderId', as: 'order' });
Review.belongsTo(Merchant, { foreignKey: 'merchantId', as: 'merchant' });

export { User, Merchant, Category, Dish, Order, OrderItem, Review, SmsCode, Admin, PlatformSetting };

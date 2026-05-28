import dotenv from 'dotenv';
dotenv.config();

import { sequelize } from '../config/database.js';
import { Merchant, Category, Dish } from '../models/index.js';
import bcrypt from 'bcrypt';

export default async function setup() {
  await sequelize.authenticate();
  await sequelize.sync({ force: true });
  console.log('[Test Setup] Database connected and synced');

  // Create test merchant with hashed password
  const password = await bcrypt.hash('123456', 10);
  const merchant = await Merchant.create({
    name: '汉堡王',
    category: '快餐',
    description: '全球知名快餐连锁品牌',
    image: '',
    address: '测试地址',
    phone: '13800001111',
    openTime: '08:00',
    closeTime: '22:00',
    deliveryRange: 5,
    minOrder: 0,
    deliveryFee: 3,
    rating: 5.0,
    status: 'open',
    password,
  });

  const cat = await Category.create({
    merchantId: merchant.id,
    name: '汉堡',
    sortOrder: 0,
  });

  await Dish.bulkCreate([
    { merchantId: merchant.id, categoryId: cat.id, name: '经典汉堡', description: '牛肉饼+生菜+番茄', price: 25, image: '', status: 'on', sortOrder: 0 },
    { merchantId: merchant.id, categoryId: cat.id, name: '双层芝士汉堡', description: '双层牛肉+芝士', price: 35, image: '', status: 'on', sortOrder: 1 },
  ]);

  console.log('[Test Setup] Seed data created');
}

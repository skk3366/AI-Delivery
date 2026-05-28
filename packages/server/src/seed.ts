import bcrypt from 'bcrypt';
import dotenv from 'dotenv';
import { sequelize } from './config/database.js';
import { Merchant, Category, Dish, Admin } from './models/index.js';

dotenv.config();

async function seed() {
  await sequelize.sync({ force: true });
  console.log('Database reset.');

  const merchants = [
    { name: '汉堡王', category: '快餐', description: '真正的火烤', image: '/uploads/merchant-1.jpg', address: '人民路100号', phone: '13800001111', openTime: '08:00', closeTime: '22:00', deliveryRange: 5, minOrder: 20, deliveryFee: 3, password: await bcrypt.hash('123456', 10) },
    { name: '撸串大师', category: '烧烤', description: '夜宵首选', image: '/uploads/merchant-2.jpg', address: '烧烤街88号', phone: '13800002222', openTime: '16:00', closeTime: '02:00', deliveryRange: 3, minOrder: 50, deliveryFee: 5, password: await bcrypt.hash('123456', 10) },
    { name: '茶百道', category: '奶茶', description: '好喝不贵', image: '/uploads/merchant-3.jpg', address: '步行街55号', phone: '13800003333', openTime: '09:00', closeTime: '22:00', deliveryRange: 5, minOrder: 15, deliveryFee: 2, password: await bcrypt.hash('123456', 10) },
    { name: '海底捞', category: '火锅', description: '服务至上', image: '/uploads/merchant-4.jpg', address: '中心广场1号', phone: '13800004444', openTime: '10:00', closeTime: '次日07:00', deliveryRange: 8, minOrder: 100, deliveryFee: 8, password: await bcrypt.hash('123456', 10) },
    { name: '披萨星球', category: '西餐', description: '现做披萨', image: '/uploads/merchant-5.jpg', address: '美食广场2楼', phone: '13800005555', openTime: '10:00', closeTime: '22:00', deliveryRange: 6, minOrder: 30, deliveryFee: 5, password: await bcrypt.hash('123456', 10) },
  ];

  const createdMerchants = await Merchant.bulkCreate(merchants);

  const menuData: Record<string, { category: string; dishes: { name: string; price: number; description: string; image: string }[] }[]> = {
    '汉堡王': [
      { category: '经典汉堡', dishes: [
        { name: '经典皇堡', price: 32, description: '火烤牛肉饼', image: '/uploads/dish-1.jpg' },
        { name: '双层芝士堡', price: 28, description: '双层芝士双层牛', image: '/uploads/dish-2.jpg' },
        { name: '辣鸡腿堡', price: 22, description: '香辣鸡腿', image: '/uploads/dish-3.jpg' },
      ]},
      { category: '小食', dishes: [
        { name: '薯条(大)', price: 12, description: '金黄酥脆', image: '/uploads/dish-4.jpg' },
        { name: '鸡块(6块)', price: 15, description: '外酥里嫩', image: '/uploads/dish-5.jpg' },
        { name: '洋葱圈', price: 10, description: '香脆洋葱圈', image: '/uploads/dish-6.jpg' },
      ]},
      { category: '饮料', dishes: [
        { name: '可口可乐(大)', price: 8, description: '冰爽可乐', image: '/uploads/dish-7.jpg' },
        { name: '雪碧(大)', price: 8, description: '柠檬味汽水', image: '/uploads/dish-8.jpg' },
      ]},
    ],
    '撸串大师': [
      { category: '肉类串串', dishes: [
        { name: '羊肉串(10串)', price: 35, description: '正宗新疆风味', image: '/uploads/dish-9.jpg' },
        { name: '牛肉串(10串)', price: 30, description: '鲜嫩多汁', image: '/uploads/dish-10.jpg' },
        { name: '鸡翅(5个)', price: 25, description: '蜜汁烤翅', image: '/uploads/dish-11.jpg' },
      ]},
      { category: '海鲜', dishes: [
        { name: '烤鱿鱼', price: 18, description: '铁板烤鱿鱼', image: '/uploads/dish-12.jpg' },
        { name: '烤生蚝(6个)', price: 38, description: '蒜蓉生蚝', image: '/uploads/dish-13.jpg' },
      ]},
    ],
    '茶百道': [
      { category: '奶茶系列', dishes: [
        { name: '杨枝甘露', price: 18, description: '芒果西米椰奶', image: '/uploads/dish-14.jpg' },
        { name: '珍珠奶茶', price: 12, description: '经典珍珠奶茶', image: '/uploads/dish-15.jpg' },
        { name: '芋泥波波', price: 16, description: '手工芋泥', image: '/uploads/dish-16.jpg' },
      ]},
      { category: '果茶系列', dishes: [
        { name: '满杯百香果', price: 16, description: '新鲜百香果', image: '/uploads/dish-17.jpg' },
        { name: '草莓摇摇乐', price: 18, description: '新鲜草莓', image: '/uploads/dish-18.jpg' },
      ]},
    ],
    '海底捞': [
      { category: '锅底', dishes: [
        { name: '番茄锅底', price: 68, description: '浓郁番茄', image: '/uploads/dish-19.jpg' },
        { name: '麻辣锅底', price: 78, description: '正宗川味', image: '/uploads/dish-20.jpg' },
      ]},
      { category: '肉类', dishes: [
        { name: '精品肥牛', price: 58, description: '雪花肥牛', image: '/uploads/dish-21.jpg' },
        { name: '鲜切羊肉', price: 62, description: '内蒙羊肉', image: '/uploads/dish-22.jpg' },
        { name: '虾滑', price: 38, description: '手打虾滑', image: '/uploads/dish-23.jpg' },
      ]},
      { category: '蔬菜豆制品', dishes: [
        { name: '冻豆腐', price: 12, description: '吸满汤汁', image: '/uploads/dish-24.jpg' },
        { name: '土豆片', price: 10, description: '薄切土豆', image: '/uploads/dish-25.jpg' },
        { name: '金针菇', price: 12, description: '必点蔬菜', image: '/uploads/dish-26.jpg' },
      ]},
    ],
    '披萨星球': [
      { category: '经典披萨', dishes: [
        { name: '玛格丽特披萨(9寸)', price: 58, description: '番茄芝士罗勒', image: '/uploads/dish-26.jpg' },
        { name: '意式肉酱披萨(9寸)', price: 68, description: '肉酱芝士培根', image: '/uploads/dish-27.jpg' },
        { name: '海鲜至尊披萨(9寸)', price: 78, description: '虾仁鱿鱼蟹柳', image: '/uploads/dish-28.jpg' },
      ]},
      { category: '意面', dishes: [
        { name: '奶油培根意面', price: 32, description: '经典奶油培根', image: '/uploads/dish-30.jpg' },
        { name: '番茄肉酱意面', price: 28, description: '意式肉酱', image: '/uploads/dish-31.jpg' },
      ]},
    ],
  };

  for (const merchant of createdMerchants) {
    const categories = menuData[merchant.name] || [];
    for (let i = 0; i < categories.length; i++) {
      const cat = await Category.create({
        merchantId: merchant.id,
        name: categories[i].category,
        sortOrder: i,
      });
      for (let j = 0; j < categories[i].dishes.length; j++) {
        const d = categories[i].dishes[j];
        await Dish.create({
          merchantId: merchant.id,
          categoryId: cat.id,
          name: d.name,
          price: d.price,
          description: d.description,
          image: d.image,
          sortOrder: j,
        });
      }
    }
  }

  console.log('Seed complete! Created 5 merchants with menus.');
  console.log('Merchant login: phone=13800001111, password=123456');
  console.log('User login: any phone + code=1234');

  // Seed admin account
  const [admin] = await Admin.findOrCreate({
    where: { username: 'admin' },
    defaults: {
      username: 'admin',
      password: await bcrypt.hash('admin123', 10),
      nickname: '超级管理员',
      role: 'super_admin',
      status: 'active',
    },
  });
  console.log('Admin login: username=admin, password=admin123');
}

seed().then(() => process.exit(0));

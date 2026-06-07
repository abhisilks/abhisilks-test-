// server/seed.js — Database seeder (uses modular models)
const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');
const dotenv   = require('dotenv');
dotenv.config();

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/abhisilks')
  .then(() => console.log('✅ Connected to MongoDB…'))
  .catch(err => { console.error('❌', err); process.exit(1); });

const User     = require('./models/User');
const Category = require('./models/Category');
const Product  = require('./models/Product');
const Order    = require('./models/Order');

const categories = [
  { name:'Kanjivaram',  slug:'kanjivaram',  description:'Pure silk sarees from Kanchipuram, Tamil Nadu with rich zari work' },
  { name:'Banarasi',    slug:'banarasi',    description:'Opulent silk sarees from Varanasi with intricate brocade patterns' },
  { name:'Chanderi',    slug:'chanderi',    description:'Sheer, lightweight sarees from Madhya Pradesh with delicate weaves' },
  { name:'Paithani',    slug:'paithani',    description:'Traditional Maharashtrian silk sarees with peacock motifs' },
  { name:'Patola',      slug:'patola',      description:'Double ikat woven sarees from Gujarat with geometric patterns' },
  { name:'Mysore Silk', slug:'mysore-silk', description:'Pure silk sarees from the Royal Mysore tradition' },
  { name:'Pochampally', slug:'pochampally', description:'Ikat woven sarees from Telangana with geometric designs' },
  { name:'Tussar Silk', slug:'tussar-silk', description:'Natural silk sarees with textured weaves and earthy tones' },
];

const products = [
  { title:'Royal Crimson Kanjivaram Pure Silk Saree', description:'An exquisite pure silk Kanjivaram saree.', price:18500, originalPrice:22000, category:'Kanjivaram', stock:12, imageUrl:'https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=600&q=80', fabric:'Pure Mulberry Silk', origin:'Kanchipuram, Tamil Nadu', color:'Deep Crimson & Gold', isFeatured:true, rating:4.9, reviewCount:247 },
  { title:'Golden Heritage Banarasi Silk Saree', description:'A magnificent Banarasi silk saree woven with pure gold zari threads.', price:24000, originalPrice:28500, category:'Banarasi', stock:8, imageUrl:'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?w=600&q=80', fabric:'Pure Banarasi Silk', origin:'Varanasi, Uttar Pradesh', color:'Golden Amber', isFeatured:true, rating:4.8, reviewCount:189 },
  { title:'Midnight Blue Kanjivaram Bridal Saree', description:'A breathtaking bridal Kanjivaram in midnight blue.', price:32000, originalPrice:38000, category:'Kanjivaram', stock:5, imageUrl:'https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?w=600&q=80', fabric:'Pure Mulberry Silk', origin:'Kanchipuram, Tamil Nadu', color:'Midnight Blue & Gold', isFeatured:true, rating:5.0, reviewCount:312 },
  { title:'Ivory Chanderi Cotton Silk Saree', description:'Lightweight and ethereal, perfect for day events.', price:4800, originalPrice:6200, category:'Chanderi', stock:25, imageUrl:'https://images.unsplash.com/photo-1594938298603-c8148c4b5d7c?w=600&q=80', fabric:'Cotton Silk Blend', origin:'Chanderi, Madhya Pradesh', color:'Ivory & Silver', isFeatured:false, rating:4.6, reviewCount:134 },
  { title:'Peacock Green Paithani Silk Saree', description:'A stunning Paithani saree in peacock green.', price:21000, originalPrice:25000, category:'Paithani', stock:7, imageUrl:'https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=600&q=80', fabric:'Pure Silk', origin:'Yeola, Maharashtra', color:'Peacock Green & Gold', isFeatured:true, rating:4.9, reviewCount:98 },
  { title:'Sunrise Orange Double Ikat Patola Saree', description:'An authentic double ikat Patola from Patan, Gujarat.', price:45000, originalPrice:55000, category:'Patola', stock:3, imageUrl:'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?w=600&q=80', fabric:'Pure Silk', origin:'Patan, Gujarat', color:'Sunrise Orange & Ivory', isFeatured:true, rating:5.0, reviewCount:56 },
  { title:'Royal Purple Mysore Silk Saree', description:'Pure silk from the legendary Mysore Silk Factory.', price:8500, originalPrice:10000, category:'Mysore Silk', stock:18, imageUrl:'https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?w=600&q=80', fabric:'Pure Mysore Silk', origin:'Mysuru, Karnataka', color:'Royal Purple & Gold', isFeatured:false, rating:4.7, reviewCount:203 },
  { title:'Turquoise Pochampally Ikat Silk Saree', description:'A vibrant Pochampally saree with traditional geometric ikat patterns.', price:6800, originalPrice:8500, category:'Pochampally', stock:15, imageUrl:'https://images.unsplash.com/photo-1594938298603-c8148c4b5d7c?w=600&q=80', fabric:'Silk', origin:'Pochampally, Telangana', color:'Turquoise & Black', isFeatured:false, rating:4.5, reviewCount:178 },
  { title:'Champagne Tussar Silk Printed Saree', description:'Natural Tussar silk with hand-block printed floral motifs.', price:3200, originalPrice:4000, category:'Tussar Silk', stock:30, imageUrl:'https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=600&q=80', fabric:'Pure Tussar Silk', origin:'Jharkhand', color:'Champagne & Brown', isFeatured:false, rating:4.4, reviewCount:89 },
  { title:'Maroon Bridal Banarasi Katan Silk Saree', description:'A timeless bridal Banarasi in deep maroon with heavy gold zari.', price:35000, originalPrice:42000, category:'Banarasi', stock:6, imageUrl:'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?w=600&q=80', fabric:'Katan Silk', origin:'Varanasi, Uttar Pradesh', color:'Deep Maroon & Gold', isFeatured:true, rating:4.9, reviewCount:267 },
  { title:'Mint Green Kanjivaram Silk Saree', description:'A refreshing Kanjivaram in mint green with rose gold zari border.', price:15500, originalPrice:18000, category:'Kanjivaram', stock:10, imageUrl:'https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?w=600&q=80', fabric:'Pure Mulberry Silk', origin:'Kanchipuram, Tamil Nadu', color:'Mint Green & Rose Gold', isFeatured:false, rating:4.7, reviewCount:145 },
  { title:'Navy Blue Chanderi Silk Saree', description:'An elegant Chanderi silk saree in navy blue with silver zari stripes.', price:5500, originalPrice:7000, category:'Chanderi', stock:20, imageUrl:'https://images.unsplash.com/photo-1594938298603-c8148c4b5d7c?w=600&q=80', fabric:'Silk Cotton Blend', origin:'Chanderi, Madhya Pradesh', color:'Navy Blue & Silver', isFeatured:false, rating:4.6, reviewCount:112 },
];

const sampleOrders = [
  { orderNumber:'AS2024001', customerInfo:{ name:'Priya Sharma', email:'priya@example.com', phone:'9876543210', address:'42 Rose Garden Lane', city:'Hyderabad', state:'Telangana', pincode:'500032' }, items:[{ title:'Royal Crimson Kanjivaram Pure Silk Saree', price:18500, quantity:1 }], totalAmount:18500, paymentMethod:'UPI', paymentStatus:'paid', status:'delivered', createdAt:new Date(Date.now()-7*24*60*60*1000) },
  { orderNumber:'AS2024002', customerInfo:{ name:'Ananya Reddy', email:'ananya@example.com', phone:'9123456780', address:'15 Jubilee Hills', city:'Hyderabad', state:'Telangana', pincode:'500033' }, items:[{ title:'Golden Heritage Banarasi Silk Saree', price:24000, quantity:1 }], totalAmount:24000, paymentMethod:'Card', paymentStatus:'paid', status:'shipped', createdAt:new Date(Date.now()-3*24*60*60*1000) },
  { orderNumber:'AS2024003', customerInfo:{ name:'Meera Nair', email:'meera@example.com', phone:'8765432109', address:'7 Banjara Hills Road', city:'Hyderabad', state:'Telangana', pincode:'500034' }, items:[{ title:'Midnight Blue Kanjivaram Bridal Saree', price:32000, quantity:1 }], totalAmount:32000, paymentMethod:'COD', paymentStatus:'pending', status:'processing', createdAt:new Date(Date.now()-24*60*60*1000) },
  { orderNumber:'AS2024004', customerInfo:{ name:'Kavya Venkat', email:'kavya@example.com', phone:'7654321098', address:'23 Madhapur Colony', city:'Hyderabad', state:'Telangana', pincode:'500081' }, items:[{ title:'Maroon Bridal Banarasi Katan Silk Saree', price:35000, quantity:1 }], totalAmount:35000, paymentMethod:'UPI', paymentStatus:'paid', status:'confirmed', createdAt:new Date(Date.now()-12*60*60*1000) },
  { orderNumber:'AS2024005', customerInfo:{ name:'Divya Krishnan', email:'divya@example.com', phone:'6543210987', address:'56 Gachibowli', city:'Hyderabad', state:'Telangana', pincode:'500032' }, items:[{ title:'Sunrise Orange Double Ikat Patola Saree', price:45000, quantity:1 }], totalAmount:45000, paymentMethod:'NEFT', paymentStatus:'paid', status:'placed', createdAt:new Date(Date.now()-2*60*60*1000) },
];

async function seed() {
  try {
    await Promise.all([User.deleteMany(), Category.deleteMany(), Product.deleteMany(), Order.deleteMany()]);
    console.log('🗑️  Cleared existing data');

    const adminPwd = await bcrypt.hash('AbhiSilks@Admin2024', 12);
    await User.create({ name:'AbhiSilks Admin', email:'abhisilks777@gmail.com', password:adminPwd, role:'admin', isVerified:true });
    console.log('👑 Admin created: abhisilks777@gmail.com');
    console.log('   Password: AbhiSilks@Admin2024  ← CHANGE THIS BEFORE GOING LIVE');

    await Category.insertMany(categories);
    console.log('📂 Created ' + categories.length + ' categories');

    await Product.insertMany(products);
    console.log('🛍️  Created ' + products.length + ' products');

    await Order.insertMany(sampleOrders);
    console.log('📦 Created ' + sampleOrders.length + ' sample orders');

    console.log('\n✅ AbhiSilks database seeded successfully!');
    console.log('─'.repeat(50));
    console.log('🔐 Admin Login: abhisilks777@gmail.com / AbhiSilks@Admin2024');
    console.log('─'.repeat(50));
    process.exit(0);
  } catch (err) {
    console.error('❌ Seeding error:', err);
    process.exit(1);
  }
}

seed();

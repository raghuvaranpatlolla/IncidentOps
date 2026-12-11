import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { connect } from '../config/database.js';
import { User } from '../models/index.js';

try {
  const name = process.env.ADMIN_NAME?.trim();
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!name || name.length < 2 || name.length > 50 || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password || password.length < 8 || Buffer.byteLength(password) > 72) {
    throw new Error('Set valid ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD');
  }
  await connect();
  await User.create({ name, email, passwordHash: await bcrypt.hash(password, 12), role: 'Admin' });
  console.log('Administrator created');
} catch (error) {
  console.error(error.code === 11000 ? 'Email already in use; no changes made' : error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}

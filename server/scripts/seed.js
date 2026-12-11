import 'dotenv/config';
import mongoose from 'mongoose';
import { connect } from '../config/database.js';
import { seed } from '../services/seed.js';

try {
  await connect();
  await seed();
  console.log('Sample incidents ready');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}

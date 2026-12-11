import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server-core';
import { app } from '../app.js';
import { connect } from '../config/database.js';
import { User } from '../models/index.js';
import { seed } from '../services/seed.js';

const replica = await MongoMemoryReplSet.create({ instanceOpts: [{ launchTimeout: 45000 }], replSet: { count: 1 } });
let server;
async function stop() {
  server?.close();
  await mongoose.disconnect();
  await replica.stop();
}
try {
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  const password = randomBytes(12).toString('base64url');
  await connect(replica.getUri('incidentops_demo'));
  const passwordHash = await bcrypt.hash(password, 12);
  await User.create([
    { name: 'Morgan Lee', email: 'admin@example.test', passwordHash, role: 'Admin' },
    { name: 'Alex Rivera', email: 'developer@example.test', passwordHash },
  ]);
  await seed();
  server = app.listen(5000, '127.0.0.1', () => {
    console.log('Local demo: http://localhost:5173');
    console.log('Sign in as admin@example.test or developer@example.test');
    console.log('Temporary demo password: ' + password);
  });
  server.on('error', async error => {
    console.error(error.message);
    await stop();
    process.exitCode = 1;
  });
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
} catch (error) {
  console.error(error.message);
  await stop();
  process.exitCode = 1;
}

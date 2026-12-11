import mongoose from 'mongoose';
import { Activity, Comment, Counter, Incident, User } from '../models/index.js';

export async function connect(uri = process.env.MONGODB_URI) {
  if (!uri) throw new Error('MONGODB_URI is required');
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  const hello = await mongoose.connection.db.admin().command({ hello: 1 });
  if (!hello.setName && hello.msg !== 'isdbgrid') throw new Error('IncidentOps requires a MongoDB replica set or sharded cluster');
  await Promise.all([Activity, Comment, Counter, Incident, User].map(model => model.init()));
  await Counter.updateOne({ _id: 'user-access' }, { $setOnInsert: { value: 0 } }, { upsert: true }).catch(error => {
    if (error.code !== 11000) throw error;
  });
}

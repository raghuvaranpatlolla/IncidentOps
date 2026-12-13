import { beforeAll, afterAll, describe, expect, test } from '@jest/globals';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryReplSet } from 'mongodb-memory-server-core';
import { app } from '../app.js';
import { connect } from '../config/database.js';

let replica;
const api = request(app);
const secret = 'local-test-secret-for-incidentops-only';

function b64url(buf) { return Buffer.from(buf).toString('base64url'); }

beforeAll(async () => {
  process.env.JWT_SECRET = secret;
  const systemBinary = process.env.MONGOMS_SYSTEM_BINARY;
  replica = await MongoMemoryReplSet.create({ binary: systemBinary ? { systemBinary } : {}, instanceOpts: [{ launchTimeout: 45000 }], replSet: { count: 1 } });
  await connect(replica.getUri('incidentops_test'));
}, 120000);
afterAll(async () => { await mongoose.disconnect(); await replica?.stop(); });

describe('JWT rejection (middleware)', () => {
  test('expired token is rejected with 401', async () => {
    const expired = jwt.sign({ sub: '507f191e810c19729de860ea', version: 0 }, secret, { algorithm: 'HS256', expiresIn: '-10s' });
    await api.get('/api/auth/me').set('Authorization', 'Bearer ' + expired).expect(401);
  }, 30000);

  test('malformed token is rejected with 401', async () => {
    await api.get('/api/auth/me').set('Authorization', 'Bearer not-a-real-token').expect(401);
  }, 30000);

  test('wrong-secret token is rejected with 401', async () => {
    const token = jwt.sign({ sub: '507f191e810c19729de860ea', version: 0 }, 'a-different-secret-value-0123456789abcdef', { algorithm: 'HS256', expiresIn: '8h' });
    await api.get('/api/auth/me').set('Authorization', 'Bearer ' + token).expect(401);
  }, 30000);

  test('alg=none token is rejected with 401', async () => {
    const header = b64url(JSON.stringify({ alg: 'none', typ: 'JWT' }));
    const payload = b64url(JSON.stringify({ sub: '507f191e810c19729de860ea', version: 0, exp: Math.floor(Date.now() / 1000) + 3600 }));
    const token = header + '.' + payload + '.';
    await api.get('/api/auth/me').set('Authorization', 'Bearer ' + token).expect(401);
  }, 30000);
});

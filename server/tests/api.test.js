import { beforeAll, afterAll, describe, expect, test } from '@jest/globals';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryReplSet } from 'mongodb-memory-server-core';
import { app } from '../app.js';
import { connect } from '../config/database.js';
import { User } from '../models/index.js';

let replica, dev, admin, other, devId, incident;
const api = request(app);
const credentials = { name: 'Dev Reviewer', email: 'dev@example.com', password: 'review-password' };
const payload = { title: 'Gateway timeout on checkout', description: 'Checkout requests exceed the gateway timeout.', category: 'API', severity: 'Major', priority: 'Critical', environment: 'Production' };
const bearer = token => 'Bearer ' + token;
const withAuth = (method, path, token = dev) => api[method]('/api' + path).set('Authorization', bearer(token));
const register = fields => api.post('/api/auth/register').send(fields);
const login = fields => api.post('/api/auth/login').send(fields);

beforeAll(async () => {
  process.env.JWT_SECRET = 'local-test-secret-for-incidentops-only';
  const systemBinary = process.env.MONGOMS_SYSTEM_BINARY;
  replica = await MongoMemoryReplSet.create({ binary: systemBinary ? { systemBinary } : {}, instanceOpts: [{ launchTimeout: 45000 }], replSet: { count: 1 } });
  await connect(replica.getUri('incidentops_test'));
  await User.create({ name: 'Test Admin', email: 'admin@example.com', role: 'Admin', passwordHash: await bcrypt.hash(credentials.password, 4) });
  const signedIn = await login({ ...credentials, email: 'admin@example.com' }).expect(200);
  admin = signedIn.body.data.token;
}, 120000);
afterAll(async () => { await mongoose.disconnect(); await replica?.stop(); });

describe('IncidentOps assessment workflow', () => {
  test('TC-01: register and ignore a requested admin role', async () => {
    const { body } = await register({ ...credentials, role: 'Admin' }).expect(201);
    expect(body.data.user.role).toBe('Developer');
    expect(body.data.user.passwordHash).toBeUndefined();
    dev = body.data.token;
    devId = body.data.user._id;
    other = (await register({ ...credentials, email: 'other@example.com' }).expect(201)).body.data.token;
  });
  test('TC-02: duplicate email', () => register({ ...credentials, email: credentials.email.toUpperCase() }).expect(409));
  test('TC-03: login with correct password', async () => {
    const result = await login(credentials).expect(200);
    expect(result.body.data.token).toBeTruthy();
  });
  test('TC-04: wrong password', () => login({ ...credentials, password: 'wrong-password' }).expect(401));
  test('TC-05: missing token', () => api.get('/api/incidents').expect(401));
  test('TC-06: create a persisted incident with a unique reference', async () => {
    const { body } = await withAuth('post', '/incidents').send(payload).expect(201);
    incident = '/incidents/' + body.data._id;
    expect(body.data.incidentNumber).toMatch(/^INC-\d{4,}$/);
    expect(body.data.status).toBe('Open');
  });
  test('TC-07: empty or missing title', async () => {
    await withAuth('post', '/incidents').send({ ...payload, title: '' }).expect(400);
    const { title, ...missing } = payload;
    await withAuth('post', '/incidents').send(missing).expect(400);
  });
  test('TC-08: read an incident', async () => {
    const { body } = await withAuth('get', incident).expect(200);
    expect(body.data.title).toBe(payload.title);
  });
  test('TC-09: reporter may edit, unrelated developer cannot', async () => {
    const title = 'Gateway timeout confirmed';
    await withAuth('patch', incident, other).send({ title }).expect(403);
    await withAuth('patch', incident).send({ title }).expect(200);
    expect((await withAuth('get', incident)).body.data.title).toBe(title);
  });
  test('TC-10: administrator assigns a developer', async () => {
    await withAuth('patch', incident + '/assign', admin).send({ assignedTo: devId }).expect(200);
    expect((await withAuth('get', '/incidents?assignee=me')).body.data.total).toBe(1);
  });
  test('TC-11: developer cannot assign', () => withAuth('patch', incident + '/assign').send({ assignedTo: null }).expect(403));
  test('TC-12: priority and literal search filtering', async () => {
    expect((await withAuth('get', '/incidents?priority=Critical')).body.data.total).toBe(1);
    expect((await withAuth('get', '/incidents?priority=Low')).body.data.total).toBe(0);
    expect((await withAuth('get', '/incidents?search=.*')).body.data.total).toBe(0);
  });
  test('TC-13: enforce transitions and log resolution/reopening', async () => {
    const endpoint = incident + '/status';
    await withAuth('patch', endpoint).send({ status: 'Closed' }).expect(400);
    await withAuth('patch', endpoint, other).send({ status: 'In Progress' }).expect(403);
    await withAuth('patch', endpoint).send({ status: 'In Progress' }).expect(200);
    const resolved = await withAuth('patch', endpoint).send({ status: 'Resolved', resolutionNotes: 'Verified fix' }).expect(200);
    expect(resolved.body.data.resolvedAt).toBeTruthy();
    const reopened = await withAuth('patch', endpoint).send({ status: 'In Progress' }).expect(200);
    expect(reopened.body.data.resolvedAt).toBeNull();
    const history = await withAuth('get', incident + '/activity').expect(200);
    expect(history.body.data.map(item => item.action)).toEqual(expect.arrayContaining(['Created', 'Updated', 'Assigned', 'Resolved', 'Reopened']));
  });
  test('TC-14: add and read a comment', async () => {
    await withAuth('post', incident + '/comments').send({ message: 'Investigating checkout' }).expect(201);
    expect((await withAuth('get', incident + '/comments')).body.data[0].message).toBe('Investigating checkout');
  });
  test('TC-17: stats and analytics reflect stored data', async () => {
    const stats = (await withAuth('get', '/dashboard/stats').expect(200)).body.data;
    expect(stats.total).toBe(1);
    expect(stats.critical).toBe(1);
    const analytics = (await withAuth('get', '/dashboard/analytics').expect(200)).body.data;
    expect(analytics.trend).toHaveLength(30);
    expect(analytics.workload.find(item => item.id === devId).count).toBe(1);
  });
  test('TC-16: developer cannot delete', () => withAuth('delete', incident).expect(403));
  test('TC-15: admin delete removes incident, comments and activity', async () => {
    await withAuth('delete', incident, admin).expect(200);
    await withAuth('get', incident).expect(404);
    await withAuth('get', incident + '/comments').expect(404);
    const { Activity, Comment } = await import('../models/index.js');
    const id = incident.split('/').pop();
    expect(await Comment.countDocuments({ incidentId: id })).toBe(0);
    expect(await Activity.countDocuments({ incidentId: id })).toBe(0);
  });
  test('TC-18: invalid object ID', () => withAuth('get', '/incidents/invalid').expect(400));
  test('TC-19: nonexistent object ID', () => withAuth('get', '/incidents/507f191e810c19729de860ea').expect(404));
  test('user management and session revocation', async () => {
    await withAuth('get', '/users').expect(403);
    const people = await withAuth('get', '/users', admin).expect(200);
    expect(people.body.data.every(person => !('passwordHash' in person))).toBe(true);
    await withAuth('patch', '/users/' + devId + '/status', admin).send({ isActive: false }).expect(200);
    await withAuth('get', '/auth/me').expect(401);
    await withAuth('patch', '/users/' + devId + '/status', admin).send({ isActive: true }).expect(200);
    await withAuth('get', '/auth/me').expect(401);
    await withAuth('post', '/auth/logout', other).expect(200);
    await withAuth('get', '/auth/me', other).expect(401);
  });
});

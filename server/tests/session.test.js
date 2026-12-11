import { expect, test } from '@jest/globals';
import jwt from 'jsonwebtoken';
import { sessionFor } from '../middleware/auth.js';

test('session signs identity and version with an eight-hour expiry, without exposing credentials', () => {
  process.env.JWT_SECRET = 'local-test-secret-for-incidentops-only';
  const user = {
    _id: '507f191e810c19729de860ea', name: 'Reviewer', email: 'reviewer@example.test',
    role: 'Developer', isActive: true, tokenVersion: 2, passwordHash: 'not-for-the-client',
  };
  const session = sessionFor(user);
  const claims = jwt.verify(session.token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  expect(claims.sub).toBe(user._id);
  expect(claims.version).toBe(2);
  expect(claims.exp - claims.iat).toBe(8 * 60 * 60);
  expect(session.user).not.toHaveProperty('passwordHash');
  expect(session.user).not.toHaveProperty('tokenVersion');
});

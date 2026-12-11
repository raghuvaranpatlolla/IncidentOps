import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';
import { fail } from '../utils/http.js';

export function sessionFor(user) {
  const { _id, name, email, role, isActive, createdAt } = user;
  return {
    token: jwt.sign({ sub: String(_id), version: user.tokenVersion ?? 0 }, process.env.JWT_SECRET, { algorithm: 'HS256', expiresIn: '8h' }),
    user: { _id, name, email, role, isActive, createdAt },
  };
}

export async function authenticate(req, res, next) {
  const token = req.get('Authorization')?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) fail(401, 'Sign in to continue');
  let claims;
  try {
    claims = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    fail(401, 'Session expired or invalid. Sign in again.');
  }
  const user = await User.findById(claims.sub).select('+tokenVersion');
  if (!user?.isActive || (user.tokenVersion ?? 0) !== claims.version) fail(401, 'Session is no longer active');
  req.user = user;
  next();
}

export function admin(req, res, next) {
  if (req.user.role !== 'Admin') fail(403, 'Administrator access required');
  next();
}

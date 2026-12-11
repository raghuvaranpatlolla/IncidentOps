import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../models/index.js';
import { authenticate, sessionFor } from '../middleware/auth.js';
import { name, email, password, validate } from '../validators/index.js';
import { fail, ok } from '../utils/http.js';

const router = Router();
router.post('/register', name, email, password, validate, async (req, res) => {
  const { name, email, password } = req.body;
  const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 12) });
  ok(res, sessionFor(user), 'Account created', 201);
});
router.post('/login', email, password, validate, async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select('+passwordHash +tokenVersion');
  if (!user?.isActive || !await bcrypt.compare(req.body.password, user.passwordHash)) fail(401, 'Invalid email or password');
  ok(res, sessionFor(user), 'Signed in');
});
router.get('/me', authenticate, (req, res) => {
  const { _id, name, email, role, isActive, createdAt } = req.user;
  ok(res, { _id, name, email, role, isActive, createdAt });
});
router.post('/logout', authenticate, async (req, res) => {
  await User.updateOne({ _id: req.user._id }, { $inc: { tokenVersion: 1 } });
  ok(res, null, 'Signed out');
});
export default router;

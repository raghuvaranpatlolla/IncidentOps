import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { rateLimit } from 'express-rate-limit';
import mongoose from 'mongoose';
import auth from './routes/auth.js';
import incidents from './routes/incidents.js';
import dashboard from './routes/dashboard.js';
import users from './routes/users.js';
import { ok } from './utils/http.js';

export const app = express();
const origins = (process.env.CLIENT_ORIGINS ?? 'http://localhost:5173').split(',').map(value => value.trim());
if (process.env.TRUST_PROXY_HOPS) app.set('trust proxy', Number(process.env.TRUST_PROXY_HOPS));
app.use(helmet());
app.use(cors({ origin: (origin, done) => done(null, !origin || origins.includes(origin)) }));
app.use(express.json({ limit: '64kb' }));
app.get('/api/health', (req, res) => {
  if (mongoose.connection.readyState !== 1) return res.status(503).json({ success: false, message: 'Database unavailable' });
  ok(res, { status: 'healthy' });
});
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false,
  message: { success: false, message: 'Too many attempts. Try again later.' },
});
app.post(['/api/auth/register', '/api/auth/login'], authLimiter);
app.use('/api/auth', auth);
app.use('/api/incidents', incidents);
app.use('/api/dashboard', dashboard);
app.use('/api/users', users);
app.use((req, res) => res.status(404).json({ success: false, message: 'Endpoint not found' }));
app.use((error, req, res, next) => {
  const status = error.code === 11000 ? 409 : error.name === 'VersionError' ? 409 : error.status ?? 500;
  const message = error.code === 11000 ? 'A record with that email or reference already exists'
    : error.name === 'VersionError' ? 'Record changed. Reload and try again.'
    : status >= 500 ? 'Internal server error' : status === 400 && error.type === 'entity.parse.failed' ? 'Invalid JSON' : error.message;
  if (status >= 500) console.error(error.name, error.code ?? '');
  res.status(status).json({ success: false, message });
});

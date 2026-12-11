import 'dotenv/config';
import { connect } from './config/database.js';
import { app } from './app.js';

try {
  if ((process.env.JWT_SECRET ?? '').length < 32 || process.env.JWT_SECRET.startsWith('replace-with')) throw new Error('Set a private JWT_SECRET of at least 32 characters');
  await connect();
  app.listen(process.env.PORT || 5000, () => console.log('IncidentOps API ready'));
} catch (error) {
  console.error('Startup failed:', error.message);
  process.exit(1);
}

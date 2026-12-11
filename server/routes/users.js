import mongoose from 'mongoose';
import { Router } from 'express';
import { body } from 'express-validator';
import { authenticate, admin } from '../middleware/auth.js';
import { User, Incident, Counter } from '../models/index.js';
import { id, validate } from '../validators/index.js';
import { fail, ok } from '../utils/http.js';

const router = Router();
router.use(authenticate);
router.get('/directory', async (req, res) => {
  ok(res, await User.find({ role: 'Developer', isActive: true }).select('name').sort('name'));
});
router.use(admin);
router.get('/', async (req, res) => ok(res, await User.find().sort({ name: 1, _id: 1 })));
function change(field) {
  return async (req, res) => {
    if (String(req.user._id) === req.params.id.toLowerCase()) fail(409, 'You cannot change your own access');
    const user = await mongoose.connection.transaction(async session => {
      // Serialize access changes so concurrent admins cannot remove all admin access.
      await Counter.findByIdAndUpdate('user-access', { $inc: { value: 1 } }, { session });
      if (!await User.exists({ _id: req.user._id, role: 'Admin', isActive: true }).session(session)) fail(403, 'Administrator access required');
      const target = await User.findById(req.params.id).session(session);
      if (!target) fail(404, 'User not found');
      if (target[field] === req.body[field]) return target;
      if ((field === 'role' || req.body[field] === false) && await Incident.exists({ assignedTo: target._id }).session(session)) {
        fail(409, 'Reassign or unassign this developer’s incidents first');
      }
      target[field] = req.body[field];
      await target.save({ session });
      await User.updateOne({ _id: target._id }, { $inc: { tokenVersion: 1 } }, { session });
      return target;
    });
    ok(res, user, 'User updated');
  };
}
router.patch('/:id/role', id, body('role').isIn(['Admin', 'Developer']), validate, change('role'));
router.patch('/:id/status', id, body('isActive').isBoolean({ strict: true }), validate, change('isActive'));
export default router;

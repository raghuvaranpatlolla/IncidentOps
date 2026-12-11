import { Router } from 'express';
import { body, matchedData } from 'express-validator';
import { authenticate, admin } from '../middleware/auth.js';
import { Activity, Comment } from '../models/index.js';
import { statuses } from '../config/domain.js';
import { details, listFilters, validate } from '../validators/index.js';
import { fail, ok } from '../utils/http.js';
import * as incidents from '../services/incidents.js';

const router = Router();
router.use(authenticate);
router.get('/', listFilters, validate, async (req, res) => ok(res, await incidents.list(matchedData(req), req.user)));
router.post('/', details(), validate, async (req, res) => ok(res, await incidents.create(matchedData(req), req.user), 'Incident created', 201));
router.param('id', (req, res, next, value) => {
  if (!/^[\da-f]{24}$/i.test(value)) fail(400, 'Invalid incident ID');
  next();
});
router.get('/:id', async (req, res) => ok(res, await incidents.detail(req.params.id)));
router.patch('/:id', details().map(rule => rule.optional()), validate, async (req, res) => {
  const input = matchedData(req);
  if (!Object.keys(input).length) fail(400, 'Provide at least one incident field');
  ok(res, await incidents.update(req.params.id, input, req.user, 'details'), 'Incident updated');
});
router.delete('/:id', admin, async (req, res) => {
  await incidents.remove(req.params.id);
  ok(res, null, 'Incident deleted');
});
router.patch('/:id/status', body('status').isIn(statuses),
  body('resolutionNotes').optional().isString().bail().trim().isLength({ max: 5000 }), validate,
  async (req, res) => ok(res, await incidents.update(req.params.id, matchedData(req), req.user, 'status'), 'Status updated'));
router.patch('/:id/assign', admin, body('assignedTo').custom(value => value === null || (typeof value === 'string' && /^[\da-f]{24}$/i.test(value))), validate,
  async (req, res) => ok(res, await incidents.update(req.params.id, matchedData(req), req.user, 'assignment'), 'Assignment updated'));
router.get('/:id/comments', async (req, res) => {
  await incidents.getIncident(req.params.id);
  ok(res, await Comment.find({ incidentId: req.params.id }).sort({ createdAt: -1 }).populate('authorId', 'name'));
});
router.post('/:id/comments', body('message').isString().bail().trim().isLength({ min: 1, max: 1000 }), validate,
  async (req, res) => ok(res, await incidents.addComment(req.params.id, req.body.message, req.user), 'Comment added', 201));
router.get('/:id/activity', async (req, res) => {
  await incidents.getIncident(req.params.id);
  ok(res, await Activity.find({ incidentId: req.params.id }).sort({ createdAt: -1 }).populate('userId', 'name'));
});
export default router;

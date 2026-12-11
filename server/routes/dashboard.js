import { Router } from 'express';
import { Incident, User } from '../models/index.js';
import { authenticate } from '../middleware/auth.js';
import { categories, priorities, statuses } from '../config/domain.js';
import { ok } from '../utils/http.js';

const router = Router();
router.use(authenticate);
const group = field => [{ $group: { _id: '$' + field, count: { $sum: 1 } } }];
const distribution = (values, rows) => values.map(name => ({ name, count: rows.find(row => row._id === name)?.count ?? 0 }));
const duration = [
  { $match: { resolvedAt: { $type: 'date' } } },
  { $group: { _id: null, average: { $avg: { $subtract: ['$resolvedAt', '$createdAt'] } } } },
];
const hours = rows => rows.length ? Math.round(rows[0].average / 36000) / 100 : null;

router.get('/stats', async (req, res) => {
  const [facts, recent] = await Promise.all([
    Incident.aggregate([{ $facet: { status: group('status'), priority: group('priority'), category: group('category'), duration } }]),
    Incident.find().sort({ createdAt: -1, _id: -1 }).limit(5).populate('assignedTo', 'name').lean(),
  ]);
  const row = facts[0];
  const status = distribution(statuses, row.status);
  const priority = distribution(priorities, row.priority);
  ok(res, {
    total: status.reduce((total, item) => total + item.count, 0),
    critical: priority[0].count, status, priority, category: distribution(categories, row.category),
    averageResolutionHours: hours(row.duration), recent,
  });
});
router.get('/analytics', async (req, res) => {
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() - 29);
  const [facts, developers] = await Promise.all([
    Incident.aggregate([{ $facet: {
      status: group('status'), priority: group('priority'), category: group('category'), duration,
      trend: [{ $match: { createdAt: { $gte: start } } }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } }],
      workload: [{ $match: { assignedTo: { $ne: null }, status: { $in: ['Open', 'In Progress'] } } }, ...group('assignedTo')],
    } }]),
    User.find({ role: 'Developer', isActive: true }).select('name').sort('name').lean(),
  ]);
  const row = facts[0];
  const dates = Array.from({ length: 30 }, (_, index) => new Date(+start + index * 86400000).toISOString().slice(0, 10));
  ok(res, {
    status: distribution(statuses, row.status), priority: distribution(priorities, row.priority),
    category: distribution(categories, row.category), trend: distribution(dates, row.trend),
    averageResolutionHours: hours(row.duration), workload: developers.map(user => ({
      id: user._id, name: user.name, count: row.workload.find(item => item._id.equals(user._id))?.count ?? 0,
    })),
  });
});
export default router;

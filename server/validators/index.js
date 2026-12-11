import { body, param, query, validationResult } from 'express-validator';
import { categories, priorities, severities, environments, statuses } from '../config/domain.js';

export const name = body('name').isString().bail().trim().isLength({ min: 2, max: 50 });
export const email = body('email').isString().bail().trim().isLength({ max: 254 }).isEmail().toLowerCase();
export const password = body('password').isString().bail().isLength({ min: 8 }).custom(value => Buffer.byteLength(value) <= 72);
export const id = param('id').isMongoId();
export const details = () => [
  body('title').isString().bail().trim().isLength({ min: 5, max: 120 }).withMessage('Enter a title of 5â€“120 characters'),
  body('description').isString().bail().trim().isLength({ min: 10, max: 5000 }),
  body('priority').isIn(priorities), body('severity').isIn(severities),
  body('category').isIn(categories), body('environment').isIn(environments),
  body('affectedService').optional().isString().bail().trim().isLength({ max: 120 }),
  body('reproductionSteps').optional().isString().bail().trim().isLength({ max: 5000 }),
];
export const listFilters = [
  query('search').optional().isString().bail().trim().isLength({ max: 120 }),
  query('priority').optional().isIn(priorities), query('status').optional().isIn(statuses),
  query('category').optional().isIn(categories),
  query('assignee').optional().custom(value => typeof value === 'string' && /^(me|unassigned|[\da-f]{24})$/i.test(value)),
  query('sort').optional().isIn(['newest', 'oldest', 'priority']),
  query('page').optional().isInt({ min: 1, max: 1000000 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 50 }).toInt(),
];
export function validate(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  return res.status(400).json({
    success: false, message: 'Validation failed',
    errors: result.array({ onlyFirstError: true }).map(({ path, msg }) => ({
      field: path, message: msg === 'Invalid value' ? 'Invalid ' + path : msg,
    })),
  });
}

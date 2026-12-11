import { User, Incident } from '../models/index.js';
import { create, update } from './incidents.js';

const samples = [
  ['API gateway returning 502 errors', 'API', 'Critical', 'Open'],
  ['Connection pool exhausted during checkout', 'Database', 'High', 'In Progress'],
  ['Session expires early on mobile', 'Bug', 'Medium', 'Resolved'],
  ['Memory usage rising on worker nodes', 'Server', 'High', 'In Progress'],
  ['Intermittent DNS failures in staging', 'Network', 'Low', 'Closed'],
  ['Unexpected access policy change', 'Security', 'Critical', 'Open'],
  ['Scheduled report misses timezone offset', 'Bug', 'Low', 'Resolved'],
  ['Replica lag after nightly ETL', 'Database', 'Medium', 'Resolved'],
];

export async function seed() {
  const actor = await User.findOne({ role: 'Admin', isActive: true });
  if (!actor) throw new Error('Provision an administrator first');
  const developer = await User.findOne({ role: 'Developer', isActive: true });
  for (const [title, category, priority, status] of samples) {
    if (await Incident.exists({ title, reportedBy: actor._id })) continue;
    const item = await create({
      title, category, priority, severity: priority === 'Critical' ? 'Critical' : 'Major',
      description: 'Sample incident for demonstrating the IncidentOps workflow: ' + title + '.',
      environment: category === 'Network' ? 'Staging' : 'Production', affectedService: category + ' operations',
    }, actor);
    if (developer && status !== 'Closed') await update(item._id, { assignedTo: developer._id }, actor, 'assignment');
    const stages = ['Open', 'In Progress', 'Resolved', 'Closed'];
    for (const next of stages.slice(1, stages.indexOf(status) + 1)) {
      await update(item._id, { status: next, resolutionNotes: 'Fix verified during the sample workflow.' }, actor, 'status');
    }
  }
}

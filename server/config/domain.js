export const priorities = ['Critical', 'High', 'Medium', 'Low'];
export const categories = ['Bug', 'Server', 'Database', 'API', 'Network', 'Security'];
export const severities = ['Critical', 'Major', 'Minor'];
export const environments = ['Production', 'Staging', 'Development'];
export const transitions = {
  Open: ['In Progress'],
  'In Progress': ['Resolved'],
  Resolved: ['Closed', 'In Progress'],
  Closed: [],
};
export const statuses = Object.keys(transitions);

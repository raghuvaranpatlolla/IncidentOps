import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge, Empty, formatDate } from '../common/UI.jsx';

export function IncidentTable({ items, compact = false }) {
  if (!items.length) return <Empty title="No incidents found">Incidents that match your view will appear here.</Empty>;
  return <div className="table-scroll" tabIndex={0} role="region" aria-label="Incident records"><table>
    <thead><tr><th>Incident</th>{!compact && <th>Category</th>}<th>Priority</th><th>Status</th><th>Assignee</th><th>Reported</th><th><span className="sr-only">Details</span></th></tr></thead>
    <tbody>{items.map(item => <tr key={item._id}>
      <td><Link className="row-title" to={'/incidents/' + item._id}>{item.title}</Link><small className="reference">{item.incidentNumber}</small></td>
      {!compact && <td>{item.category}</td>}<td><Badge value={item.priority}/></td><td><Badge value={item.status}/></td>
      <td>{item.assignedTo?.name || 'Unassigned'}</td><td>{formatDate(item.createdAt)}</td>
      <td><Link className="icon-button" to={'/incidents/' + item._id} aria-label={'Open ' + item.incidentNumber}><ArrowUpRight size={17}/></Link></td>
    </tr>)}</tbody>
  </table></div>;
}

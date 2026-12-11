import { Activity, AlertTriangle, ArrowRight, CheckCircle2, Clock3, Layers, Radio } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Chart } from '../components/charts/Charts.jsx';
import { Header, Resource, duration } from '../components/common/UI.jsx';
import { IncidentTable } from '../components/incidents/IncidentTable.jsx';
import { useResource } from '../hooks/useResource.js';

export function Dashboard() {
  const resource = useResource('/dashboard/stats');
  return <><Header eyebrow="OPERATIONS OVERVIEW" title="Incident dashboard" description="Track active issues, priorities, and resolution across your workspace." />
    <Resource resource={resource}>{data => {
      const count = name => data.status.find(item => item.name === name).count;
      const cards = [
        ['Total incidents', data.total, Layers, 'blue'], ['Open', count('Open'), Radio, 'sky'],
        ['In progress', count('In Progress'), Activity, 'amber'], ['Resolved / closed', count('Resolved') + count('Closed'), CheckCircle2, 'green'],
        ['Critical priority', data.critical, AlertTriangle, 'red'], ['Avg. resolution', duration(data.averageResolutionHours), Clock3, 'purple'],
      ];
      return <><div className="metrics">{cards.map(([label, value, Icon, color]) => <section className="panel metric" key={label}>
        <span className={'metric-icon ' + color}><Icon size={18}/></span><div><div>{label}</div><strong>{value}</strong></div>
      </section>)}</div>
      <div className="chart-grid"><Chart title="Incidents by category" data={data.category}/><Chart title="Status distribution" data={data.status} type="pie"/></div>
      <section className="panel recent"><div className="section-head"><h2>Recent incidents</h2><Link to="/incidents" className="text-link">View all <ArrowRight size={16}/></Link></div><IncidentTable items={data.recent} compact/></section>
      <div className="chart-grid priority-chart"><Chart title="Priority distribution" data={data.priority}/></div></>;
    }}</Resource></>;
}
export function Analytics() {
  const resource = useResource('/dashboard/analytics');
  return <><Header eyebrow="REPORTING" title="Analytics" description="Explore incident volume, resolution time, and developer workload."/>
    <Resource resource={resource}>{data => <>
      <section className="panel metric analytics-metric"><span className="metric-icon purple"><Clock3 size={18}/></span><div>Average resolution<strong>{duration(data.averageResolutionHours)}</strong></div></section>
      <div className="chart-grid"><Chart title="Created over the last 30 days (UTC)" data={data.trend} type="line"/><Chart title="Incidents by category" data={data.category}/><Chart title="Incidents by priority" data={data.priority}/><Chart title="Incidents by status" data={data.status} type="pie"/></div>
      <section className="panel recent"><div className="section-head"><h2>Developer workload</h2></div><div className="table-scroll"><table><thead><tr><th>Developer</th><th>Active assignments</th></tr></thead>
        <tbody>{data.workload.length ? data.workload.map(item => <tr key={item.id}><td>{item.name}</td><td>{item.count}</td></tr>) : <tr><td colSpan={2}>No active developers</td></tr>}</tbody>
      </table></div></section>
    </>}</Resource></>;
}

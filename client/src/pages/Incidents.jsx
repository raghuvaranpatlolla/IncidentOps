import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Search } from 'lucide-react';
import { Badge, Confirm, Empty, Header, Resource, formatDate } from '../components/common/UI.jsx';
import { IncidentTable } from '../components/incidents/IncidentTable.jsx';
import { useResource } from '../hooks/useResource.js';
import { useSession } from '../context/Session.jsx';
import { api } from '../services/api.js';

const priority = ['Critical', 'High', 'Medium', 'Low'];
const category = ['Bug', 'Server', 'Database', 'API', 'Network', 'Security'];
const transitions = { Open: ['In Progress'], 'In Progress': ['Resolved'], Resolved: ['Closed', 'In Progress'], Closed: [] };
const fields = {
  title: '', description: '', category: 'Bug', priority: 'Medium', severity: 'Major',
  environment: 'Production', affectedService: '', reproductionSteps: '',
};
const options = values => values.map(value => <option key={value}>{value}</option>);
const pathFor = id => '/incidents/' + id;

export function Incidents({ mine = false }) {
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({ page: 1 });
  const directory = useResource(mine ? null : '/users/directory');
  useEffect(() => {
    const timer = setTimeout(() => setFilters(value => value.search === search.trim() ? value : { ...value, search: search.trim(), page: 1 }), 250);
    return () => clearTimeout(timer);
  }, [search]);
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(filters)) if (value) params.set(name, value);
  if (mine) params.set('assignee', 'me');
  const resource = useResource('/incidents?' + params);
  const filter = event => setFilters({ ...filters, [event.target.name]: event.target.value, page: 1 });
  return <><Header eyebrow="INCIDENT MANAGEMENT" title={mine ? 'Assigned to me' : 'All incidents'} description={mine ? 'Review incidents assigned to you and update their status.' : 'Search, filter, and track incidents across your workspace.'}/>
    <section className="panel"><div className="filter-bar">
      <label className="search"><Search size={17}/><span className="sr-only">Search incidents</span><input type="search" placeholder="Search incidents…" maxLength={120} value={search} onChange={event => setSearch(event.target.value)}/></label>
      <select name="priority" aria-label="Filter by priority" onChange={filter}><option value="">All priorities</option>{options(priority)}</select>
      <select name="status" aria-label="Filter by status" onChange={filter}><option value="">All statuses</option>{options(Object.keys(transitions))}</select>
      <select name="category" aria-label="Filter by category" onChange={filter}><option value="">All categories</option>{options(category)}</select>
      {!mine && <select name="assignee" aria-label="Filter by assignee" onChange={filter}><option value="">All assignees</option><option value="unassigned">Unassigned</option>
        {directory.data?.map(user => <option key={user._id} value={user._id}>{user.name}</option>)}</select>}
      <select name="sort" aria-label="Sort incidents" onChange={filter}><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="priority">By priority</option></select>
    </div><Resource resource={resource}>{data => <>
      <IncidentTable items={data.items}/><div className="pagination"><span>{data.total} incidents · Page {data.page} of {data.pages}</span>
      <div className="actions"><button className="button" disabled={data.page <= 1} onClick={() => setFilters({ ...filters, page: Math.min(data.pages, data.page - 1) })}><ArrowLeft size={16}/>Previous</button>
        <button className="button" disabled={data.page >= data.pages} onClick={() => setFilters({ ...filters, page: data.page + 1 })}>Next<ArrowRight size={16}/></button></div></div>
    </>}</Resource></section></>;
}

export function IncidentForm({ edit = false }) {
  const { id } = useParams();
  const resource = useResource(edit ? pathFor(id) : null);
  if (!edit) return <Editor key="new"/>;
  return <Resource resource={resource}>{incident => <Editor key={incident._id} incident={incident}/>}</Resource>;
}

function Editor({ incident }) {
  const { user, toast } = useSession();
  const navigate = useNavigate();
  const [values, setValues] = useState(() => Object.fromEntries(Object.keys(fields).map(key => [key, incident?.[key] ?? fields[key]])));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (incident && user.role !== 'Admin' && incident.reportedBy?._id !== user._id) return <Empty title="You do not have permission to edit this incident"><Link to={pathFor(incident._id)}>Back to incident</Link></Empty>;
  const set = event => setValues({ ...values, [event.target.name]: event.target.value });
  async function submit(event) {
    event.preventDefault();
    setError('');
    if (values.title.trim().length < 5 || values.description.trim().length < 10) {
      setError('Enter at least 5 characters for the title and 10 for the description.'); return;
    }
    setBusy(true);
    try {
      const item = incident ? await api.patch(pathFor(incident._id), values) : await api.post('/incidents', values);
      toast(incident ? 'Incident updated' : item.incidentNumber + ' reported');
      navigate(pathFor(item._id));
    } catch (error) { setError(error.message); }
    finally { setBusy(false); }
  }
  const select = (key, label, valuesList) => <label>{label}<select name={key} value={values[key]} onChange={set}>{options(valuesList)}</select></label>;
  return <><Link className="text-link back" to={incident ? pathFor(incident._id) : '/incidents'}><ArrowLeft size={16}/> Back to {incident ? 'incident' : 'incidents'}</Link>
    <Header title={incident ? 'Edit incident' : 'Report an incident'} description="Include enough context for the team to investigate."/>
    <form className="panel form" onSubmit={submit}>
      <label>Incident title<input name="title" value={values.title} onChange={set} required minLength={5} maxLength={120} placeholder="e.g. Production API returning HTTP 500"/></label>
      <label>Description<textarea name="description" value={values.description} onChange={set} required minLength={10} maxLength={5000} rows={4} placeholder="Describe what happened and who was affected."/></label>
      <div className="form-grid">{select('category', 'Category', category)}{select('priority', 'Priority', priority)}{select('environment', 'Environment', ['Production', 'Staging', 'Development'])}{select('severity', 'Severity', ['Critical', 'Major', 'Minor'])}</div>
      <label>Affected service<input name="affectedService" value={values.affectedService} onChange={set} maxLength={120} placeholder="e.g. Authentication service"/></label>
      <label>Steps to reproduce<textarea name="reproductionSteps" value={values.reproductionSteps} onChange={set} maxLength={5000} rows={3}/></label>
      {error && <p role="alert" className="form-error">{error}</p>}
      <div className="actions"><Link className="button" to={incident ? pathFor(incident._id) : '/incidents'}>Cancel</Link><button className="button primary" disabled={busy}>{busy ? 'Saving…' : incident ? 'Save changes' : 'Create incident'}</button></div>
    </form></>;
}

export function IncidentDetail() {
  const { id } = useParams();
  const resource = useResource(pathFor(id));
  return <Resource resource={resource}>{incident => <IncidentRecord incident={incident} refresh={resource.reload}/>}</Resource>;
}

function IncidentRecord({ incident, refresh }) {
  const { user, toast } = useSession();
  const navigate = useNavigate();
  const path = pathFor(incident._id);
  const admin = user.role === 'Admin';
  const directory = useResource(admin ? '/users/directory' : null);
  const comments = useResource(path + '/comments');
  const history = useResource(path + '/activity');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState('');
  const [notes, setNotes] = useState('');
  const [assignee, setAssignee] = useState(incident.assignedTo?._id ?? '');
  const [busy, setBusy] = useState(false);
  async function action(work, success, done) {
    setBusy(true);
    try { await work(); toast(success); done(); }
    catch (error) { toast(error.message, true); }
    finally { setBusy(false); }
  }
  const canStatus = (admin || incident.assignedTo?._id === user._id) && transitions[incident.status].length > 0;
  return <><Link className="text-link back" to="/incidents"><ArrowLeft size={16}/> All incidents</Link>
    <Header eyebrow={incident.incidentNumber} title={incident.title}><div className="actions">
      {(admin || incident.reportedBy?._id === user._id) && <Link className="button" to={path + '/edit'}>Edit details</Link>}
      {admin && <Confirm label="Delete" title="Delete incident?" description="This permanently removes the incident, its comments, and activity." danger disabled={busy} onConfirm={() => action(() => api.delete(path), 'Incident deleted', () => navigate('/incidents'))}/>}
    </div></Header>
    <div className="detail-grid"><div className="detail-column">
      <section className="panel padded"><div className="actions"><Badge value={incident.priority}/><Badge value={incident.status}/></div><h2>Description</h2><p className="prose-text">{incident.description}</p>
        {incident.reproductionSteps && <><h2>Steps to reproduce</h2><p className="prose-text">{incident.reproductionSteps}</p></>}
        {incident.resolutionNotes && <><h2>Resolution notes</h2><p className="prose-text">{incident.resolutionNotes}</p></>}
      </section>
      <section className="panel padded"><h2>Comments</h2><form className="inline-form" onSubmit={event => {
        event.preventDefault(); if (!message.trim()) return;
        action(() => api.post(path + '/comments', { message }), 'Comment added', () => { setMessage(''); comments.reload(); });
      }}><label>Add a comment<textarea required maxLength={1000} value={message} onChange={event => setMessage(event.target.value)} rows={3}/></label><button className="button primary" disabled={busy || !message.trim()}>Post comment</button></form>
      <Resource resource={comments}>{items => items.length ? <ul className="entries">{items.map(item => <li key={item._id}><strong>{item.authorId?.name || 'Unknown user'}</strong><small>{formatDate(item.createdAt)}</small><p className="prose-text">{item.message}</p></li>)}</ul> : <Empty title="No comments yet"/>}</Resource>
      </section>
    </div><div className="detail-column">
      <section className="panel padded"><h2>Incident details</h2><dl>{[
        ['Category', incident.category], ['Severity', incident.severity], ['Environment', incident.environment],
        ['Affected service', incident.affectedService || '—'], ['Reporter', incident.reportedBy?.name],
        ['Assignee', incident.assignedTo?.name || 'Unassigned'], ['Reported', formatDate(incident.createdAt)],
        ['Resolved', formatDate(incident.resolvedAt)],
      ].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      {admin && <Resource resource={directory}>{developers => <form className="inline-form" onSubmit={event => {
        event.preventDefault(); action(() => api.patch(path + '/assign', { assignedTo: assignee || null }), 'Assignment updated', refresh);
      }}><label>Assign developer<select value={assignee} onChange={event => setAssignee(event.target.value)}><option value="">Unassigned</option>
        {developers.map(person => <option key={person._id} value={person._id}>{person.name}</option>)}</select></label>
        <button className="button" disabled={busy || assignee === (incident.assignedTo?._id ?? '')}>Save assignment</button></form>}</Resource>}
      {canStatus && <form className="inline-form" onSubmit={event => {
        event.preventDefault(); action(() => api.patch(path + '/status', { status, resolutionNotes: notes }), 'Status updated', refresh);
      }}><label>Next status<select value={status} required onChange={event => setStatus(event.target.value)}><option value="">Choose status</option>{options(transitions[incident.status])}</select></label>
        {status === 'Resolved' && <label>Resolution notes<textarea value={notes} maxLength={5000} onChange={event => setNotes(event.target.value)} rows={3}/></label>}
        <button className="button" disabled={busy || !status}>Update status</button></form>}
      </section>
      <section className="panel padded"><h2>Activity history</h2><Resource resource={history}>{items => items.length ? <ul className="entries">{items.map(item => <li key={item._id}>
        <strong>{item.action}</strong><small>{item.userId?.name || 'Unknown user'} · {new Date(item.createdAt).toLocaleString()}</small>
        {typeof item.newValue === 'string' && Object.hasOwn(transitions, item.newValue) && <p>{item.previousValue ? item.previousValue + ' → ' : ''}{item.newValue}</p>}
        {item.action === 'Updated' && <p>Fields: {Object.keys(item.newValue || {}).join(', ')}</p>}
      </li>)}</ul> : <Empty title="No activity yet"/>}</Resource></section>
    </div></div>
  </>;
}

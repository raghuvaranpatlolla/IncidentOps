import { useState } from 'react';
import { Navigate, Link, useLocation } from 'react-router-dom';
import { Activity, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { Brand, Confirm, Header, Resource, formatDate } from '../components/common/UI.jsx';
import { useSession } from '../context/Session.jsx';
import { useResource } from '../hooks/useResource.js';
import { api } from '../services/api.js';

export function Auth({ register = false }) {
  const { user, enter } = useSession();
  const location = useLocation();
  const [busy, setBusy] = useState(false);
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState('');
  if (user) return <Navigate to={location.state?.from || '/dashboard'} replace/>;
  async function submit(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    if (fields.name?.trim().length < 2 || new TextEncoder().encode(fields.password).length > 72) {
      setError('Enter a valid name and a password no longer than 72 UTF-8 bytes.'); return;
    }
    setBusy(true); setError('');
    try { await enter(register ? 'register' : 'login', fields); }
    catch (error) { setError(error.message); }
    finally { setBusy(false); }
  }
  return <div className="auth-shell"><div className="auth-story"><Brand/><div className="auth-copy">
    <div className="auth-symbol"><Activity size={38}/></div>
    <h1>Resolve incidents<br/>with clarity.</h1><p>Report issues, coordinate fixes, and keep a record of every resolution in one workspace.</p>
  </div></div><div className="auth-main">
    <form className="form auth-form" onSubmit={submit}><div><h1>{register ? 'Create an account' : 'Welcome back'}</h1><p>{register ? 'Register as a developer to join IncidentOps.' : 'Sign in to your IncidentOps workspace.'}</p></div>
      {register && <label>Full name<input name="name" autoComplete="name" required minLength={2} maxLength={50}/></label>}
      <label>Email address<input name="email" type="email" autoComplete="email" required maxLength={254} placeholder="you@example.com"/></label>
      <label>Password<div className="password"><input name="password" type={visible ? 'text' : 'password'} autoComplete={register ? 'new-password' : 'current-password'} required minLength={8}/><button type="button" className="icon-button" aria-label={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={18}/> : <Eye size={18}/>}</button></div></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="button primary" disabled={busy}>{busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'} <ArrowRight size={17}/></button>
      <p>{register ? 'Already have an account? ' : 'New to IncidentOps? '}<Link className="text-link" to={register ? '/login' : '/register'}>{register ? 'Sign in' : 'Create an account'}</Link></p>
    </form></div></div>;
}

export function Users() {
  const resource = useResource('/users');
  const { user, toast } = useSession();
  const [busy, setBusy] = useState(false);
  async function change(person, field, value) {
    setBusy(true);
    try {
      await api.patch('/users/' + person._id + '/' + (field === 'role' ? 'role' : 'status'), { [field]: value });
      toast('Account updated'); resource.reload();
    } catch (error) { toast(error.message, true); }
    finally { setBusy(false); }
  }
  return <><Header eyebrow="ADMINISTRATION" title="User management" description="Manage account access and workspace roles."/>
    <section className="panel"><Resource resource={resource}>{items => <div className="table-scroll"><table>
      <thead><tr><th>User</th><th>Role</th><th>Status</th><th>Joined</th><th>Actions</th></tr></thead>
      <tbody>{items.map(person => <tr key={person._id}><td><strong>{person.name}</strong><small className="reference">{person.email}</small></td><td>{person.role}</td>
        <td>{person.isActive ? 'Active' : 'Inactive'}</td><td>{formatDate(person.createdAt)}</td><td>
          {person._id === user._id ? 'Current account' : <div className="actions">
            <Confirm disabled={busy} label="Change role" title="Change account role?" description={'Set ' + person.name + ' to ' + (person.role === 'Admin' ? 'Developer' : 'Admin') + '.'} onConfirm={() => change(person, 'role', person.role === 'Admin' ? 'Developer' : 'Admin')}/>
            <Confirm disabled={busy} label={person.isActive ? 'Deactivate' : 'Activate'} title="Change account status?" description={(person.isActive ? 'Deactivate ' : 'Activate ') + person.name + '.'} onConfirm={() => change(person, 'isActive', !person.isActive)}/>
          </div>}
        </td></tr>)}</tbody>
    </table></div>}</Resource></section></>;
}

export function Profile() {
  const { user, logout } = useSession();
  return <><Header title="Your profile"/><section className="panel padded profile"><h2>{user.name}</h2><dl>
    <div><dt>Email</dt><dd>{user.email}</dd></div><div><dt>Role</dt><dd>{user.role}</dd></div><div><dt>Member since</dt><dd>{formatDate(user.createdAt)}</dd></div>
  </dl><button className="button" onClick={logout}>Sign out</button></section></>;
}

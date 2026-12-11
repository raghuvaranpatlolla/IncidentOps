import { Activity, CircleAlert, Inbox, LoaderCircle } from 'lucide-react';
import { useRef } from 'react';
export function Brand() {
  return <div className="brand"><span className="brand-icon"><Activity size={23} /></span><strong>Incident<span>Ops</span></strong></div>;
}
export function Badge({ value }) {
  return <span className={'badge ' + value.toLowerCase().replaceAll(' ', '-')}><i />{value}</span>;
}
export function Header({ eyebrow, title, description, children }) {
  return <header className="page-header"><div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h1>{title}</h1>{description && <p>{description}</p>}</div>{children}</header>;
}
export function Empty({ title = 'No records yet', children }) {
  return <div className="empty"><Inbox size={27}/><strong>{title}</strong>{children && <span>{children}</span>}</div>;
}
export function Resource({ resource, children }) {
  if (resource.loading) return <div role="status" className="empty"><LoaderCircle className="spin" /> Loading…</div>;
  if (resource.error) return <div role="alert" className="empty"><CircleAlert/><strong>{resource.error}</strong><button className="button" onClick={resource.reload}>Retry</button></div>;
  return children(resource.data);
}
export function Confirm({ label, title, description, onConfirm, disabled, danger = false }) {
  const ref = useRef();
  return <>
    <button type="button" className={'button ' + (danger ? 'danger' : '')} disabled={disabled} onClick={() => ref.current.showModal()}>{label}</button>
    <dialog ref={ref} aria-label={title}><form method="dialog"><h2>{title}</h2><p>{description}</p>
      <div className="actions"><button className="button" autoFocus>Cancel</button><button className={'button ' + (danger ? 'danger' : 'primary')} onClick={onConfirm}>Confirm</button></div>
    </form></dialog>
  </>;
}
export const formatDate = value => value ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(value)) : '—';
export const duration = hours => hours == null ? '—' : hours < 1 ? Math.round(hours * 60) + ' min' : hours + ' h';

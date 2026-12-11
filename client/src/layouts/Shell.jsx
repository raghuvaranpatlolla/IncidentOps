import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { BarChart3, ChevronLeft, CircleUser, ClipboardList, LayoutDashboard, ListChecks, LogOut, Menu, Plus, ShieldCheck, X } from 'lucide-react';
import { Brand } from '../components/common/UI.jsx';
import { useSession } from '../context/Session.jsx';

const links = [
  ['/dashboard', 'Dashboard', LayoutDashboard], ['/incidents', 'All incidents', ClipboardList],
  ['/my-incidents', 'Assigned to me', ListChecks], ['/analytics', 'Analytics', BarChart3],
];
export function Shell() {
  const { user, logout } = useSession();
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const location = useLocation();
  useEffect(() => setMobile(false), [location.pathname]);
  const navLink = ([to, label, Icon]) => <NavLink end to={to} key={to} title={label} aria-label={label}><Icon size={19}/><span>{label}</span></NavLink>;
  return <div className={'app-shell ' + (collapsed ? 'collapsed' : '')}>
    <a className="skip" href="#main">Skip to content</a>
    {mobile && <button className="backdrop" onClick={() => setMobile(false)} aria-label="Close navigation"/>}
    <aside id="sidebar" className={'sidebar ' + (mobile ? 'visible' : '')}>
      <div className="sidebar-head"><Link to="/dashboard" aria-label="IncidentOps dashboard"><Brand /></Link>
        <button className="icon-button desktop-toggle" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={() => setCollapsed(!collapsed)}><ChevronLeft size={17}/></button>
        <button className="icon-button mobile-toggle" aria-label="Close sidebar" onClick={() => setMobile(false)}><X size={20}/></button>
      </div>
      <nav aria-label="Main navigation"><div className="nav-label">Workspace</div>{links.map(navLink)}
        <div className="nav-label secondary">Account</div>
        {user.role === 'Admin' && navLink(['/users', 'User management', ShieldCheck])}
        {navLink(['/profile', 'Profile', CircleUser])}
      </nav>
      <div className="sidebar-foot"><div className="avatar">{user.name.slice(0, 2).toUpperCase()}</div><div className="identity"><strong>{user.name}</strong><small>{user.role}</small></div>
        <button className="icon-button" onClick={logout} aria-label="Sign out" title="Sign out"><LogOut size={18}/></button></div>
    </aside>
    <div className="workspace"><div className="topbar">
      <div className="top-location"><button className="icon-button mobile-toggle" aria-controls="sidebar" aria-expanded={mobile} onClick={() => setMobile(!mobile)} aria-label="Toggle navigation"><Menu size={22}/></button><span>Workspace</span><b>/</b><strong>{[...links, ['/users','User management'], ['/profile','Profile']].find(([path]) => location.pathname.startsWith(path))?.[1]}</strong></div>
      <Link to="/incidents/new" className="button primary"><Plus size={17}/> <span>Report incident</span></Link>
    </div><main id="main" tabIndex={-1}><Outlet/></main></div>
  </div>;
}

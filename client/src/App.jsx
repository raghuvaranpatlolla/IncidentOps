import { Link, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { Empty } from './components/common/UI.jsx';
import { useSession } from './context/Session.jsx';
import { Shell } from './layouts/Shell.jsx';
import { Auth, Profile, Users } from './pages/Account.jsx';
import { Analytics, Dashboard } from './pages/Dashboard.jsx';
import { IncidentDetail, IncidentForm, Incidents } from './pages/Incidents.jsx';

function Protected({ admin = false }) {
  const { user } = useSession();
  const location = useLocation();
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }}/>;
  if (admin && user.role !== 'Admin') return <Empty title="Administrator access required"><Link to="/dashboard">Back to dashboard</Link></Empty>;
  return <Outlet/>;
}

export function App() {
  const { pending } = useSession();
  if (pending) return <div role="status" className="empty">Restoring your session…</div>;
  return <Routes>
    <Route path="/" element={<Navigate to="/dashboard" replace/>}/>
    <Route path="/login" element={<Auth key="login"/>}/>
    <Route path="/register" element={<Auth key="register" register/>}/>
    <Route element={<Protected/>}><Route element={<Shell/>}>
      <Route path="/dashboard" element={<Dashboard/>}/>
      <Route path="/incidents" element={<Incidents key="all"/>}/>
      <Route path="/incidents/new" element={<IncidentForm/>}/>
      <Route path="/incidents/:id/edit" element={<IncidentForm edit/>}/>
      <Route path="/incidents/:id" element={<IncidentDetail/>}/>
      <Route path="/my-incidents" element={<Incidents key="mine" mine/>}/>
      <Route path="/analytics" element={<Analytics/>}/>
      <Route path="/profile" element={<Profile/>}/>
      <Route element={<Protected admin/>}><Route path="/users" element={<Users/>}/></Route>
    </Route></Route>
    <Route path="*" element={<Empty title="Page not found"><Link className="text-link" to="/dashboard">Go to dashboard</Link></Empty>}/>
  </Routes>;
}

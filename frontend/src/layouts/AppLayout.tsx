import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/auth-context';

export function AppLayout() {
  const { user, logout } = useAuth();
  if (!user) return null;

  const canCreate = user.role === 'employee' || user.role === 'administrator';
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-icon">IT</span><div><strong>Support Desk</strong><small>Production code</small></div></div>
        <nav aria-label="Primary navigation">
          <NavLink to="/" end>Dashboard</NavLink>
          <NavLink to="/tickets">Tickets</NavLink>
          {canCreate && <NavLink to="/tickets/new">New ticket</NavLink>}
        </nav>
        <div className="sidebar-footer">
          <div className="user-summary"><strong>{user.fullName}</strong><small>{user.role.replace('_', ' ')}</small></div>
          <button type="button" className="logout-button" onClick={() => void logout()}>Sign out</button>
        </div>
      </aside>
      <main className="main-column">
        <header className="topbar">
          <div><small>Cloud-native ITSM</small><strong>{user.department ?? 'Support operations'}</strong></div>
          <span className="avatar" aria-hidden="true">{user.fullName.split(' ').map((part) => part[0]).join('').slice(0, 2)}</span>
        </header>
        <section className="content-area"><Outlet /></section>
      </main>
    </div>
  );
}

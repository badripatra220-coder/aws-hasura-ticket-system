import { Link } from 'react-router-dom';
import { ErrorPanel } from '../components/ErrorPanel';
import { LoadingScreen } from '../components/LoadingScreen';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/auth-context';
import { useTickets } from '../hooks/useTickets';
import type { TicketStatus } from '../types/domain';

export function DashboardPage() {
  const { user } = useAuth();
  const tickets = useTickets();
  if (tickets.isLoading) return <LoadingScreen label="Loading dashboard…" />;
  if (tickets.isError) return <ErrorPanel error={tickets.error} onRetry={() => void tickets.refetch()} />;

  const items = tickets.data ?? [];
  const count = (status: TicketStatus) => items.filter((ticket) => ticket.status === status).length;
  return (
    <div className="page-stack">
      <div className="page-heading"><div><small>Overview</small><h1>Hello, {user?.fullName.split(' ')[0]}</h1><p>Your ticket data is filtered by server-side Hasura permissions.</p></div></div>
      <div className="stats-grid">
        <article><span>Open</span><strong>{count('OPEN')}</strong></article>
        <article><span>In progress</span><strong>{count('IN_PROGRESS')}</strong></article>
        <article><span>Resolved</span><strong>{count('RESOLVED')}</strong></article>
        <article><span>Closed</span><strong>{count('CLOSED')}</strong></article>
      </div>
      <section className="panel">
        <div className="panel-heading"><div><h2>Recent tickets</h2><p>Latest records available to your role.</p></div><Link to="/tickets">View all</Link></div>
        <div className="recent-list">
          {items.slice(0, 6).map((ticket) => <Link key={ticket.ticket_id} to={`/tickets/${ticket.ticket_id}`}><div><strong>{ticket.title}</strong><small>#{ticket.ticket_id} · Updated {new Date(ticket.updated_at).toLocaleString()}</small></div><StatusBadge status={ticket.status} /></Link>)}
          {!items.length && <p className="empty-state">No tickets are currently available.</p>}
        </div>
      </section>
    </div>
  );
}

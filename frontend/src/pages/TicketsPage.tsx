import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ErrorPanel } from '../components/ErrorPanel';
import { LoadingScreen } from '../components/LoadingScreen';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/auth-context';
import { useTickets } from '../hooks/useTickets';

export function TicketsPage() {
  const { user } = useAuth();
  const tickets = useTickets();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const filtered = useMemo(() => (tickets.data ?? []).filter((ticket) => {
    const matchesText = `${ticket.ticket_id} ${ticket.title} ${ticket.category}`.toLowerCase().includes(search.toLowerCase());
    return matchesText && (status === 'ALL' || ticket.status === status);
  }), [tickets.data, search, status]);

  if (tickets.isLoading) return <LoadingScreen label="Loading tickets…" />;
  if (tickets.isError) return <ErrorPanel error={tickets.error} onRetry={() => void tickets.refetch()} />;

  return (
    <div className="page-stack">
      <div className="page-heading"><div><small>Ticket queue</small><h1>Tickets</h1><p>Search and inspect records permitted for your role.</p></div>{(user?.role === 'employee' || user?.role === 'administrator') && <Link className="primary-button link-button" to="/tickets/new">New ticket</Link>}</div>
      <section className="panel overflow-hidden">
        <div className="toolbar"><input aria-label="Search tickets" placeholder="Search by ID, title, or category" value={search} onChange={(event) => setSearch(event.target.value)} /><select aria-label="Filter by status" value={status} onChange={(event) => setStatus(event.target.value)}><option value="ALL">All statuses</option><option value="OPEN">Open</option><option value="IN_PROGRESS">In progress</option><option value="RESOLVED">Resolved</option><option value="CLOSED">Closed</option></select></div>
        <div className="table-wrap"><table><thead><tr><th>ID</th><th>Title</th><th>Category</th><th>Priority</th><th>Status</th><th>Updated</th></tr></thead><tbody>{filtered.map((ticket) => <tr key={ticket.ticket_id}><td>#{ticket.ticket_id}</td><td><Link to={`/tickets/${ticket.ticket_id}`}>{ticket.title}</Link><small>{ticket.creator?.full_name ?? 'Unknown requester'}</small></td><td>{ticket.category}</td><td><span className={`priority priority-${ticket.priority.toLowerCase()}`}>{ticket.priority}</span></td><td><StatusBadge status={ticket.status} /></td><td>{new Date(ticket.updated_at).toLocaleDateString()}</td></tr>)}</tbody></table>{!filtered.length && <p className="empty-state">No matching tickets.</p>}</div>
      </section>
    </div>
  );
}

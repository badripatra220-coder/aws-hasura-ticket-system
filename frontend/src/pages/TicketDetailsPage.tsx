import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, useParams } from 'react-router-dom';
import { ErrorPanel } from '../components/ErrorPanel';
import { LoadingScreen } from '../components/LoadingScreen';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../context/auth-context';
import { useAddComment, useEngineers, useTicket, useUpdateTicket } from '../hooks/useTickets';
import { commentFormSchema, type CommentFormValues } from '../schemas/forms';
import type { TicketPriority, TicketStatus } from '../types/domain';

const statuses: TicketStatus[] = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];
const priorities: TicketPriority[] = ['Low', 'Medium', 'High', 'Critical'];

export function TicketDetailsPage() {
  const { ticketId = '' } = useParams();
  const numericTicketId = Number(ticketId);
  const { user } = useAuth();
  const ticket = useTicket(numericTicketId);
  const update = useUpdateTicket(numericTicketId);
  const comment = useAddComment(numericTicketId);
  const engineers = useEngineers(user?.role === 'administrator');
  const { register, handleSubmit, reset, formState: { errors } } = useForm<CommentFormValues>({ resolver: zodResolver(commentFormSchema) });

  if (!Number.isInteger(numericTicketId)) return <ErrorPanel error={new Error('Invalid ticket ID.')} />;
  if (ticket.isLoading) return <LoadingScreen label="Loading ticket…" />;
  if (ticket.isError) return <ErrorPanel error={ticket.error} onRetry={() => void ticket.refetch()} />;

  if (!ticket.data) return <ErrorPanel error={new Error('Ticket not found or access is not permitted.')} />;
  const item = ticket.data;
  const canManage = user?.role === 'support_engineer' || user?.role === 'administrator';
  const submitComment = handleSubmit(async ({ commentText }) => {
    await comment.mutateAsync(commentText);
    reset();
  });

  return (
    <div className="page-stack">
      <div><Link className="back-link" to="/tickets">← Back to tickets</Link></div>
      <div className="details-grid">
        <article className="panel ticket-main">
          <header className="ticket-header"><div><small>Ticket #{item.ticket_id}</small><h1>{item.title}</h1></div><StatusBadge status={item.status} /></header>
          <div className="ticket-meta"><span><small>Requester</small><strong>{item.creator?.full_name ?? 'Unknown'}</strong></span><span><small>Category</small><strong>{item.category}</strong></span><span><small>Priority</small><strong>{item.priority}</strong></span><span><small>Assigned to</small><strong>{item.assignee?.full_name ?? 'Unassigned'}</strong></span></div>
          <section className="ticket-section"><h2>Description</h2><p>{item.description}</p></section>
          <section className="ticket-section"><h2>Conversation</h2><div className="comments-list">{item.comments.map((entry) => <article className="comment" key={entry.comment_id}><div className="avatar small">{entry.commenter?.full_name.slice(0, 2).toUpperCase() ?? 'U'}</div><div><header><strong>{entry.commenter?.full_name ?? 'Unknown user'}</strong><small>{new Date(entry.created_at).toLocaleString()}</small></header><p>{entry.comment_text}</p></div></article>)}{!item.comments.length && <p className="muted">No comments yet.</p>}</div>
            <form className="comment-form" onSubmit={(event) => void submitComment(event)}><label>Add comment<textarea rows={3} {...register('commentText')} />{errors.commentText && <span>{errors.commentText.message}</span>}</label>{comment.isError && <div className="form-alert">{comment.error.message}</div>}<button className="primary-button" disabled={comment.isPending}>{comment.isPending ? 'Posting…' : 'Post comment'}</button></form>
          </section>
          <section className="ticket-section"><h2>Audit history</h2><div className="history-list">{item.history.map((entry) => <div key={entry.history_id}><strong>{entry.field_name.replace('_', ' ')}</strong><span>{entry.old_value ?? 'None'} → {entry.new_value ?? 'None'}</span><small>{entry.changed_by_user?.full_name ?? `User ${entry.changed_by}`} · {new Date(entry.changed_at).toLocaleString()}</small></div>)}{!item.history.length && <p className="muted">No tracked changes yet.</p>}</div></section>
        </article>

        <aside className="panel management-panel">
          <h2>Ticket controls</h2>
          {canManage ? <>
            <label>Status<select value={item.status} disabled={update.isPending} onChange={(event) => void update.mutateAsync({ status: event.target.value as TicketStatus })}>{statuses.map((value) => <option key={value} value={value}>{value.replace('_', ' ')}</option>)}</select></label>
            <label>Priority<select value={item.priority} disabled={update.isPending} onChange={(event) => void update.mutateAsync({ priority: event.target.value as TicketPriority })}>{priorities.map((value) => <option key={value}>{value}</option>)}</select></label>
            {user?.role === 'support_engineer' && <div className="assignment-buttons">{item.assigned_to === user.userId ? <button className="secondary-button" onClick={() => void update.mutateAsync({ assigned_to: null })}>Return to queue</button> : <button className="primary-button" onClick={() => void update.mutateAsync({ assigned_to: user.userId })}>Assign to me</button>}</div>}
            {user?.role === 'administrator' && <label>Assigned engineer<select value={item.assigned_to ?? ''} disabled={update.isPending || engineers.isLoading} onChange={(event) => void update.mutateAsync({ assigned_to: event.target.value ? Number(event.target.value) : null })}><option value="">Unassigned</option>{engineers.data?.map((engineer) => <option key={engineer.user_id} value={engineer.user_id}>{engineer.full_name}</option>)}</select></label>}
            {update.isError && <div className="form-alert">{update.error.message}</div>}
          </> : <p className="muted">Employees can add comments and monitor progress. Operational fields are protected by Hasura permissions.</p>}
          <dl className="side-details"><div><dt>Created</dt><dd>{new Date(item.created_at).toLocaleString()}</dd></div><div><dt>Updated</dt><dd>{new Date(item.updated_at).toLocaleString()}</dd></div><div><dt>Resolved</dt><dd>{item.resolved_at ? new Date(item.resolved_at).toLocaleString() : '—'}</dd></div></dl>
        </aside>
      </div>
    </div>
  );
}

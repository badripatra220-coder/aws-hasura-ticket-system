import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/auth-context';
import { useCreateTicket } from '../hooks/useTickets';
import { ticketFormSchema, type TicketFormValues } from '../schemas/forms';

export function NewTicketPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const mutation = useCreateTicket(user?.userId ?? 0, user?.role ?? 'employee');
  const { register, handleSubmit, formState: { errors } } = useForm<TicketFormValues>({ resolver: zodResolver(ticketFormSchema), defaultValues: { category: 'Other', priority: 'Medium' } });

  if (!user || (user.role !== 'employee' && user.role !== 'administrator')) return <Navigate to="/tickets" replace />;
  const submit = handleSubmit(async (values) => {
    const created = await mutation.mutateAsync(values);
    navigate(`/tickets/${created.ticket_id}`);
  });

  return (
    <div className="page-stack narrow-page">
      <div className="page-heading"><div><small>New request</small><h1>Create a ticket</h1><p>Provide enough detail for support engineers to diagnose the issue.</p></div></div>
      <form className="panel form-panel" onSubmit={(event) => void submit(event)} noValidate>
        {mutation.isError && <div className="form-alert">{mutation.error.message}</div>}
        <label>Title<input {...register('title')} />{errors.title && <span>{errors.title.message}</span>}</label>
        <label>Description<textarea rows={7} {...register('description')} />{errors.description && <span>{errors.description.message}</span>}</label>
        <div className="form-grid"><label>Category<select {...register('category')}><option>Hardware</option><option>Software</option><option>Network</option><option>Email</option><option>Access</option><option>Other</option></select>{errors.category && <span>{errors.category.message}</span>}</label><label>Priority<select {...register('priority')}><option>Low</option><option>Medium</option><option>High</option><option>Critical</option></select>{errors.priority && <span>{errors.priority.message}</span>}</label></div>
        <div className="form-actions"><button type="button" className="secondary-button" onClick={() => navigate('/tickets')}>Cancel</button><button className="primary-button" disabled={mutation.isPending}>{mutation.isPending ? 'Creating…' : 'Create ticket'}</button></div>
      </form>
    </div>
  );
}

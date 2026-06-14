import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/auth-context';
import { loginFormSchema, type LoginFormValues } from '../schemas/forms';

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState('');
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { email: 'employee@demo.com', password: 'Employee#2026' },
  });

  if (user) return <Navigate to="/" replace />;

  const submit = handleSubmit(async (values) => {
    setServerError('');
    try {
      await login(values.email, values.password);
      const destination = (location.state as { from?: string } | null)?.from ?? '/';
      navigate(destination, { replace: true });
    } catch (error) {
      setServerError(error instanceof Error ? error.message : 'Login failed.');
    }
  });

  return (
    <div className="login-shell">
      <section className="login-hero">
        <div className="hero-mark">IT</div>
        <h1>IT Support Desk</h1>
        <p>Raise, assign, track, and resolve support incidents through a secured Hasura GraphQL API.</p>
      </section>
      <section className="login-card">
        <form onSubmit={(event) => void submit(event)} noValidate>
          <div><small>Secure access</small><h2>Welcome back</h2><p>Use your support-desk account.</p></div>
          {serverError && <div className="form-alert" role="alert">{serverError}</div>}
          <label>Email<input type="email" autoComplete="username" {...register('email')} />{errors.email && <span>{errors.email.message}</span>}</label>
          <label>Password<input type="password" autoComplete="current-password" {...register('password')} />{errors.password && <span>{errors.password.message}</span>}</label>
          <button className="primary-button" type="submit" disabled={isSubmitting}>{isSubmitting ? 'Signing in…' : 'Sign in'}</button>
          <details className="demo-accounts"><summary>Local demo accounts</summary><p>Employee: employee@demo.com / Employee#2026</p><p>Engineer: engineer@demo.com / Engineer#2026</p><p>Admin: admin@demo.com / Admin#2026Secure</p></details>
        </form>
      </section>
    </div>
  );
}

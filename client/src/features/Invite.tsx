// Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, CheckCircle2, LockKeyhole } from 'lucide-react';
import { api } from '@/app/api';
import { Button, Logo } from '@/components/ui/lekka';
import '@/styles/public.css';

type InviteDetails = { firmName: string; email: string; name: string; role: 'manager' | 'associate' };
type SessionResult = { user: { role: string } | null };

function getError(error: unknown) {
  return error instanceof Error && error.message ? error.message : 'We could not accept this invitation. Please try again.';
}

export function InvitePage() {
  const { token = '' } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const invite = useQuery({
    queryKey: ['invite', token],
    queryFn: () => api<InviteDetails>(`/invite/${encodeURIComponent(token)}`),
    enabled: Boolean(token),
    retry: false,
  });

  useEffect(() => {
    if (invite.data && !name) setName(invite.data.name);
  }, [invite.data, name]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await api(`/invite/${encodeURIComponent(token)}`, { name: name.trim(), password });
      await queryClient.invalidateQueries({ queryKey: ['session'] });
      const session = await api<SessionResult>('/auth/me');
      queryClient.setQueryData(['session'], session);
      navigate(session.user?.role === 'client' ? '/portal' : session.user?.role === 'admin' ? '/admin' : '/app', { replace: true });
    } catch (issue) {
      setError(getError(issue));
    } finally {
      setBusy(false);
    }
  }

  if (invite.isLoading) return <div className="public-root public-loading"><div className="skeleton-layout"><div className="skeleton title"/><div className="skeleton row"/><div className="skeleton row"/></div></div>;
  if (invite.isError || !invite.data) return <div className="public-root"><div className="public-message-card"><Logo/><h1>This invitation could not be opened</h1><p>The link may have expired or already been used. Ask your firm for a new invitation.</p><Link className="lc-button secondary" to="/login">Go to log in <ArrowRight size={16}/></Link></div></div>;

  return <div className="public-root auth-root auth-sign-up">
    <header className="auth-top"><Logo/><Link to="/">Back to home <ArrowRight size={15}/></Link></header>
    <main className="auth-layout">
      <section className="auth-main"><div className="auth-card">
        <div className="auth-heading"><span className="public-overline">Team invitation · {invite.data.role}</span><h1>Join {invite.data.firmName}</h1><p>Set up access for <strong>{invite.data.email}</strong>. Use your existing account password if this email is already registered.</p></div>
        <form className="auth-form" onSubmit={submit}>
          <div className="auth-field"><label htmlFor="invite-name">Your name</label><input id="invite-name" autoComplete="name" value={name} onChange={event => setName(event.target.value)} required maxLength={160}/></div>
          <div className="auth-field"><label htmlFor="invite-password">Password</label><input id="invite-password" type="password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} required minLength={8} maxLength={100} aria-describedby="invite-password-hint"/><small id="invite-password-hint">Use at least 8 characters, including a letter and a number. Existing members must enter their current password.</small></div>
          {error && <div className="auth-error" role="alert">{error}</div>}
          <Button variant="primary" type="submit" loading={busy}><LockKeyhole size={16}/> Accept invitation <ArrowRight size={16}/></Button>
          <p className="auth-legal-note"><CheckCircle2 size={14}/> Your access is limited to this firm workspace.</p>
        </form>
      </div></section>
      <aside className="auth-aside"><div className="auth-aside-copy"><span className="auth-aside-mark"><CheckCircle2 size={22}/></span><h2>One team, one close.</h2><p>Use your invitation to join the firm workspace. Your role determines which month-end actions are available.</p></div><p className="auth-aside-caption"><LockKeyhole size={15}/> Secure, firm-scoped access</p></aside>
    </main>
  </div>;
}

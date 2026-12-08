// Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus
import { useEffect, useRef, useState, type FormEvent, type ReactNode, type RefObject } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import Lenis from 'lenis';
import {
  ArrowDown, ArrowLeft, ArrowRight, BookOpenCheck, BriefcaseBusiness, Check, CheckCircle2,
  ChevronDown, CircleHelp, ClipboardCheck, FileCheck2, FileSpreadsheet, FileText, Eye, EyeOff,
  Landmark, LockKeyhole, LogOut, Menu, MessageCircle, ShieldCheck, UploadCloud,
  X, Zap,
} from 'lucide-react';
import { APP_NAME, type Client, type ClientQuery, type Document, type Firm, type User, type WorkspaceData } from '@shared/lekka';
import { api, lastMonth, monthLabel, useSession, useWorkspace } from '@/app/api';
import { Button, Field, Logo, Money, Skeleton, StatusPill } from '@/components/ui/lekka';
import { distance, dur, ease, stagger } from '@/motion/tokens';
import { ProductWalkthrough } from './ProductWalkthrough';
import '@/styles/public.css';

export { InvitePage } from './Invite';

gsap.registerPlugin(useGSAP);
const posterUrl = '/ledger-poster.webp';

type SessionResult = { user: User | null; firm: Firm | null };

function messageOf(error: unknown, fallback = 'We could not complete that request. Please try again.') {
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

const GSTIN_DIGITS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
function isValidGstin(value: string) {
  const gstin = value.trim().toUpperCase();
  if (!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z]$/.test(gstin)) return false;
  let sum = 0;
  let factor = 1;
  for (let index = 13; index >= 0; index--) {
    const product = GSTIN_DIGITS.indexOf(gstin[index]!) * factor;
    sum += Math.floor(product / 36) + product % 36;
    factor = factor === 1 ? 2 : 1;
  }
  return gstin[14] === GSTIN_DIGITS[(36 - sum % 36) % 36];
}

async function enterDemo(queryClient: ReturnType<typeof useQueryClient>, navigate: ReturnType<typeof useNavigate>) {
  await api('/auth/login', { email: 'partner@sahyadri.demo', password: 'Demo@12345' });
  await queryClient.invalidateQueries({ queryKey: ['session'] });
  const session = await api<SessionResult>('/auth/me');
  queryClient.setQueryData(['session'], session);
  navigate(session.user?.role === 'client' ? '/portal' : session.user?.role === 'admin' ? '/admin' : '/app', { replace: true });
}

function useLandingMotion(scope: RefObject<HTMLElement | null>) {
  useGSAP(() => {
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from('.public-hero-copy > *, .public-hero-actions, .public-hero-note', {
        y: distance.sm, autoAlpha: 0, duration: dur.lg, stagger, ease: ease.enter, clearProps: 'all',
      });
      gsap.from('.public-hero-art', { y: distance.sm, autoAlpha: 0, duration: dur.lg, ease: ease.enter, delay: dur.xs, clearProps: 'all' });
    });
    return () => media.revert();
  }, { scope });
}

function PublicNav() {
  const [menuOpen, setMenuOpen] = useState(false);
  return <header className="public-nav-wrap">
    <nav className="public-nav" aria-label="Main navigation">
      <Logo />
      <button className="public-menu-toggle" aria-label={menuOpen ? 'Close navigation' : 'Open navigation'} aria-expanded={menuOpen} onClick={() => setMenuOpen(v => !v)}>{menuOpen ? <X size={20}/> : <Menu size={20}/>}</button>
      <div className={`public-nav-links ${menuOpen ? 'is-open' : ''}`}>
        <a href="#workflow" onClick={() => setMenuOpen(false)}>How it works</a>
        <a href="#proof" onClick={() => setMenuOpen(false)}>Reconciliation</a>
        <a href="#plans" onClick={() => setMenuOpen(false)}>Plans</a>
        <Link to="/login" onClick={() => setMenuOpen(false)}>Log in</Link>
        <Link className="public-button primary" to="/signup" onClick={() => setMenuOpen(false)}>Start free <ArrowRight size={16}/></Link>
      </div>
    </nav>
  </header>;
}

function LandingLedger() {
  return <div className="public-hero-art" aria-label="A closed ledger and the invoices ready for review">
    <img className="public-ledger-poster" src={posterUrl} alt="A deep red closed ledger with brass clasp and ivory invoice sheets" fetchPriority="high" />
    <div className="public-art-caption"><span className="public-ledger-dot"/> One clear month-end workspace</div>
  </div>;
}

function SampleRecon() {
  const [filter, setFilter] = useState<'all' | 'review' | 'matched'>('all');
  const rows = [
    { vendor: 'Malnad Packaging', invoice: 'INV/24-25/0042', book: 1888000, twoB: 1888000, status: 'exact', label: 'Exact match' },
    { vendor: 'Hoysala Paper Mart', invoice: 'HP-1189', book: 642500, twoB: 638900, status: 'with_differences', label: 'Review difference' },
    { vendor: 'Nandi Foods & Co.', invoice: 'NF-0084', book: 275000, twoB: null, status: 'books_only', label: 'Not in 2B' },
    { vendor: 'Vijaya Cartons', invoice: 'VC-2025-031', book: 904000, twoB: 904000, status: 'exact', label: 'Exact match' },
  ];
  const visible = rows.filter(row => filter === 'all' || (filter === 'review' ? row.status !== 'exact' : row.status === 'exact'));
  return <div className="public-recon-card">
    <div className="public-recon-head"><div><span className="public-overline">Sample workflow</span><h3>Purchases matched to GSTR-2B</h3></div><span className="public-period-tag">November 2025</span></div>
    <p className="public-sample-label"><FileSpreadsheet size={14}/> Clearly labelled sample entries · no live firm data</p>
    <div className="public-filter-row" role="group" aria-label="Filter sample matches">
      <button className={filter === 'all' ? 'selected' : ''} onClick={() => setFilter('all')}>All <span>4</span></button>
      <button className={filter === 'review' ? 'selected' : ''} onClick={() => setFilter('review')}>Needs review <span>2</span></button>
      <button className={filter === 'matched' ? 'selected' : ''} onClick={() => setFilter('matched')}>Matched <span>2</span></button>
    </div>
    <div className="public-recon-table-wrap"><table className="public-recon-table"><thead><tr><th>Supplier / invoice</th><th>Books</th><th>GSTR-2B</th><th>Result</th></tr></thead><tbody>{visible.map(row => <tr key={row.invoice}>
      <td><strong>{row.vendor}</strong><small>{row.invoice}</small></td>
      <td><Money paise={row.book} decimals/></td><td>{row.twoB === null ? <span className="public-muted">—</span> : <Money paise={row.twoB} decimals/>}</td>
      <td><span className={`public-state ${row.status}`}><span aria-hidden="true">{row.status === 'exact' ? '✓' : row.status === 'books_only' ? '!' : '↔'}</span>{row.label}</span></td>
    </tr>)}</tbody></table></div>
    <div className="public-recon-foot"><ShieldCheck size={16}/><span>Numbers are examples. A professional reviews each difference before any next step.</span></div>
  </div>;
}

export function LandingPage() {
  const root = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [demoBusy, setDemoBusy] = useState(false);
  const [demoError, setDemoError] = useState('');
  useLandingMotion(root);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData)) return;
    const lenis = new Lenis({ autoRaf: true, smoothWheel: true });
    return () => lenis.destroy();
  }, []);
  async function tryDemo() {
    setDemoBusy(true); setDemoError('');
    try { await enterDemo(queryClient, navigate); }
    catch (error) { setDemoError(messageOf(error, 'The live demo could not be opened. Please try again.')); }
    finally { setDemoBusy(false); }
  }
  return <div className="public-root" ref={root}>
    <PublicNav/>
    <main>
      <section className="public-hero public-container">
        <div className="public-hero-copy">
          <span className="public-eyebrow"><span/> Month-end close for CA practices</span>
          <h1>Close every client’s month <em>before the 11th.</em></h1>
          <p>Bring bank statements, purchase registers and GSTR-2B together. Lekka Close surfaces the exceptions, helps your team ask for what’s missing, and prepares a draft for partner review.</p>
          <div className="public-hero-actions">
            <Link className="lc-button primary" to="/signup">Start free <ArrowRight size={17}/></Link>
            <Button variant="secondary" onClick={tryDemo} loading={demoBusy}><BookOpenCheck size={16}/> Try the live demo</Button>
          </div>
          {demoError && <p className="public-inline-error" role="alert">{demoError}</p>}
          <div className="public-hero-note"><LockKeyhole size={15}/><span>Sample data only. Drafts stay drafts. Nothing is filed.</span></div>
        </div>
        <LandingLedger/>
      </section>
      <ProductWalkthrough/>
      <a className="public-scroll-cue" href="#workflow">See how the close works <ArrowDown size={14}/></a>

      <section className="public-section public-workflow" id="workflow">
        <div className="public-container">
          <div className="public-section-heading"><span className="public-overline">A controlled close, not a black box</span><h2>From source documents to a reviewable draft.</h2><p>Every step stays visible. Your team decides what to resolve, what to accept, and when a return is ready for work outside Lekka.</p></div>
          <div className="public-steps">
            <article><span className="public-step-icon"><UploadCloud size={19}/></span><h3>Bring the month in</h3><p>Import bank statements, purchase registers and GSTR-2B exports for each client and period.</p><span className="public-step-foot">Input · documents</span></article>
            <article><span className="public-step-icon"><Zap size={19}/></span><h3>Find the exceptions</h3><p>Bring source entries together and keep differences or missing lines visible for a professional review.</p><span className="public-step-foot">Processing · rules</span></article>
            <article><span className="public-step-icon"><MessageCircle size={19}/></span><h3>Ask for what’s missing</h3><p>Prepare a client query with the supporting detail. The team controls what is sent.</p><span className="public-step-foot">Draft · human-controlled</span></article>
            <article><span className="public-step-icon brass"><ClipboardCheck size={19}/></span><h3>Review, then prepare</h3><p>Build a draft worksheet with an audit trail and maker-checker review before any filing happens elsewhere.</p><span className="public-step-foot">Approve · outside Lekka</span></article>
          </div>
        </div>
      </section>

      <section className="public-section public-proof" id="proof">
        <div className="public-container public-proof-layout">
          <div className="public-section-heading public-proof-copy"><span className="public-overline">See the mechanism</span><h2>Most lines match. Your attention belongs on the few that don’t.</h2><p>Use the illustrative sample table to see the kinds of differences and missing entries that need a person to decide.</p><ul className="public-proof-list"><li><CheckCircle2 size={17}/> Source documents stay visible in the period workspace</li><li><CheckCircle2 size={17}/> Exceptions are shown without hiding the matched work</li><li><CheckCircle2 size={17}/> Draft output is labelled for professional review</li></ul></div>
          <SampleRecon/>
        </div>
      </section>

      <section className="public-section public-roles">
        <div className="public-container"><div className="public-section-heading centered"><span className="public-overline">Designed for the practice team</span><h2>One close. Clear responsibility.</h2><p>Roles shape review and sign-off. The server controls access to firm and client data.</p></div>
          <div className="public-role-grid">
            <article><BriefcaseBusiness size={20}/><h3>Partners</h3><p>See progress across the practice, review draft positions and retain final approval responsibility.</p></article>
            <article><FileCheck2 size={20}/><h3>Managers</h3><p>Keep client work moving, review exceptions and coordinate what the team needs next.</p></article>
            <article><FileText size={20}/><h3>Associates</h3><p>Import source files, work through matches and raise precise client questions for assigned clients.</p></article>
          </div>
          <div className="public-trust-strip"><span><ShieldCheck size={18}/> Draft-only workflow</span><span><LockKeyhole size={18}/> Role-scoped access</span><span><ClipboardCheck size={18}/> Review trail</span><span><Landmark size={18}/> No filing or bank connection</span></div>
        </div>
      </section>

      <section className="public-section public-plans" id="plans">
        <div className="public-container"><div className="public-section-heading centered"><span className="public-overline">Early access</span><h2>Start with the shape of your practice.</h2><p>Access is free during early access. No payment details are requested here.</p></div>
          <div className="public-plan-grid">
            {[{name:'Solo', fit:'For an independent practitioner', points:['A focused monthly close view','Client and period workspaces','Draft reconciliation and review']},{name:'Practice', fit:'For a growing team', points:['Partner, manager and associate roles','Team-visible exceptions and queries','Maker-checker review flow']},{name:'Firm', fit:'For a multi-team practice', points:['Organised client portfolio','Role-scoped client access','Practice-wide month-end visibility']}].map((plan, index) => <article className={`public-plan ${index === 1 ? 'featured' : ''}`} key={plan.name}>
              {index === 1 && <span className="public-plan-ribbon">For a team</span>}<h3>{plan.name}</h3><p>{plan.fit}</p><ul>{plan.points.map(point => <li key={point}><Check size={15}/>{point}</li>)}</ul><Link className={index === 1 ? 'lc-button primary' : 'lc-button secondary'} to="/signup">Choose {plan.name} <ArrowRight size={16}/></Link>
            </article>)}
          </div>
          <p className="public-plan-note">Plan names describe intended practice size only; there are no paid tiers or billing in this early-access demo.</p>
        </div>
      </section>

      <section className="public-section public-faq">
        <div className="public-container public-faq-layout"><div className="public-section-heading"><span className="public-overline">Good to know</span><h2>Questions, answered plainly.</h2></div><div className="public-faq-list">
          <details><summary>Does Lekka Close file GST returns? <ChevronDown size={17}/></summary><p>No. It prepares a draft worksheet for professional review. A return is never submitted or filed from Lekka Close.</p></details>
          <details><summary>Are the examples real client records? <ChevronDown size={17}/></summary><p>No. The public sample reconciliation is illustrative. Demo workspaces use sample data and should not be treated as live client records.</p></details>
          <details><summary>Does Lekka send messages to clients? <ChevronDown size={17}/></summary><p>No real messages are sent in demo mode. Query drafts and their delivery state are simulated by the application.</p></details>
          <details><summary>Can I start without inviting a team? <ChevronDown size={17}/></summary><p>Yes. Start with a firm workspace, then add people when you are ready.</p></details>
        </div></div>
      </section>
      <section className="public-final-cta"><div className="public-container public-final-inner"><div><span className="public-overline">A clearer month-end starts here</span><h2>Bring the exceptions into view.</h2><p>Set up a workspace and try the close with sample records.</p></div><Link className="lc-button primary" to="/signup">Start free <ArrowRight size={17}/></Link></div></section>
    </main>
    <footer className="public-footer"><div className="public-container public-footer-inner"><Logo/><p>Built for careful month-end work. Drafts are not filings.</p><div><Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link><Link to="/login">Log in</Link></div><small>© {new Date().getFullYear()} {APP_NAME}</small></div></footer>
  </div>;
}

function PasswordInput({ id, value, onChange, required = true, hint }: { id: string; value: string; onChange: (value: string) => void; required?: boolean; hint?: string }) {
  const [visible, setVisible] = useState(false);
  return <div className="auth-field"><label htmlFor={id}>Password</label><div className="auth-password-wrap"><input id={id} name="password" type={visible ? 'text' : 'password'} autoComplete="current-password" value={value} onChange={event => onChange(event.target.value)} minLength={8} required={required} aria-describedby={hint ? `${id}-hint` : undefined}/><button type="button" aria-label={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible(v => !v)}>{visible ? <EyeOff size={16}/> : <Eye size={16}/>}</button></div>{hint && <small id={`${id}-hint`}>{hint}</small>}</div>;
}

function AuthFrame({ children, heading, subheading, altText, altLink, mode = 'sign-in' }: { children: ReactNode; heading: string; subheading: string; altText: string; altLink: ReactNode; mode?: 'sign-in' | 'sign-up' | 'reset' }) {
  const frame = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => gsap.from('.auth-card > *, .auth-aside-copy > *', { y: distance.sm, autoAlpha: 0, stagger, duration: dur.md, ease: ease.enter, clearProps: 'all' }));
    return () => mm.revert();
  }, { scope: frame });
  return <div className={`public-root auth-root auth-${mode}`} ref={frame}>
    <header className="auth-top"><Logo/><Link to="/">Back to home <ArrowLeft size={15}/></Link></header>
    <main className="auth-layout">
      <section className="auth-main"><div className="auth-card"><div className="auth-heading"><span className="public-overline">{mode === 'sign-up' ? 'Create your firm workspace' : mode === 'reset' ? 'Account recovery' : 'Secure sign-in'}</span><h1>{heading}</h1><p>{subheading}</p><div className="auth-switch">{altText} {altLink}</div></div>{children}</div></section>
      <aside className="auth-aside"><div className="auth-aside-copy"><span className="auth-aside-mark"><BookOpenCheck size={22}/></span><h2>Keep the close in view.</h2><p>Bring the month together, review the exceptions, and leave every filing decision with a professional.</p></div><div className="auth-aside-art"><img src={posterUrl} alt="Closed red ledger with a brass clasp"/></div><p className="auth-aside-caption"><ShieldCheck size={15}/> Draft-only by design</p></aside>
    </main>
  </div>;
}

const demos = [
  { label: 'Partner', email: 'partner@sahyadri.demo' },
  { label: 'Manager', email: 'manager@sahyadri.demo' },
  { label: 'Associate', email: 'associate@sahyadri.demo' },
  { label: 'Second firm', email: 'partner@kaveriledger.demo' },
  { label: 'Client', email: 'owner@annapoorna.demo' },
  { label: 'Admin', email: 'admin@lekka.demo' },
];

export function LoginPage() {
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const queryClient = useQueryClient(); const navigate = useNavigate();
  async function submit(event: FormEvent) {
    event.preventDefault(); setError(''); setBusy(true);
    try { await api('/auth/login', { email: email.trim().toLowerCase(), password }); await queryClient.invalidateQueries({ queryKey: ['session'] }); const session = await api<SessionResult>('/auth/me'); queryClient.setQueryData(['session'], session); navigate(session.user?.role === 'client' ? '/portal' : session.user?.role === 'admin' ? '/admin' : '/app', { replace: true }); }
    catch (issue) { setError(messageOf(issue, 'Invalid email or password. Check your details and try again.')); }
    finally { setBusy(false); }
  }
  return <AuthFrame heading="Log in to Lekka Close" subheading="Use your firm account to continue to the month-end workspace." altText="New to Lekka Close?" altLink={<Link to="/signup">Create a workspace</Link>}>
    <form className="auth-form" onSubmit={submit}>
      <Field label="Work email"><input type="email" autoComplete="username" inputMode="email" value={email} onChange={e => setEmail(e.target.value)} required/></Field>
      <PasswordInput id="login-password" value={password} onChange={setPassword}/>
      <div className="auth-forgot"><Link to="/forgot-password">Forgot your password?</Link></div>
      {error && <div className="auth-error" role="alert">{error}</div>}
      <Button variant="primary" type="submit" loading={busy}>Log in <ArrowRight size={16}/></Button>
    </form>
    <section className="demo-box" aria-label="Demo accounts"><div className="demo-box-head"><strong>Try a demo account</strong><span>Sample data · password shared</span></div><div className="demo-chips">{demos.map(demo => <button type="button" key={demo.email} onClick={() => { setEmail(demo.email); setPassword('Demo@12345'); setError(''); }}>{demo.label}</button>)}</div><p>Password for each demo: <code>Demo@12345</code></p></section>
  </AuthFrame>;
}

export function SignupPage() {
  const [firmName, setFirmName] = useState(''); const [name, setName] = useState(''); const [email, setEmail] = useState(''); const [city, setCity] = useState(''); const [password, setPassword] = useState(''); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const queryClient = useQueryClient(); const navigate = useNavigate();
  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError('');
    try { await api('/auth/signup', { firmName: firmName.trim(), name: name.trim(), email: email.trim().toLowerCase(), password, city: city.trim() }); await queryClient.invalidateQueries({ queryKey: ['session'] }); navigate('/app/onboarding', { replace: true }); }
    catch (issue) { setError(messageOf(issue)); }
    finally { setBusy(false); }
  }
  return <AuthFrame mode="sign-up" heading="Set up your practice" subheading="A few details create your firm workspace. Add clients and invite colleagues later." altText="Already have an account?" altLink={<Link to="/login">Log in</Link>}>
    <form className="auth-form" onSubmit={submit}>
      <Field label="Firm name"><input autoComplete="organization" value={firmName} onChange={e => setFirmName(e.target.value)} required/></Field>
      <Field label="Your name"><input autoComplete="name" value={name} onChange={e => setName(e.target.value)} required/></Field>
      <Field label="Work email"><input type="email" autoComplete="email" inputMode="email" value={email} onChange={e => setEmail(e.target.value)} required/></Field>
      <Field label="City"><input autoComplete="address-level2" value={city} onChange={e => setCity(e.target.value)} required/></Field>
      <PasswordInput id="signup-password" value={password} onChange={setPassword} hint="Use at least 8 characters, with a letter and a number."/>
      {error && <div className="auth-error" role="alert">{error}</div>}
      <Button variant="primary" type="submit" loading={busy}>Create workspace <ArrowRight size={16}/></Button>
      <p className="auth-legal-note">By creating a workspace, you agree to our <Link to="/terms">Terms</Link> and have read our <Link to="/privacy">Privacy notice</Link>.</p>
    </form>
  </AuthFrame>;
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState(''); const [busy, setBusy] = useState(false); const [notice, setNotice] = useState(''); const [resetUrl, setResetUrl] = useState(''); const [error, setError] = useState('');
  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(''); setNotice(''); setResetUrl('');
    try { const result = await api<{ message?: string; resetUrl?: string; resetLink?: string }>('/auth/forgot-password', { email: email.trim().toLowerCase() }); setNotice(result.message ?? 'If the address belongs to an account, recovery instructions are ready.'); setResetUrl(result.resetUrl ?? result.resetLink ?? ''); }
    catch (issue) { setError(messageOf(issue)); }
    finally { setBusy(false); }
  }
  const resetPath = resetUrl ? (() => { try { const parsed = new URL(resetUrl, window.location.origin); return `${parsed.pathname}${parsed.search}`; } catch { return resetUrl; } })() : '';
  return <AuthFrame mode="reset" heading="Reset your password" subheading="Enter the email used for your firm account. We’ll show the next step when available." altText="Remembered it?" altLink={<Link to="/login">Back to log in</Link>}>
    <form className="auth-form" onSubmit={submit}><Field label="Work email"><input type="email" autoComplete="email" inputMode="email" value={email} onChange={e => setEmail(e.target.value)} required/></Field>
      {error && <div className="auth-error" role="alert">{error}</div>}
      {notice && <div className="auth-success" role="status"><CheckCircle2 size={17}/><div><strong>Request received</strong><span>{notice}</span></div></div>}
      {resetPath && <div className="demo-reset-link"><strong>Demo mode: this link would be emailed.</strong><Link to={resetPath}>Continue to password reset <ArrowRight size={15}/></Link></div>}
      <Button variant="primary" type="submit" loading={busy}>Send reset instructions <ArrowRight size={16}/></Button>
    </form>
  </AuthFrame>;
}

export function ResetPasswordPage() {
  const { token = '' } = useParams<{ token: string }>(); const [password, setPassword] = useState(''); const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [done, setDone] = useState(false);
  async function submit(event: FormEvent) { event.preventDefault(); setBusy(true); setError(''); try { await api('/auth/reset-password', { token, password }); setDone(true); } catch (issue) { setError(messageOf(issue)); } finally { setBusy(false); } }
  return <AuthFrame mode="reset" heading={done ? 'Password updated' : 'Choose a new password'} subheading={done ? 'Your password has been changed. You can now log in.' : 'Choose a strong password for your account.'} altText={done ? 'Ready?' : 'Need a new reset link?'} altLink={<Link to={done ? '/login' : '/forgot-password'}>{done ? 'Log in' : 'Request another'}</Link>}>
    {!done && <form className="auth-form" onSubmit={submit}><PasswordInput id="reset-password" value={password} onChange={setPassword} hint="At least 8 characters, with a letter and a number."/><div className="auth-password-check"><span className={password.length >= 8 ? 'pass' : ''}><Check size={13}/> 8 or more characters</span><span className={/[A-Za-z]/.test(password) && /\d/.test(password) ? 'pass' : ''}><Check size={13}/> A letter and a number</span></div>{error && <div className="auth-error" role="alert">{error}</div>}<Button variant="primary" type="submit" loading={busy}>Save new password <ArrowRight size={16}/></Button></form>}
    {done && <Link className="lc-button primary" to="/login">Continue to log in <ArrowRight size={16}/></Link>}
  </AuthFrame>;
}

function PublicLoading() { return <div className="public-root public-loading"><Skeleton rows={3}/></div>; }

export function QueryPage() {
  const { token = '' } = useParams<{ token: string }>(); const queryClient = useQueryClient(); const [answer, setAnswer] = useState(''); const [sent, setSent] = useState(false); const [error, setError] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const query = useQuery({ queryKey: ['public-query', token], queryFn: () => api<{ query: ClientQuery; firmName: string }>(`/q/${encodeURIComponent(token)}`), retry: false, enabled: !!token });
  async function submit(event: FormEvent) {
    event.preventDefault(); setError('');
    if (file && file.size > 20 * 1024 * 1024) { setError('This file is over 20 MB. Please choose a smaller file.'); return; }
    setBusy(true);
    try {
      if (file) {
        const payload = new FormData();
        payload.append('file', file);
        if (answer.trim()) payload.append('answer', answer.trim());
        await api(`/q/${encodeURIComponent(token)}/upload`, payload);
      } else await api(`/q/${encodeURIComponent(token)}`, { answer: answer.trim() });
      setSent(true);
      await queryClient.invalidateQueries({ queryKey: ['public-query', token] });
    } catch (issue) { setError(messageOf(issue)); }
    finally { setBusy(false); }
  }
  if (query.isLoading) return <PublicLoading/>;
  if (query.isError || !query.data) return <div className="public-root"><div className="public-message-card"><Logo/><h1>This request could not be opened</h1><p>The link may have expired or already been closed. Contact your accounting team for a fresh link.</p></div></div>;
  const item = query.data.query;
  return <div className="public-root client-public-root"><header className="client-public-header"><Logo compact/><span>{query.data.firmName}</span></header><main className="client-public-card"><span className="public-overline">A request from your accounting team</span><h1>{item.subject}</h1><p className="client-query-context">For {item.clientName}</p><div className="client-query-body">{item.body}</div><div className="client-query-meta"><span>Sent via {item.channel === 'whatsapp' ? 'WhatsApp (simulated)' : 'email (simulated)'}</span><span>{item.sentAt ? new Date(item.sentAt).toLocaleDateString('en-IN') : ''}</span></div>
    {sent || item.status === 'answered' ? <div className="client-query-success" role="status"><CheckCircle2 size={21}/><div><strong>Reply received</strong><p>Thank you. Your accounting team can now review your response{file ? ' and attachment' : ''}.</p></div></div> : <form className="client-answer-form" onSubmit={submit}><label htmlFor="query-answer">Your reply</label><textarea id="query-answer" rows={5} value={answer} onChange={e => setAnswer(e.target.value)} placeholder="Write your response here" required={!file} maxLength={5000} disabled={busy}/><label className="portal-file-target"><input type="file" accept=".pdf,.jpg,.jpeg,.png,.xlsx,.csv" onChange={event => {setFile(event.target.files?.[0] ?? null);setError('');}} disabled={busy}/><UploadCloud size={23}/><strong>{file ? file.name : 'Attach a supporting document'}</strong><span>PDF, JPG, PNG, XLSX or CSV · up to 20 MB</span></label><p>Your reply and attachment are shared only with the accounting team responsible for this request.</p>{error && <div className="auth-error" role="alert">{error}</div>}<Button variant="primary" type="submit" loading={busy} disabled={!answer.trim()&&!file}>Send reply <ArrowRight size={16}/></Button></form>}
    <p className="client-public-foot">This page shows only the request linked to this secure URL. It does not file or submit returns.</p></main></div>;
}

function PortalNav({ active, onLogout, loading }: { active: 'home' | 'queries' | 'documents'; onLogout: () => void; loading: boolean }) {
  return <header className="portal-nav"><Logo compact/><nav aria-label="Client portal"><Link className={active === 'home' ? 'active' : ''} to="/portal">Overview</Link><Link className={active === 'queries' ? 'active' : ''} to="/portal/queries">Requests</Link><Link className={active === 'documents' ? 'active' : ''} to="/portal/documents">Documents</Link></nav><Button variant="ghost" onClick={onLogout} loading={loading}><LogOut size={16}/> Log out</Button></header>;
}

export function PortalPage() {
  const session = useSession(); const workspace = useWorkspace(); const location = useLocation(); const navigate = useNavigate(); const queryClient = useQueryClient();
  const [logoutBusy, setLogoutBusy] = useState(false); const [uploadBusy, setUploadBusy] = useState(false); const [uploadMessage, setUploadMessage] = useState(''); const [uploadError, setUploadError] = useState(''); const [file, setFile] = useState<File | null>(null); const [kind, setKind] = useState('purchases');
  const user = session.data?.user; const isClient = user?.role === 'client';
  const active = location.pathname.endsWith('/queries') ? 'queries' : location.pathname.endsWith('/documents') ? 'documents' : 'home';
  async function logout() { setLogoutBusy(true); try { await api('/auth/logout'); } catch { /* Clear local session even if the network request fails. */ } finally { await queryClient.invalidateQueries({ queryKey: ['session'] }); setLogoutBusy(false); navigate('/login', { replace: true }); } }
  async function upload(event: FormEvent) {
    event.preventDefault(); if (!file || !user) return; setUploadBusy(true); setUploadMessage(''); setUploadError('');
    try { if (!user.clientId) throw new Error('Your client account is not linked to a business. Contact your accounting team.'); const body = new FormData(); body.append('file', file); body.append('clientId', user.clientId); body.append('kind', kind); body.append('period', workspace.data?.period ?? lastMonth()); await api('/imports', body); setUploadMessage('Your file was received for processing.'); setFile(null); await queryClient.invalidateQueries({ queryKey: ['workspace'] }); }
    catch (issue) { setUploadError(messageOf(issue)); }
    finally { setUploadBusy(false); }
  }
  if (session.isLoading || (session.data?.user && workspace.isLoading)) return <PublicLoading/>;
  if (session.isError || !user) return <Navigate to="/login" replace/>;
  if (!isClient) return <Navigate to="/app" replace/>;
  if (workspace.isError || !workspace.data) return <div className="public-root"><div className="public-message-card"><Logo compact/><h1>Portal details are unavailable</h1><p>We couldn’t load your business workspace. Please try again in a moment.</p><Button onClick={() => void workspace.refetch()}>Try again</Button></div></div>;
  const data: WorkspaceData = workspace.data;
  const portalQueries = data.queries.filter(item => item.clientId === user.clientId);
  const portalDocuments: Document[] = data.documents.filter(item => item.clientId === user.clientId);
  const portalClient: Client | undefined = data.clients.find(client => client.id === user.clientId) ?? data.clients[0];
  return <div className="public-root portal-root"><PortalNav active={active} onLogout={logout} loading={logoutBusy}/><main className="portal-main"><div className="portal-welcome"><div><span className="public-overline">Client portal</span><h1>{portalClient?.name ?? data.firm.name}</h1><p>Month-end documents and requests from your accounting team.</p></div><span className="portal-period-label">{monthLabel(data.period)}</span></div>
    <nav className="portal-tabs" aria-label="Portal sections"><Link className={active === 'home' ? 'active' : ''} to="/portal">Overview</Link><Link className={active === 'queries' ? 'active' : ''} to="/portal/queries">Requests <span>{portalQueries.filter(item => item.status !== 'answered' && item.status !== 'closed').length}</span></Link><Link className={active === 'documents' ? 'active' : ''} to="/portal/documents">Documents</Link></nav>
    {active === 'home' && <section className="portal-panel"><div className="portal-panel-head"><div><h2>Your month at a glance</h2><p>Only information connected to your business is shown here.</p></div><span className="portal-quiet-pill"><ShieldCheck size={15}/> Private to your account</span></div><div className="portal-overview-grid"><Link to="/portal/queries"><MessageCircle size={20}/><strong>{portalQueries.filter(item => item.status !== 'answered' && item.status !== 'closed').length}</strong><span>Open requests</span><ArrowRight size={16}/></Link><Link to="/portal/documents"><FileText size={20}/><strong>{portalDocuments.length}</strong><span>Documents shared</span><ArrowRight size={16}/></Link></div><h3>Latest requests</h3><QueryList queries={portalQueries.slice(0, 4)}/></section>}
    {active === 'queries' && <section className="portal-panel"><div className="portal-panel-head"><div><h2>Requests from your accounting team</h2><p>Open a request to respond. Closed and answered requests stay available for reference.</p></div></div><QueryList queries={portalQueries}/></section>}
    {active === 'documents' && <section className="portal-panel"><div className="portal-panel-head"><div><h2>Share a document</h2><p>Upload a file for your accounting team. Accepted formats are CSV, Excel, JSON and text PDF.</p></div></div><form className="portal-upload" onSubmit={upload}><label className="portal-file-target"><input type="file" accept=".csv,.xlsx,.json,.pdf" onChange={event => setFile(event.target.files?.[0] ?? null)}/><UploadCloud size={23}/><strong>{file ? file.name : 'Choose a file to upload'}</strong><span>{file ? `${Math.ceil(file.size / 1024)} KB` : 'CSV, Excel, JSON or text PDF'}</span></label><label className="portal-select-label">Document type<select value={kind} onChange={event => setKind(event.target.value)}><option value="bank">Bank statement</option><option value="purchases">Purchase register</option><option value="sales">Sales register</option><option value="gstr2b">GSTR-2B</option></select></label>{uploadError && <div className="auth-error" role="alert">{uploadError}</div>}{uploadMessage && <div className="auth-success" role="status"><CheckCircle2 size={16}/>{uploadMessage}</div>}<Button variant="primary" type="submit" loading={uploadBusy} disabled={!file}>Upload document <ArrowRight size={16}/></Button></form><h3>Previously shared</h3><DocumentList documents={portalDocuments}/></section>}
    <p className="portal-disclaimer">Lekka Close does not submit tax returns. Your accounting team reviews all information and any draft work.</p>
  </main></div>;
}

function QueryList({ queries }: { queries: ClientQuery[] }) {
  if (!queries.length) return <div className="portal-empty"><CircleHelp size={21}/><div><strong>No requests yet</strong><p>When your accounting team asks for information, it will appear here.</p></div></div>;
  return <div className="portal-list">{queries.map(item => <article className="portal-list-row" key={item.id}><div><strong>{item.subject}</strong><p>{item.sentAt ? new Date(item.sentAt).toLocaleDateString('en-IN') : 'Request'} · {item.channel === 'whatsapp' ? 'WhatsApp' : 'Email'}</p></div><StatusPill status={item.status}/>{item.token ? <Link className="lc-button secondary" to={`/q/${item.token}`}>{item.status === 'answered' ? 'View request' : 'Reply'} <ArrowRight size={15}/></Link> : <span className="portal-muted">Contact your accounting team</span>}</article>)}</div>;
}
function DocumentList({ documents }: { documents: Document[] }) {
  if (!documents.length) return <div className="portal-empty"><FileText size={21}/><div><strong>No documents listed</strong><p>Files you share with the team will appear here when available.</p></div></div>;
  return <div className="portal-list">{documents.map(item => <article className="portal-list-row" key={item.id}><div><strong>{item.filename}</strong><p>{item.kind.replaceAll('_', ' ')} · {new Date(item.createdAt).toLocaleDateString('en-IN')}</p></div><StatusPill status={item.status}/><a className="lc-button secondary" href={`/api/v1/documents/${item.id}/download`} target="_blank" rel="noopener noreferrer">Download</a></article>)}</div>;
}

export function LegalPage() {
  const location = useLocation(); const privacy = location.pathname === '/privacy';
  return <div className="public-root legal-root"><header className="public-nav-wrap"><nav className="public-nav"><Logo/><Link className="legal-back" to="/">Back to Lekka Close <ArrowLeft size={15}/></Link></nav></header><main className="legal-main"><span className="public-overline">{APP_NAME} · {privacy ? 'Privacy' : 'Terms'}</span><h1>{privacy ? 'Privacy notice' : 'Terms of use'}</h1><p className="legal-updated">For this demonstration environment</p>
    {privacy ? <><section><h2>What this demo contains</h2><p>This demonstration stores sample workspace data and account information needed to operate the product. Treat all demo records as illustrative, not as client books or tax advice.</p></section><section><h2>Messages and files</h2><p>Client messages and delivery statuses are simulated. No real WhatsApp, SMS or email is sent from the demo. Uploaded files may be stored and processed by the application to demonstrate import workflows; do not upload confidential or personal client records.</p></section><section><h2>Tax returns</h2><p>Lekka Close prepares draft work for professional review. It does not connect to the GST portal, submit returns or file anything on a user’s behalf.</p></section><section><h2>Access and isolation</h2><p>Access is role-based and workspace-scoped in the application. Demo accounts contain sample records and should not be used to store live financial data.</p></section><section><h2>Questions</h2><p>For help with a workspace, contact the team that provided access. This demonstration notice is informational and does not replace a final privacy policy for a production service.</p></section></> : <><section><h2>Use of the demonstration</h2><p>This environment is provided to explore sample workflows. Do not rely on demo data, calculations or sample drafts as professional, legal or tax advice.</p></section><section><h2>Drafts are not filings</h2><p>All worksheet content is a draft for professional review and must be verified against current GST notifications. Lekka Close does not submit returns or record a filing on your behalf.</p></section><section><h2>Sample data and simulated actions</h2><p>Some records and message delivery states are examples. No real client communication, banking connection or tax-portal transaction occurs through this demonstration.</p></section><section><h2>Responsible use</h2><p>Do not upload confidential client information or use the demonstration as the system of record for your practice.</p></section><section><h2>Availability</h2><p>This early-access demonstration is provided for evaluation. Features, sample data and availability may change as the product is developed.</p></section></>}
    <Link className="lc-button secondary" to="/">Return to home <ArrowRight size={16}/></Link></main><footer className="public-footer"><div className="public-container public-footer-inner"><Logo/><p>Drafts are not filings.</p><div><Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link></div></div></footer></div>;
}

export function OnboardingPage() {
  const session = useSession(); const queryClient = useQueryClient(); const navigate = useNavigate();
  const [step, setStep] = useState(0); const [name, setName] = useState(''); const [gstin, setGstin] = useState(''); const [email, setEmail] = useState(''); const [industry, setIndustry] = useState('FMCG wholesale'); const [frequency, setFrequency] = useState<'Monthly' | 'QRMP'>('Monthly');
  const [clientId, setClientId] = useState(''); const [clientName, setClientName] = useState(''); const [file, setFile] = useState<File | null>(null); const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [done, setDone] = useState(false);
  const total = 5;
  async function createClient(event: FormEvent) {
    event.preventDefault(); setError('');
    if (!isValidGstin(gstin)) { setError('Enter a GSTIN with a valid format and checksum.'); return; }
    setBusy(true);
    try { const response = await api<Client>('/clients', { name: name.trim(), gstin: gstin.trim().toUpperCase(), ...(email.trim() ? { email: email.trim() } : {}), industry, frequency, language: 'en' }); setClientId(response.id); setClientName(response.name); await queryClient.invalidateQueries({ queryKey: ['workspace'] }); setStep(4); }
    catch (issue) { setError(messageOf(issue)); }
    finally { setBusy(false); }
  }
  async function importSample(useBundled: boolean) {
    setError(''); setBusy(true);
    try {
      let importFile = file;
      if (useBundled) {
        const response = await fetch('/api/v1/samples/purchases', { credentials: 'include', headers: { 'X-Requested-With': 'LekkaClose' } });
        if (!response.ok) throw new Error('The sample purchase register is not available. Choose a CSV or Excel file instead.');
        const blob = await response.blob(); const disposition = response.headers.get('content-disposition') ?? ''; const match = disposition.match(/filename="?([^";]+)"?/i);
        importFile = new File([blob], match?.[1] ?? 'sample-purchases.csv', { type: blob.type || 'text/csv' });
      }
      if (!importFile) { setError('Choose a purchase register file first.'); return; }
      const body = new FormData(); body.append('file', importFile); body.append('clientId', clientId); body.append('kind', 'purchases'); body.append('period', lastMonth());
      await api('/imports', body); setDone(true); await queryClient.invalidateQueries({ queryKey: ['workspace'] });
    } catch (issue) { setError(messageOf(issue)); }
    finally { setBusy(false); }
  }
  if (session.isLoading) return <PublicLoading/>;
  if (!session.data?.user) return <Navigate to="/login" replace/>;
  if (session.data.user.role === 'client') return <Navigate to="/portal" replace/>;
  const steps = ['Welcome', 'Team', 'Compliance', 'First client', 'Sample import'];
  return <div className="public-root onboarding-root"><header className="auth-top"><Logo/><button className="onboarding-skip" onClick={() => navigate('/app')}>Finish later <ArrowRight size={15}/></button></header><main className="onboarding-main">
    <div className="onboarding-heading"><span className="public-overline">Practice setup · {step + 1} of {total}</span><h1>{done ? 'Your first import is in.' : 'A short path to your first close.'}</h1><p>We’ll create one client workspace and import a purchase register. You can add the rest of your practice setup later.</p></div>
    <div className="onboarding-progress" aria-label={`Step ${step + 1} of ${total}`}>{steps.map((label, index) => <div className={index <= step ? 'active' : ''} key={label}><span>{index < step || done ? <Check size={14}/> : index + 1}</span><small>{label}</small></div>)}</div>
    <section className="onboarding-card">
      {step === 0 && <div className="onboarding-step"><span className="onboarding-icon"><BookOpenCheck size={23}/></span><h2>Welcome, {session.data.user.name.split(' ')[0]}.</h2><p>Your workspace for <strong>{session.data.firm?.name ?? 'your practice'}</strong> is ready. A close begins with a client and a month of source data.</p><div className="onboarding-info"><ShieldCheck size={17}/><span>Sample data only. No real messages are sent, and no return is filed.</span></div><Button variant="primary" onClick={() => setStep(1)}>Continue <ArrowRight size={16}/></Button></div>}
      {step === 1 && <div className="onboarding-step"><span className="onboarding-icon"><BriefcaseBusiness size={23}/></span><h2>Bring your team in when it’s useful.</h2><p>We don’t send invitations without your instruction. You can manage colleagues from your workspace settings after the first client is set up.</p><Link className="onboarding-inline-link" to="/app/settings/team">Open team settings <ArrowRight size={15}/></Link><div className="onboarding-actions"><Button variant="secondary" onClick={() => setStep(0)}>Back</Button><Button variant="primary" onClick={() => setStep(2)}>Continue <ArrowRight size={16}/></Button></div></div>}
      {step === 2 && <div className="onboarding-step"><span className="onboarding-icon brass"><Landmark size={23}/></span><h2>Keep compliance decisions with your practice.</h2><p>Dates and tolerances can change. Review your compliance defaults in settings and check the GST portal for notifications or extensions.</p><div className="onboarding-info"><CircleHelp size={17}/><span>Draft calculations require professional review against current GST notifications.</span></div><Link className="onboarding-inline-link" to="/app/settings/compliance">Review compliance settings <ArrowRight size={15}/></Link><div className="onboarding-actions"><Button variant="secondary" onClick={() => setStep(1)}>Back</Button><Button variant="primary" onClick={() => setStep(3)}>Continue <ArrowRight size={16}/></Button></div></div>}
      {step === 3 && <form className="onboarding-step" onSubmit={createClient}><span className="onboarding-icon"><FileText size={23}/></span><h2>Create your first client workspace.</h2><p>Use sample business details if you are exploring. Client records are only visible to authorised workspace members.</p><Field label="Client or trade name"><input value={name} onChange={e => setName(e.target.value)} required placeholder="For example, Annapoorna Provision Stores"/></Field><Field label="GSTIN"><input value={gstin} onChange={e => { const value = e.target.value.toUpperCase(); setGstin(value); if (isValidGstin(value)) setError(''); }} onBlur={() => { if (!isValidGstin(gstin)) setError('Enter a GSTIN with a valid format and checksum.'); }} autoComplete="off" spellCheck={false} maxLength={15} minLength={15} pattern="[0-9]{2}[A-Za-z]{5}[0-9]{4}[A-Za-z][0-9A-Za-z]Z[0-9A-Za-z]" aria-invalid={gstin.length > 0 && !isValidGstin(gstin)} required/><small>We check the format and checksum before creating the client.</small></Field><Field label="Contact email (optional)"><input type="email" inputMode="email" value={email} onChange={e => setEmail(e.target.value)}/></Field><div className="onboarding-field-pair"><label className="portal-select-label">Industry<select value={industry} onChange={e => setIndustry(e.target.value)}><option>FMCG wholesale</option><option>Retail</option><option>Restaurant</option><option>Professional services</option><option>Construction</option><option>Manufacturing</option><option>Other</option></select></label><label className="portal-select-label">Filing frequency<select value={frequency} onChange={e => setFrequency(e.target.value as 'Monthly' | 'QRMP')}><option>Monthly</option><option>QRMP</option></select></label></div>{error && <div className="auth-error" role="alert">{error}</div>}<div className="onboarding-actions"><Button variant="secondary" type="button" onClick={() => setStep(2)}>Back</Button><Button variant="primary" type="submit" loading={busy}>Create client <ArrowRight size={16}/></Button></div></form>}
      {step === 4 && <div className="onboarding-step"><span className="onboarding-icon brass"><FileSpreadsheet size={23}/></span><h2>{done ? `${clientName} is ready for review.` : `Add a purchase register for ${clientName}.`}</h2><p>{done ? 'The file has been sent to the import workflow. Open the client period to review its processing state.' : 'Use the bundled sample for a quick start, or choose a CSV or Excel purchase register.'}</p>{!done && <><label className="onboarding-file"><input type="file" accept=".csv,.xlsx" onChange={event => setFile(event.target.files?.[0] ?? null)}/><UploadCloud size={21}/><strong>{file ? file.name : 'Choose a purchase register'}</strong><span>CSV or Excel</span></label><div className="onboarding-info"><FileSpreadsheet size={17}/><span>The bundled sample is demo data. It will be imported through the same workflow as an uploaded register.</span></div>{error && <div className="auth-error" role="alert">{error}</div>}<div className="onboarding-actions"><Button variant="secondary" onClick={() => setStep(3)}>Back</Button><Button variant="secondary" onClick={() => void importSample(true)} loading={busy}>Use bundled sample</Button><Button variant="primary" onClick={() => void importSample(false)} disabled={!file || busy}>Import file <ArrowRight size={16}/></Button></div></>}{done && <div className="onboarding-actions"><Button variant="secondary" onClick={() => navigate('/app')}>Go to workspace</Button><Button variant="primary" onClick={() => navigate(`/app/clients/${clientId}/periods/${lastMonth()}`)}>Open client period <ArrowRight size={16}/></Button></div>}</div>}
    </section><p className="onboarding-disclaimer">This setup is skippable. You can return to the workspace and finish later.</p>
  </main></div>;
}

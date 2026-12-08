// Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus.

import {lazy,Suspense} from 'react';
import {BrowserRouter,Routes,Route,Navigate} from 'react-router-dom';
import {Toaster} from 'sonner';
import ErrorBoundary from './components/ErrorBoundary';
import {ProjectAttribution} from './components/ui/ProjectAttribution';
import {Skeleton,Button} from './components/ui/lekka';
import {Shell} from './app/Shell';
const publicPage=(name:string)=>lazy(()=>import('./features/Public').then(module=>({default:module[name as keyof typeof module] as React.ComponentType})));
const LandingPage=publicPage('LandingPage');const LoginPage=publicPage('LoginPage');const SignupPage=publicPage('SignupPage');const ForgotPasswordPage=publicPage('ForgotPasswordPage');const ResetPasswordPage=publicPage('ResetPasswordPage');const QueryPage=publicPage('QueryPage');const PortalPage=publicPage('PortalPage');const LegalPage=publicPage('LegalPage');const OnboardingPage=publicPage('OnboardingPage');const InvitePage=publicPage('InvitePage');
const Dashboard=lazy(()=>import('./features/Dashboard'));
const Clients=lazy(()=>import('./features/Clients'));
const ClientDetail=lazy(()=>import('./features/Clients').then(m=>({default:m.ClientDetail})));
const PeriodWorkspace=lazy(()=>import('./features/Period'));
const ReviewPage=lazy(()=>import('./features/Workstreams').then(m=>({default:m.ReviewPage})));
const QueriesPage=lazy(()=>import('./features/Workstreams').then(m=>({default:m.QueriesPage})));
const CalendarPage=lazy(()=>import('./features/Workstreams').then(m=>({default:m.CalendarPage})));
const ImportsPage=lazy(()=>import('./features/Workstreams').then(m=>({default:m.ImportsPage})));
const RulesPage=lazy(()=>import('./features/Workstreams').then(m=>({default:m.RulesPage})));
const ActivityPage=lazy(()=>import('./features/Workstreams').then(m=>({default:m.ActivityPage})));
const Reports=lazy(()=>import('./features/Reports'));
const SettingsPage=lazy(()=>import('./features/Settings'));
const DesignSystemPage=lazy(()=>import('./features/Settings').then(m=>({default:m.DesignSystemPage})));
const AdminPage=lazy(()=>import('./features/Settings').then(m=>({default:m.AdminPage})));
function NotFound(){return <main className="workspace-main"><div className="empty-state"><h1>That page doesn’t add up.</h1><p>The page you’re looking for isn’t here. Let’s get you back to your workspace.</p><a href="/" className="lc-button primary">Back to Lekka Close</a><a href="/app" className="text-link">Open your workspace</a></div></main>;}
export default function App(){return <><ErrorBoundary><BrowserRouter><Suspense fallback={<div className="workspace-main"><Skeleton/></div>}><Routes><Route path="/" element={<LandingPage/>}/><Route path="/login" element={<LoginPage/>}/><Route path="/signup" element={<SignupPage/>}/><Route path="/forgot-password" element={<ForgotPasswordPage/>}/><Route path="/reset-password/:token" element={<ResetPasswordPage/>}/><Route path="/invite/:token" element={<InvitePage/>}/><Route path="/q/:token" element={<QueryPage/>}/><Route path="/privacy" element={<LegalPage/>}/><Route path="/terms" element={<LegalPage/>}/><Route path="/portal/*" element={<PortalPage/>}/><Route path="/admin/*" element={<AdminPage/>}/><Route path="/app/onboarding" element={<OnboardingPage/>}/><Route path="/app" element={<Shell/>}><Route index element={<Dashboard/>}/><Route path="clients" element={<Clients/>}/><Route path="clients/:clientId" element={<ClientDetail/>}/><Route path="clients/:clientId/periods/:yyyymm" element={<PeriodWorkspace/>}/><Route path="review" element={<ReviewPage/>}/><Route path="queries" element={<QueriesPage/>}/><Route path="calendar" element={<CalendarPage/>}/><Route path="imports" element={<ImportsPage/>}/><Route path="rules" element={<RulesPage/>}/><Route path="reports" element={<Reports/>}/><Route path="activity" element={<ActivityPage/>}/><Route path="design-system" element={<DesignSystemPage/>}/><Route path="settings" element={<Navigate to="/app/settings/firm" replace/>}/><Route path="settings/:section" element={<SettingsPage/>}/></Route><Route path="*" element={<NotFound/>}/></Routes></Suspense><Toaster position="bottom-right" richColors closeButton toastOptions={{style:{fontFamily:'var(--font-sans)',background:'var(--surface)',color:'var(--ink)',borderColor:'var(--rule)'}}}/></BrowserRouter></ErrorBoundary><ProjectAttribution/></>;}

import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Clock3,
  Eye,
  EyeOff,
  Headphones,
  Lock,
  Mail,
  ShieldCheck,
  TicketCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  DEMO_PASSWORD,
  INITIAL_USERS,
  getHomePathForRole,
} from '../../data/mockData';

function Login() {
  const { login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isAuthenticated && user) {
      navigate(getHomePathForRole(user.role), { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      const signedInUser = await login(email, password);
      const fromPath = location.state?.from?.pathname;
      if (fromPath && fromPath.startsWith(`/${signedInUser.role}`)) {
        navigate(fromPath, { replace: true });
      } else {
        navigate(getHomePathForRole(signedInUser.role), { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Sign in failed. Please verify your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickFill = (account) => {
    setEmail(account.email);
    setPassword(DEMO_PASSWORD);
    setError('');
  };

  return (
    <div className="login-page">
      <section className="login-brand-panel">
        <div className="login-logo">
          <div className="brand-mark">
            <Headphones size={20} />
          </div>
          <div className="brand-text-wrap">
            <span className="brand-name">WACLOUD</span>
            <span className="brand-tagline">Call Center Operations</span>
          </div>
        </div>

        <div className="login-brand-content">
          <span className="login-eyebrow">
            <ShieldCheck size={14} />
            Multi-Role Support &amp; Audit Tracker
          </span>
          <h1 className="login-headline">
            Enterprise ticket clarity across every call.
          </h1>
          <p className="login-copy">
            Coordinate customer requests, agent triage queues, SLA escalations,
            and immutable audit logs inside one focused call center workspace.
          </p>

          <div className="login-highlights">
            <div className="login-highlight-card">
              <TicketCheck size={18} color="#93c5fd" />
              <h3 className="login-highlight-title">Live Queue Triage</h3>
              <p className="login-highlight-text">
                Claim, assign, and track ticket lifecycles from Open to Closed.
              </p>
            </div>
            <div className="login-highlight-card">
              <Clock3 size={18} color="#93c5fd" />
              <h3 className="login-highlight-title">SLA &amp; Overdue Alerts</h3>
              <p className="login-highlight-text">
                Priority-based deadlines surface overdue items automatically.
              </p>
            </div>
            <div className="login-highlight-card">
              <Users size={18} color="#93c5fd" />
              <h3 className="login-highlight-title">Role-Based Access</h3>
              <p className="login-highlight-text">
                Tailored dashboards for Customers, Support Agents, and Admins.
              </p>
            </div>
            <div className="login-highlight-card">
              <ShieldCheck size={18} color="#93c5fd" />
              <h3 className="login-highlight-title">Read-Only Audit Trail</h3>
              <p className="login-highlight-text">
                Every creation, claim, assignment, note, and status update logged.
              </p>
            </div>
          </div>
        </div>

        <div className="login-brand-footer">
          <span>WACLOUD Frontend Demo</span>
          <span>Powered by localStorage mock data (Axios-ready)</span>
        </div>
      </section>

      <section className="login-form-panel">
        <div className="login-card">
          <div className="login-card-header">
            <h2 className="login-card-title">Sign in to WACLOUD</h2>
            <p className="login-card-subtitle">
              Enter your account credentials to access your role workspace.
            </p>
          </div>

          {error && (
            <div className="alert alert-danger" style={{ marginBottom: 16 }}>
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{error}</span>
            </div>
          )}

          <form className="login-form" onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label className="form-label" htmlFor="login-email">
                Email Address
              </label>
              <div className="input-with-icon">
                <Mail size={16} className="input-icon" />
                <input
                  id="login-email"
                  type="email"
                  className="form-control"
                  placeholder="name@wacloud.test"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="login-password">
                Password
              </label>
              <div className="input-with-icon">
                <Lock size={16} className="input-icon" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-control"
                  placeholder="Enter your password"
                  style={{ paddingRight: 42 }}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="input-action"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-lg btn-block"
              disabled={submitting}
              style={{ marginTop: 4 }}
            >
              {submitting ? 'Signing in...' : 'Sign In'}
              {!submitting && <ArrowRight size={17} />}
            </button>
          </form>

          <div className="demo-accounts">
            <div className="demo-accounts-header">
              <span className="demo-accounts-title">Demo Accounts (Click to fill)</span>
              <span className="demo-password-pill font-mono">{DEMO_PASSWORD}</span>
            </div>
            <div className="demo-account-grid">
              {INITIAL_USERS.map((account) => (
                <button
                  key={account.id}
                  type="button"
                  className="demo-account-btn"
                  onClick={() => handleQuickFill(account)}
                >
                  <div>
                    <div className="demo-account-email">{account.email}</div>
                    <div className="demo-account-label">{account.name}</div>
                  </div>
                  <span className="badge badge-role">{account.role}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Login;

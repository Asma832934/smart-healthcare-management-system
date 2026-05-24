import React, { useContext, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthContext } from '../auth/AuthProvider.jsx';
import { login } from '../api/authApi.js';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login: setAuthToken } = useContext(AuthContext);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const successMessage = location.state?.message || '';
  const canSubmit = useMemo(() => email.trim() && password, [email, password]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit || loading) return;
    setLoading(true);
    setError('');
    try {
      const res = await login({ email, password });
      setAuthToken(res.token);
      const decodedRole = (() => {
        try {
          const parts = res.token.split('.');
          const payload = parts[1];
          const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
          return JSON.parse(json).role_name;
        } catch {
          return null;
        }
      })();
      navigate(`/dashboard/${decodedRole || 'Patient'}`);
    } catch (err) {
      const status = err?.response?.status;
      if (status === 401) setError('Invalid login');
      else setError(err?.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page">
      <div className="card authCard">
        <h1 className="pageTitle">Login</h1>
        {successMessage ? <div className="successBox">{successMessage}</div> : null}
        {error ? <div className="errorBox">{error}</div> : null}
        <form onSubmit={handleSubmit} className="form">
          <label className="label">
            Email
            <input className="input" value={email} onChange={(e) => setEmail(e.target.value)} type="email" required />
          </label>
          <label className="label">
            Password
            <input
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type="password"
              required
            />
          </label>
          <button className="btn btnPrimary" type="submit" disabled={!canSubmit || loading}>
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
        <div className="authLinkWrap">
          <span className="hint">Don't have an account?</span>{' '}
          <Link className="authLink" to="/register">
            Register
          </Link>
        </div>
      </div>
    </div>
  );
}

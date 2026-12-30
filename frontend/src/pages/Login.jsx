import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { auth } from '../firebase';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { toast } from 'react-hot-toast';
import { FiEye, FiEyeOff, FiTarget, FiMail, FiLock, FiArrowRight, FiZap } from 'react-icons/fi';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!email || !password) return toast.error('All fields are required!');
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      toast.success('Welcome back to CGLPrep OS!');
      navigate('/');
    } catch {
      toast.error('Invalid credentials or user not found.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-orb auth-orb-1" />
      <div className="auth-orb auth-orb-2" />

      <div className="auth-card">
        <div className="auth-brand">
          <div className="auth-brand-mark">
            <FiTarget size={26} />
          </div>
          <div>
            <div className="auth-brand-name">CGLPrep OS</div>
            <div className="auth-brand-sub">SSC CGL 2027 • Smart Study Cockpit</div>
          </div>
        </div>

        <h1 className="auth-title">Welcome back</h1>
        <p className="auth-subtitle">Sign in to continue your daily routine, tests & deep analysis.</p>

        <form onSubmit={handleLogin} className="auth-form">
          <div className="auth-input-wrap">
            <FiMail className="auth-input-icon" size={17} />
            <input
              type="email"
              placeholder="Email Address"
              className="auth-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="auth-input-wrap">
            <FiLock className="auth-input-icon" size={17} />
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="Password"
              className="auth-input has-toggle"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              onClick={() => setShowPassword(v => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="auth-eye-btn"
            >
              {showPassword ? <FiEyeOff size={17} /> : <FiEye size={17} />}
            </button>
          </div>

          <button type="submit" disabled={loading} className="auth-submit-btn">
            {loading ? 'Signing in...' : <>Sign In <FiArrowRight size={17} /></>}
          </button>

          <div className="auth-divider"><span>OR</span></div>

          <button
            type="button"
            onClick={() => {
              localStorage.setItem('guest_user', 'true');
              window.location.href = '/';
            }}
            className="auth-demo-btn"
          >
            <FiZap size={16} /> Continue in Instant Mode
          </button>
        </form>

        <div className="auth-footer">
          Don't have an account? <Link to="/register">Create account</Link>
        </div>
      </div>
    </div>
  );
};

export default Login;

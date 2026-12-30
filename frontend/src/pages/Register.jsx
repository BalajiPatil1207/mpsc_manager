import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { auth } from '../firebase';
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { toast } from 'react-hot-toast';
import { FiEye, FiEyeOff, FiTarget, FiUser, FiMail, FiLock, FiArrowRight, FiZap } from 'react-icons/fi';

const Register = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!name || !email || !password) return toast.error('All fields are required!');
    setLoading(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(userCredential.user, { displayName: name });
      toast.success('Account created! Welcome to CGLPrep OS.');
      navigate('/');
    } catch (err) {
      toast.error(err.message);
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

        <h1 className="auth-title">Create your account</h1>
        <p className="auth-subtitle">Start tracking your 6 AM routine, real CBT tests & deep analysis.</p>

        <form onSubmit={handleRegister} className="auth-form">
          <div className="auth-input-wrap">
            <FiUser className="auth-input-icon" size={17} />
            <input
              type="text"
              placeholder="Full Name"
              className="auth-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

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
            {loading ? 'Creating Account...' : <>Create Account <FiArrowRight size={17} /></>}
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
          Already have an account? <Link to="/login">Sign in</Link>
        </div>
      </div>
    </div>
  );
};

export default Register;

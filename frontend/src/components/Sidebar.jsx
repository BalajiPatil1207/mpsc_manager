import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  FiCheckSquare,
  FiBookOpen,
  FiPlusCircle,
  FiTarget,
  FiBarChart2,
  FiLogOut,
  FiMenu,
  FiCloud
} from 'react-icons/fi';
import { signOut } from 'firebase/auth';
import { auth } from '../firebase';
import ConfirmModal from './ConfirmModal';

const Sidebar = ({ user, isOpen, closeSidebar, onSync, isSyncing }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  // Strictly the 5 requested features (in English)
  const navItems = [
    { name: 'Daily Target', path: '/', icon: <FiCheckSquare /> },
    { name: 'Create Test', path: '/test-maker', icon: <FiPlusCircle /> },
    { name: 'Solve Test', path: '/practice', icon: <FiBookOpen /> },
    { name: 'Weekly Mock', path: '/mock', icon: <FiTarget /> },
    { name: 'Analytics', path: '/analytics', icon: <FiBarChart2 /> }
  ];

  return (
    <>
      <div className={`sidebar-overlay ${isOpen ? 'open' : ''}`} onClick={closeSidebar}></div>
      <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
        <div className="flex-row justify-between align-center" style={{ padding: '0 8px', width: '100%' }}>
          <div className="flex-row gap-4 align-center">
            <div style={{
              background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
              padding: '8px',
              borderRadius: '12px',
              color: 'white'
            }}>
              <FiTarget size={24} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.25rem', margin: 0 }}>CGLPrep OS</h2>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>SSC CGL 2027</span>
            </div>
          </div>
          <button onClick={closeSidebar} className="btn" style={{ background: 'transparent', border: 'none', padding: '8px', color: 'var(--text-secondary)' }} title="Close Sidebar">
            <FiMenu size={24} />
          </button>
        </div>

        <nav className="flex-col gap-2" style={{ marginTop: '24px', flex: 1 }}>
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => closeSidebar && closeSidebar()}
              className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
            >
              {item.icon}
              {item.name}
            </Link>
          ))}
        </nav>

        {/* Bottom User Area */}
        <div className="user-profile flex-row align-center gap-4" style={{ marginTop: 'auto', padding: '16px 0', borderTop: '1px solid var(--border-color)', justifyContent: 'space-between' }}>
          <div className="flex-row gap-4 align-center">
            <div className="avatar">
              {user?.displayName ? user.displayName.charAt(0).toUpperCase() : 'U'}
            </div>
            <div className="flex-col">
              <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{user?.displayName || 'Student'}</span>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>SSC CGL 2027</span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            {onSync && (
              <button onClick={onSync} style={{ background: 'transparent', border: 'none', color: 'var(--info)', cursor: 'pointer', outline: 'none' }} title="Sync to Cloud">
                <FiCloud size={20} className={isSyncing ? 'spin-animation' : ''} />
              </button>
            )}
            <button onClick={() => setShowLogoutModal(true)} style={{ background: 'transparent', border: 'none', color: 'var(--danger)', cursor: 'pointer', outline: 'none' }} title="Logout">
              <FiLogOut size={20} />
            </button>
          </div>
        </div>
      </aside>

      <ConfirmModal
        isOpen={showLogoutModal}
        title="Log out?"
        message="Are you sure you want to log out of your CGLPrep OS session?"
        confirmText="Log Out"
        cancelText="Cancel"
        isDanger={true}
        onConfirm={async () => {
          setShowLogoutModal(false);
          try { localStorage.setItem('guest_user', 'false'); } catch (e) {}
          try { await signOut(auth); } catch (e) {}
          navigate('/login');
        }}
        onCancel={() => setShowLogoutModal(false)}
      />
    </>
  );
};

export default Sidebar;

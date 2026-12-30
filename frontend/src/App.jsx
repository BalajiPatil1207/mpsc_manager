import React, { useState, useEffect, lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import axios from 'axios';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { db, auth } from './firebase';
import { Toaster, toast } from 'react-hot-toast';
import { FiMenu, FiSun, FiMoon } from 'react-icons/fi';
import Sidebar from './components/Sidebar';
import BottomNav from './components/BottomNav';
import { ensureFreshCglWorkspace } from './utils/dailyTargets';
import { checkRoutineAlarmTick } from './utils/routineTracker';
import { sendPushNotification } from './utils/notify';

// One-time cleanup: clear all old MPSC cached tests/PYQs/983 solved questions so user starts 100% fresh for SSC CGL
ensureFreshCglWorkspace();

// Strictly the 5 requested features + Login/Register
const Dashboard = lazy(() => import('./pages/Dashboard'));       // 5. Daily Target (from Syllabus)
const TestMaker = lazy(() => import('./pages/TestMaker'));       // 2. Create Test
const Practice = lazy(() => import('./pages/Practice'));         // 3. Test Solve list
const TakeTest = lazy(() => import('./pages/TakeTest'));         // 3. Test Solve runner
const WeeklyMock = lazy(() => import('./pages/WeeklyMock'));     // 4. Per week 1 mock (from solved tests)
const Analytics = lazy(() => import('./pages/Analytics'));       // 1. Analysis
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));

const PageLoader = () => (
  <div style={{
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '60vh',
    gap: '14px'
  }}>
    <div
      className="spin-animation"
      style={{
        width: '42px',
        height: '42px',
        borderRadius: '50%',
        border: '3px solid var(--border-color)',
        borderTopColor: 'var(--accent-primary)'
      }}
    />
    <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>लोड होत आहे...</span>
  </div>
);

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(window.innerWidth > 768);
  const [theme, setTheme] = useState('light');
  const [isSyncing, setIsSyncing] = useState(false);

  // Preload core 5 routes in idle time
  useEffect(() => {
    const preloadPages = () => {
      import('./pages/Dashboard');
      import('./pages/TestMaker');
      import('./pages/Practice');
      import('./pages/WeeklyMock');
      import('./pages/Analytics');
    };
    if (typeof window !== 'undefined') {
      if ('requestIdleCallback' in window) {
        window.requestIdleCallback(preloadPages, { timeout: 1200 });
      } else {
        setTimeout(preloadPages, 600);
      }
    }
  }, []);

  useEffect(() => {
    const initialTheme = document.body.getAttribute('data-theme') || 'light';
    setTheme(initialTheme);
    document.body.setAttribute('data-theme', initialTheme);

    // Background pre-warm backend server
    axios.get('https://mpsc-manager.onrender.com/api/health', { timeout: 8000 }).catch(() => {});

    // 6:00 AM wake-up & daily routine slot alarm checker (fires across any open tab/page)
    checkRoutineAlarmTick(sendPushNotification);
    const alarmTimer = setInterval(() => {
      checkRoutineAlarmTick(sendPushNotification);
    }, 20000);
    return () => clearInterval(alarmTimer);
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    document.body.setAttribute('data-theme', newTheme);
  };

  const handleCloudSync = async () => {
    if (!user) return;
    setIsSyncing(true);
    const toastId = toast.loading('Syncing data to cloud... ☁️');
    try {
      const userRef = doc(db, 'user_progress', user.uid);
      const backupData = {};
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && (key.startsWith('xp_') || key.startsWith('cgl_') || key.startsWith('ssc_cgl_') || key.includes('accuracy') || key.includes('mpsc_test_history') || key.includes('mpsc_solved_tests'))) {
          backupData[key] = localStorage.getItem(key);
        }
      }
      backupData.lastSynced = new Date().toISOString();
      await setDoc(userRef, backupData, { merge: true });
      toast.success('Backup Successful! Data is safe in Cloud.', { id: toastId });
    } catch (err) {
      console.error('Sync error:', err);
      toast.error('Cloud sync failed!', { id: toastId });
    } finally {
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (usr) => {
      if (usr) {
        setUser(usr);
        setLoading(false);
        (async () => {
          try {
            const { loadProgressFromDB } = await import('./utils/dbStore');
            await loadProgressFromDB(usr.uid);
          } catch (e) {}
          try {
            await axios.post(`https://mpsc-manager.onrender.com/api/users/${usr.uid}/sync`, {
              email: usr.email,
              displayName: usr.displayName
            }, { timeout: 3500 });
          } catch (e) {}
        })();
      } else {
        const guestVal = localStorage.getItem('guest_user');
        if (guestVal === 'false') {
          setUser(null);
        } else {
          try { localStorage.setItem('guest_user', 'true'); } catch (e) {}
          setUser({ uid: 'guest_user_101', displayName: 'SSC CGL Aspirant', email: 'aspirant@cgl.local' });
        }
        setLoading(false);
      }
    });

    return () => unsub();
  }, []);

  if (loading) return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100vh', gap: '32px', background: 'var(--bg-primary)' }}>
      <div className="premium-loader">
        <div className="ring"></div>
        <div className="ring"></div>
        <div className="ring"></div>
        <span className="premium-loader-text" style={{ fontSize: '1.1rem', color: 'var(--accent-primary)', fontWeight: 800 }}>CGL</span>
      </div>
      <p style={{ color: 'var(--text-secondary)', letterSpacing: '3px', textTransform: 'uppercase', animation: 'pulse 1.5s infinite', fontSize: '0.875rem', fontWeight: 600 }}>Loading CGLPrep</p>
    </div>
  );

  return (
    <BrowserRouter>
      <Toaster position="top-right" reverseOrder={false} />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/test/:testId" element={<TakeTest />} />
          <Route path="/login" element={user ? <Navigate to="/" /> : <Login />} />
          <Route path="/register" element={user ? <Navigate to="/" /> : <Register />} />
          <Route
            path="*"
            element={
              user ? (
                <div className="app-container">
                  <Sidebar
                    user={user}
                    isOpen={sidebarOpen}
                    closeSidebar={() => setSidebarOpen(false)}
                    onSync={handleCloudSync}
                    isSyncing={isSyncing}
                  />
                  <main className="main-content">
                    <div className="top-header">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        {!sidebarOpen && (
                          <button onClick={() => setSidebarOpen(true)} className="btn" style={{ background: 'var(--glass-bg)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '8px', color: 'var(--text-primary)' }}>
                            <FiMenu size={24} />
                          </button>
                        )}
                        <span className="mobile-only-title" style={{ fontWeight: 'bold', fontSize: '1.25rem', color: 'var(--text-primary)' }}>CGLPrep OS</span>
                      </div>
                      <button
                        onClick={toggleTheme}
                        className="btn"
                        style={{ background: 'var(--glass-bg)', border: '1px solid var(--border-color)', borderRadius: '50%', width: '40px', height: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}
                        title="Toggle Theme"
                      >
                        {theme === 'dark' ? <FiSun size={18} color="var(--text-secondary)" /> : <FiMoon size={18} color="var(--text-secondary)" />}
                      </button>
                    </div>

                    <Suspense fallback={<PageLoader />}>
                      <Routes>
                        <Route path="/" element={<Dashboard user={user} />} />
                        <Route path="/test-maker" element={<TestMaker />} />
                        <Route path="/practice" element={<Practice />} />
                        <Route path="/mock" element={<WeeklyMock />} />
                        <Route path="/analytics" element={<Analytics />} />
                        <Route path="*" element={<Navigate to="/" replace />} />
                      </Routes>
                    </Suspense>
                  </main>
                  <BottomNav />
                </div>
              ) : <Navigate to="/login" />
            }
          />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;

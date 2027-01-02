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
import { checkRoutineAlarmTick, unlockAlarmAudio, stopAlarmRing, startAlarmRing } from './utils/routineTracker';
import { maybeAutoCreateWeeklyErrorTest } from './utils/weeklyErrorPool';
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
  const [ringingSlot, setRingingSlot] = useState(null);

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

    // Unlock browser Web Audio on first tap/click so alarms ring loudly
    const handleUnlock = () => {
      unlockAlarmAudio();
      window.removeEventListener('pointerdown', handleUnlock);
    };
    window.addEventListener('pointerdown', handleUnlock, { once: true });

    // Listen for ringing alarm overlay events
    const onAlarmRing = (e) => setRingingSlot(e.detail || { id: 'r_wake', emoji: '⏰', label: '6:00 - 6:30', title: 'Uthne, anghol, tayar hone' });
    window.addEventListener('cgl_alarm_ring', onAlarmRing);

    // Auto-create 1-week Wrong & Unsolved test if 7 days have passed
    const autoWeeklyErr = maybeAutoCreateWeeklyErrorTest();
    if (autoWeeklyErr) {
      toast.success(
        `📅 १ आठवडा पूर्ण! ${autoWeeklyErr.questions.length} युनिक Wrong & Unsolved प्रश्नांची टेस्ट तयार झाली!`,
        { icon: '🎯', duration: 6000 }
      );
    }

    // 6:00 AM wake-up & daily routine slot alarm checker (fires across any open tab/page)
    checkRoutineAlarmTick(sendPushNotification);
    const alarmTimer = setInterval(() => {
      checkRoutineAlarmTick(sendPushNotification);
    }, 15000);
    return () => {
      clearInterval(alarmTimer);
      window.removeEventListener('pointerdown', handleUnlock);
      window.removeEventListener('cgl_alarm_ring', onAlarmRing);
    };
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
      {/* Global Real Alarm Ringing Overlay (Stop / 5-min Snooze) */}
      {ringingSlot && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            background: 'rgba(7, 9, 20, 0.86)',
            backdropFilter: 'blur(16px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px'
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '400px',
              borderRadius: '28px',
              padding: '34px 26px',
              textAlign: 'center',
              background: 'linear-gradient(145deg, #1e1b4b, #0f172a)',
              border: '2px solid #f97316',
              boxShadow: '0 0 60px rgba(249, 115, 22, 0.45)',
              color: '#fff'
            }}
          >
            <div style={{ fontSize: '4rem', marginBottom: '10px', animation: 'pulse 0.8s infinite' }}>
              {ringingSlot.emoji || '⏰'}
            </div>
            <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#fdba74', letterSpacing: '1.2px', textTransform: 'uppercase' }}>
              {ringingSlot.label} • ALARM RINGING
            </div>
            <h2 style={{ margin: '10px 0 8px', fontSize: '1.5rem', fontWeight: 800 }}>
              {ringingSlot.title}
            </h2>
            <p style={{ margin: '0 0 24px', fontSize: '0.9rem', color: 'rgba(226,232,240,0.82)' }}>
              {ringingSlot.id === 'r_wake'
                ? 'Good Morning! Uth, anghol ani tayar hone chi vel zali!'
                : 'Aata ya slot chi vel zali ahe. Chala suru karu!'}
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <button
                type="button"
                onClick={() => {
                  stopAlarmRing();
                  setRingingSlot(null);
                }}
                style={{
                  padding: '14px',
                  borderRadius: '14px',
                  border: 'none',
                  background: 'linear-gradient(135deg, #ef4444, #dc2626)',
                  color: '#fff',
                  fontSize: '1rem',
                  fontWeight: 800,
                  cursor: 'pointer'
                }}
              >
                🛑 Stop Alarm
              </button>
              <button
                type="button"
                onClick={() => {
                  const slotCopy = { ...ringingSlot };
                  stopAlarmRing();
                  setRingingSlot(null);
                  toast('⏰ 5 मिनिटांनी पुन्हा अलार्म वाजेल!', { icon: '😴' });
                  setTimeout(() => startAlarmRing(slotCopy, sendPushNotification), 5 * 60 * 1000);
                }}
                style={{
                  padding: '12px',
                  borderRadius: '14px',
                  border: '1px solid rgba(255,255,255,0.22)',
                  background: 'rgba(255,255,255,0.1)',
                  color: '#fff',
                  fontSize: '0.92rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                💤 5 Min Snooze
              </button>
            </div>
          </div>
        </div>
      )}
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

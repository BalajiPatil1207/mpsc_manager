import React from 'react';
import { FiX, FiCalendar, FiClock, FiShield, FiTarget, FiCheckCircle } from 'react-icons/fi';
import {
  SCHEDULE_GROUPS,
  CGL_PHASES,
  CGL_STRICT_RULES,
  CGL_START_DATE,
  CGL_DAILY_HOURS_TARGET,
  getCurrentCglPhase
} from '../utils/deficitTracker';

const ScheduleTimetableModal = ({ isOpen, onClose, activeGroupKey, onApplyGroup }) => {
  if (!isOpen) return null;
  const activePhase = getCurrentCglPhase();

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      width: '100%',
      height: '100%',
      backgroundColor: 'rgba(0, 0, 0, 0.75)',
      backdropFilter: 'blur(8px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 10000,
      padding: '16px'
    }}>
      <div style={{
        background: 'var(--bg-secondary)',
        border: '1px solid var(--border-color)',
        borderRadius: '24px',
        width: '100%',
        maxWidth: '880px',
        maxHeight: '90vh',
        overflowY: 'auto',
        padding: '28px',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
        animation: 'slideUp 0.3s ease-out'
      }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px', gap: '16px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px', flexWrap: 'wrap' }}>
              <span style={{
                background: 'var(--accent-glow)',
                color: 'var(--accent-primary)',
                padding: '4px 10px',
                borderRadius: '8px',
                fontSize: '0.8rem',
                fontWeight: 700,
                letterSpacing: '0.5px'
              }}>
                SSC CGL 2027 MASTER TIMETABLE
              </span>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                सुरुवात: {CGL_START_DATE} • लक्ष्य: {CGL_DAILY_HOURS_TARGET}
              </span>
            </div>
            <h2 style={{ fontSize: '1.45rem', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
              🎯 SSC CGL 2027 दैनिक वेळापत्रक व ४-टप्पा नियोजन
            </h2>
            <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
              Adda247 बॅच लेक्चर्स (1.25x), त्वरित सक्रिय उजळणी, PYQs, 1-7-21 नियम व Error Log सह संपूर्ण स्ट्रॅटेजी.
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-secondary)',
              borderRadius: '50%',
              width: '36px',
              height: '36px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0
            }}
          >
            <FiX size={18} />
          </button>
        </div>

        {/* Mon-Sat Daily Timetable Card */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
          <div style={{
            background: activeGroupKey === 'A' ? 'rgba(59, 130, 246, 0.08)' : 'var(--glass-bg)',
            border: activeGroupKey === 'A' ? '2px solid #3b82f6' : '1px solid var(--border-color)',
            borderRadius: '18px',
            padding: '18px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <span style={{
                  background: '#3b82f6',
                  color: '#fff',
                  fontWeight: 800,
                  fontSize: '0.82rem',
                  padding: '4px 10px',
                  borderRadius: '8px'
                }}>
                  सोमवार ते शनिवार
                </span>
                <strong style={{ fontSize: '1rem', color: 'var(--text-primary)' }}>
                  दैनिक एकूण लक्ष्य: {CGL_DAILY_HOURS_TARGET}
                </strong>
                {activeGroupKey === 'A' && (
                  <span style={{ fontSize: '0.75rem', color: '#3b82f6', fontWeight: 700, background: 'rgba(59, 130, 246, 0.15)', padding: '2px 8px', borderRadius: '6px' }}>
                    ● आज सक्रिय
                  </span>
                )}
              </div>
              <button
                onClick={() => onApplyGroup('A')}
                className="btn"
                style={{
                  background: activeGroupKey === 'A' ? '#3b82f6' : 'rgba(59, 130, 246, 0.12)',
                  color: activeGroupKey === 'A' ? '#fff' : '#3b82f6',
                  border: '1px solid #3b82f6',
                  padding: '6px 14px',
                  borderRadius: '10px',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                {activeGroupKey === 'A' ? 'सध्या सुरू आहे ✓' : 'सोम-शनि मोड निवडा ➔'}
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
              {SCHEDULE_GROUPS.A.tasks.map(t => (
                <div key={t.id} style={{ background: 'rgba(255, 255, 255, 0.03)', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '12px' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--text-primary)', marginBottom: '4px' }}>{t.title}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--accent-primary)', fontWeight: 700 }}>⏱️ {t.durationLabel || t.duration}</div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '4px', lineHeight: 1.4 }}>• {t.studyType}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Sunday Card */}
          <div style={{
            background: activeGroupKey === 'C' ? 'rgba(168, 85, 247, 0.08)' : 'var(--glass-bg)',
            border: activeGroupKey === 'C' ? '2px solid #a855f7' : '1px solid var(--border-color)',
            borderRadius: '18px',
            padding: '18px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <span style={{
                  background: '#a855f7',
                  color: '#fff',
                  fontWeight: 800,
                  fontSize: '0.82rem',
                  padding: '4px 10px',
                  borderRadius: '8px'
                }}>
                  रविवार नियोजन
                </span>
                <strong style={{ fontSize: '1rem', color: 'var(--text-primary)' }}>
                  मॉक टेस्ट, Error Log व बॅकलॉग मर्यादा
                </strong>
                {activeGroupKey === 'C' && (
                  <span style={{ fontSize: '0.75rem', color: '#a855f7', fontWeight: 700, background: 'rgba(168, 85, 247, 0.15)', padding: '2px 8px', borderRadius: '6px' }}>
                    ● आज सक्रिय
                  </span>
                )}
              </div>
              <button
                onClick={() => onApplyGroup('C')}
                className="btn"
                style={{
                  background: activeGroupKey === 'C' ? '#a855f7' : 'rgba(168, 85, 247, 0.12)',
                  color: activeGroupKey === 'C' ? '#fff' : '#a855f7',
                  border: '1px solid #a855f7',
                  padding: '6px 14px',
                  borderRadius: '10px',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                {activeGroupKey === 'C' ? 'सध्या सुरू आहे ✓' : 'रविवार मोड निवडा ➔'}
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
              {SCHEDULE_GROUPS.C.tasks.map(t => (
                <div key={t.id} style={{ background: 'rgba(255, 255, 255, 0.03)', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '12px' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--text-primary)', marginBottom: '4px' }}>{t.title}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--accent-primary)', fontWeight: 700 }}>⏱️ {t.durationLabel || t.duration}</div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '4px', lineHeight: 1.4 }}>• {t.studyType}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 4 Phases Roadmap */}
        <div style={{ marginBottom: '20px' }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '12px' }}>
            🗺️ टप्प्यानुसार परीक्षा नियोजन (4 Phases)
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' }}>
            {CGL_PHASES.map(p => {
              const isCurrent = p.id === activePhase.id;
              return (
                <div
                  key={p.id}
                  style={{
                    padding: '14px',
                    borderRadius: '14px',
                    background: isCurrent ? `${p.color}18` : 'var(--glass-bg)',
                    border: isCurrent ? `2px solid ${p.color}` : '1px solid var(--border-color)',
                    borderLeft: `4px solid ${p.color}`
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                    <strong style={{ fontSize: '0.88rem', color: 'var(--text-primary)' }}>{p.phase}</strong>
                    {isCurrent && (
                      <span style={{ fontSize: '0.68rem', fontWeight: 700, padding: '2px 6px', borderRadius: '6px', background: p.color, color: '#fff' }}>
                        सक्रिय
                      </span>
                    )}
                  </div>
                  <p style={{ margin: '0 0 8px', fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                    {p.dailyTarget}
                  </p>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', background: 'rgba(0,0,0,0.08)', padding: '6px 8px', borderRadius: '8px' }}>
                    💻 <strong>Computer & DEST:</strong> {p.computerDest}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Strict Rules Banner */}
        <div style={{
          padding: '16px 18px',
          background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.12) 0%, rgba(239, 68, 68, 0.08) 100%)',
          border: '1px solid rgba(245, 158, 11, 0.35)',
          borderRadius: '16px',
          marginBottom: '20px'
        }}>
          <strong style={{ color: '#f59e0b', fontSize: '0.92rem', display: 'block', marginBottom: '8px' }}>
            ⚠️ काटेकोर नियम (Strict Rules)
          </strong>
          <ul style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            {CGL_STRICT_RULES.map((rule, i) => (
              <li key={i}>{rule}</li>
            ))}
          </ul>
        </div>

        {/* Footer */}
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button
            onClick={onClose}
            className="btn btn-primary"
            style={{ padding: '10px 24px', borderRadius: '12px', fontWeight: 700 }}
          >
            वेळापत्रक बंद करा
          </button>
        </div>
      </div>
    </div>
  );
};

export default ScheduleTimetableModal;

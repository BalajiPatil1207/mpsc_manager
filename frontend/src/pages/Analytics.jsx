import React, { useMemo, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import {
  FiBarChart2,
  FiBookOpen,
  FiTarget,
  FiPlusCircle,
  FiPlay,
  FiClock,
  FiRefreshCw,
  FiTrendingUp,
  FiTrendingDown,
  FiAlertTriangle,
  FiCheckCircle
} from 'react-icons/fi';
import {
  computeDeepAnalysis,
  ERROR_TYPES,
  tagAttemptErrorType,
  buildReaskTest
} from '../utils/deepAnalysis';

const formatShortDate = (iso) => {
  if (!iso) return '';
  try {
    const [y, m, d] = iso.split('-').map(Number);
    if (!y || !m || !d) return iso;
    return new Date(y, m - 1, d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  } catch {
    return iso;
  }
};

const Analytics = () => {
  const navigate = useNavigate();
  const [tick, setTick] = useState(0);
  const [range, setRange] = useState('all'); // 'today' | '7d' | 'all'
  const [showAllWrong, setShowAllWrong] = useState(false);

  useEffect(() => {
    const refresh = () => setTick(t => t + 1);
    window.addEventListener('storage', refresh);
    window.addEventListener('mpsc_test_submitted', refresh);
    return () => {
      window.removeEventListener('storage', refresh);
      window.removeEventListener('mpsc_test_submitted', refresh);
    };
  }, []);

  const report = useMemo(() => computeDeepAnalysis(range), [tick, range]);

  const handleTagError = (attemptId, errorType) => {
    tagAttemptErrorType(attemptId, errorType);
    setTick(t => t + 1);
  };

  const handleStartReaskTest = (items, label) => {
    const testObj = buildReaskTest(items);
    if (!testObj) return toast.error('रिव्हिजनसाठी प्रश्न उपलब्ध नाहीत!');
    toast.success(`🎯 ${label} (${testObj.questions.length} Qs) सुरू होत आहे!`);
    navigate(`/test/${testObj.id}`);
  };

  const visibleWrong = showAllWrong ? report.wrongAttempts : report.wrongAttempts.slice(0, 8);

  return (
    <div className="cgl-page">
      {/* Header */}
      <div className="cgl-hero-header accent-violet">
        <div>
          <span className="cgl-eyebrow">QUESTION-LEVEL DEEP ANALYSIS</span>
          <h1 className="cgl-page-title">खरे ॲनालिसिस</h1>
          <p className="cgl-page-subtitle">
            Subject • Chapter • Attempt Rate • Speed • Daily Graph • 3-7-21 Chuklele Prashna Revision
          </p>
        </div>

        <div className="cgl-header-actions">
          <button type="button" onClick={() => navigate('/practice')} className="cgl-btn-ghost">
            <FiBookOpen size={14} /> Solve Test
          </button>
          <button type="button" onClick={() => navigate('/mock')} className="cgl-btn-primary">
            <FiTarget size={14} /> Weekly Mock
          </button>
        </div>
      </div>

      {/* Empty State */}
      {!report.hasAnyData ? (
        <div className="cgl-card-elevated" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <div style={{
            width: '64px',
            height: '64px',
            borderRadius: '18px',
            background: 'rgba(139,92,246,0.14)',
            color: '#7c3aed',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 14px'
          }}>
            <FiBarChart2 size={30} />
          </div>
          <h2 style={{ margin: '0 0 8px', fontSize: '1.25rem', fontWeight: 800 }}>
            अजून Question-Level डेटा नाही
          </h2>
          <p className="cgl-muted-sm" style={{ maxWidth: '430px', margin: '0 auto 20px', fontSize: '0.9rem', lineHeight: 1.55 }}>
            आता नवीन JSON फॉरमॅटमध्ये (<code>subject, chapter, topic, difficulty, correct_answer</code>) टेस्ट बनवून सोडवा — प्रत्येक प्रश्नाची अचूक माहिती व 3-7-21 रिव्हिजन येथे आपोआप तयार होईल!
          </p>
          <div className="cgl-row-gap-sm" style={{ justifyContent: 'center' }}>
            <button type="button" onClick={() => navigate('/test-maker')} className="cgl-btn-primary">
              <FiPlusCircle size={15} /> Create JSON Test
            </button>
            <button type="button" onClick={() => navigate('/practice')} className="cgl-btn-ghost">
              <FiBookOpen size={15} /> Solve Test
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Compact 3-button Period Filter */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ display: 'inline-flex', gap: '6px', padding: '4px', borderRadius: '12px', background: 'var(--glass-bg)', border: '1px solid var(--border-color)' }}>
              {[
                { key: 'today', label: 'Today' },
                { key: '7d', label: '7 Days' },
                { key: 'all', label: 'All Time' }
              ].map(opt => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setRange(opt.key)}
                  className="cgl-btn-chip"
                  style={
                    range === opt.key
                      ? { background: 'var(--accent-primary)', color: '#fff', borderColor: 'var(--accent-primary)', fontWeight: 800 }
                      : { border: 'none', background: 'transparent' }
                  }
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <span className="cgl-muted-sm">
              {range === 'today' ? 'Fakt aajcha data' : range === '7d' ? 'Magil 7 divasancha data' : 'Sarva ekatrit (All-Time) data'}
              {report.total === 0 ? ' • Ya kalavadhit test nahi' : ''}
            </span>
          </div>

          {/* 1. Core Summary KPIs */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
            <div className="cgl-kpi-card">
              <div className="cgl-kpi-icon" style={{ background: report.overallMastery.bg, color: report.overallMastery.color }}>
                <FiBarChart2 size={22} />
              </div>
              <div>
                <div className="cgl-kpi-label">Overall Accuracy</div>
                <div className="cgl-kpi-value" style={{ color: report.overallMastery.color }}>{report.overallAccuracy}%</div>
                <div className="cgl-kpi-sub">{report.overallMastery.tier} • {report.overallMastery.action}</div>
              </div>
            </div>

            <div className="cgl-kpi-card">
              <div className="cgl-kpi-icon" style={{ background: 'rgba(59,130,246,0.14)', color: '#3b82f6' }}>
                <FiCheckCircle size={22} />
              </div>
              <div>
                <div className="cgl-kpi-label">Attempt Rate</div>
                <div className="cgl-kpi-value">{report.attemptRate}%</div>
                <div className="cgl-kpi-sub">Sodle: {report.skipped} • Tukke: {report.tukkaCount}</div>
              </div>
            </div>

            <div className="cgl-kpi-card">
              <div className="cgl-kpi-icon" style={{ background: 'rgba(245,158,11,0.14)', color: '#f59e0b' }}>
                <FiClock size={22} />
              </div>
              <div>
                <div className="cgl-kpi-label">Avg Speed / Question</div>
                <div className="cgl-kpi-value">{report.avgSpeedSec}s</div>
                <div className="cgl-kpi-sub">{report.avgSpeedSec <= 36 ? 'Chhan veg (CGL ready)' : report.avgSpeedSec <= 50 ? 'Madhyam veg' : 'Vel kami kara'}</div>
              </div>
            </div>

            <div className="cgl-kpi-card">
              <div className="cgl-kpi-icon" style={{ background: report.trendDelta !== null && report.trendDelta < 0 ? 'rgba(239,68,68,0.14)' : 'rgba(16,185,129,0.14)', color: report.trendDelta !== null && report.trendDelta < 0 ? '#ef4444' : '#10b981' }}>
                {report.trendDelta !== null && report.trendDelta < 0 ? <FiTrendingDown size={22} /> : <FiTrendingUp size={22} />}
              </div>
              <div>
                <div className="cgl-kpi-label">Aaj vs Kal</div>
                <div className="cgl-kpi-value" style={{ fontSize: '1.35rem', color: report.trendDelta !== null && report.trendDelta < 0 ? '#ef4444' : '#10b981' }}>
                  {report.trendDelta === null ? 'Day 1' : (report.trendDelta >= 0 ? `+${report.trendDelta}% ↑` : `${report.trendDelta}% ↓`)}
                </div>
                <div className="cgl-kpi-sub">Total Qs: {report.total} (✓{report.correct} ✗{report.wrong})</div>
              </div>
            </div>
          </div>

          {/* 2. Rule Legend Pill Bar */}
          <div className="cgl-card-elevated" style={{ padding: '14px 20px', display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center', justifyContent: 'space-between' }}>
            <strong style={{ fontSize: '0.85rem' }}>📏 Niyam (Study Rule):</strong>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', fontSize: '0.8rem', fontWeight: 700 }}>
              <span style={{ padding: '5px 12px', borderRadius: '999px', background: 'rgba(16,185,129,0.14)', color: '#10b981' }}>
                80%+ : Strong → Fakt revision
              </span>
              <span style={{ padding: '5px 12px', borderRadius: '999px', background: 'rgba(245,158,11,0.14)', color: '#f59e0b' }}>
                60%–80% : Medium → Prashna practice
              </span>
              <span style={{ padding: '5px 12px', borderRadius: '999px', background: 'rgba(239,68,68,0.14)', color: '#ef4444' }}>
                &lt; 60% : Weak → Pahile concept parat shik
              </span>
            </div>
          </div>

          {/* 3. 3-7-21 Wrong Questions Re-Ask Queue */}
          <div className="cgl-card-elevated" style={{ borderLeft: '4px solid #7c3aed' }}>
            <div className="cgl-editor-header" style={{ marginBottom: '10px' }}>
              <div>
                <div className="cgl-section-label" style={{ marginBottom: '2px' }}>
                  <FiRefreshCw color="#7c3aed" /> 3 • 7 • 21 Divas Wrong Question Revision
                </div>
                <div className="cgl-muted-sm">
                  Aaj vicharayche (Due): <strong>{report.dueReask.length}</strong> • Pudhe yenare (Queue): <strong>{report.upcomingReask.length}</strong>
                </div>
              </div>
              {report.dueReask.length > 0 && (
                <button
                  type="button"
                  onClick={() => handleStartReaskTest(report.dueReask, '3-7-21 Due Revision')}
                  className="cgl-btn-primary"
                >
                  <FiPlay size={14} /> Aajchi Revision Test ({report.dueReask.length})
                </button>
              )}
              {report.dueReask.length === 0 && report.upcomingReask.length > 0 && (
                <button
                  type="button"
                  onClick={() => handleStartReaskTest(report.upcomingReask, 'Queue Practice')}
                  className="cgl-btn-ghost"
                >
                  <FiPlay size={14} /> Early Practice ({report.upcomingReask.length})
                </button>
              )}
            </div>
            {report.dueReask.length === 0 && (
              <div className="cgl-muted-sm">
                {report.upcomingReask.length > 0
                  ? `Chuklele ${report.upcomingReask.length} prashna 3 / 7 / 21 divsani ithe aapoaap yetil!`
                  : 'Chhan! Sadhya konatahi chuklela prashna pending nahi.'}
              </div>
            )}
          </div>

          {/* 4. Subject Accuracy & Daily Graph */}
          <div className="cgl-form-grid">
            <div className="cgl-card-elevated">
              <div className="cgl-section-label">📚 Subject Accuracy (Kami aadhi)</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {report.subjectRows.map(s => (
                  <div key={s.name}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '5px', gap: '8px', flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: '0.9rem' }}>{s.name}</strong>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)' }}>⏱ {s.avgSec}s/Q</span>
                        <span style={{ padding: '2px 8px', borderRadius: '999px', fontSize: '0.7rem', fontWeight: 800, background: s.mastery.bg, color: s.mastery.color }}>
                          {s.attempted === 0 ? s.mastery.tier : `${s.accuracy}% • ${s.mastery.tier}`}
                        </span>
                      </div>
                    </div>
                    <div className="cgl-progress-track" style={{ marginTop: 0 }}>
                      <div className="cgl-progress-fill" style={{ width: `${s.accuracy || 0}%`, background: s.mastery.color }} />
                    </div>
                    <div className="cgl-muted-sm" style={{ marginTop: '3px' }}>
                      → {s.mastery.action} (✓{s.correct} ✗{s.wrong} ⏭{s.skipped})
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="cgl-card-elevated">
              <div className="cgl-section-label">📈 Daily Graph (Aaj vs Kal)</div>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: '10px', height: '180px', paddingTop: '14px' }}>
                {report.dailySeries.map(d => {
                  const pct = Math.max(8, d.accuracy);
                  const col = d.accuracy >= 80 ? '#10b981' : d.accuracy >= 60 ? '#f59e0b' : '#ef4444';
                  return (
                    <div
                      key={d.date}
                      title={`${d.date}: ${d.accuracy}% (${d.correct}/${d.attempted})`}
                      style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', height: '100%', gap: '6px' }}
                    >
                      <span style={{ fontSize: '0.7rem', fontWeight: 800, color: col }}>{d.accuracy}%</span>
                      <div style={{ width: '100%', maxWidth: '38px', height: `${pct}%`, background: `linear-gradient(180deg, ${col}, ${col}99)`, borderRadius: '8px 8px 4px 4px' }} />
                      <span className="cgl-muted-sm" style={{ fontSize: '0.66rem' }}>{d.shortDate}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 5. Chapter Accuracy Table (Exact Strong / Medium / Weak Rule!) */}
          <div className="cgl-card-elevated">
            <div className="cgl-section-label">🧩 Chapter Accuracy (Konta topic kacha ahe)</div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
                <thead>
                  <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)', fontSize: '0.76rem', textTransform: 'uppercase' }}>
                    <th style={{ padding: '10px 8px' }}>Subject / Chapter</th>
                    <th style={{ padding: '10px 8px' }}>Accuracy</th>
                    <th style={{ padding: '10px 8px' }}>Vel</th>
                    <th style={{ padding: '10px 8px' }}>Attempt</th>
                    <th style={{ padding: '10px 8px' }}>Status & Action</th>
                  </tr>
                </thead>
                <tbody>
                  {report.chapterRows.map(ch => (
                    <tr key={ch.key} style={{ borderBottom: '1px solid var(--border-color)' }}>
                      <td style={{ padding: '12px 8px' }}>
                        <strong>{ch.chapter}</strong>
                        <div className="cgl-muted-sm" style={{ fontSize: '0.72rem' }}>{ch.subject}</div>
                      </td>
                      <td style={{ padding: '12px 8px', fontWeight: 800, color: ch.mastery.color }}>
                        {ch.attempted === 0 ? '—' : `${ch.accuracy}%`}
                      </td>
                      <td style={{ padding: '12px 8px', color: 'var(--text-secondary)' }}>
                        {ch.avgSec}s/Q
                      </td>
                      <td style={{ padding: '12px 8px', color: 'var(--text-secondary)' }}>
                        ✓{ch.correct} ✗{ch.wrong} ⏭{ch.skipped}
                      </td>
                      <td style={{ padding: '12px 8px' }}>
                        <span style={{ padding: '3px 9px', borderRadius: '999px', fontSize: '0.72rem', fontWeight: 800, background: ch.mastery.bg, color: ch.mastery.color }}>
                          {ch.mastery.tier} • {ch.mastery.action}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 6. Error Type Breakdown & Wrong Question Tagging */}
          {report.wrongAttempts.length > 0 && (
            <div className="cgl-card-elevated">
              <div className="cgl-editor-header">
                <div className="cgl-section-label" style={{ marginBottom: 0 }}>
                  <FiAlertTriangle color="#ef4444" /> Chukicha Prakar Tag Kara ({report.wrongAttempts.length})
                </div>
                {report.wrongAttempts.length > 8 && (
                  <button type="button" onClick={() => setShowAllWrong(v => !v)} className="cgl-btn-chip">
                    {showAllWrong ? 'Kmi dakhva' : `Sarva (${report.wrongAttempts.length}) paha`}
                  </button>
                )}
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '14px' }}>
                {ERROR_TYPES.map(et => (
                  <span key={et} className="cgl-subject-tag" style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--danger)' }}>
                    {et}: {report.errorCounts[et]}
                  </span>
                ))}
              </div>

              <div className="cgl-preview-list" style={{ marginTop: 0 }}>
                {visibleWrong.map((w) => (
                  <div key={w.id} className="cgl-preview-item">
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '8px', alignItems: 'center' }}>
                      <span className="cgl-subject-tag">{w.subject} • {w.chapter}</span>
                      {w.topic && w.topic !== w.chapter && <span className="cgl-muted-sm">{w.topic}</span>}
                      {w.date && (
                        <span
                          title={w.testTitle || ''}
                          className="cgl-muted-sm"
                          style={{ padding: '2px 8px', borderRadius: '999px', background: 'var(--glass-bg)', border: '1px solid var(--border-color)', fontSize: '0.72rem', fontWeight: 700 }}
                        >
                          📅 {formatShortDate(w.date)}
                        </span>
                      )}
                      <span className="cgl-muted-sm" style={{ marginLeft: 'auto', fontWeight: 700 }}>
                        {w.difficulty} • ⏱ {w.timeSeconds}s
                      </span>
                    </div>

                    <div className="cgl-preview-q">{w.question}</div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '8px' }}>
                      <div style={{ padding: '8px 11px', borderRadius: '9px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', fontSize: '0.82rem', color: '#ef4444' }}>
                        <strong>Tuza answer:</strong> {w.yourAnswer}
                      </div>
                      <div style={{ padding: '8px 11px', borderRadius: '9px', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)', fontSize: '0.82rem', color: '#10b981' }}>
                        <strong>Barobar:</strong> {w.correctAnswer}
                      </div>
                    </div>

                    {w.explanation && (
                      <div className="cgl-muted-sm" style={{ marginTop: '8px', lineHeight: 1.45 }}>
                        💡 {w.explanation}
                      </div>
                    )}

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '10px', alignItems: 'center' }}>
                      <span className="cgl-muted-sm" style={{ fontSize: '0.72rem' }}>Chukicha prakar:</span>
                      {ERROR_TYPES.map(et => {
                        const active = w.errorType === et;
                        return (
                          <button
                            key={et}
                            type="button"
                            onClick={() => handleTagError(w.id, et)}
                            className="cgl-btn-chip"
                            style={active ? { background: 'var(--danger)', color: '#fff', borderColor: 'var(--danger)' } : { fontSize: '0.72rem', padding: '4px 9px' }}
                          >
                            {et}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Analytics;

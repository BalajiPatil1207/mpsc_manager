import React, { useMemo, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FiCheckCircle,
  FiTarget,
  FiBookOpen,
  FiPlusCircle,
  FiBarChart2,
  FiLayers,
  FiAward,
  FiPlay
} from 'react-icons/fi';
import { getMicroSyllabusStats } from '../utils/syllabusTracker';

const loadAnalyticsData = () => {
  let history = [];
  try {
    const raw = JSON.parse(localStorage.getItem('mpsc_test_history') || '[]');
    if (Array.isArray(raw)) history = raw;
  } catch {}

  const syllabus = getMicroSyllabusStats('SSC_CGL_TIER1');

  const totalTests = history.length;
  let totalCorrect = 0;
  let totalWrong = 0;
  let totalSkipped = 0;
  let accSum = 0;
  let totalPenalty = 0;
  const bySubject = {};

  history.forEach(t => {
    const c = Number(t.correctCount) || 0;
    const w = Number(t.wrongCount) || 0;
    const u = Number(t.unattemptedCount) || 0;
    const acc = Number(t.accuracy) || 0;

    totalCorrect += c;
    totalWrong += w;
    totalSkipped += u;
    accSum += acc;
    totalPenalty += Number(t.penaltyScore) || 0;

    const sub = (t.subject || 'SSC CGL').trim();
    if (!bySubject[sub]) {
      bySubject[sub] = { subject: sub, tests: 0, correct: 0, wrong: 0, accSum: 0 };
    }
    bySubject[sub].tests += 1;
    bySubject[sub].correct += c;
    bySubject[sub].wrong += w;
    bySubject[sub].accSum += acc;
  });

  const avgAccuracy = totalTests > 0 ? Math.round(accSum / totalTests) : 0;

  const subjectRows = Object.values(bySubject)
    .map(s => ({
      ...s,
      avgAcc: Math.round(s.accSum / s.tests)
    }))
    .sort((a, b) => b.avgAcc - a.avgAcc);

  const recentTrend = [...history].slice(0, 8).reverse();

  return {
    history,
    totalTests,
    avgAccuracy,
    totalCorrect,
    totalWrong,
    totalSkipped,
    totalPenalty: Number(totalPenalty.toFixed(2)),
    subjectRows,
    recentTrend,
    syllabus
  };
};

const getAccColor = (acc) => {
  if (acc >= 75) return '#10b981';
  if (acc >= 50) return '#f59e0b';
  return '#ef4444';
};

const Analytics = () => {
  const navigate = useNavigate();
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const refresh = () => setTick(t => t + 1);
    window.addEventListener('storage', refresh);
    window.addEventListener('mpsc_test_submitted', refresh);
    return () => {
      window.removeEventListener('storage', refresh);
      window.removeEventListener('mpsc_test_submitted', refresh);
    };
  }, []);

  const data = useMemo(() => loadAnalyticsData(), [tick]);

  return (
    <div className="cgl-page">
      {/* Clean Header */}
      <div className="cgl-hero-header">
        <div>
          <span className="cgl-eyebrow">PERFORMANCE REPORT</span>
          <h1 className="cgl-page-title">ॲनालिसिस</h1>
          <p className="cgl-page-subtitle">
            अचूकता, विषयनिहाय प्रगती आणि अलीकडील टेस्टचा स्वच्छ आढावा.
          </p>
        </div>

        <div className="cgl-header-actions">
          <button type="button" onClick={() => navigate('/practice')} className="cgl-btn-ghost">
            <FiBookOpen size={14} /> टेस्ट सोडवा
          </button>
          <button type="button" onClick={() => navigate('/mock')} className="cgl-btn-primary">
            <FiTarget size={14} /> साप्ताहिक मॉक
          </button>
        </div>
      </div>

      {/* 4 Crisp KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '14px' }}>
        <div className="cgl-kpi-card">
          <div className="cgl-kpi-icon" style={{ background: 'rgba(59,130,246,0.13)', color: '#3b82f6' }}>
            <FiAward size={21} />
          </div>
          <div>
            <div className="cgl-kpi-label">सोडवलेल्या टेस्ट</div>
            <div className="cgl-kpi-value">{data.totalTests}</div>
            <div className="cgl-kpi-sub">एकूण सराव</div>
          </div>
        </div>

        <div className="cgl-kpi-card">
          <div
            className="cgl-kpi-icon"
            style={{
              background: `${getAccColor(data.avgAccuracy)}20`,
              color: getAccColor(data.avgAccuracy)
            }}
          >
            <FiBarChart2 size={21} />
          </div>
          <div>
            <div className="cgl-kpi-label">सरासरी अचूकता</div>
            <div className="cgl-kpi-value">{data.avgAccuracy}%</div>
            <div className="cgl-kpi-sub">
              {data.avgAccuracy >= 75 ? 'उत्तम प्रगती' : data.avgAccuracy >= 50 ? 'चांगली सुरुवात' : data.totalTests > 0 ? 'सराव वाढवा' : 'अजून डेटा नाही'}
            </div>
          </div>
        </div>

        <div className="cgl-kpi-card">
          <div className="cgl-kpi-icon" style={{ background: 'rgba(16,185,129,0.14)', color: '#10b981' }}>
            <FiCheckCircle size={21} />
          </div>
          <div>
            <div className="cgl-kpi-label">बरोबर / चुकीचे</div>
            <div className="cgl-kpi-value" style={{ fontSize: '1.35rem' }}>
              <span style={{ color: '#10b981' }}>{data.totalCorrect}</span>
              <span style={{ color: 'var(--text-muted)', margin: '0 6px', fontWeight: 500 }}>/</span>
              <span style={{ color: '#ef4444' }}>{data.totalWrong}</span>
            </div>
            <div className="cgl-kpi-sub">निगेटिव्ह: -{data.totalPenalty}</div>
          </div>
        </div>

        <div className="cgl-kpi-card clickable" onClick={() => navigate('/')}>
          <div className="cgl-kpi-icon" style={{ background: 'rgba(249,115,22,0.13)', color: '#f97316' }}>
            <FiLayers size={21} />
          </div>
          <div>
            <div className="cgl-kpi-label">अभ्यासक्रम पूर्ण</div>
            <div className="cgl-kpi-value">{data.syllabus.overallPercent}%</div>
            <div className="cgl-kpi-sub">{data.syllabus.studiedCount} / {data.syllabus.totalSubtopics} घटक</div>
          </div>
        </div>
      </div>

      {data.totalTests === 0 ? (
        <div className="cgl-card-elevated" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <div style={{
            width: '62px',
            height: '62px',
            borderRadius: '18px',
            background: 'rgba(99,102,241,0.12)',
            color: '#6366f1',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 14px'
          }}>
            <FiBarChart2 size={28} />
          </div>
          <h2 style={{ margin: '0 0 8px', fontSize: '1.2rem', fontWeight: 800 }}>
            अजून एकही टेस्ट सोडवलेली नाही
          </h2>
          <p className="cgl-muted-sm" style={{ maxWidth: '380px', margin: '0 auto 20px', fontSize: '0.88rem', lineHeight: 1.5 }}>
            तुम्ही पहिली SSC CGL टेस्ट सोडवताच तुमचा अचूकता ग्राफ, विषयनिहाय प्रगती आणि इतिहास येथे स्वच्छपणे दिसेल.
          </p>
          <div className="cgl-row-gap-sm" style={{ justifyContent: 'center' }}>
            <button type="button" onClick={() => navigate('/test-maker')} className="cgl-btn-primary">
              <FiPlusCircle size={15} /> JSON टेस्ट बनवा
            </button>
            <button type="button" onClick={() => navigate('/practice')} className="cgl-btn-ghost">
              <FiBookOpen size={15} /> टेस्ट सोडवा
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Two clean side-by-side cards: Trend & Subject Breakdown */}
          <div className="cgl-form-grid">
            {/* Simple Accuracy Trend Bars */}
            <div className="cgl-card-elevated">
              <div className="cgl-section-label">📈 अलीकडील अचूकता ट्रेंड</div>
              <div style={{
                display: 'flex',
                alignItems: 'flex-end',
                gap: '10px',
                height: '170px',
                paddingTop: '14px',
                paddingBottom: '6px'
              }}>
                {data.recentTrend.map((item, idx) => {
                  const pct = Math.max(8, Math.min(100, Number(item.accuracy) || 0));
                  const color = getAccColor(pct);
                  return (
                    <div
                      key={idx}
                      title={`${item.title}: ${item.accuracy}%`}
                      style={{
                        flex: 1,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'flex-end',
                        height: '100%',
                        gap: '6px'
                      }}
                    >
                      <span style={{ fontSize: '0.7rem', fontWeight: 700, color }}>
                        {Math.round(Number(item.accuracy) || 0)}%
                      </span>
                      <div style={{
                        width: '100%',
                        maxWidth: '42px',
                        height: `${pct}%`,
                        background: `linear-gradient(180deg, ${color}, ${color}99)`,
                        borderRadius: '8px 8px 4px 4px',
                        transition: 'height 0.3s ease'
                      }} />
                      <span className="cgl-muted-sm" style={{ fontSize: '0.68rem' }}>T{idx + 1}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Subject-wise Accuracy */}
            <div className="cgl-card-elevated">
              <div className="cgl-section-label">📚 विषयनिहाय अचूकता</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {data.subjectRows.map(sub => {
                  const color = getAccColor(sub.avgAcc);
                  return (
                    <div key={sub.subject}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                        <span style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                          {sub.subject}
                        </span>
                        <span style={{ fontSize: '0.82rem', fontWeight: 800, color }}>
                          {sub.avgAcc}% <span className="cgl-muted-sm" style={{ fontWeight: 500 }}>({sub.tests} टेस्ट)</span>
                        </span>
                      </div>
                      <div className="cgl-progress-track" style={{ marginTop: 0 }}>
                        <div className="cgl-progress-fill" style={{ width: `${sub.avgAcc}%`, background: color }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Clean Recent Test History */}
          <div className="cgl-card-elevated">
            <div className="cgl-section-label">🕒 अलीकडील टेस्ट इतिहास ({data.history.length})</div>
            <div className="cgl-target-list">
              {data.history.slice(0, 10).map((item, idx) => {
                const color = getAccColor(Number(item.accuracy) || 0);
                return (
                  <div
                    key={idx}
                    style={{
                      padding: '13px 16px',
                      borderRadius: '12px',
                      border: '1px solid var(--border-color)',
                      background: 'var(--glass-bg)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '10px'
                    }}
                  >
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--text-primary)' }}>
                        {item.title || 'SSC CGL Test'}
                      </div>
                      <div className="cgl-target-meta">
                        <span className="cgl-subject-tag">{item.subject || 'SSC CGL'}</span>
                        <span>{item.date || ''}</span>
                        <span>•</span>
                        <span>✓ {item.correctCount || 0}  ✗ {item.wrongCount || 0}</span>
                      </div>
                    </div>

                    <div className="cgl-row-gap-sm">
                      <span style={{
                        padding: '5px 11px',
                        borderRadius: '999px',
                        background: `${color}1a`,
                        color,
                        fontWeight: 800,
                        fontSize: '0.8rem'
                      }}>
                        {item.score}/{item.maxScore} ({Math.round(Number(item.accuracy) || 0)}%)
                      </span>
                      {item.testId && (
                        <button
                          type="button"
                          onClick={() => navigate(`/test/${item.testId}`)}
                          className="cgl-btn-chip"
                          title="पुन्हा सोडवा"
                        >
                          <FiPlay size={12} /> उघडा
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Analytics;

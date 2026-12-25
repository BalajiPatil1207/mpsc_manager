import React, { useMemo, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FiCheckCircle,
  FiTarget,
  FiBookOpen,
  FiPlusCircle,
  FiBarChart2,
  FiClock,
  FiAlertTriangle,
  FiPlay,
  FiXCircle
} from 'react-icons/fi';
import {
  getTestCounts,
  getWeakTopicsSummary,
  ERROR_REASON_OPTIONS,
  getErrorReasonsMap,
  setQuestionErrorReason,
  getErrorReasonCounts,
  createWrongQuestionsRetryTest
} from '../utils/dailyTargets';
import { toast } from 'react-hot-toast';

const getSpeedMeta = (sec) => {
  if (!sec || sec <= 0) return null;
  if (sec <= 36) return { label: `${sec}s/Q छान वेग`, color: '#10b981' };
  if (sec <= 50) return { label: `${sec}s/Q मध्यम`, color: '#f59e0b' };
  return { label: `${sec}s/Q वेळ जास्त`, color: '#ef4444' };
};

const loadAnalyticsData = () => {
  let history = [];
  try {
    const raw = JSON.parse(localStorage.getItem('mpsc_test_history') || '[]');
    if (Array.isArray(raw)) history = raw;
  } catch {}

  const counts = getTestCounts();
  const weakData = getWeakTopicsSummary();

  const totalTests = history.length;
  let totalCorrect = 0;
  let totalWrong = 0;
  let accSum = 0;
  let totalPenalty = 0;
  let speedSum = 0;
  let speedCount = 0;
  const bySubject = {};

  history.forEach(t => {
    const c = Number(t.correctCount) || 0;
    const w = Number(t.wrongCount) || 0;
    const acc = Number(t.accuracy) || 0;
    totalCorrect += c;
    totalWrong += w;
    accSum += acc;
    totalPenalty += Number(t.penaltyScore) || 0;
    if (Number(t.avgSecondsPerQ) > 0) {
      speedSum += Number(t.avgSecondsPerQ);
      speedCount++;
    }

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
  const avgSecPerQ = speedCount > 0 ? Math.round(speedSum / speedCount) : 0;
  const subjectRows = Object.values(bySubject)
    .map(s => ({ ...s, avgAcc: Math.round(s.accSum / s.tests) }))
    .sort((a, b) => a.avgAcc - b.avgAcc); // Weakest first so user sees what needs work!

  const recentTrend = [...history].slice(0, 8).reverse();

  return {
    history,
    counts,
    totalTests,
    avgAccuracy,
    avgSecPerQ,
    totalCorrect,
    totalWrong,
    totalPenalty: Number(totalPenalty.toFixed(2)),
    subjectRows,
    recentTrend,
    weakTopics: weakData.weakTopics,
    recentWrong: weakData.recentWrong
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
  const [showAllWrong, setShowAllWrong] = useState(false);
  const [reasonMap, setReasonMap] = useState(() => getErrorReasonsMap());

  useEffect(() => {
    const refresh = () => {
      setTick(t => t + 1);
      setReasonMap(getErrorReasonsMap());
    };
    window.addEventListener('storage', refresh);
    window.addEventListener('mpsc_test_submitted', refresh);
    return () => {
      window.removeEventListener('storage', refresh);
      window.removeEventListener('mpsc_test_submitted', refresh);
    };
  }, []);

  const data = useMemo(() => loadAnalyticsData(), [tick]);
  const visibleWrong = showAllWrong ? data.recentWrong : data.recentWrong.slice(0, 5);
  const reasonCounts = useMemo(() => getErrorReasonCounts(data.recentWrong), [data.recentWrong, reasonMap]);
  const retryableCount = data.recentWrong.filter(w => Array.isArray(w.options) && w.options.length >= 2).length;

  const handleSetReason = (questionText, reason) => {
    const updated = setQuestionErrorReason(questionText, reason);
    setReasonMap({ ...updated });
  };

  const handleRetryWrong = () => {
    const retryTest = createWrongQuestionsRetryTest(data.recentWrong);
    if (!retryTest) {
      return toast.error('नवीन टेस्ट सोडवल्यानंतर चुकलेल्या प्रश्नांची थेट टेस्ट तयार होईल!');
    }
    toast.success(`🎯 ${retryTest.questions.length} चुकलेल्या प्रश्नांची टेस्ट सुरू होत आहे!`);
    navigate(`/test/${retryTest.id}`);
  };

  return (
    <div className="cgl-page">
      {/* Clean Header */}
      <div className="cgl-hero-header accent-violet">
        <div>
          <span className="cgl-eyebrow">MAJHE KY CHUKTEY? • ANALYSIS</span>
          <h1 className="cgl-page-title">ॲनालिसिस</h1>
          <p className="cgl-page-subtitle">
            कोणता टॉपिक कच्चा आहे, किती टेस्ट बाकी आहेत आणि तुमचं नक्की काय चुकतंय ते एकाच ठिकाणी.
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
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
        <div className="cgl-kpi-card clickable" onClick={() => navigate('/practice')}>
          <div className="cgl-kpi-icon" style={{ background: 'rgba(16,185,129,0.14)', color: '#10b981' }}>
            <FiCheckCircle size={21} />
          </div>
          <div>
            <div className="cgl-kpi-label">सोडवलेल्या टेस्ट</div>
            <div className="cgl-kpi-value" style={{ color: '#10b981' }}>{data.counts.solved}</div>
            <div className="cgl-kpi-sub">एकूण: {data.counts.total}</div>
          </div>
        </div>

        <div className="cgl-kpi-card clickable" onClick={() => navigate('/practice')}>
          <div className="cgl-kpi-icon" style={{ background: 'rgba(245,158,11,0.14)', color: '#f59e0b' }}>
            <FiClock size={21} />
          </div>
          <div>
            <div className="cgl-kpi-label">बाकी टेस्ट</div>
            <div className="cgl-kpi-value" style={{ color: '#f59e0b' }}>{data.counts.unsolved}</div>
            <div className="cgl-kpi-sub">सोडवायच्या बाकी</div>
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
              {data.avgSecPerQ > 0 ? `⚡ ${data.avgSecPerQ}s/Q` : data.totalTests > 0 ? 'सराव सुरू' : 'डेटा नाही'}
            </div>
          </div>
        </div>

        <div className="cgl-kpi-card">
          <div className="cgl-kpi-icon" style={{ background: 'rgba(239,68,68,0.12)', color: '#ef4444' }}>
            <FiXCircle size={21} />
          </div>
          <div>
            <div className="cgl-kpi-label">बरोबर / चुकीचे</div>
            <div className="cgl-kpi-value" style={{ fontSize: '1.3rem' }}>
              <span style={{ color: '#10b981' }}>{data.totalCorrect}</span>
              <span style={{ color: 'var(--text-muted)', margin: '0 6px', fontWeight: 500 }}>/</span>
              <span style={{ color: '#ef4444' }}>{data.totalWrong}</span>
            </div>
            <div className="cgl-kpi-sub">निगेटिव्ह: -{data.totalPenalty}</div>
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
          <p className="cgl-muted-sm" style={{ maxWidth: '400px', margin: '0 auto 20px', fontSize: '0.88rem', lineHeight: 1.5 }}>
            पहिली टेस्ट सोडवताच कोणता टॉपिक कच्चा आहे आणि तुमचं काय चुकतंय ते येथे स्पष्ट दिसेल.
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
          {/* 1. WEAK TOPICS: कोणता टॉपिक कच्चा आहे? */}
          <div className="cgl-card-elevated">
            <div className="cgl-section-label">
              <FiAlertTriangle color="#ef4444" /> कोणता टॉपिक / अभ्यास कच्चा आहे?
            </div>
            {data.weakTopics.length === 0 ? (
              <div style={{
                padding: '16px',
                borderRadius: '12px',
                background: 'rgba(16,185,129,0.08)',
                color: '#10b981',
                fontWeight: 700,
                fontSize: '0.9rem'
              }}>
                🎉 छान! सध्या कोणताही टॉपिक 70% पेक्षा कमी नाही. सराव सुरू ठेवा!
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '12px' }}>
                {data.weakTopics.map(wt => {
                  const color = getAccColor(wt.avgAcc);
                  return (
                    <div
                      key={wt.key}
                      style={{
                        padding: '14px 16px',
                        borderRadius: '14px',
                        border: `1px solid ${color}44`,
                        background: `${color}0d`,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                        <span className="cgl-subject-tag">{wt.subject}</span>
                        <span style={{ fontWeight: 800, fontSize: '0.88rem', color }}>{wt.avgAcc}%</span>
                      </div>
                      <div style={{ fontWeight: 700, fontSize: '0.94rem', color: 'var(--text-primary)' }}>
                        {wt.topic}
                      </div>
                      <div className="cgl-muted-sm">
                        ✗ {wt.wrong} चुकीचे • ✓ {wt.correct} बरोबर ({wt.tests} टेस्ट)
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate('/test-maker', { state: { defaultSubject: wt.subject } })}
                        className="cgl-btn-chip"
                        style={{ width: 'fit-content', marginTop: '2px' }}
                      >
                        <FiPlusCircle size={12} /> या विषयाची टेस्ट बनवा
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 2. Trend & Subject Accuracy side by side */}
          <div className="cgl-form-grid">
            <div className="cgl-card-elevated">
              <div className="cgl-section-label">📈 अलीकडील अचूकता ट्रेंड</div>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: '10px', height: '165px', paddingTop: '14px' }}>
                {data.recentTrend.map((item, idx) => {
                  const pct = Math.max(8, Math.min(100, Number(item.accuracy) || 0));
                  const color = getAccColor(pct);
                  return (
                    <div
                      key={idx}
                      title={`${item.title}: ${item.accuracy}%`}
                      style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', height: '100%', gap: '6px' }}
                    >
                      <span style={{ fontSize: '0.7rem', fontWeight: 700, color }}>{Math.round(Number(item.accuracy) || 0)}%</span>
                      <div style={{ width: '100%', maxWidth: '40px', height: `${pct}%`, background: `linear-gradient(180deg, ${color}, ${color}99)`, borderRadius: '8px 8px 4px 4px' }} />
                      <span className="cgl-muted-sm" style={{ fontSize: '0.68rem' }}>T{idx + 1}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="cgl-card-elevated">
              <div className="cgl-section-label">📚 विषयनिहाय अचूकता (कच्चे आधी)</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {data.subjectRows.map(sub => {
                  const color = getAccColor(sub.avgAcc);
                  return (
                    <div key={sub.subject}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                        <span style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-primary)' }}>{sub.subject}</span>
                        <span style={{ fontSize: '0.82rem', fontWeight: 800, color }}>
                          {sub.avgAcc}% <span className="cgl-muted-sm" style={{ fontWeight: 500 }}>({sub.wrong} चुका)</span>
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

          {/* 3. MAJHE KY CHUKTEY?: Recent Wrong Questions + Error Reason Chips + 1-Click Retry */}
          {data.recentWrong.length > 0 && (
            <div className="cgl-card-elevated">
              <div className="cgl-editor-header">
                <div className="cgl-section-label" style={{ marginBottom: 0 }}>
                  ❌ तुमचे चुकलेले प्रश्न ({data.recentWrong.length})
                </div>
                <div className="cgl-row-gap-sm">
                  {retryableCount > 0 && (
                    <button
                      type="button"
                      onClick={handleRetryWrong}
                      className="cgl-btn-primary"
                      style={{ padding: '7px 14px', fontSize: '0.8rem' }}
                    >
                      <FiPlay size={12} /> यांची टेस्ट घ्या ({retryableCount})
                    </button>
                  )}
                  {data.recentWrong.length > 5 && (
                    <button
                      type="button"
                      onClick={() => setShowAllWrong(v => !v)}
                      className="cgl-btn-chip"
                    >
                      {showAllWrong ? 'कमी दाखवा' : `सर्व (${data.recentWrong.length}) पहा`}
                    </button>
                  )}
                </div>
              </div>

              {/* Quick Error Reason Summary */}
              {(reasonCounts['संकल्पना चूक'] > 0 || reasonCounts['घाई झाली'] > 0 || reasonCounts['वाचायला चूक'] > 0) && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '12px', fontSize: '0.78rem' }}>
                  {ERROR_REASON_OPTIONS.map(r => (
                    <span key={r} className="cgl-subject-tag" style={{ background: 'rgba(239,68,68,0.1)', color: 'var(--danger)' }}>
                      {r}: {reasonCounts[r]}
                    </span>
                  ))}
                </div>
              )}

              <div className="cgl-preview-list" style={{ marginTop: 0 }}>
                {visibleWrong.map((wq, idx) => {
                  const normKey = (wq.question || '').trim().toLowerCase().replace(/\s+/g, ' ');
                  const activeReason = reasonMap[normKey];
                  return (
                    <div key={idx} className="cgl-preview-item">
                      <div className="cgl-preview-q">
                        <span className="cgl-q-num">Q{idx + 1}.</span> {wq.question}
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '8px' }}>
                        <div style={{ padding: '8px 11px', borderRadius: '9px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', fontSize: '0.82rem', color: '#ef4444' }}>
                          <strong>तुमचं उत्तर:</strong> {wq.yourAnswer || '—'}
                        </div>
                        <div style={{ padding: '8px 11px', borderRadius: '9px', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)', fontSize: '0.82rem', color: '#10b981' }}>
                          <strong>बरोबर उत्तर:</strong> {wq.correctAnswer || '—'}
                        </div>
                      </div>
                      {wq.explanation && (
                        <div className="cgl-muted-sm" style={{ marginTop: '8px', lineHeight: 1.45 }}>
                          💡 {wq.explanation}
                        </div>
                      )}
                      {/* 3 tiny Error Reason chips */}
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '10px', alignItems: 'center' }}>
                        <span className="cgl-muted-sm" style={{ fontSize: '0.72rem' }}>चूक का झाली?</span>
                        {ERROR_REASON_OPTIONS.map(r => {
                          const selected = activeReason === r;
                          return (
                            <button
                              key={r}
                              type="button"
                              onClick={() => handleSetReason(wq.question, r)}
                              className="cgl-btn-chip"
                              style={selected ? { background: 'var(--danger)', color: '#fff', borderColor: 'var(--danger)' } : { fontSize: '0.72rem', padding: '4px 9px' }}
                            >
                              {r}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 4. Recent Test History with Speed Tag (s/Q) */}
          <div className="cgl-card-elevated">
            <div className="cgl-section-label">🕒 अलीकडील टेस्ट इतिहास ({data.history.length})</div>
            <div className="cgl-target-list">
              {data.history.slice(0, 10).map((item, idx) => {
                const color = getAccColor(Number(item.accuracy) || 0);
                const speed = getSpeedMeta(Number(item.avgSecondsPerQ) || 0);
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
                      <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{item.title || 'SSC CGL Test'}</div>
                      <div className="cgl-target-meta">
                        <span className="cgl-subject-tag">{item.subject || 'SSC CGL'}</span>
                        {speed && (
                          <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '2px 7px', borderRadius: '6px', background: `${speed.color}18`, color: speed.color }}>
                            ⚡ {speed.label}
                          </span>
                        )}
                        <span>{item.date || ''}</span>
                        <span>•</span>
                        <span>✓ {item.correctCount || 0}  ✗ {item.wrongCount || 0}</span>
                      </div>
                    </div>
                    <div className="cgl-row-gap-sm">
                      <span style={{ padding: '5px 11px', borderRadius: '999px', background: `${color}1a`, color, fontWeight: 800, fontSize: '0.8rem' }}>
                        {item.score}/{item.maxScore} ({Math.round(Number(item.accuracy) || 0)}%)
                      </span>
                      {item.testId && (
                        <button type="button" onClick={() => navigate(`/test/${item.testId}`)} className="cgl-btn-chip">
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

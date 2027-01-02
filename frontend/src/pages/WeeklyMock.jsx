import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import {
  FiTarget,
  FiPlay,
  FiCheckCircle,
  FiBookOpen,
  FiPlusCircle,
  FiRefreshCw,
  FiCalendar,
  FiLayers,
  FiBarChart2,
  FiAlertTriangle,
  FiClock,
  FiChevronDown,
  FiChevronUp
} from 'react-icons/fi';
import {
  collectSolvedTestQuestions,
  getCurrentWeekKey,
  getCurrentWeekRangeLabel,
  getWeeklyMocksList,
  getThisWeekMock,
  createWeeklyMockFromSolved
} from '../utils/dailyTargets';
import {
  getWeeklyErrorSummary,
  generateWeeklyErrorTest,
  maybeAutoCreateWeeklyErrorTest
} from '../utils/weeklyErrorPool';

const WeeklyMock = () => {
  const navigate = useNavigate();
  const [remoteTests, setRemoteTests] = useState([]);
  const [loadingRemote, setLoadingRemote] = useState(false);
  const [questionCount, setQuestionCount] = useState(25);
  const [thisWeekMock, setThisWeekMock] = useState(() => getThisWeekMock());
  const [weeklyHistory, setWeeklyHistory] = useState(() => getWeeklyMocksList());
  const [poolInfo, setPoolInfo] = useState(() => collectSolvedTestQuestions([]));
  const [errorSummary, setErrorSummary] = useState(() => {
    maybeAutoCreateWeeklyErrorTest();
    return getWeeklyErrorSummary();
  });
  const [showErrorPoolList, setShowErrorPoolList] = useState(false);

  const weekKey = getCurrentWeekKey();
  const weekRange = getCurrentWeekRangeLabel();

  const refreshErrorSummary = () => {
    const autoCreated = maybeAutoCreateWeeklyErrorTest();
    if (autoCreated) {
      toast.success(`📅 १ आठवडा पूर्ण! ${autoCreated.questions.length} युनिक Wrong & Unsolved प्रश्नांची टेस्ट तयार झाली!`);
    }
    setErrorSummary(getWeeklyErrorSummary());
  };

  const refreshAll = async (manual = false) => {
    setLoadingRemote(true);
    try {
      const res = await axios.get('https://mpsc-manager.onrender.com/api/custom-tests/all', { timeout: 6000 });
      if (res.data?.success && Array.isArray(res.data.data)) {
        // collectSolvedTestQuestions strictly filters out ALL old MPSC tests via isCglFreshTest
        setRemoteTests(res.data.data);
        setPoolInfo(collectSolvedTestQuestions(res.data.data));
      }
      if (manual) toast.success('अपडेट झाले! 🔄');
    } catch {
      setPoolInfo(collectSolvedTestQuestions([]));
    } finally {
      setLoadingRemote(false);
      setThisWeekMock(getThisWeekMock());
      setWeeklyHistory(getWeeklyMocksList());
      refreshErrorSummary();
    }
  };

  useEffect(() => {
    refreshAll(false);
    const onPoolSync = () => setErrorSummary(getWeeklyErrorSummary());
    window.addEventListener('cgl_weekly_error_updated', onPoolSync);
    window.addEventListener('storage', onPoolSync);
    return () => {
      window.removeEventListener('cgl_weekly_error_updated', onPoolSync);
      window.removeEventListener('storage', onPoolSync);
    };
  }, []);

  const handleCreateWeeklyErrorNow = (force = false) => {
    const result = generateWeeklyErrorTest({ force });
    if (result.error === 'POOL_EMPTY') {
      toast.error('अजून कोणतेही Wrong किंवा Unsolved प्रश्न साठलेले नाहीत!');
      return;
    }
    if (result.error === 'WEEK_NOT_COMPLETE') {
      toast(`⏳ अजून ${result.daysRemaining} दिवस बाकी आहेत!`);
      return;
    }
    setErrorSummary(getWeeklyErrorSummary());
    toast.success(
      result.alreadyExists
        ? 'साप्ताहिक Wrong & Unsolved टेस्ट सुरू करत आहे!'
        : `✅ ${result.test.questions.length} युनिक Wrong & Unsolved प्रश्नांची टेस्ट तयार!`
    );
    navigate(`/test/${result.test.id}`);
  };

  const handleGenerateAndStart = () => {
    const result = createWeeklyMockFromSolved(questionCount, remoteTests);
    if (result.error === 'NO_SOLVED_QUESTIONS') {
      toast.error('आधी किमान १ टेस्ट सोडवा!');
      return;
    }
    setThisWeekMock(result.mock);
    setWeeklyHistory(getWeeklyMocksList());
    toast.success(
      result.alreadyExists
        ? 'साप्ताहिक मॉक सुरू करत आहे!'
        : `साप्ताहिक मॉक तयार! (${result.mock.questions.length} प्रश्न)`
    );
    navigate(`/test/${result.mock.id}`);
  };

  const getMockScoreInfo = (mockId) =>
    (poolInfo.history || []).find(h => String(h.testId) === String(mockId)) || null;

  const availableCount = poolInfo.uniqueQuestions.length;

  return (
    <div className="cgl-page">
      {/* Header */}
      <div className="cgl-hero-header accent-emerald">
        <div>
          <span className="cgl-eyebrow">WEEKLY MOCK • {weekKey}</span>
          <h1 className="cgl-page-title">आठवड्याची १ मॉक टेस्ट</h1>
          <p className="cgl-page-subtitle">
            {weekRange} — फक्त तुम्ही सोडवलेल्या टेस्टमधील प्रश्नांमधून आठवड्यातून १ खास मॉक टेस्ट.
          </p>
        </div>

        <button
          type="button"
          onClick={() => refreshAll(true)}
          disabled={loadingRemote}
          className="cgl-btn-ghost"
        >
          <FiRefreshCw size={14} className={loadingRemote ? 'spin-animation' : ''} />
          रिफ्रेश
        </button>
      </div>

      {/* KPI Row */}
      <div className="cgl-kpi-grid">
        <div className="cgl-kpi-card">
          <div className="cgl-kpi-icon" style={{ background: 'rgba(16,185,129,0.14)', color: '#10b981' }}>
            <FiTarget size={22} />
          </div>
          <div>
            <div className="cgl-kpi-label">या आठवड्याची स्थिती</div>
            <div className="cgl-kpi-value" style={{ fontSize: '1.2rem' }}>
              {thisWeekMock ? '1 / 1 तयार' : '0 / 1 बाकी'}
            </div>
            <div className="cgl-kpi-sub">{weekRange}</div>
          </div>
        </div>

        <div className="cgl-kpi-card">
          <div className="cgl-kpi-icon" style={{ background: 'rgba(59,130,246,0.13)', color: '#3b82f6' }}>
            <FiBookOpen size={22} />
          </div>
          <div>
            <div className="cgl-kpi-label">सोडवलेल्या टेस्ट</div>
            <div className="cgl-kpi-value">{poolInfo.solvedTestsIncluded.length}</div>
            <div className="cgl-kpi-sub">एकूण प्रश्न स्रोत</div>
          </div>
        </div>

        <div className="cgl-kpi-card">
          <div className="cgl-kpi-icon" style={{ background: 'rgba(249,115,22,0.13)', color: '#f97316' }}>
            <FiLayers size={22} />
          </div>
          <div>
            <div className="cgl-kpi-label">उपलब्ध युनिक प्रश्न</div>
            <div className="cgl-kpi-value">{availableCount}</div>
            <div className="cgl-kpi-sub">रिपीट प्रश्न काढून</div>
          </div>
        </div>
      </div>

      {/* Main Action Card */}
      <div className="cgl-card-elevated">
        {thisWeekMock ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <span className="cgl-pill-success" style={{ marginBottom: '8px' }}>
                  <FiCheckCircle size={13} /> या आठवड्याची मॉक तयार आहे
                </span>
                <h2 style={{ margin: '6px 0 4px', fontSize: '1.3rem', fontWeight: 800 }}>
                  {thisWeekMock.title}
                </h2>
                <div className="cgl-muted-sm">
                  {thisWeekMock.questions?.length || 0} प्रश्न • {thisWeekMock.timeLimit} मिनिटे • CGL +2 / -0.5
                </div>
              </div>

              {(() => {
                const s = getMockScoreInfo(thisWeekMock.id);
                if (!s) return null;
                return (
                  <div style={{
                    padding: '10px 16px',
                    borderRadius: '12px',
                    background: 'rgba(34,197,94,0.12)',
                    color: '#16a34a',
                    fontWeight: 800,
                    fontSize: '0.95rem'
                  }}>
                    गुण: {s.score} / {s.maxScore} ({s.accuracy}%)
                  </div>
                );
              })()}
            </div>

            <div className="cgl-row-gap-sm">
              <button
                type="button"
                onClick={() => navigate(`/test/${thisWeekMock.id}`)}
                className="cgl-btn-primary lg"
              >
                <FiPlay size={16} />
                {getMockScoreInfo(thisWeekMock.id) ? 'पुन्हा सोडवा / उत्तरे पहा' : 'मॉक टेस्ट सुरू करा'}
              </button>
              <button
                type="button"
                onClick={() => navigate('/analytics')}
                className="cgl-btn-ghost lg"
              >
                <FiBarChart2 size={16} /> ॲनालिसिस पहा
              </button>
            </div>
          </div>
        ) : availableCount === 0 ? (
          <div style={{ textAlign: 'center', padding: '26px 16px' }}>
            <div style={{ fontSize: '2.4rem', marginBottom: '10px' }}>📝</div>
            <h3 style={{ margin: '0 0 8px', fontSize: '1.15rem', fontWeight: 800 }}>
              आधी किमान १ टेस्ट सोडवा
            </h3>
            <p className="cgl-muted-sm" style={{ maxWidth: '420px', margin: '0 auto 18px', fontSize: '0.88rem', lineHeight: 1.5 }}>
              तुम्ही सोडवलेल्या टेस्टमधील प्रश्नांमधूनच साप्ताहिक मॉक तयार होते. एक नवीन JSON टेस्ट बनवा किंवा आधीची टेस्ट सोडवा!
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
          <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div>
              <div className="cgl-section-label">प्रश्नांची संख्या निवडा (उपलब्ध: {availableCount})</div>
              <div className="cgl-row-gap-sm">
                {[15, 25, 50, 100].map(n => {
                  const capped = Math.min(n, availableCount);
                  const isActive = questionCount === capped || (n > availableCount && questionCount === availableCount && n === 25);
                  return (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setQuestionCount(capped)}
                      className={`cgl-count-pill ${isActive ? 'active' : ''}`}
                    >
                      {n > availableCount ? `सर्व (${availableCount})` : `${n} प्रश्न`}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <button
                type="button"
                onClick={handleGenerateAndStart}
                className="cgl-btn-primary lg"
              >
                <FiTarget size={17} /> या आठवड्याची मॉक टेस्ट तयार करा व सोडवा
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Weekly Wrong & Unsolved Pool (Single 1-Week Carry-Over Bank, Deduplicated) */}
      <div className="cgl-card-elevated" style={{ borderLeft: '4px solid #f59e0b' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', marginBottom: '14px' }}>
          <div>
            <div className="cgl-section-label" style={{ marginBottom: '4px' }}>
              <FiAlertTriangle color="#f59e0b" /> साप्ताहिक Wrong & Unsolved बँक (1-Week Test)
            </div>
            <p className="cgl-muted-sm" style={{ margin: 0, lineHeight: 1.5 }}>
              प्रत्येक टेस्टमधील चुकलेले व न सोडवलेले प्रश्न लगेच टेस्ट न बनता येथे <strong>१दाच (युनिक)</strong> सेव्ह होतात.
              १ आठवडा पूर्ण झाल्यावर त्यांची टेस्ट आपोआप बनते. या टेस्टमध्येही चुकलेले/सोडलेले प्रश्न पुढच्या आठवड्यासोबत जोडले जातात!
            </p>
          </div>
          <span className="cgl-subject-tag" style={{ background: 'rgba(245,158,11,0.14)', color: '#d97706', fontWeight: 800 }}>
            <FiClock size={12} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
            {errorSummary.pendingTest
              ? 'टेस्ट तयार!'
              : errorSummary.poolCount === 0
                ? 'बँक रिकामी'
                : errorSummary.cycle.isWeekComplete
                  ? '7 दिवस पूर्ण!'
                  : `${errorSummary.cycle.daysElapsed} / 7 दिवस`}
          </span>
        </div>

        {/* Pool Stats */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '14px' }}>
          <span className="cgl-subject-tag">एकूण युनिक: <strong>{errorSummary.poolCount}</strong></span>
          <span className="cgl-subject-tag" style={{ background: 'rgba(239,68,68,0.12)', color: '#dc2626' }}>
            Wrong: <strong>{errorSummary.wrongOnlyCount}</strong>
          </span>
          <span className="cgl-subject-tag" style={{ background: 'rgba(100,116,139,0.14)', color: 'var(--text-secondary)' }}>
            Unsolved: <strong>{errorSummary.unsolvedOnlyCount}</strong>
          </span>
          {errorSummary.carriedOverCount > 0 && (
            <span className="cgl-subject-tag" style={{ background: 'rgba(139,92,246,0.14)', color: '#7c3aed' }}>
              🔁 कॅरी-ओव्हर: <strong>{errorSummary.carriedOverCount}</strong>
            </span>
          )}
          {errorSummary.repeatedCount > 0 && (
            <span className="cgl-subject-tag" style={{ background: 'rgba(245,158,11,0.14)', color: '#d97706' }}>
              रिपीट काढले: <strong>{errorSummary.repeatedCount}</strong> (१दाच येतील)
            </span>
          )}
        </div>

        {/* 7-Day Progress Bar */}
        {errorSummary.poolCount > 0 && !errorSummary.pendingTest && (
          <div style={{ marginBottom: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: '5px', color: 'var(--text-secondary)' }}>
              <span>साप्ताहिक चक्र प्रगती</span>
              <strong>
                {errorSummary.cycle.isWeekComplete
                  ? '१ आठवडा पूर्ण — टेस्ट बनवायला तयार!'
                  : `आणखी ${errorSummary.cycle.daysRemaining} दिवस बाकी`}
              </strong>
            </div>
            <div className="cgl-progress-track" style={{ marginTop: 0 }}>
              <div
                className="cgl-progress-fill"
                style={{
                  width: `${errorSummary.cycle.progressPct}%`,
                  background: errorSummary.cycle.isWeekComplete ? '#10b981' : '#f59e0b'
                }}
              />
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="cgl-row-gap-sm" style={{ flexWrap: 'wrap' }}>
          {errorSummary.pendingTest ? (
            <button
              type="button"
              onClick={() => navigate(`/test/${errorSummary.pendingTest.id}`)}
              className="cgl-btn-primary lg"
            >
              <FiPlay size={16} />
              साप्ताहिक Wrong & Unsolved टेस्ट सोडवा ({errorSummary.pendingTest.questions?.length || 0} Qs)
            </button>
          ) : errorSummary.poolCount > 0 ? (
            <button
              type="button"
              onClick={() => handleCreateWeeklyErrorNow(true)}
              className={errorSummary.cycle.isWeekComplete ? 'cgl-btn-primary lg' : 'cgl-btn-ghost'}
            >
              <FiPlay size={15} />
              {errorSummary.cycle.isWeekComplete
                ? `आठवड्याची टेस्ट तयार करा (${errorSummary.poolCount} युनिक Qs)`
                : `आत्ताच टेस्ट बनवा (${errorSummary.poolCount} युनिक Qs)`}
            </button>
          ) : (
            <div className="cgl-muted-sm">
              छान! सध्या कोणताही Wrong किंवा Unsolved प्रश्न प्रलंबित नाही.
            </div>
          )}

          {errorSummary.poolCount > 0 && (
            <button
              type="button"
              onClick={() => setShowErrorPoolList(v => !v)}
              className="cgl-btn-ghost"
            >
              {showErrorPoolList ? <FiChevronUp size={15} /> : <FiChevronDown size={15} />}
              {showErrorPoolList ? 'यादी लपवा' : `साठवलेले प्रश्न पहा (${errorSummary.poolCount})`}
            </button>
          )}
        </div>

        {/* Deduplicated Pool Preview */}
        {showErrorPoolList && errorSummary.pool.length > 0 && (
          <div className="cgl-preview-list" style={{ marginTop: '14px', maxHeight: '320px', overflowY: 'auto' }}>
            {errorSummary.pool.map((item, idx) => (
              <div key={item.qKey || idx} className="cgl-preview-item" style={{ padding: '12px 14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
                    <span className="cgl-q-num">#{idx + 1}</span>
                    <span className="cgl-subject-tag">{item.subject}</span>
                    <span
                      className="cgl-subject-tag"
                      style={
                        item.lastStatus === 'unsolved'
                          ? { background: 'rgba(100,116,139,0.14)', color: 'var(--text-secondary)' }
                          : { background: 'rgba(239,68,68,0.12)', color: '#dc2626' }
                      }
                    >
                      {item.lastStatus === 'unsolved' ? 'Unsolved' : 'Wrong'}
                    </span>
                    {item.carriedOver && (
                      <span className="cgl-subject-tag" style={{ background: 'rgba(139,92,246,0.14)', color: '#7c3aed' }}>
                        🔁 Carry-Over
                      </span>
                    )}
                  </div>
                  {(item.missCount || 1) > 1 && (
                    <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#d97706' }}>
                      {item.missCount}x चुकले/सोडले → टेस्टमध्ये फक्त 1x
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {item.question}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Past Weekly Error Tests */}
        {errorSummary.tests.length > 0 && (
          <div style={{ marginTop: '16px', paddingTop: '14px', borderTop: '1px solid var(--border-color)' }}>
            <div className="cgl-section-label" style={{ marginBottom: '8px' }}>
              मागील Wrong & Unsolved टेस्ट ({errorSummary.tests.length})
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {errorSummary.tests.slice(0, 5).map(t => (
                <div
                  key={t.id}
                  style={{
                    padding: '10px 12px',
                    borderRadius: '10px',
                    border: '1px solid var(--border-color)',
                    background: 'var(--glass-bg)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '10px',
                    flexWrap: 'wrap'
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>{t.title}</div>
                    <div className="cgl-muted-sm">
                      {t.isSolved && t.lastStats
                        ? `✓ बरोबर: ${t.lastStats.correctCount} (काढले) • 🔁 पुढच्या आठवड्यासाठी कॅरी-ओव्हर: ${t.lastStats.carriedOverCount ?? (t.lastStats.wrongCount + t.lastStats.unattemptedCount)}`
                        : 'सोडवायची बाकी'}
                    </div>
                  </div>
                  <button type="button" onClick={() => navigate(`/test/${t.id}`)} className="cgl-btn-ghost">
                    <FiPlay size={12} /> {t.isSolved ? 'पहा' : 'सोडवा'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Solved Tests Sources */}
      {poolInfo.solvedTestsIncluded.length > 0 && (
        <div className="cgl-card-elevated">
          <div className="cgl-section-label">
            <FiLayers color="var(--accent-primary)" /> वापरलेल्या सोडवलेल्या टेस्ट ({poolInfo.solvedTestsIncluded.length})
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '10px' }}>
            {poolInfo.solvedTestsIncluded.map(t => (
              <div
                key={t.id}
                style={{
                  padding: '12px 14px',
                  borderRadius: '12px',
                  border: '1px solid var(--border-color)',
                  background: 'var(--glass-bg)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '10px'
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.86rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {t.title}
                  </div>
                  <div className="cgl-muted-sm">{t.subject}</div>
                </div>
                <span className="cgl-subject-tag">{t.questionCount} Qs</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Past Weekly Mocks */}
      {weeklyHistory.length > 0 && (
        <div className="cgl-card-elevated">
          <div className="cgl-section-label">
            <FiCalendar color="#3b82f6" /> मागील साप्ताहिक मॉक टेस्ट ({weeklyHistory.length})
          </div>
          <div className="cgl-target-list">
            {weeklyHistory.map(m => {
              const s = getMockScoreInfo(m.id);
              return (
                <div
                  key={m.id}
                  style={{
                    padding: '14px 16px',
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
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.93rem' }}>{m.title}</div>
                    <div className="cgl-muted-sm">
                      {m.questions?.length || 0} प्रश्न • {m.timeLimit} मि.
                      {s ? ` • गुण: ${s.score}/${s.maxScore} (${s.accuracy}%)` : ' • बाकी'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate(`/test/${m.id}`)}
                    className="cgl-btn-ghost"
                  >
                    <FiPlay size={13} /> उघडा
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default WeeklyMock;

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
  FiBarChart2
} from 'react-icons/fi';
import {
  collectSolvedTestQuestions,
  getCurrentWeekKey,
  getCurrentWeekRangeLabel,
  getWeeklyMocksList,
  getThisWeekMock,
  createWeeklyMockFromSolved
} from '../utils/dailyTargets';

const WeeklyMock = () => {
  const navigate = useNavigate();
  const [remoteTests, setRemoteTests] = useState([]);
  const [loadingRemote, setLoadingRemote] = useState(false);
  const [questionCount, setQuestionCount] = useState(25);
  const [thisWeekMock, setThisWeekMock] = useState(() => getThisWeekMock());
  const [weeklyHistory, setWeeklyHistory] = useState(() => getWeeklyMocksList());
  const [poolInfo, setPoolInfo] = useState(() => collectSolvedTestQuestions([]));

  const weekKey = getCurrentWeekKey();
  const weekRange = getCurrentWeekRangeLabel();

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
    }
  };

  useEffect(() => {
    refreshAll(false);
  }, []);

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

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { FiTarget, FiPlay, FiCheckCircle, FiBookOpen, FiPlusCircle, FiRefreshCw, FiCalendar, FiLayers } from 'react-icons/fi';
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
        setRemoteTests(res.data.data);
        setPoolInfo(collectSolvedTestQuestions(res.data.data));
      }
      if (manual) toast.success('सोडवलेल्या टेस्टचे प्रश्न अपडेट झाले! 🔄');
    } catch (e) {
      setPoolInfo(collectSolvedTestQuestions([]));
    } finally {
      setLoadingRemote(false);
      setThisWeekMock(getThisWeekMock());
      setWeeklyHistory(getWeeklyMocksList());
    }
  };

  useEffect(() => {
    refreshAll(false);
    const onUpdate = () => {
      setPoolInfo(collectSolvedTestQuestions(remoteTests));
      setThisWeekMock(getThisWeekMock());
      setWeeklyHistory(getWeeklyMocksList());
    };
    window.addEventListener('mpsc_test_submitted', onUpdate);
    window.addEventListener('focus', onUpdate);
    return () => {
      window.removeEventListener('mpsc_test_submitted', onUpdate);
      window.removeEventListener('focus', onUpdate);
    };
  }, []);

  const handleGenerateAndStart = () => {
    const result = createWeeklyMockFromSolved(questionCount, remoteTests);
    if (result.error === 'NO_SOLVED_QUESTIONS') {
      toast.error('आधी किमान १ टेस्ट सोडवा — त्यामधील प्रश्नांमधून आठवड्याची मॉक टेस्ट तयार होईल!');
      return;
    }
    setThisWeekMock(result.mock);
    setWeeklyHistory(getWeeklyMocksList());
    toast.success(
      result.alreadyExists
        ? 'या आठवड्याची मॉक टेस्ट सुरू करत आहे! 🚀'
        : `🎉 साप्ताहिक मॉक टेस्ट तयार! (${result.mock.questions.length} प्रश्न)`,
      { duration: 3500 }
    );
    navigate(`/test/${result.mock.id}`);
  };

  // Get latest score for a mockId from test history
  const getMockScoreInfo = (mockId) => {
    const match = (poolInfo.history || []).find(h => String(h.testId) === String(mockId));
    return match || null;
  };

  const availableCount = poolInfo.uniqueQuestions.length;
  const maxSelectable = Math.max(1, availableCount);

  return (
    <div className="flex-col gap-6" style={{ paddingBottom: '50px', animation: 'fadeIn 0.3s ease-out' }}>
      {/* Header */}
      <div className="flex-row justify-between align-center" style={{ flexWrap: 'wrap', gap: '16px' }}>
        <div className="flex-col gap-1">
          <span style={{ color: 'var(--accent-primary)', fontWeight: 700, fontSize: '0.8rem', letterSpacing: '1.5px' }}>
            WEEKLY MOCK • {weekKey} ({weekRange})
          </span>
          <h1 className="heading-gradient" style={{ fontSize: '2.1rem', margin: 0 }}>
            🎯 आठवड्याची १ मॉक टेस्ट
          </h1>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            तुम्ही आधी सोडवलेल्या टेस्टमधील प्रश्नांमधून आठवड्यातून फक्त <strong>१ खास मॉक टेस्ट</strong> तयार होते.
          </p>
        </div>

        <button
          onClick={() => refreshAll(true)}
          disabled={loadingRemote}
          className="btn"
          style={{
            background: 'var(--glass-bg)',
            border: '1px solid var(--border-color)',
            color: 'var(--text-primary)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 16px'
          }}
        >
          <FiRefreshCw size={15} className={loadingRemote ? 'spin-animation' : ''} />
          रिफ्रेश करा
        </button>
      </div>

      {/* Main Weekly Mock Card */}
      <div
        className="glass-panel"
        style={{
          padding: '28px',
          border: thisWeekMock ? '1px solid rgba(34, 197, 94, 0.45)' : '1px solid var(--accent-primary)',
          background: thisWeekMock
            ? 'linear-gradient(135deg, rgba(34, 197, 94, 0.08) 0%, var(--bg-secondary) 100%)'
            : 'linear-gradient(135deg, rgba(249, 115, 22, 0.08) 0%, var(--bg-secondary) 100%)'
        }}
      >
        <div className="flex-row justify-between align-center" style={{ flexWrap: 'wrap', gap: '14px', marginBottom: '20px' }}>
          <div className="flex-col gap-1">
            <span style={{
              width: 'fit-content',
              fontSize: '0.75rem',
              fontWeight: 700,
              padding: '4px 10px',
              borderRadius: '8px',
              background: thisWeekMock ? 'rgba(34, 197, 94, 0.2)' : 'var(--accent-glow)',
              color: thisWeekMock ? 'var(--success)' : 'var(--accent-primary)'
            }}>
              {thisWeekMock ? '● या आठवड्याची मॉक टेस्ट तयार आहे (1/1)' : '● या आठवड्याची मॉक टेस्ट बाकी आहे (0/1)'}
            </span>
            <h2 style={{ fontSize: '1.4rem', margin: '6px 0 0', color: 'var(--text-primary)' }}>
              {thisWeekMock ? thisWeekMock.title : `साप्ताहिक मॉक टेस्ट (${weekRange})`}
            </h2>
          </div>

          <div className="flex-row gap-3" style={{ flexWrap: 'wrap' }}>
            <div className="glass-card" style={{ padding: '12px 18px', textAlign: 'center', minWidth: '120px' }}>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>सोडवलेल्या टेस्ट</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--info)' }}>{poolInfo.solvedTestsIncluded.length}</div>
            </div>
            <div className="glass-card" style={{ padding: '12px 18px', textAlign: 'center', minWidth: '120px' }}>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>उपलब्ध युनिक प्रश्न</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--accent-primary)' }}>{availableCount}</div>
            </div>
          </div>
        </div>

        {thisWeekMock ? (
          <div className="flex-col gap-4">
            <div style={{
              padding: '14px 18px',
              borderRadius: '14px',
              background: 'rgba(255,255,255,0.03)',
              border: '1px solid var(--border-color)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px'
            }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>
                  📝 {thisWeekMock.questions?.length || 0} प्रश्न • ⏱️ {thisWeekMock.timeLimit} मिनिटे • +2 / -0.5
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                  {thisWeekMock.topic}
                </div>
              </div>
              {(() => {
                const scoreInfo = getMockScoreInfo(thisWeekMock.id);
                if (!scoreInfo) return null;
                return (
                  <div style={{
                    padding: '6px 14px',
                    borderRadius: '10px',
                    background: 'rgba(34, 197, 94, 0.15)',
                    color: 'var(--success)',
                    fontWeight: 800,
                    fontSize: '0.9rem'
                  }}>
                    <FiCheckCircle style={{ verticalAlign: 'middle', marginRight: '6px' }} />
                    गुण: {scoreInfo.score} / {scoreInfo.maxScore} ({scoreInfo.accuracy}%)
                  </div>
                );
              })()}
            </div>

            <div className="flex-row gap-3" style={{ flexWrap: 'wrap' }}>
              <button
                onClick={() => navigate(`/test/${thisWeekMock.id}`)}
                className="btn btn-primary"
                style={{ padding: '12px 24px', fontSize: '1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}
              >
                <FiPlay /> {getMockScoreInfo(thisWeekMock.id) ? 'पुन्हा सोडवा / उत्तरे पहा' : 'मॉक टेस्ट सुरू करा'}
              </button>
              <button
                onClick={() => navigate('/analytics')}
                className="btn"
                style={{ padding: '12px 20px', background: 'var(--glass-bg)', border: '1px solid var(--border-color)', color: 'var(--text-primary)' }}
              >
                📊 ॲनालिसिस पहा
              </button>
            </div>
          </div>
        ) : availableCount === 0 ? (
          <div style={{
            padding: '24px',
            borderRadius: '16px',
            background: 'rgba(245, 158, 11, 0.08)',
            border: '1px dashed rgba(245, 158, 11, 0.45)',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '2.2rem', marginBottom: '8px' }}>📚</div>
            <h3 style={{ margin: '0 0 8px', color: 'var(--text-primary)' }}>
              अजून एकही सोडवलेली टेस्ट सापडली नाही
            </h3>
            <p style={{ margin: '0 0 18px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              साप्ताहिक मॉक टेस्ट फक्त तुम्ही सोडवलेल्या टेस्टमधील प्रश्नांमधून तयार होते. आधी टेस्ट बनवा किंवा एखादी टेस्ट सोडवा!
            </p>
            <div className="flex-row gap-3" style={{ justifyContent: 'center', flexWrap: 'wrap' }}>
              <button onClick={() => navigate('/practice')} className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <FiBookOpen /> टेस्ट सोडवा
              </button>
              <button onClick={() => navigate('/test-maker')} className="btn" style={{ background: 'var(--glass-bg)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <FiPlusCircle /> नवीन टेस्ट बनवा
              </button>
            </div>
          </div>
        ) : (
          <div className="flex-col gap-4">
            <div className="flex-row align-center gap-4" style={{ flexWrap: 'wrap' }}>
              <div className="flex-col gap-1">
                <label style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                  या आठवड्याच्या मॉकमध्ये किती प्रश्न हवेत? (कमाल {maxSelectable})
                </label>
                <div className="flex-row gap-2" style={{ flexWrap: 'wrap' }}>
                  {[15, 25, 50, 100].map(n => {
                    const capped = Math.min(n, maxSelectable);
                    const disabled = n > maxSelectable && n !== 15;
                    return (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setQuestionCount(capped)}
                        className="btn"
                        style={{
                          padding: '8px 16px',
                          borderRadius: '10px',
                          fontWeight: 700,
                          fontSize: '0.88rem',
                          background: questionCount === capped ? 'var(--accent-primary)' : 'var(--glass-bg)',
                          color: questionCount === capped ? '#fff' : 'var(--text-primary)',
                          border: '1px solid var(--border-color)',
                          opacity: disabled ? 0.55 : 1
                        }}
                      >
                        {n > maxSelectable ? `सर्व (${maxSelectable})` : `${n} प्रश्न`}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <button
              onClick={handleGenerateAndStart}
              className="btn btn-primary"
              style={{
                width: 'fit-content',
                padding: '14px 28px',
                fontSize: '1rem',
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <FiTarget size={18} /> या आठवड्याची मॉक टेस्ट तयार करा व सुरू करा
            </button>
          </div>
        )}
      </div>

      {/* Source Solved Tests List */}
      {poolInfo.solvedTestsIncluded.length > 0 && (
        <div className="glass-panel" style={{ padding: '22px' }}>
          <h3 style={{ margin: '0 0 14px', fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FiLayers color="var(--accent-primary)" /> ज्या सोडवलेल्या टेस्टमधून प्रश्न घेतले आहेत ({poolInfo.solvedTestsIncluded.length})
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '10px' }}>
            {poolInfo.solvedTestsIncluded.map(t => (
              <div key={t.id} className="glass-card" style={{ padding: '12px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.88rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {t.title}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{t.subject}</div>
                </div>
                <span style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--accent-primary)', whiteSpace: 'nowrap' }}>
                  {t.questionCount} Qs
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Previous Weekly Mocks */}
      {weeklyHistory.length > 0 && (
        <div className="glass-panel" style={{ padding: '22px' }}>
          <h3 style={{ margin: '0 0 14px', fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FiCalendar color="var(--info)" /> मागील साप्ताहिक मॉक टेस्ट्स ({weeklyHistory.length})
          </h3>
          <div className="flex-col gap-3">
            {weeklyHistory.map(m => {
              const scoreInfo = getMockScoreInfo(m.id);
              return (
                <div
                  key={m.id}
                  className="glass-card"
                  style={{ padding: '14px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{m.title}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {m.questions?.length || 0} प्रश्न • {m.timeLimit} मि. {scoreInfo ? `• गुण: ${scoreInfo.score}/${scoreInfo.maxScore} (${scoreInfo.accuracy}%)` : '• अजून सोडवली नाही'}
                    </div>
                  </div>
                  <button
                    onClick={() => navigate(`/test/${m.id}`)}
                    className="btn"
                    style={{ padding: '8px 16px', background: 'var(--accent-glow)', color: 'var(--accent-primary)', border: '1px solid var(--accent-primary)', fontWeight: 700, fontSize: '0.85rem' }}
                  >
                    <FiPlay size={13} style={{ marginRight: '4px', verticalAlign: 'middle' }} /> उघडा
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

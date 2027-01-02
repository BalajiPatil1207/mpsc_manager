import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import {
  FiPlay,
  FiEdit,
  FiTrash2,
  FiPlusCircle,
  FiSearch,
  FiCheckCircle,
  FiClock,
  FiRefreshCw,
  FiBookOpen,
  FiX
} from 'react-icons/fi';
import EditQuestionModal from '../components/EditQuestionModal';
import ConfirmModal from '../components/ConfirmModal';
import { saveTestOverride, updateTestInAllCaches } from './TakeTest';
import { isCglFreshTest, performFreshCglReset } from '../utils/dailyTargets';
import { syncQuestionEditInWeeklyPool } from '../utils/weeklyErrorPool';

const loadLocalCglTests = () => {
  const map = new Map();
  const add = (t) => {
    if (!t) return;
    const id = String(t._id || t.id || '');
    if (
      !id ||
      t.isWeeklyMock ||
      t.isWeeklyErrorTest ||
      t.isRetryTest ||
      t.isMistakeMock ||
      id.startsWith('weekly_mock_') ||
      id.startsWith('weekly_err_') ||
      id.startsWith('reask_3721_') ||
      id.startsWith('retry_wrong_')
    ) return;
    if (!isCglFreshTest(t)) return;
    if (!map.has(id) || ((t.questions?.length || 0) > (map.get(id).questions?.length || 0))) {
      map.set(id, t);
    }
  };

  try {
    const p = JSON.parse(localStorage.getItem('mpsc_cached_practice') || '[]');
    if (Array.isArray(p)) p.forEach(add);
  } catch {}
  try {
    const m = JSON.parse(localStorage.getItem('mpsc_cached_mocks') || '[]');
    if (Array.isArray(m)) m.forEach(add);
  } catch {}

  return Array.from(map.values()).sort(
    (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
  );
};

const getSolvedIds = () => {
  const s = new Set();
  try {
    const solved = JSON.parse(localStorage.getItem('mpsc_solved_tests') || '[]');
    if (Array.isArray(solved)) solved.forEach(id => id && s.add(String(id)));
  } catch {}
  try {
    const hist = JSON.parse(localStorage.getItem('mpsc_test_history') || '[]');
    if (Array.isArray(hist)) hist.forEach(h => h?.testId && s.add(String(h.testId)));
  } catch {}
  return s;
};

const Practice = () => {
  const navigate = useNavigate();
  const [tests, setTests] = useState(() => loadLocalCglTests());
  const [solvedSet, setSolvedSet] = useState(() => getSolvedIds());
  const [searchQuery, setSearchQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [loading, setLoading] = useState(false);

  // Modals
  const [editingTest, setEditingTest] = useState(null);
  const [editingQuestionModalData, setEditingQuestionModalData] = useState(null);
  const [deletingTest, setDeletingTest] = useState(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const syncTests = async (manual = false) => {
    setLoading(true);
    try {
      const res = await axios.get('https://mpsc-manager.onrender.com/api/custom-tests/all', { timeout: 6000 });
      if (res.data?.success && Array.isArray(res.data.data)) {
        const freshRemote = res.data.data.filter(t => {
          const id = String(t?._id || t?.id || '');
          return (
            isCglFreshTest(t) &&
            !t.isMistakeMock &&
            !t.isWeeklyMock &&
            !t.isWeeklyErrorTest &&
            !t.isRetryTest &&
            !id.startsWith('weekly_err_') &&
            !id.startsWith('reask_3721_') &&
            !id.startsWith('retry_wrong_')
          );
        });
        const map = new Map();
        loadLocalCglTests().forEach(t => map.set(String(t._id || t.id), t));
        freshRemote.forEach(t => {
          const id = String(t._id || t.id);
          if (!map.has(id)) map.set(id, t);
        });
        const merged = Array.from(map.values()).sort(
          (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
        );
        setTests(merged);
      }
      if (manual) toast.success('टेस्ट यादी अपडेट झाली! 🔄');
    } catch {
      setTests(loadLocalCglTests());
    } finally {
      setSolvedSet(getSolvedIds());
      setLoading(false);
    }
  };

  useEffect(() => {
    syncTests(false);
    const onUpdate = () => {
      setTests(loadLocalCglTests());
      setSolvedSet(getSolvedIds());
    };
    window.addEventListener('mpsc_test_submitted', onUpdate);
    window.addEventListener('storage', onUpdate);
    return () => {
      window.removeEventListener('mpsc_test_submitted', onUpdate);
      window.removeEventListener('storage', onUpdate);
    };
  }, []);

  const subjects = useMemo(() => {
    const set = new Set(tests.map(t => t.subject).filter(Boolean));
    return ['ALL', ...Array.from(set)];
  }, [tests]);

  const filteredTests = useMemo(() => {
    return tests.filter(t => {
      const matchSub = subjectFilter === 'ALL' || t.subject === subjectFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchSearch =
        !q ||
        (t.title || '').toLowerCase().includes(q) ||
        (t.topic || '').toLowerCase().includes(q) ||
        (t.subject || '').toLowerCase().includes(q);
      return matchSub && matchSearch;
    });
  }, [tests, subjectFilter, searchQuery]);

  const persistUpdatedTest = (updatedTest) => {
    const targetId = String(updatedTest._id || updatedTest.id);
    setTests(prev => prev.map(t => String(t._id || t.id) === targetId ? updatedTest : t));
    ['mpsc_cached_practice', 'mpsc_cached_mocks'].forEach(key => {
      try {
        const arr = JSON.parse(localStorage.getItem(key) || '[]');
        const next = arr.map(t => String(t._id || t.id) === targetId ? { ...t, ...updatedTest } : t);
        localStorage.setItem(key, JSON.stringify(next));
      } catch {}
    });
  };

  const handleMetaSave = async (e) => {
    e.preventDefault();
    if (!editingTest) return;
    const targetId = editingTest._id || editingTest.id;
    persistUpdatedTest(editingTest);
    toast.success('टेस्ट तपशील सेव्ह झाले!');
    try {
      await axios.put(`https://mpsc-manager.onrender.com/api/custom-tests/${targetId}`, editingTest);
    } catch {}
  };

  const handleQuickSetCorrect = async (qIdx, optIdx) => {
    if (!editingTest || !editingTest.questions?.[qIdx]) return;
    const targetId = editingTest._id || editingTest.id;
    const q = editingTest.questions[qIdx];
    const origIdx = q.originalQIndex !== undefined ? q.originalQIndex : qIdx;
    const qText = (q.question || '').trim();

    const updatedQs = [...editingTest.questions];
    updatedQs[qIdx] = { ...q, correctOption: optIdx };
    const updatedTest = { ...editingTest, questions: updatedQs };

    setEditingTest(updatedTest);
    persistUpdatedTest(updatedTest);

    const payload = {
      question: q.question,
      options: q.options,
      correctOption: optIdx,
      explanation: q.explanation || ''
    };
    saveTestOverride(targetId, origIdx, qText, payload);
    updateTestInAllCaches(targetId, origIdx, qText, payload);
    syncQuestionEditInWeeklyPool(qText, payload);
    toast.success(`Q${qIdx + 1}: पर्याय (${String.fromCharCode(65 + optIdx)}) बरोबर सेट केले!`);

    try {
      await axios.patch(`https://mpsc-manager.onrender.com/api/custom-tests/${targetId}/edit-question`, {
        questionIndex: origIdx,
        ...payload
      });
    } catch {}
  };

  const handleSaveQuestionEdit = async (updatedData) => {
    if (!editingTest) return;
    const { qIndex, question, options, correctOption, explanation } = updatedData;
    const targetId = editingTest._id || editingTest.id;
    const q = editingTest.questions[qIndex];
    if (!q) return;

    const origIdx = q.originalQIndex !== undefined ? q.originalQIndex : qIndex;
    const qText = (q.question || '').trim();

    const updatedQs = [...editingTest.questions];
    updatedQs[qIndex] = { ...q, question, options, correctOption, explanation };
    const updatedTest = { ...editingTest, questions: updatedQs };

    setEditingTest(updatedTest);
    persistUpdatedTest(updatedTest);
    setEditingQuestionModalData(null);

    const payload = { question, options, correctOption, explanation };
    saveTestOverride(targetId, origIdx, qText, payload);
    updateTestInAllCaches(targetId, origIdx, qText, payload);
    syncQuestionEditInWeeklyPool(qText, payload);
    toast.success(`प्रश्न #${qIndex + 1} अपडेट झाला!`);

    try {
      await axios.patch(`https://mpsc-manager.onrender.com/api/custom-tests/${targetId}/edit-question`, {
        questionIndex: origIdx,
        ...payload
      });
    } catch {}
  };

  const handleDeleteQuestion = async (qIdx) => {
    if (!editingTest) return;
    const targetId = editingTest._id || editingTest.id;
    const updatedQs = editingTest.questions.filter((_, i) => i !== qIdx);
    const updatedTest = {
      ...editingTest,
      questions: updatedQs,
      timeLimit: Math.min(editingTest.timeLimit, Math.max(updatedQs.length, 5))
    };
    setEditingTest(updatedTest);
    persistUpdatedTest(updatedTest);
    toast.success(`प्रश्न #${qIdx + 1} हटवला!`);
    try {
      await axios.put(`https://mpsc-manager.onrender.com/api/custom-tests/${targetId}`, updatedTest);
    } catch {}
  };

  const handleDeleteTest = async () => {
    if (!deletingTest) return;
    const targetId = String(deletingTest._id || deletingTest.id);
    setTests(prev => prev.filter(t => String(t._id || t.id) !== targetId));
    ['mpsc_cached_practice', 'mpsc_cached_mocks'].forEach(key => {
      try {
        const arr = JSON.parse(localStorage.getItem(key) || '[]');
        localStorage.setItem(key, JSON.stringify(arr.filter(t => String(t._id || t.id) !== targetId)));
      } catch {}
    });
    setDeletingTest(null);
    toast.success('टेस्ट हटवली गेली!');
    try {
      await axios.delete(`https://mpsc-manager.onrender.com/api/custom-tests/${targetId}`);
    } catch {}
  };

  const handleClearAllOldData = () => {
    performFreshCglReset();
    setTests([]);
    setSolvedSet(new Set());
    setShowClearConfirm(false);
    toast.success('सर्व जुना डेटा क्लिअर झाला! आता नवीन SSC CGL टेस्ट बनवा.');
  };

  return (
    <div className="cgl-page">
      {/* Header */}
      <div className="cgl-hero-header accent-blue">
        <div>
          <span className="cgl-eyebrow">SSC CGL 2027 • TEST SOLVER</span>
          <h1 className="cgl-page-title">टेस्ट सोडवा</h1>
          <p className="cgl-page-subtitle">
            तुम्ही बनवलेल्या सर्व SSC CGL JSON टेस्ट येथे दिसतील.
          </p>
        </div>

        <div className="cgl-header-actions">
          <button type="button" onClick={() => syncTests(true)} disabled={loading} className="cgl-btn-ghost">
            <FiRefreshCw size={14} className={loading ? 'spin-animation' : ''} /> रिफ्रेश
          </button>
          <button type="button" onClick={() => setShowClearConfirm(true)} className="cgl-btn-ghost" title="सर्व जुना डेटा क्लिअर करा">
            <FiTrash2 size={14} color="var(--danger)" /> Clear All
          </button>
          <button type="button" onClick={() => navigate('/test-maker')} className="cgl-btn-primary">
            <FiPlusCircle size={15} /> नवीन टेस्ट बनवा
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      {tests.length > 0 && (
        <div className="cgl-card-elevated" style={{ padding: '14px 18px', display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
          <div className="cgl-search-box" style={{ flex: 1, minWidth: '220px' }}>
            <FiSearch color="var(--text-muted)" />
            <input
              type="text"
              placeholder="टेस्ट शोधा..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="cgl-row-gap-sm">
            {subjects.map(sub => (
              <button
                key={sub}
                type="button"
                onClick={() => setSubjectFilter(sub)}
                className={`cgl-btn-chip ${subjectFilter === sub ? 'active' : ''}`}
                style={subjectFilter === sub ? { background: 'var(--accent-primary)', color: '#fff', borderColor: 'var(--accent-primary)' } : {}}
              >
                {sub === 'ALL' ? 'सर्व विषय' : sub}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Tests Grid or Clean Empty State */}
      {filteredTests.length === 0 ? (
        <div className="cgl-card-elevated" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <div style={{
            width: '64px',
            height: '64px',
            borderRadius: '18px',
            background: 'rgba(249,115,22,0.12)',
            color: 'var(--accent-primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 16px'
          }}>
            <FiBookOpen size={30} />
          </div>
          <h2 style={{ margin: '0 0 8px', fontSize: '1.25rem', fontWeight: 800 }}>
            अजून कोणतीही SSC CGL टेस्ट नाही
          </h2>
          <p className="cgl-muted-sm" style={{ maxWidth: '400px', margin: '0 auto 22px', fontSize: '0.9rem', lineHeight: 1.5 }}>
            सर्व जुन्या MPSC टेस्ट काढून टाकल्या आहेत. आता तुमची पहिली SSC CGL JSON टेस्ट बनवा आणि सराव सुरू करा!
          </p>
          <button
            type="button"
            onClick={() => navigate('/test-maker')}
            className="cgl-btn-primary lg"
          >
            <FiPlusCircle size={17} /> पहिली JSON टेस्ट बनवा
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '16px' }}>
          {filteredTests.map(test => {
            const id = String(test._id || test.id);
            const isSolved = solvedSet.has(id) || (Array.isArray(test.attemptedBy) && test.attemptedBy.length > 0);
            const qCount = test.questions?.length || 0;
            const schemeLabel = test.markingScheme === 'group_c' ? '+1 / -0.25' : '+2 / -0.5';

            return (
              <div key={id} className="cgl-card-elevated" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                  <span className="cgl-subject-tag">{test.subject || 'SSC CGL'}</span>
                  {isSolved ? (
                    <span className="cgl-pill-success"><FiCheckCircle size={12} /> सोडवली</span>
                  ) : (
                    <span className="cgl-muted-sm" style={{ fontWeight: 700 }}>{schemeLabel}</span>
                  )}
                </div>

                <div>
                  <h3 style={{ margin: '0 0 4px', fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                    {test.title}
                  </h3>
                  <div className="cgl-muted-sm" style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <span>📝 {qCount} प्रश्न</span>
                    <span><FiClock size={12} style={{ verticalAlign: 'middle' }} /> {test.timeLimit || qCount} मि.</span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '8px', marginTop: 'auto' }}>
                  <button
                    type="button"
                    onClick={() => navigate(`/test/${id}`)}
                    className="cgl-btn-primary"
                    style={{ flex: 1 }}
                  >
                    <FiPlay size={14} /> {isSolved ? 'पुन्हा सोडवा' : 'सोडवा'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingTest(JSON.parse(JSON.stringify(test)))}
                    className="cgl-btn-ghost"
                    title="प्रश्न एडिट करा"
                  >
                    <FiEdit size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingTest(test)}
                    className="cgl-btn-ghost"
                    title="टेस्ट हटवा"
                    style={{ color: 'var(--danger)' }}
                  >
                    <FiTrash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit Test & Questions Modal (with 1-click correct option + specific question delete) */}
      {editingTest && (
        <div className="modal-overlay" onClick={() => setEditingTest(null)}>
          <div
            className="modal-content"
            onClick={(e) => e.stopPropagation()}
            style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border-color)',
              borderRadius: '20px',
              width: '100%',
              maxWidth: '720px',
              maxHeight: '88vh',
              overflowY: 'auto',
              padding: '24px',
              textAlign: 'left'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800 }}>✏️ टेस्ट व प्रश्न संपादन</h2>
              <button type="button" onClick={() => setEditingTest(null)} className="cgl-btn-chip">
                <FiX size={16} />
              </button>
            </div>

            <form onSubmit={handleMetaSave} className="cgl-form-grid" style={{ marginBottom: '20px' }}>
              <div className="cgl-field">
                <label>शीर्षक</label>
                <input
                  className="cgl-input"
                  value={editingTest.title || ''}
                  onChange={(e) => setEditingTest({ ...editingTest, title: e.target.value })}
                />
              </div>
              <div className="cgl-field">
                <label>वेळ (मिनिटे)</label>
                <input
                  type="number"
                  min="1"
                  className="cgl-input"
                  value={editingTest.timeLimit || 15}
                  onChange={(e) => setEditingTest({ ...editingTest, timeLimit: parseInt(e.target.value, 10) || 15 })}
                />
              </div>
              <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end' }}>
                <button type="submit" className="cgl-btn-primary">तपशील सेव्ह करा</button>
              </div>
            </form>

            <div className="cgl-section-label">
              प्रश्न यादी ({editingTest.questions?.length || 0}) — योग्य पर्यायावर थेट क्लिक करा
            </div>

            <div className="cgl-preview-list" style={{ marginTop: 0 }}>
              {(editingTest.questions || []).map((q, qIdx) => (
                <div key={qIdx} className="cgl-preview-item">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px', marginBottom: '10px' }}>
                    <div
                      onClick={() => setEditingQuestionModalData({
                        qIndex: qIdx,
                        originalQIndex: q.originalQIndex !== undefined ? q.originalQIndex : qIdx,
                        question: q.question,
                        options: q.options || [],
                        correctOption: q.correctOption,
                        explanation: q.explanation || ''
                      })}
                      style={{ fontSize: '0.9rem', fontWeight: 700, cursor: 'pointer', flex: 1 }}
                    >
                      <span className="cgl-q-num">Q{qIdx + 1}.</span> {q.question}
                    </div>
                    <div className="cgl-row-gap-sm" style={{ flexShrink: 0 }}>
                      <button
                        type="button"
                        onClick={() => setEditingQuestionModalData({
                          qIndex: qIdx,
                          originalQIndex: q.originalQIndex !== undefined ? q.originalQIndex : qIdx,
                          question: q.question,
                          options: q.options || [],
                          correctOption: q.correctOption,
                          explanation: q.explanation || ''
                        })}
                        className="cgl-btn-chip"
                      >
                        <FiEdit size={12} /> एडिट
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteQuestion(qIdx)}
                        className="cgl-btn-chip danger"
                      >
                        <FiTrash2 size={12} />
                      </button>
                    </div>
                  </div>
                  <div className="cgl-preview-opts">
                    {(q.options || []).map((opt, oi) => {
                      const isAns = oi === q.correctOption;
                      return (
                        <button
                          key={oi}
                          type="button"
                          onClick={() => handleQuickSetCorrect(qIdx, oi)}
                          className={`cgl-preview-opt ${isAns ? 'correct' : ''}`}
                          style={{ cursor: 'pointer', width: '100%', textAlign: 'left' }}
                        >
                          <strong>{String.fromCharCode(65 + oi)}.</strong>
                          <span style={{ flex: 1 }}>{opt}</span>
                          {isAns && <FiCheckCircle size={13} className="cgl-opt-check" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <EditQuestionModal
        isOpen={Boolean(editingQuestionModalData)}
        initialData={editingQuestionModalData}
        onClose={() => setEditingQuestionModalData(null)}
        onSave={handleSaveQuestionEdit}
      />

      <ConfirmModal
        isOpen={Boolean(deletingTest)}
        title="टेस्ट हटवायची का?"
        message={`"${deletingTest?.title || ''}" ही टेस्ट कायमची हटवली जाईल.`}
        confirmText="होय, हटवा"
        isDanger={true}
        onConfirm={handleDeleteTest}
        onCancel={() => setDeletingTest(null)}
      />

      <ConfirmModal
        isOpen={showClearConfirm}
        title="सर्व जुना डेटा क्लिअर करायचा?"
        message="सर्व जुन्या टेस्ट्स, इतिहास व 983 जुने प्रश्न क्लिअर होऊन तुम्ही शून्यापासून नवीन SSC CGL टेस्ट बनवू शकाल."
        confirmText="होय, क्लिअर करा"
        isDanger={true}
        onConfirm={handleClearAllOldData}
        onCancel={() => setShowClearConfirm(false)}
      />
    </div>
  );
};

export default Practice;

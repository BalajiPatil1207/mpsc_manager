import React, { useState, useEffect } from 'react';
import { FiBookOpen, FiZap, FiPlayCircle, FiCheckCircle, FiShare2, FiEdit, FiTrash2, FiAward, FiRefreshCw } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { auth } from '../firebase';
import { toast } from 'react-hot-toast';
import { generateDynamicMpscTest } from '../utils/dynamicMockGenerator';
import { normalizeTopicName } from '../utils/textUtils';
import { CORE_MPSC_SUBJECTS, getSubjectXp } from '../utils/xpTracker';
import EditQuestionModal from '../components/EditQuestionModal';
import { saveTestOverride, updateTestInAllCaches, updateMistakeBookOnQuestionEdit, updateMistakeBookMetaOnTestEdit } from './TakeTest';

// Master catalog of SSC CGL 2027 PYQ Drills across core subjects
const MPSC_PYQ_CATALOG = [
  {
    id: 'cgl_quant_arith',
    title: 'SSC CGL अंकगणित: प्रतिशत, अनुपात, लाभ-हानि व ब्याज PYQs',
    subject: 'मात्रात्मक अभियोग्यता',
    questionCount: 25,
    timeLimit: 20,
    markingScheme: 'mpsc_rajyaseva',
    meta: '25 प्रश्न • Arithmetic PYQs',
    badge: 'CGL Tier-I +2/-0.5'
  },
  {
    id: 'cgl_quant_adv',
    title: 'SSC CGL उन्नत गणित: बीजगणित, ज्यामिति, क्षेत्रमिति व त्रिकोणमिति',
    subject: 'मात्रात्मक अभियोग्यता',
    questionCount: 25,
    timeLimit: 25,
    markingScheme: 'mpsc_rajyaseva',
    meta: '25 प्रश्न • Advance Maths PYQs',
    badge: 'CGL Tier-I +2/-0.5'
  },
  {
    id: 'cgl_reasoning_core',
    title: 'SSC CGL तर्कशक्ति: श्रृंखला, कोडिंग, न्यायवाक्य व वेन आरेख',
    subject: 'सामान्य बुद्धिमत्ता और तर्क',
    questionCount: 25,
    timeLimit: 18,
    markingScheme: 'mpsc_rajyaseva',
    meta: '25 प्रश्न • Reasoning PYQs',
    badge: 'CGL Tier-I +2/-0.5'
  },
  {
    id: 'cgl_english_vocab_grammar',
    title: 'SSC CGL English: Vocab, Error Spotting, Voice & Cloze Test',
    subject: 'English Comprehension',
    questionCount: 25,
    timeLimit: 15,
    markingScheme: 'mpsc_rajyaseva',
    meta: '25 प्रश्न • English PYQs',
    badge: 'CGL Tier-I +2/-0.5'
  },
  {
    id: 'cgl_ga_polity',
    title: 'भारतीय राजव्यवस्था: 18 मुख्य विषय व प्रमुख अनुच्छेद PYQs',
    subject: 'भारतीय राजव्यवस्था',
    questionCount: 20,
    timeLimit: 12,
    markingScheme: 'mpsc_rajyaseva',
    meta: '20 प्रश्न • Polity PYQs',
    badge: 'CGL Tier-I +2/-0.5'
  },
  {
    id: 'cgl_ga_history',
    title: 'इतिहास: प्राचीन, मध्यकालीन व आधुनिक राष्ट्रीय आंदोलन',
    subject: 'इतिहास',
    questionCount: 20,
    timeLimit: 12,
    markingScheme: 'mpsc_rajyaseva',
    meta: '20 प्रश्न • History PYQs',
    badge: 'CGL Tier-I +2/-0.5'
  },
  {
    id: 'cgl_ga_geo_sci',
    title: 'भूगोल व विज्ञान: नदियाँ, उद्यान, भौतिकी, रसायन व जीवविज्ञान',
    subject: 'सामान्य विज्ञान',
    questionCount: 20,
    timeLimit: 12,
    markingScheme: 'mpsc_rajyaseva',
    meta: '20 प्रश्न • Geo & Science PYQs',
    badge: 'CGL Tier-I +2/-0.5'
  },
  {
    id: 'cgl_ga_eco_static',
    title: 'अर्थव्यवस्था, स्टैटिक जीके (नृत्य/पुरस्कार) व समसामयिकी',
    subject: 'स्टैटिक जीके और समसामयिकी',
    questionCount: 20,
    timeLimit: 12,
    markingScheme: 'mpsc_rajyaseva',
    meta: '20 प्रश्न • Static GK & Current',
    badge: 'CGL Tier-I +2/-0.5'
  }
];

// Helper to get or dynamically rotate daily PYQ sets
const getDailyPyqs = (forceRefresh = false) => {
  const today = new Date().toISOString().split('T')[0];
  const savedDate = localStorage.getItem('practice_pyqs_date');
  const saved = localStorage.getItem('practice_pyqs');

  if (!forceRefresh && savedDate === today && saved) {
    try {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    } catch (e) {}
  }

  // Generate dynamic set rotating by date or randomized
  const shuffled = [...MPSC_PYQ_CATALOG].sort(() => Math.random() - 0.5);
  // Pick 3-4 distinct topics
  const selected = shuffled.slice(0, 3).map(item => ({
    ...item,
    id: `${item.id}_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    completed: false,
    assignedDate: today
  }));

  try {
    localStorage.setItem('practice_pyqs', JSON.stringify(selected));
    localStorage.setItem('practice_pyqs_date', today);
  } catch (e) {}

  return selected;
};

const Practice = () => {
  const [hasPlan, setHasPlan] = useState(true);
  const [history, setHistory] = useState(() => {
    try {
      const cached = localStorage.getItem('mpsc_cached_practice');
      return cached ? JSON.parse(cached) : [];
    } catch (e) {
      return [];
    }
  });
  const [loading, setLoading] = useState(() => {
    try {
      const cached = localStorage.getItem('mpsc_cached_practice');
      return !(cached && JSON.parse(cached).length > 0);
    } catch (e) {
      return true;
    }
  });
  const [filterSubject, setFilterSubject] = useState('');
  const [filterTopic, setFilterTopic] = useState('');
  const [editingTest, setEditingTest] = useState(null);
  const [editingQuestionModalData, setEditingQuestionModalData] = useState(null);
  const [deletingTest, setDeletingTest] = useState(null);
  const [viewingLeaderboard, setViewingLeaderboard] = useState(null);
  const [lbLoading, setLbLoading] = useState(false);
  const [lbData, setLbData] = useState([]);
  const [solvedSet, setSolvedSet] = useState(() => {
    try {
      const solved = JSON.parse(localStorage.getItem('mpsc_solved_tests') || '[]');
      const hist = JSON.parse(localStorage.getItem('mpsc_test_history') || '[]');
      return new Set([...solved, ...hist.map(h => h.testId).filter(Boolean)]);
    } catch (e) {
      return new Set();
    }
  });

  const [xpMap, setXpMap] = useState(() => {
    const initial = {};
    CORE_MPSC_SUBJECTS.forEach(s => {
      initial[s] = getSubjectXp(s);
    });
    return initial;
  });

  useEffect(() => {
    const updateSolvedAndXp = () => {
      try {
        const solved = JSON.parse(localStorage.getItem('mpsc_solved_tests') || '[]');
        const hist = JSON.parse(localStorage.getItem('mpsc_test_history') || '[]');
        setSolvedSet(new Set([...solved, ...hist.map(h => h.testId).filter(Boolean)]));

        const updatedXp = {};
        CORE_MPSC_SUBJECTS.forEach(s => {
          updatedXp[s] = getSubjectXp(s);
        });
        setXpMap(updatedXp);
      } catch (e) {}
    };

    updateSolvedAndXp();
    window.addEventListener('focus', updateSolvedAndXp);
    window.addEventListener('storage', updateSolvedAndXp);
    window.addEventListener('mpsc_test_submitted', updateSolvedAndXp);
    window.addEventListener('mpsc_xp_updated', updateSolvedAndXp);
    return () => {
      window.removeEventListener('focus', updateSolvedAndXp);
      window.removeEventListener('storage', updateSolvedAndXp);
      window.removeEventListener('mpsc_test_submitted', updateSolvedAndXp);
      window.removeEventListener('mpsc_xp_updated', updateSolvedAndXp);
    };
  }, []);

  const openGlobalLeaderboard = async () => {
    setViewingLeaderboard(true);
    setLbLoading(true);
    try {
      const res = await axios.get(`https://mpsc-manager.onrender.com/api/custom-tests/global-leaderboard`);
      if (res.data.success) {
        setLbData(res.data.leaderboard || []);
      } else {
        setLbData([]);
      }
    } catch (err) {
      setLbData([]);
    } finally {
      setLbLoading(false);
    }
  };
  
  const handleOpenEditTest = (testObj) => {
    let fullTest = { ...testObj };
    const targetId = fullTest._id || fullTest.id;
    if (!Array.isArray(fullTest.questions) || fullTest.questions.length === 0) {
      try {
        const cachedMocks = JSON.parse(localStorage.getItem('mpsc_cached_mocks') || '[]');
        const mMatch = cachedMocks.find(m => (m._id || m.id) === targetId);
        if (mMatch?.questions) fullTest.questions = mMatch.questions;
        else {
          const cachedPractice = JSON.parse(localStorage.getItem('mpsc_cached_practice') || '[]');
          const pMatch = cachedPractice.find(p => (p._id || p.id) === targetId);
          if (pMatch?.questions) fullTest.questions = pMatch.questions;
        }
      } catch(e) {}
    }
    setEditingTest(fullTest);
  };
  
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    const cleanTopic = normalizeTopicName(editingTest.topic);
    const updatedTest = { ...editingTest, topic: cleanTopic };
    const targetId = updatedTest._id || updatedTest.id;
    
    // Optimistic UI Update
    setHistory(history.map(h => (h._id || h.id) === targetId ? updatedTest : h));
    setEditingTest(null);

    // Update in local caches too
    try {
      const cachedPractice = JSON.parse(localStorage.getItem('mpsc_cached_practice') || '[]');
      const updatedP = cachedPractice.map(p => (p._id || p.id) === targetId ? { ...p, ...updatedTest } : p);
      localStorage.setItem('mpsc_cached_practice', JSON.stringify(updatedP));

      const cachedMocks = JSON.parse(localStorage.getItem('mpsc_cached_mocks') || '[]');
      const updatedM = cachedMocks.map(m => (m._id || m.id) === targetId ? { ...m, ...updatedTest } : m);
      localStorage.setItem('mpsc_cached_mocks', JSON.stringify(updatedM));

      updateMistakeBookMetaOnTestEdit(targetId, {
        title: updatedTest.title,
        subject: updatedTest.subject,
        topic: cleanTopic
      });
    } catch(e) {}

    try {
      const res = await axios.put(`https://mpsc-manager.onrender.com/api/custom-tests/${targetId}`, {
        title: updatedTest.title,
        subject: updatedTest.subject,
        timeLimit: updatedTest.timeLimit,
        topic: cleanTopic
      });
      if(res.data.success) {
        toast.success("✅ चाचणी तपशील अपडेट झाले!");
      }
    } catch(err) {
      toast.success("✅ बदल स्थानिक पातळीवर सेव्ह झाले!");
    }
  };

  const handleSaveQuestionEdit = async (updatedData) => {
    const { qIndex, question, options, correctOption, explanation } = updatedData;
    if (!editingTest || !editingTest.questions) return;
    
    const targetId = editingTest._id || editingTest.id;
    const q = editingTest.questions[qIndex];
    if (!q) return;

    const originalQIdx = q.originalQIndex !== undefined ? q.originalQIndex : qIndex;
    const qText = (q.question || '').trim();

    // 1. Update in editingTest state & history
    const updatedQuestions = [...editingTest.questions];
    updatedQuestions[qIndex] = {
      ...q,
      question,
      options,
      correctOption,
      explanation
    };

    const updatedTest = { ...editingTest, questions: updatedQuestions };
    setEditingTest(updatedTest);
    setHistory(prev => prev.map(t => (t._id || t.id) === targetId ? updatedTest : t));
    setEditingQuestionModalData(null);

    // 2. Persist in test overrides
    saveTestOverride(targetId, originalQIdx, qText, {
      question,
      options,
      correctOption,
      explanation
    });

    // 3. Update all local caches (mocks, practice & mistake book)
    updateTestInAllCaches(targetId, originalQIdx, qText, {
      question,
      options,
      correctOption,
      explanation
    });
    updateMistakeBookOnQuestionEdit(targetId, originalQIdx, qText, {
      question,
      options,
      correctOption,
      explanation
    });

    toast.success(`✅ प्रश्न #${qIndex + 1} व पर्याय यशस्वीरीत्या सेव्ह झाले!`, { icon: '🎯' });

    // 4. Sync to backend
    try {
      await axios.patch(
        `https://mpsc-manager.onrender.com/api/custom-tests/${targetId}/edit-question`,
        {
          questionIndex: originalQIdx,
          question,
          options,
          correctOption,
          explanation
        }
      );
    } catch(err) {
      console.warn("Backend sync notice (saved locally):", err?.message);
    }
  };

  const handleQuickSetCorrectOption = async (qIndex, newCorrectOption) => {
    if (!editingTest || !editingTest.questions) return;
    const targetId = editingTest._id || editingTest.id;
    const q = editingTest.questions[qIndex];
    if (!q) return;

    const originalQIdx = q.originalQIndex !== undefined ? q.originalQIndex : qIndex;
    const qText = (q.question || '').trim();

    const updatedQuestions = [...editingTest.questions];
    updatedQuestions[qIndex] = {
      ...q,
      correctOption: newCorrectOption
    };

    const updatedTest = { ...editingTest, questions: updatedQuestions };
    setEditingTest(updatedTest);
    setHistory(prev => prev.map(t => (t._id || t.id) === targetId ? updatedTest : t));

    const payload = {
      question: q.question,
      options: q.options,
      correctOption: newCorrectOption,
      explanation: q.explanation || ''
    };

    saveTestOverride(targetId, originalQIdx, qText, payload);
    updateTestInAllCaches(targetId, originalQIdx, qText, payload);
    updateMistakeBookOnQuestionEdit(targetId, originalQIdx, qText, payload);

    toast.success(`✅ प्रश्न #${qIndex + 1}: पर्याय (${String.fromCharCode(65 + newCorrectOption)}) योग्य उत्तर म्हणून सेट झाले!`, { icon: '🎯', duration: 3000 });

    try {
      await axios.patch(
        `https://mpsc-manager.onrender.com/api/custom-tests/${targetId}/edit-question`,
        {
          questionIndex: originalQIdx,
          ...payload
        }
      );
    } catch (e) {}
  };

  const handleDeleteSpecificQuestion = async (qIndex) => {
    if (!editingTest || !editingTest.questions) return;
    const q = editingTest.questions[qIndex];
    if (!q) return;

    if (!window.confirm(`प्रश्न #${qIndex + 1}:\n"${(q.question || '').slice(0, 60)}..."\n\nहा प्रश्न या टेस्ट मधून कायमचा काढायचा आहे का?`)) {
      return;
    }

    const targetId = editingTest._id || editingTest.id;
    const updatedQuestions = editingTest.questions.filter((_, idx) => idx !== qIndex);
    const newTimeLimit = Math.max(updatedQuestions.length, 5);

    const updatedTest = { 
      ...editingTest, 
      questions: updatedQuestions,
      timeLimit: editingTest.timeLimit > newTimeLimit ? newTimeLimit : editingTest.timeLimit
    };
    setEditingTest(updatedTest);
    setHistory(prev => prev.map(t => (t._id || t.id) === targetId ? updatedTest : t));

    try {
      const cachedPractice = JSON.parse(localStorage.getItem('mpsc_cached_practice') || '[]');
      const updatedP = cachedPractice.map(p => (p._id || p.id) === targetId ? { ...p, ...updatedTest } : p);
      localStorage.setItem('mpsc_cached_practice', JSON.stringify(updatedP));

      const cachedMocks = JSON.parse(localStorage.getItem('mpsc_cached_mocks') || '[]');
      const updatedM = cachedMocks.map(m => (m._id || m.id) === targetId ? { ...m, ...updatedTest } : m);
      localStorage.setItem('mpsc_cached_mocks', JSON.stringify(updatedM));

      window.dispatchEvent(new Event('mpsc_mistakes_updated'));
      window.dispatchEvent(new Event('storage'));
    } catch(e) {}

    toast.success(`🗑️ प्रश्न #${qIndex + 1} टेस्ट मधून काढला!`, { icon: '🗑️' });

    try {
      await axios.put(`https://mpsc-manager.onrender.com/api/custom-tests/${targetId}`, updatedTest);
    } catch(e) {}
  };

  const renderModals = () => (
    <>
      {/* Edit Test Modal with Questions & Answers Editor */}
      {editingTest && (
        <div className="modal-overlay" onClick={() => setEditingTest(null)}>
          <div 
            className="modal-content" 
            onClick={e => e.stopPropagation()} 
            style={{ 
              background: 'var(--bg-primary)', 
              border: '1px solid var(--border-color)', 
              textAlign: 'left', 
              width: '100%', 
              maxWidth: '680px',
              maxHeight: '88vh',
              overflowY: 'auto',
              borderRadius: '20px',
              padding: '24px'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h2 style={{ fontSize: '1.25rem', margin: 0, fontWeight: 800, color: 'var(--text-primary)' }}>
                ✏️ चाचणी व प्रश्न संपादन (Edit Test & Questions)
              </h2>
              <button 
                type="button" 
                onClick={() => setEditingTest(null)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', fontSize: '1.2rem', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            {/* Basic Test Meta Form */}
            <form onSubmit={handleEditSubmit} className="flex-col gap-3" style={{ background: 'var(--glass-bg)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--accent-primary)', textTransform: 'uppercase' }}>
                📋 चाचणी तपशील (Test Meta)
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
                <div className="flex-col gap-1">
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>शीर्षक (Title)</label>
                  <input type="text" required value={editingTest.title} onChange={e => setEditingTest({...editingTest, title: e.target.value})} className="glass-card" style={{ padding: '8px 12px', color: 'var(--text-primary)', outline: 'none', fontSize: '0.9rem' }} />
                </div>
                <div className="flex-col gap-1">
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>विषय (Subject)</label>
                  <input type="text" required value={editingTest.subject || ''} onChange={e => setEditingTest({...editingTest, subject: e.target.value})} className="glass-card" style={{ padding: '8px 12px', color: 'var(--text-primary)', outline: 'none', fontSize: '0.9rem' }} />
                </div>
                <div className="flex-col gap-1">
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>घटक / उपविषय (Topic)</label>
                  <input type="text" placeholder="e.g. Modern History..." value={editingTest.topic || ''} onChange={e => setEditingTest({...editingTest, topic: e.target.value})} className="glass-card" style={{ padding: '8px 12px', color: 'var(--text-primary)', outline: 'none', fontSize: '0.9rem' }} />
                </div>
                <div className="flex-col gap-1">
                  <label style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>वेळ मर्यादा (Minutes)</label>
                  <input type="number" required min="1" value={editingTest.timeLimit} onChange={e => setEditingTest({...editingTest, timeLimit: parseInt(e.target.value) || 0})} className="glass-card" style={{ padding: '8px 12px', color: 'var(--text-primary)', outline: 'none', fontSize: '0.9rem' }} />
                </div>
              </div>
              <div className="flex-row gap-3" style={{ marginTop: '8px', justifyContent: 'flex-end' }}>
                <button type="submit" className="btn btn-primary" style={{ padding: '8px 20px', fontSize: '0.85rem' }}>
                  💾 तपशील सेव्ह करा
                </button>
              </div>
            </form>

            {/* Questions & Options List Section */}
            <div style={{ marginTop: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
                <h3 style={{ fontSize: '1.05rem', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
                  📝 प्रश्न व उत्तरे ({editingTest.questions?.length || 0} प्रश्न उपलब्ध)
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    const tId = editingTest._id || editingTest.id;
                    setEditingTest(null);
                    navigate(`/test/${tId}`);
                  }}
                  className="btn"
                  style={{
                    padding: '6px 14px',
                    fontSize: '0.8rem',
                    background: 'linear-gradient(135deg, #10b981, #059669)',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  🚀 ही टेस्ट थेट सोडवा
                </button>
              </div>

              {/* Quick Helper Banner */}
              <div style={{
                background: 'rgba(59, 130, 246, 0.08)',
                border: '1px dashed rgba(59, 130, 246, 0.3)',
                borderRadius: '10px',
                padding: '10px 14px',
                marginBottom: '12px',
                fontSize: '0.82rem',
                color: 'var(--text-secondary)',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}>
                <span style={{ fontSize: '1rem' }}>💡</span>
                <span><strong>झटपट संपादन:</strong> योग्य उत्तरावर थेट क्लिक करा (ते लगेच हिरवे <strong style={{ color: 'var(--success)' }}>✓ बरोबर</strong> होईल). प्रश्न/पर्याय एडिट करण्यासाठी मजकुरावर किंवा ✏️ वर क्लिक करा, आणि अनावश्यक प्रश्न काढण्यासाठी 🗑️ वापरा.</span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {editingTest.questions && editingTest.questions.length > 0 ? (
                  editingTest.questions.map((q, qIdx) => (
                    <div key={qIdx} style={{
                      background: 'rgba(255, 255, 255, 0.03)',
                      border: '1px solid var(--border-color)',
                      borderRadius: '12px',
                      padding: '14px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px' }}>
                        <div 
                          onClick={() => setEditingQuestionModalData({
                            qIndex: qIdx,
                            originalQIndex: q.originalQIndex !== undefined ? q.originalQIndex : qIdx,
                            question: q.question,
                            options: q.options || [],
                            correctOption: q.correctOption,
                            explanation: q.explanation || ''
                          })}
                          style={{ fontSize: '0.92rem', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.4, cursor: 'pointer', flex: 1 }}
                          title="प्रश्न व पर्याय सविस्तर एडिट करण्यासाठी क्लिक करा"
                        >
                          <span style={{ color: 'var(--accent-primary)', marginRight: '6px' }}>#{qIdx + 1}.</span>
                          <span>{q.question}</span>
                          <span style={{ fontSize: '0.72rem', color: '#60a5fa', marginLeft: '8px', fontWeight: 500 }}>✏️ एडिट</span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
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
                            className="btn"
                            title="प्रश्न, पर्याय व स्पष्टीकरण एडिट करा"
                            style={{
                              padding: '5px 10px',
                              fontSize: '0.78rem',
                              background: 'rgba(59, 130, 246, 0.15)',
                              color: '#60a5fa',
                              border: '1px solid rgba(59, 130, 246, 0.3)',
                              borderRadius: '6px',
                              fontWeight: 700,
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px',
                              cursor: 'pointer'
                            }}
                          >
                            <FiEdit size={12} /> एडिट
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteSpecificQuestion(qIdx)}
                            className="btn"
                            title="हा प्रश्न या चाचणीतून कायमचा हटवा"
                            style={{
                              padding: '5px 10px',
                              fontSize: '0.78rem',
                              background: 'rgba(239, 68, 68, 0.12)',
                              color: 'var(--danger)',
                              border: '1px solid rgba(239, 68, 68, 0.3)',
                              borderRadius: '6px',
                              fontWeight: 700,
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px',
                              cursor: 'pointer'
                            }}
                          >
                            <FiTrash2 size={12} /> हटवा
                          </button>
                        </div>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '8px', marginTop: '2px' }}>
                        {q.options?.map((opt, oi) => {
                          const isCorrect = oi === q.correctOption;
                          return (
                            <div 
                              key={oi}
                              onClick={() => handleQuickSetCorrectOption(qIdx, oi)}
                              title={isCorrect ? "हे सध्याचे योग्य उत्तर आहे" : "हे पर्याय योग्य उत्तर म्हणून सेट करण्यासाठी क्लिक करा"}
                              style={{
                                fontSize: '0.82rem',
                                padding: '8px 12px',
                                borderRadius: '8px',
                                background: isCorrect ? 'rgba(34, 197, 94, 0.18)' : 'rgba(255, 255, 255, 0.03)',
                                border: isCorrect ? '2px solid rgba(34, 197, 94, 0.6)' : '1px solid var(--border-color)',
                                color: isCorrect ? 'var(--success)' : 'var(--text-secondary)',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                cursor: 'pointer',
                                transition: 'all 0.15s ease',
                                boxShadow: isCorrect ? '0 2px 8px rgba(34, 197, 94, 0.2)' : 'none'
                              }}
                            >
                              <span style={{
                                width: '22px',
                                height: '22px',
                                borderRadius: '50%',
                                background: isCorrect ? 'var(--success)' : 'rgba(255, 255, 255, 0.08)',
                                color: isCorrect ? '#fff' : 'var(--text-muted)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontWeight: 800,
                                fontSize: '0.75rem',
                                flexShrink: 0
                              }}>
                                {String.fromCharCode(65 + oi)}
                              </span>
                              <span style={{
                                flex: 1,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                                fontWeight: isCorrect ? 700 : 500
                              }}>
                                {opt}
                              </span>
                              {isCorrect ? (
                                <span style={{
                                  marginLeft: 'auto',
                                  fontWeight: 800,
                                  fontSize: '0.72rem',
                                  background: 'rgba(34, 197, 94, 0.2)',
                                  padding: '2px 6px',
                                  borderRadius: '4px'
                                }}>
                                  ✓ बरोबर
                                </span>
                              ) : (
                                <span style={{
                                  marginLeft: 'auto',
                                  fontSize: '0.68rem',
                                  color: 'var(--text-muted)',
                                  opacity: 0.6
                                }}>
                                  निवडा
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))
                ) : (
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', padding: '24px', background: 'var(--glass-bg)', borderRadius: '12px' }}>
                    💡 या टेस्टमध्ये प्रश्न सूची लोड झाली नाही. टेस्ट थेट सुरू करूनही तुम्ही प्रश्न एडिट करू शकता.
                  </div>
                )}
              </div>
            </div>

            <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end' }}>
              <button 
                type="button" 
                onClick={() => setEditingTest(null)} 
                className="btn" 
                style={{ padding: '8px 24px', background: 'var(--glass-bg)', color: 'var(--text-primary)' }}
              >
                बंद करा (Close)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingTest && (
        <div className="modal-overlay" onClick={() => setDeletingTest(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ background: 'var(--bg-primary)', border: '1px solid var(--danger)', textAlign: 'left', minWidth: '300px' }}>
            <h2 style={{ fontSize: '1.25rem', marginBottom: '16px', color: 'var(--danger)' }}>⚠️ Delete Test?</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>Are you sure you want to permanently delete "{deletingTest.title}"? This cannot be undone.</p>
            <div className="flex-row gap-4">
              <button type="button" onClick={() => setDeletingTest(null)} className="btn" style={{ flex: 1, background: 'var(--glass-bg)' }}>Cancel</button>
              <button 
                type="button" 
                onClick={async () => {
                   const targetId = deletingTest._id || deletingTest.id;
                   // Optimistic UI Update
                   setHistory(history.filter(h => (h._id || h.id) !== targetId));
                   setDeletingTest(null);
                   try {
                     const res = await axios.delete(`https://mpsc-manager.onrender.com/api/custom-tests/${targetId}`);
                     if(res.data.success) {
                       toast.success('Test deleted successfully');
                     }
                   } catch(err) {
                     toast.error('Failed to update deletion on server');
                   }
                }} 
                className="btn btn-primary" style={{ flex: 1, background: 'linear-gradient(135deg, var(--danger), #b91c1c)', boxShadow: '0 4px 15px rgba(239, 68, 68, 0.4)' }}
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* All-Tests Global Leaderboard Modal */}
      {viewingLeaderboard && (
        <div className="modal-overlay" onClick={() => setViewingLeaderboard(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ background: 'var(--bg-primary)', border: '1px solid var(--border-color)', textAlign: 'left', maxWidth: '520px', width: '90%' }}>
            <div className="flex-row justify-between align-center" style={{ marginBottom: '16px' }}>
              <div className="flex-row gap-2 align-center">
                <FiAward size={24} style={{ color: 'var(--accent-primary)' }} />
                <div>
                  <h2 style={{ fontSize: '1.2rem', margin: 0 }}>🏆 सर्व टेस्ट्सचा महा-लीडरबोर्ड</h2>
                  <p style={{ margin: '2px 0 0 0', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>सर्व टेस्ट्सचे एकूण गुण & अचूकतेनुसार क्रमवारी</p>
                </div>
              </div>
              <button onClick={() => setViewingLeaderboard(null)} className="btn" style={{ padding: '6px 12px', fontSize: '0.8rem' }}>✕</button>
            </div>

            {lbLoading ? (
              <div style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                रँकिंग लोड होत आहे...
              </div>
            ) : lbData.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '30px', background: 'rgba(255,255,255,0.02)', borderRadius: '12px' }}>
                <span style={{ fontSize: '2rem' }}>🎯</span>
                <h4 style={{ margin: '8px 0 4px 0', color: 'var(--text-primary)' }}>अजून कोणीही रँक मिळवलेला नाही!</h4>
                <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  कोणतीही टेस्ट सोडवा आणि किमान १ बरोबर उत्तर देऊन थेट #१ रँक मिळवणारे पहिले व्हा!
                </p>
              </div>
            ) : (
              <div className="leaderboard-box-list" style={{ maxHeight: '360px', overflowY: 'auto' }}>
                {lbData.map((item, idx) => {
                  const isMe = item.userId === auth.currentUser?.uid;
                  const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
                  return (
                    <div key={idx} className={`leaderboard-item-row ${isMe ? 'leaderboard-item-row-me' : ''}`}>
                      <div className="lb-col-rank">{medal}</div>
                      <div className="lb-col-user">
                        <div className="lb-username">
                          {item.userName} {isMe && <span className="lb-me-tag">तुम्ही</span>}
                        </div>
                        <div className="lb-user-meta">
                          {item.totalTests || 1} टेस्ट्स सोडवल्या • {item.accuracy}% अचूकता
                        </div>
                      </div>
                      <div className="lb-col-score">
                        <span className="lb-score-val">{item.totalScore !== undefined ? item.totalScore : item.netScore}</span>
                        <span className="lb-score-label">एकूण गुण</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Full Question and Options Edit Modal */}
      <EditQuestionModal
        isOpen={Boolean(editingQuestionModalData)}
        initialData={editingQuestionModalData}
        onClose={() => setEditingQuestionModalData(null)}
        onSave={handleSaveQuestionEdit}
      />
    </>
  );

  const [pyqs, setPyqs] = useState(() => getDailyPyqs(false));
  const navigate = useNavigate();

  const handleRefreshPyqs = () => {
    const refreshed = getDailyPyqs(true);
    setPyqs(refreshed);
    toast.success("आजचे नवीन MPSC सराव प्रश्न लोड झाले! 🔄");
  };

  const togglePyq = (id) => {
    const updated = pyqs.map(p => {
      if (p.id === id) return { ...p, completed: !p.completed };
      return p;
    });
    setPyqs(updated);
    try {
      localStorage.setItem('practice_pyqs', JSON.stringify(updated));
    } catch (e) {}
  };

  const startPyqDrill = async (pyq) => {
    const toastId = toast.loading(`${pyq.title || 'सराव संच'} सुरू करत आहे...`);
    try {
      const newTest = generateDynamicMpscTest({
        subject: pyq.subject || 'all',
        questionCount: pyq.questionCount || 15,
        markingScheme: pyq.markingScheme || 'mpsc_rajyaseva',
        timeLimit: pyq.timeLimit || 15,
        topic: pyq.title
      });
      newTest.title = pyq.title || 'MPSC PYQ Drill';

      // Save into both caches for 0ms latency in TakeTest
      const cachedMocks = JSON.parse(localStorage.getItem('mpsc_cached_mocks') || '[]');
      const updatedMocks = [newTest, ...cachedMocks.filter(t => (t.id || t._id) !== newTest.id)];
      localStorage.setItem('mpsc_cached_mocks', JSON.stringify(updatedMocks));

      const cachedPractice = JSON.parse(localStorage.getItem('mpsc_cached_practice') || '[]');
      const updatedPractice = [newTest, ...cachedPractice.filter(t => (t.id || t._id) !== newTest.id)];
      localStorage.setItem('mpsc_cached_practice', JSON.stringify(updatedPractice));

      // Asynchronously sync to backend
      const usr = auth.currentUser;
      axios.post('https://mpsc-manager.onrender.com/api/custom-tests', {
        title: newTest.title,
        subject: newTest.subject,
        topic: newTest.topic,
        timeLimit: newTest.timeLimit,
        questions: newTest.questions,
        markingScheme: newTest.markingScheme,
        totalMarks: newTest.totalMarks,
        examDate: newTest.examDate,
        createdBy: usr?.uid || 'pyq_engine',
        creatorName: usr?.displayName ? usr.displayName.split(' ')[0] : 'PYQ Drill'
      }).catch(err => console.warn("Backend pyq sync notice:", err?.message));

      toast.success(`${pyq.title} सज्ज आहे! 🎯`, { id: toastId });
      navigate(`/test/${newTest.id}`);
    } catch (err) {
      toast.error('चाचणी सुरू करताना त्रुटी: ' + err.message, { id: toastId });
    }
  };

  const startSubjectDrill = async (subject) => {
    const toastId = toast.loading(`${subject} ड्रिल तयार करत आहे...`);
    try {
      const newTest = generateDynamicMpscTest({
        subject: subject,
        questionCount: 15,
        markingScheme: 'group_c',
        timeLimit: 15,
        topic: `${subject} Rapid Mastery Drill`
      });
      newTest.title = `${subject} Rapid Drill`;

      const cachedMocks = JSON.parse(localStorage.getItem('mpsc_cached_mocks') || '[]');
      const updatedMocks = [newTest, ...cachedMocks.filter(t => (t.id || t._id) !== newTest.id)];
      localStorage.setItem('mpsc_cached_mocks', JSON.stringify(updatedMocks));

      const cachedPractice = JSON.parse(localStorage.getItem('mpsc_cached_practice') || '[]');
      const updatedPractice = [newTest, ...cachedPractice.filter(t => (t.id || t._id) !== newTest.id)];
      localStorage.setItem('mpsc_cached_practice', JSON.stringify(updatedPractice));

      const usr = auth.currentUser;
      axios.post('https://mpsc-manager.onrender.com/api/custom-tests', {
        title: newTest.title,
        subject: newTest.subject,
        topic: newTest.topic,
        timeLimit: newTest.timeLimit,
        questions: newTest.questions,
        markingScheme: newTest.markingScheme,
        totalMarks: newTest.totalMarks,
        examDate: newTest.examDate,
        createdBy: usr?.uid || 'drill_engine',
        creatorName: usr?.displayName ? usr.displayName.split(' ')[0] : 'Subject Drill'
      }).catch(err => console.warn("Backend drill sync notice:", err?.message));

      toast.success(`${subject} ड्रिल सुरू झाली! 🚀`, { id: toastId });
      navigate(`/test/${newTest.id}`);
    } catch (err) {
      toast.error('ड्रिल तयार करताना त्रुटी: ' + err.message, { id: toastId });
    }
  };

  const copyShareLink = (testId) => {
    const link = `${window.location.origin}/test/${testId}`;
    navigator.clipboard.writeText(link);
    toast.success("Test link copied to clipboard! 📋");
  };

  useEffect(() => {
    let isMounted = true;

    // Safety timeout: Never let skeleton loader freeze for more than 1.5s
    const timeoutTimer = setTimeout(() => {
      if (isMounted) setLoading(false);
    }, 1500);

    const fetchPlan = async () => {
      try {
        const uid = auth.currentUser?.uid || 'testUser';
        const res = await axios.get(`https://mpsc-manager.onrender.com/api/plans/user/${uid}`, { timeout: 6000 });
        if (isMounted && res.data.success && res.data.hasPlan) {
          setHasPlan(true);
        }
      } catch (e) {
        console.warn("Plan fetch fallback", e?.message);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    
    const fetchHistory = async () => {
      try {
        const res = await axios.get('https://mpsc-manager.onrender.com/api/custom-tests/all', { timeout: 8000 });
        if (isMounted && res.data.success) {
          const practiceTests = res.data.data.filter(t => !(t.subject || '').includes('Mega') && !(t.title || '').includes('Mock'));
          setHistory(practiceTests);
          try {
            localStorage.setItem('mpsc_cached_practice', JSON.stringify(practiceTests));
          } catch(e) {}
        }
      } catch (e) {
        console.warn("History fetch fallback", e?.message);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    
    fetchPlan();
    fetchHistory();

    return () => {
      isMounted = false;
      clearTimeout(timeoutTimer);
    };
  }, []);

  const isTestSolved = (test) => {
    if (!test) return false;
    const tId = test._id || test.id;
    if (!tId) return false;

    // 1. Direct ID match in solvedSet
    if (solvedSet.has(tId)) return true;
    if (test.id && solvedSet.has(test.id)) return true;
    if (test._id && solvedSet.has(test._id)) return true;

    // 2. Direct check in localStorage mpsc_solved_tests
    try {
      const solvedList = JSON.parse(localStorage.getItem('mpsc_solved_tests') || '[]');
      if (Array.isArray(solvedList)) {
        if (solvedList.includes(tId) || (test.id && solvedList.includes(test.id)) || (test._id && solvedList.includes(test._id))) {
          return true;
        }
      }
    } catch(e) {}

    // 3. Direct check in localStorage mpsc_test_history strictly by testId
    try {
      const hist = JSON.parse(localStorage.getItem('mpsc_test_history') || '[]');
      if (Array.isArray(hist) && hist.some(h => h.testId && (h.testId === tId || h.testId === test.id || h.testId === test._id))) {
        return true;
      }
    } catch(e) {}

    // 4. Backend attemptedBy check strictly for the authenticated user ID (never anonymous)
    const currentUid = auth.currentUser?.uid;
    if (currentUid && currentUid !== 'anonymous' && Array.isArray(test.attemptedBy)) {
      if (test.attemptedBy.includes(currentUid)) return true;
    }

    return false;
  };

  const filteredHistory = history.filter(h => {
    if (!filterSubject) return true;
    const subj = (h.subject || '').toLowerCase();
    const filterId = filterSubject.toLowerCase();
    if (filterId === 'history') return subj.includes('history') || subj.includes('gk');
    return subj.includes(filterId);
  }).sort((a, b) => {
    const aSolved = isTestSolved(a) ? 1 : 0;
    const bSolved = isTestSolved(b) ? 1 : 0;
    return aSolved - bSolved;
  });

  if (loading) return (
    <div className="flex-col gap-6" style={{ paddingBottom: '40px' }}>
      <div className="flex-row justify-between" style={{ alignItems: 'center' }}>
        <div className="skeleton-box" style={{ height: '40px', width: '250px' }}></div>
      </div>
      <div className="skeleton-box" style={{ height: '20px', width: '60%' }}></div>
      
      <div className="dashboard-grid">
         <div className="glass-panel" style={{ padding: '24px', gridColumn: '1 / -1' }}>
            <div className="skeleton-box" style={{ height: '24px', width: '180px', marginBottom: '16px' }}></div>
            <div className="flex-row gap-4" style={{ overflow: 'hidden' }}>
               <div className="skeleton-box" style={{ height: '100px', minWidth: '280px' }}></div>
               <div className="skeleton-box" style={{ height: '100px', minWidth: '280px' }}></div>
               <div className="skeleton-box" style={{ height: '100px', minWidth: '280px' }}></div>
            </div>
         </div>
         <div className="glass-panel flex-col gap-4" style={{ padding: '24px' }}>
             <div className="skeleton-box" style={{ height: '24px', width: '150px' }}></div>
             <div className="skeleton-box" style={{ height: '50px', width: '100%' }}></div>
             <div className="skeleton-box" style={{ height: '50px', width: '100%' }}></div>
             <div className="skeleton-box" style={{ height: '50px', width: '100%' }}></div>
         </div>
      </div>
    </div>
  );

  const SUBJECTS = [
    { id: 'History', label: 'इतिहास', icon: '📖' },
    { id: 'Geography', label: 'भूगोल', icon: '🌍' },
    { id: 'Polity', label: 'राज्यव्यवस्था', icon: '🏛️' },
    { id: 'Economics', label: 'अर्थव्यवस्था', icon: '📈' },
    { id: 'Science', label: 'सामान्य विज्ञान', icon: '🧬' },
    { id: 'Math', label: 'गणित', icon: '🧮' },
    { id: 'Reasoning', label: 'बुद्धिमत्ता', icon: '🧠' },
    { id: 'Marathi', label: 'मराठी', icon: '🔠' },
    { id: 'English', label: 'इंग्रजी', icon: '🅰️' },
    { id: 'Current Affairs', label: 'चालू घडामोडी', icon: '📰' }
  ];

  const activeSubjectData = filterSubject ? SUBJECTS.find(s => s.id === filterSubject) : null;

  if (filterSubject && activeSubjectData && !filterTopic) {
    const testsForSubject = filteredHistory.filter(h => {
      const subj = (h.subject || '').toLowerCase();
      const activeId = activeSubjectData.id.toLowerCase();
      if (activeId === 'history') return subj.includes('history') || subj.includes('gk');
      return subj.includes(activeId);
    });
    
    if (testsForSubject.length === 0) {
      return (
        <div className="flex-col gap-6" style={{ paddingBottom: '40px', animation: 'fadeIn 0.3s' }}>
          <div className="flex-row gap-4 align-center" style={{ marginBottom: '8px' }}>
            <button className="btn" onClick={() => setFilterSubject('')} style={{ background: 'var(--glass-bg)', padding: '8px 16px', border: '1px solid var(--border-color)', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span>←</span> Back to All Subjects
            </button>
          </div>
          <div className="glass-panel" style={{ textAlign: 'center', padding: '40px' }}>
            <p style={{ color: 'var(--text-muted)' }}>No tests available for {activeSubjectData.label}.</p>
          </div>
        </div>
      );
    }

    const groupedTests = testsForSubject.reduce((acc, test) => {
      const topic = normalizeTopicName(test.topic);
      if(!acc[topic]) acc[topic] = [];
      const testId = test._id || test.id;
      const alreadyHas = testId && acc[topic].some(existing => (existing._id || existing.id) === testId);
      if (!alreadyHas) {
        acc[topic].push(test);
      }
      return acc;
    }, {});

    return (
      <div className="flex-col gap-6" style={{ paddingBottom: '40px', animation: 'fadeIn 0.3s' }}>
        <div className="flex-row gap-4 align-center" style={{ marginBottom: '8px' }}>
          <button className="btn" onClick={() => setFilterSubject('')} style={{ background: 'var(--glass-bg)', padding: '8px 16px', border: '1px solid var(--border-color)', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>←</span> Back to All Subjects
          </button>
        </div>
        
        <div className="flex-row justify-between" style={{ alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
          <h1 className="heading-gradient" style={{ fontSize: '2.5rem', margin: 0 }}>
            <span style={{ marginRight: '12px' }}>{activeSubjectData.icon}</span> 
            {activeSubjectData.label} Topics
          </h1>
          <button onClick={() => navigate('/test-maker', { state: { defaultSubject: activeSubjectData.id === 'Math' ? 'Maths' : activeSubjectData.id } })} className="btn" style={{ padding: '8px 16px', fontSize: '0.875rem', background: 'var(--glass-bg)', color: 'var(--text-primary)', border: '1px solid var(--border-color)' }}>
             + Create Test
          </button>
        </div>
        <p style={{ color: 'var(--text-secondary)' }}>Select a topic to view its tests.</p>
        
        <div className="dashboard-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))' }}>
          {Object.keys(groupedTests).map(topicName => (
            <button 
              key={topicName}
              onClick={() => setFilterTopic(topicName)}
              className="glass-card" 
              style={{ 
                 width: '100%',
                 padding: '24px 24px', 
                 display: 'flex', 
                 alignItems: 'center', 
                 justifyContent: 'flex-start',
                 gap: '16px', 
                 background: 'var(--glass-bg)',
                 border: '1px solid var(--border-color)',
                 borderRadius: '20px',
                 cursor: 'pointer',
                 transition: 'all 0.3s ease'
              }}
            >
              <span style={{ fontSize: '2.5rem' }}>📂</span>
              <span style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)', textAlign: 'left' }}>{topicName}</span>
              <span style={{ marginLeft: 'auto', background: 'rgba(255,255,255,0.1)', padding: '6px 12px', borderRadius: '12px', fontSize: '0.875rem' }}>{groupedTests[topicName].length} Tests</span>
            </button>
          ))}
        </div>
        {renderModals()}
      </div>
    );
  }

  if (filterSubject && activeSubjectData && filterTopic) {
    const targetCanonical = normalizeTopicName(filterTopic);
    const rawTestsForTopic = filteredHistory.filter(h => {
      const subj = (h.subject || '').toLowerCase();
      const activeId = activeSubjectData.id.toLowerCase();
      const isSubjMatch = activeId === 'history' ? (subj.includes('history') || subj.includes('gk')) : subj.includes(activeId);
      const testTopic = normalizeTopicName(h.topic);
      return isSubjMatch && testTopic === targetCanonical;
    });

    const seenTopicTestIds = new Set();
    const testsForTopic = rawTestsForTopic.filter(t => {
      const uid = t._id || t.id;
      if (uid && seenTopicTestIds.has(uid)) return false;
      if (uid) seenTopicTestIds.add(uid);
      return true;
    });

    return (
      <div className="flex-col gap-6" style={{ paddingBottom: '40px', animation: 'fadeIn 0.3s' }}>
        <div className="flex-row gap-4 align-center" style={{ marginBottom: '8px' }}>
          <button className="btn" onClick={() => setFilterTopic('')} style={{ background: 'var(--glass-bg)', padding: '8px 16px', border: '1px solid var(--border-color)', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>←</span> Back to Topics
          </button>
        </div>
        
        <div className="flex-row justify-between" style={{ alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
          <h1 className="heading-gradient" style={{ fontSize: '2.5rem', margin: 0 }}>
            📂 {filterTopic}
          </h1>
          <button onClick={() => navigate('/test-maker', { state: { defaultSubject: activeSubjectData.id === 'Math' ? 'Maths' : activeSubjectData.id } })} className="btn" style={{ padding: '8px 16px', fontSize: '0.875rem', background: 'var(--glass-bg)', color: 'var(--text-primary)', border: '1px solid var(--border-color)' }}>
             + Create Test
          </button>
        </div>
        
        <div className="dashboard-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))' }}>
          {testsForTopic.map(test => {
            const isSolved = isTestSolved(test);
            return (
            <div key={test._id || test.id} className="glass-card" style={{ padding: '16px', borderTop: isSolved ? '4px solid var(--success)' : '4px solid var(--accent-primary)', background: isSolved ? 'rgba(34, 197, 94, 0.05)' : 'var(--bg-primary)', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="flex-col gap-2">
                <div className="flex-row gap-2 align-center justify-between">
                  <h3 style={{ fontSize: '1.125rem', margin: 0, textDecoration: isSolved ? 'line-through' : 'none', color: isSolved ? 'var(--text-muted)' : 'var(--text-primary)' }}>{test.title}</h3>
                  <span className="badge pending" style={{ background: isSolved ? 'rgba(34, 197, 94, 0.2)' : 'var(--accent-glow)', color: isSolved ? 'var(--success)' : 'var(--accent-primary)', whiteSpace: 'nowrap' }}>{test.timeLimit} Mins</span>
                </div>
                <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                  {test.questions?.length || 0} Qs • {new Date(test.createdAt).toLocaleDateString()} {isSolved && <span style={{color:'var(--success)', fontWeight:'bold'}}> • Solved ✅</span>}
                </p>
              </div>
              <div className="flex-row gap-2" style={{ flexWrap: 'wrap', marginTop: 'auto' }}>
                <button title="Share Test" className="btn task-action-btn" onClick={() => copyShareLink(test._id || test.id)} style={{ padding: '8px 16px', background: 'rgba(34, 197, 94, 0.1)', color: 'var(--success)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span className="desktop-text"><FiShare2 /> Share</span>
                  <FiShare2 className="mobile-icon" size={16} />
                </button>
                <button title="Edit Test" className="btn task-action-btn" onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleOpenEditTest(test); }} style={{ padding: '8px 16px', background: 'rgba(59, 130, 246, 0.1)', color: 'var(--info)', display: 'flex', alignItems: 'center' }}>
                  <span className="desktop-text">Edit</span>
                  <FiEdit className="mobile-icon" size={16} />
                </button>
                <button title="Delete Test" className="btn task-action-btn" onClick={(e) => { e.preventDefault(); e.stopPropagation(); setDeletingTest(test); }} style={{ padding: '8px 16px', background: 'rgba(239, 68, 68, 0.1)', color: 'var(--danger)', display: 'flex', alignItems: 'center' }}>
                  <span className="desktop-text">Delete</span>
                  <FiTrash2 className="mobile-icon" size={16} />
                </button>
                <button title="Take Test" className="btn btn-primary task-action-btn" onClick={() => navigate(`/test/${test._id || test.id}`)} style={{ padding: '8px 24px', display: 'flex', alignItems: 'center', gap: '6px', background: isSolved ? 'var(--glass-bg)' : 'var(--accent-secondary)' }}>
                  <span className="desktop-text"><FiPlayCircle /> {isSolved ? 'Revise' : 'Take Test'}</span>
                  <FiPlayCircle className="mobile-icon" size={16} />
                </button>
              </div>
            </div>
            );
          })}
        </div>
        {renderModals()}
      </div>
    );
  }

  return (
    <div className="flex-col gap-6" style={{ paddingBottom: '40px', animation: 'fadeIn 0.3s' }}>
      <div className="flex-row justify-between" style={{ alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <h1 className="heading-gradient" style={{ fontSize: '2.5rem', margin: 0 }}>Practice & PYQ</h1>
        <div className="flex-row gap-2" style={{ alignItems: 'center', flexWrap: 'wrap' }}>
          <button 
            onClick={openGlobalLeaderboard}
            className="btn" 
            style={{ 
              background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.15), rgba(249, 115, 22, 0.15))', 
              color: '#f59e0b', 
              border: '1.5px solid rgba(245, 158, 11, 0.35)',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontWeight: 700,
              padding: '8px 16px',
              borderRadius: '12px',
              cursor: 'pointer'
            }}
          >
            <FiAward size={18} />
            <span>🏆 सर्व टेस्ट्सचा महा-लीडरबोर्ड</span>
          </button>
          {hasPlan && <button onClick={() => navigate('/test-maker')} className="btn btn-primary"><FiPlayCircle className="inline mr-2" /> Daily Challenge</button>}
        </div>
      </div>
      <p style={{ color: 'var(--text-secondary)' }}>Targeted daily practice based on your active study plan.</p>

      <div className="dashboard-grid">
        <div className="glass-panel" style={{ padding: '24px', maxWidth: '100%', overflowX: 'hidden' }}>
           <div className="flex-row justify-between align-center" style={{ marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
             <div>
               <h2 style={{ fontSize: '1.25rem', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                 🔥 Today's Assigned PYQs (आजचा सराव संच)
               </h2>
               <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                 MPSC आयोगाचे अधिकृत प्रश्न • दररोज नवीन विषयांचे संच
               </span>
             </div>
             <button 
               onClick={handleRefreshPyqs}
               className="btn"
               style={{ 
                 fontSize: '0.8rem', 
                 display: 'flex', 
                 alignItems: 'center', 
                 gap: '6px', 
                 background: 'rgba(59, 130, 246, 0.1)', 
                 color: '#60a5fa', 
                 border: '1px solid rgba(59, 130, 246, 0.3)',
                 padding: '6px 12px',
                 borderRadius: '10px',
                 cursor: 'pointer'
               }}
               title="आजचे नवीन सराव प्रश्न लोड करा"
             >
               <FiRefreshCw size={13} />
               <span>नवीन PYQs लोड करा</span>
             </button>
           </div>

           <div className="flex-row gap-4 horizontal-scroll" style={{ overflowX: 'auto', scrollSnapType: 'x mandatory', paddingBottom: '8px', scrollPadding: '0', width: '100%' }}>
             {pyqs.map(p => (
               <div 
                 key={p.id} 
                 className="glass-card" 
                 style={{ 
                   minWidth: '300px', 
                   maxWidth: '340px',
                   flex: '0 0 auto', 
                   scrollSnapAlign: 'start', 
                   padding: '18px', 
                   borderLeft: `4px solid ${p.completed ? 'var(--success)' : 'var(--accent-primary)'}`, 
                   background: p.completed ? 'rgba(34, 197, 94, 0.05)' : 'var(--glass-bg)',
                   transition: 'all 0.3s ease',
                   display: 'flex',
                   flexDirection: 'column',
                   justifyContent: 'space-between',
                   gap: '12px'
                 }}
               >
                 <div>
                   <div className="flex-row justify-between align-center" style={{ marginBottom: '6px' }}>
                     <span style={{ 
                       fontSize: '0.7rem', 
                       padding: '2px 8px', 
                       borderRadius: '6px', 
                       background: 'rgba(255, 255, 255, 0.08)',
                       color: 'var(--text-secondary)',
                       fontWeight: 600
                     }}>
                       {p.subject || 'MPSC GS'}
                     </span>
                     {p.badge && (
                       <span style={{ 
                         fontSize: '0.7rem', 
                         padding: '2px 8px', 
                         borderRadius: '6px', 
                         background: p.badge.includes('राज्यसेवा') ? 'rgba(245, 158, 11, 0.15)' : 'rgba(59, 130, 246, 0.15)',
                         color: p.badge.includes('राज्यसेवा') ? '#f59e0b' : '#60a5fa',
                         fontWeight: 700
                       }}>
                         {p.badge}
                       </span>
                     )}
                   </div>
                   <h3 style={{ 
                     fontSize: '1rem', 
                     lineHeight: '1.4', 
                     margin: '0 0 4px 0',
                     color: p.completed ? 'var(--text-muted)' : 'var(--text-primary)', 
                     textDecoration: p.completed ? 'line-through' : 'none' 
                   }}>
                     {p.title}
                   </h3>
                   <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', margin: 0 }}>
                     {p.completed ? '✅ आज सोडवून पूर्ण झाले' : p.meta}
                   </p>
                 </div>

                 <div className="flex-row gap-2" style={{ marginTop: 'auto', paddingTop: '8px', borderTop: '1px solid rgba(255, 255, 255, 0.05)' }}>
                   {p.completed ? (
                     <button 
                       className="btn" 
                       onClick={() => togglePyq(p.id)} 
                       title="Undo" 
                       style={{ 
                         width: '100%', 
                         padding: '8px', 
                         fontSize: '0.8rem', 
                         background: 'rgba(34, 197, 94, 0.12)', 
                         color: 'var(--success)', 
                         border: '1px solid rgba(34, 197, 94, 0.3)',
                         borderRadius: '8px',
                         display: 'flex',
                         alignItems: 'center',
                         justifyContent: 'center',
                         gap: '6px'
                       }}
                     >
                       <FiCheckCircle size={16} color="var(--success)" />
                       <span>पूर्ण झाले (बदला)</span>
                     </button>
                   ) : (
                     <>
                       <button 
                         onClick={() => startPyqDrill(p)} 
                         className="btn btn-primary" 
                         style={{ 
                           flex: 2, 
                           padding: '8px 12px', 
                           fontSize: '0.8rem', 
                           display: 'flex', 
                           alignItems: 'center', 
                           justifyContent: 'center', 
                           gap: '6px' 
                         }}
                       >
                         <span>🚀 सोडवा (Start)</span>
                       </button>
                       <button 
                         onClick={() => togglePyq(p.id)} 
                         className="btn" 
                         style={{ 
                           flex: 1, 
                           padding: '8px 10px', 
                           background: 'var(--glass-bg)', 
                           color: 'var(--text-secondary)', 
                           border: '1px solid var(--border-color)', 
                           fontSize: '0.8rem',
                           borderRadius: '8px'
                         }}
                         title="Mark as complete"
                       >
                         ✓ पूर्ण
                       </button>
                     </>
                   )}
                 </div>
               </div>
             ))}
           </div>
        </div>
        
        <div className="glass-panel" style={{ padding: '24px' }}>
          <h2 style={{ fontSize: '1.25rem', marginBottom: '8px' }}>🎯 Topic Wise Mastery</h2>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '14px' }}>
            क्लिक करा आणि थेट १५ प्रश्नांची रॅपिड सराव ड्रिल सोडवा
          </p>
          <div className="flex-col gap-0" style={{ maxHeight: '240px', overflowY: 'auto', paddingRight: '8px' }}>
            {CORE_MPSC_SUBJECTS.map((subject) => {
               const xp = xpMap[subject] || 0;
               return (
               <div key={subject} className="flex-row justify-between" style={{ alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--border-color)' }}>
                 <div style={{ display: 'flex', flexDirection: 'column' }}>
                   <span style={{ color: 'var(--text-primary)', fontSize: '0.9rem', fontWeight: 600 }}>{subject}</span>
                   <span style={{ color: xp > 0 ? '#10b981' : 'var(--accent-secondary)', fontSize: '0.75rem', fontWeight: 'bold' }}>
                     {xp > 0 ? `⚡ ${xp} XP Earned` : '0 XP Earned'}
                   </span>
                 </div>
                 <button 
                   className="btn" 
                   onClick={() => startSubjectDrill(subject)} 
                   style={{ 
                     padding: '6px 14px', 
                     fontSize: '0.75rem', 
                     background: 'var(--glass-bg)', 
                     color: 'var(--accent-primary)', 
                     border: '1px solid var(--accent-primary)',
                     borderRadius: '8px',
                     cursor: 'pointer'
                   }}
                 >
                   ⚡ Drill
                 </button>
               </div>
               );
            })}
          </div>
        </div>
          
          <div className="glass-panel" style={{ padding: '24px', gridColumn: '1 / -1' }}>
             <h2 style={{ fontSize: '1.25rem', marginBottom: '16px' }}>📚 Subject Wise Practice</h2>
             
             <div className="dashboard-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))' }}>
                {SUBJECTS.map(sub => {
                   const testsForThisSubject = history.filter(h => {
                     const subj = (h.subject || '').toLowerCase();
                     const subId = sub.id.toLowerCase();
                     if (subId === 'history') return subj.includes('history') || subj.includes('gk');
                     return subj.includes(subId);
                   });
                   
                   return (
                     <div key={sub.id} className="flex-col gap-2">
                        {/* BIG SUBJECT CARD */}
                        <button 
                           onClick={() => setFilterSubject(sub.id)}
                           className="glass-card" 
                           style={{ 
                              width: '100%',
                              padding: '24px 24px',
                              display: 'flex', 
                              alignItems: 'center', 
                              justifyContent: 'flex-start',
                              gap: '16px', 
                              background: 'var(--glass-bg)',
                              border: '1px solid var(--border-color)',
                              borderRadius: '20px',
                              cursor: 'pointer',
                              transition: 'all 0.3s ease'
                           }}
                        >
                           <span style={{ fontSize: '2.5rem' }}>{sub.icon}</span>
                           <span style={{ fontSize: '1.35rem', fontWeight: 600, color: 'var(--text-primary)' }}>{sub.label}</span>
                           <span style={{ marginLeft: 'auto', background: 'rgba(255,255,255,0.1)', padding: '6px 12px', borderRadius: '12px', fontSize: '0.875rem' }}>{testsForThisSubject.length} Tests</span>
                        </button>
                     </div>
                   );
                })}
             </div>
          </div>

        </div>
      {renderModals()}
    </div>
  );
};

export default Practice;

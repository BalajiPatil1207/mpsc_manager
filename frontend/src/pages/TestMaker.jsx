import React, { useState, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import {
  FiCode,
  FiPlay,
  FiCopy,
  FiCheckCircle,
  FiAlertCircle,
  FiTrash2,
  FiSave,
  FiAlignLeft,
  FiChevronDown,
  FiChevronUp
} from 'react-icons/fi';
import { auth } from '../firebase';

const SAMPLE_SSC_CGL_JSON = `[
  {
    "subject": "Maths",
    "chapter": "Percentage",
    "topic": "Election",
    "difficulty": "Medium",
    "question": "एक चुनाव में दो उम्मीदवार थे। विजेता को 60% मत मिले और वह 200 मतों से जीता। कुल मत कितने थे?",
    "options": ["800", "1000", "1200", "1500"],
    "correct_answer": "B",
    "explanation": "अंतर = 60% - 40% = 20% = 200 ⇒ कुल मत (100%) = 1000."
  },
  {
    "subject": "GK",
    "chapter": "Polity",
    "topic": "Fundamental Rights",
    "difficulty": "Easy",
    "question": "भारतीय संविधान के किस अनुच्छेद में अस्पृश्यता का उन्मूलन दिया गया है?",
    "options": ["अनुच्छेद 14", "अनुच्छेद 15", "अनुच्छेद 17", "अनुच्छेद 21"],
    "correct_answer": "C",
    "explanation": "अनुच्छेद 17 अस्पृश्यता के उन्मूलन से संबंधित है।"
  },
  {
    "subject": "English",
    "chapter": "Vocabulary",
    "topic": "Synonyms",
    "difficulty": "Easy",
    "question": "Choose the correct synonym of 'ABUNDANT':",
    "options": ["Scarce", "Plentiful", "Tiny", "Brief"],
    "correct_answer": "B",
    "explanation": "Abundant means existing in large quantities — Plentiful."
  }
]`;

const SUBJECT_OPTIONS = [
  'Maths',
  'Reasoning',
  'English',
  'GK',
  'Computer',
  'Full Mock (Mixed)'
];

const AI_PROMPT_TEMPLATE = (subject, topic) =>
  `Generate 15 SSC CGL 2027 PYQ-style MCQs on Subject: "${subject}", Chapter/Topic: "${topic}".
Return ONLY a valid JSON array (no markdown outside JSON) with these EXACT fields:
[
  {
    "subject": "${subject}",
    "chapter": "Chapter name (e.g. Percentage, Geometry, Polity)",
    "topic": "Specific topic (e.g. Election, Articles)",
    "difficulty": "Easy | Medium | Hard",
    "question": "Question text here",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correct_answer": "B",
    "explanation": "Short clear explanation"
  }
]
Rules: correct_answer must be "A", "B", "C", or "D".`;

const sanitizeJsonInput = (raw) =>
  (raw || '')
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2018\u2019]/g, "'")
    .trim();

const TestMaker = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const defaultSub = location.state?.defaultSubject || 'मात्रात्मक अभियोग्यता';

  const [testTitle, setTestTitle] = useState('');
  const [testSubject, setTestSubject] = useState(defaultSub);
  const [testTopic, setTestTopic] = useState('');
  const [timeLimit, setTimeLimit] = useState(20);
  const [markingScheme, setMarkingScheme] = useState('mpsc_rajyaseva'); // +2 / -0.5 Tier-I style
  const [jsonInput, setJsonInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPreview, setShowPreview] = useState(true);
  const [createdLink, setCreatedLink] = useState('');
  const [createdId, setCreatedId] = useState('');

  // Live JSON validation & parsing
  const { parsedQuestions, parseError } = useMemo(() => {
    const cleaned = sanitizeJsonInput(jsonInput);
    if (!cleaned) return { parsedQuestions: [], parseError: null };
    try {
      const data = JSON.parse(cleaned);
      if (!Array.isArray(data)) {
        return { parsedQuestions: [], parseError: 'JSON एक Array ([ ... ]) असणे आवश्यक आहे.' };
      }
      const valid = [];
      for (let i = 0; i < data.length; i++) {
        const q = data[i];
        if (!q || typeof q !== 'object') continue;
        const questionText = (q.question || q.q || '').toString().trim();
        const opts = Array.isArray(q.options) ? q.options.map(o => String(o)) : [];
        let ans = q.correct_answer ?? q.correctOption ?? q.correctAnswerIndex ?? q.answer ?? 0;
        if (typeof ans === 'string') {
          const u = ans.trim().toUpperCase();
          if (u === 'A') ans = 0;
          else if (u === 'B') ans = 1;
          else if (u === 'C') ans = 2;
          else if (u === 'D') ans = 3;
          else {
            const matchIdx = opts.findIndex(o => o.trim().toLowerCase() === ans.trim().toLowerCase());
            if (matchIdx !== -1) ans = matchIdx;
            else ans = parseInt(u, 10) || 0;
          }
        }
        if (questionText && opts.length >= 2) {
          valid.push({
            question: questionText,
            options: opts,
            correctOption: Math.max(0, Math.min(opts.length - 1, Number(ans) || 0)),
            explanation: (q.explanation || '').toString().trim(),
            subject: (q.subject || testSubject || 'General').toString().trim(),
            chapter: (q.chapter || testTopic || q.subject || testSubject || 'General').toString().trim(),
            topic: (q.topic || q.chapter || testTopic || 'General').toString().trim(),
            difficulty: (q.difficulty || 'Medium').toString().trim()
          });
        }
      }
      if (valid.length === 0) {
        return { parsedQuestions: [], parseError: 'वैध प्रश्न सापडले नाहीत. प्रत्येक ऑब्जेक्टमध्ये "question" आणि "options" असू द्या.' };
      }
      return { parsedQuestions: valid, parseError: null };
    } catch (err) {
      return { parsedQuestions: [], parseError: `JSON सिंटॅक्स चूक: ${err.message}` };
    }
  }, [jsonInput, testSubject]);

  const handleFormatJson = () => {
    const cleaned = sanitizeJsonInput(jsonInput);
    if (!cleaned) return;
    try {
      const formatted = JSON.stringify(JSON.parse(cleaned), null, 2);
      setJsonInput(formatted);
      toast.success('JSON सुटसुटीत फॉर्मॅट झाले!');
    } catch {
      toast.error('आधी वैध JSON पेस्ट करा!');
    }
  };

  const handleCopyPrompt = () => {
    const prompt = AI_PROMPT_TEMPLATE(testSubject, testTopic || testSubject);
    navigator.clipboard.writeText(prompt);
    toast.success('AI Prompt कॉपी झाला! ChatGPT/Gemini मध्ये पेस्ट करा.');
  };

  const handleSaveTest = async (autoStart = false) => {
    if (parsedQuestions.length === 0) {
      return toast.error('कृपया वैध JSON प्रश्न पेस्ट करा!');
    }

    const finalTitle = testTitle.trim() || `${testSubject} टेस्ट (${parsedQuestions.length} Qs)`;
    const finalTopic = testTopic.trim() || testSubject;
    const isTier1 = markingScheme === 'mpsc_rajyaseva';
    const marksPerQ = isTier1 ? 2 : 1;
    const penaltyPerQ = isTier1 ? 0.5 : 0.25;

    setIsSubmitting(true);
    const toastId = toast.loading('टेस्ट सेव्ह होत आहे...');

    const localFallbackId = `custom_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    let finalTestId = localFallbackId;

    const testPayload = {
      title: finalTitle,
      subject: testSubject,
      topic: finalTopic,
      timeLimit: Math.max(1, Number(timeLimit) || parsedQuestions.length),
      markingScheme,
      marksPerQuestion: marksPerQ,
      penaltyPerQuestion: penaltyPerQ,
      totalMarks: parsedQuestions.length * marksPerQ,
      questions: parsedQuestions,
      examTag: 'SSC_CGL_2027',
      createdAt: new Date().toISOString(),
      createdBy: auth.currentUser?.uid || 'anonymous',
      creatorName: auth.currentUser?.displayName ? auth.currentUser.displayName.split(' ')[0] : 'CGL Aspirant'
    };

    try {
      const res = await axios.post('https://mpsc-manager.onrender.com/api/custom-tests', testPayload, { timeout: 9000 });
      if (res.data?.success && res.data?.testId) {
        finalTestId = res.data.testId;
      }
    } catch (err) {
      console.warn('Backend save fallback to local cache:', err?.message);
    }

    const savedObj = {
      ...testPayload,
      id: finalTestId,
      _id: finalTestId,
      examDate: new Date().toLocaleDateString('mr-IN'),
      createdAt: new Date().toISOString(),
      attemptedBy: []
    };

    try {
      const cachedMocks = JSON.parse(localStorage.getItem('mpsc_cached_mocks') || '[]');
      localStorage.setItem('mpsc_cached_mocks', JSON.stringify([savedObj, ...cachedMocks]));
      const cachedPractice = JSON.parse(localStorage.getItem('mpsc_cached_practice') || '[]');
      localStorage.setItem('mpsc_cached_practice', JSON.stringify([savedObj, ...cachedPractice]));
    } catch (e) {}

    setCreatedId(finalTestId);
    setCreatedLink(`${window.location.origin}/test/${finalTestId}`);
    setIsSubmitting(false);

    toast.success(`🎉 "${finalTitle}" तयार झाली! (${parsedQuestions.length} प्रश्न)`, { id: toastId });

    if (autoStart) {
      navigate(`/test/${finalTestId}`);
    }
  };

  return (
    <div className="cgl-page">
      {/* Page Header */}
      <div className="cgl-hero-header accent-orange">
        <div>
          <span className="cgl-eyebrow">JSON TEST CREATOR</span>
          <h1 className="cgl-page-title">नवीन टेस्ट बनवा</h1>
          <p className="cgl-page-subtitle">
            फक्त JSON पेस्ट करा — अचूक व्हॅलिडेशन, थेट प्रिव्ह्यू आणि १ क्लिकवर टेस्ट तयार.
          </p>
        </div>

        <div className="cgl-header-actions">
          <button type="button" onClick={handleCopyPrompt} className="cgl-btn-ghost">
            <FiCopy size={15} /> AI Prompt कॉपी
          </button>
          <button
            type="button"
            onClick={() => {
              setJsonInput(SAMPLE_SSC_CGL_JSON);
              if (!testTitle) setTestTitle('SSC CGL Quick Sample Test');
              toast.success('नमुना JSON लोड झाले!');
            }}
            className="cgl-btn-ghost"
          >
            <FiCode size={15} /> Sample
          </button>
        </div>
      </div>

      {/* Created Success Banner */}
      {createdId && (
        <div className="cgl-success-banner">
          <div className="cgl-success-banner-text">
            <FiCheckCircle size={20} />
            <div>
              <strong>टेस्ट यशस्वीरीत्या सेव्ह झाली!</strong>
              <div className="cgl-muted-sm">तुम्ही आताच सोडवू शकता किंवा लिंक शेअर करू शकता.</div>
            </div>
          </div>
          <div className="cgl-row-gap-sm">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(createdLink);
                toast.success('टेस्ट लिंक कॉपी झाली!');
              }}
              className="cgl-btn-ghost"
            >
              <FiCopy size={14} /> लिंक कॉपी
            </button>
            <button
              type="button"
              onClick={() => navigate(`/test/${createdId}`)}
              className="cgl-btn-primary"
            >
              <FiPlay size={14} /> सुरू करा
            </button>
          </div>
        </div>
      )}

      {/* Main Split Card Layout */}
      <div className="cgl-card-elevated">
        <div className="cgl-section-label">१. टेस्ट तपशील</div>
        <div className="cgl-form-grid">
          <div className="cgl-field">
            <label>टेस्टचे नाव (Title)</label>
            <input
              type="text"
              placeholder="उदा. Percentage PYQ Set 1"
              value={testTitle}
              onChange={(e) => setTestTitle(e.target.value)}
              className="cgl-input"
            />
          </div>

          <div className="cgl-field">
            <label>विषय (Subject)</label>
            <select
              value={testSubject}
              onChange={(e) => setTestSubject(e.target.value)}
              className="cgl-input"
            >
              {SUBJECT_OPTIONS.map(sub => (
                <option key={sub} value={sub}>{sub}</option>
              ))}
            </select>
          </div>

          <div className="cgl-field">
            <label>उपविषय (Topic)</label>
            <input
              type="text"
              placeholder="उदा. Profit & Loss / Articles"
              value={testTopic}
              onChange={(e) => setTestTopic(e.target.value)}
              className="cgl-input"
            />
          </div>

          <div className="cgl-field-row">
            <div className="cgl-field">
              <label>वेळ (मिनिटे)</label>
              <input
                type="number"
                min="1"
                value={timeLimit}
                onChange={(e) => setTimeLimit(e.target.value)}
                className="cgl-input"
              />
            </div>

            <div className="cgl-field">
              <label>मार्किंग स्कीम</label>
              <select
                value={markingScheme}
                onChange={(e) => setMarkingScheme(e.target.value)}
                className="cgl-input"
              >
                <option value="mpsc_rajyaseva">CGL +2 / -0.5</option>
                <option value="group_c">+1 / -0.25</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* JSON Editor Card */}
      <div className="cgl-card-elevated">
        <div className="cgl-editor-header">
          <div className="cgl-editor-title-row">
            <FiCode size={18} color="var(--accent-primary)" />
            <span>२. प्रश्न JSON पेस्ट करा</span>
            {parsedQuestions.length > 0 && (
              <span className="cgl-pill-success">
                <FiCheckCircle size={13} /> {parsedQuestions.length} प्रश्न रेडी
              </span>
            )}
            {parseError && (
              <span className="cgl-pill-danger">
                <FiAlertCircle size={13} /> त्रुटी
              </span>
            )}
          </div>

          <div className="cgl-row-gap-sm">
            <button type="button" onClick={handleFormatJson} className="cgl-btn-chip" disabled={!jsonInput.trim()}>
              <FiAlignLeft size={13} /> Format
            </button>
            <button
              type="button"
              onClick={() => setJsonInput('')}
              className="cgl-btn-chip danger"
              disabled={!jsonInput.trim()}
            >
              <FiTrash2 size={13} /> Clear
            </button>
          </div>
        </div>

        <textarea
          value={jsonInput}
          onChange={(e) => setJsonInput(e.target.value)}
          placeholder={`[\n  {\n    "subject": "Maths",\n    "chapter": "Percentage",\n    "topic": "Election",\n    "difficulty": "Medium",\n    "question": "तुमचा प्रश्न येथे लिहा...",\n    "options": ["A", "B", "C", "D"],\n    "correct_answer": "B",\n    "explanation": "थोडक्यात स्पष्टीकरण"\n  }\n]`}
          spellCheck={false}
          className="cgl-json-textarea"
        />

        {parseError && (
          <div className="cgl-error-box">
            <FiAlertCircle size={16} />
            <span>{parseError}</span>
          </div>
        )}

        {/* Primary Action Bar */}
        <div className="cgl-action-bar">
          <button
            type="button"
            onClick={() => handleSaveTest(false)}
            disabled={isSubmitting || parsedQuestions.length === 0}
            className="cgl-btn-ghost lg"
          >
            <FiSave size={16} /> फक्त सेव्ह करा
          </button>
          <button
            type="button"
            onClick={() => handleSaveTest(true)}
            disabled={isSubmitting || parsedQuestions.length === 0}
            className="cgl-btn-primary lg"
          >
            <FiPlay size={16} /> टेस्ट सेव्ह करा व सोडवा
          </button>
        </div>
      </div>

      {/* Live Parsed Preview */}
      {parsedQuestions.length > 0 && (
        <div className="cgl-card-elevated">
          <div
            onClick={() => setShowPreview(p => !p)}
            className="cgl-accordion-head"
          >
            <span className="cgl-section-label" style={{ margin: 0 }}>
              ३. प्रश्न प्रिव्ह्यू ({parsedQuestions.length})
            </span>
            {showPreview ? <FiChevronUp size={18} /> : <FiChevronDown size={18} />}
          </div>

          {showPreview && (
            <div className="cgl-preview-list">
              {parsedQuestions.slice(0, 20).map((q, idx) => (
                <div key={idx} className="cgl-preview-item">
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '8px' }}>
                    <span className="cgl-subject-tag">{q.subject}</span>
                    {q.chapter && <span className="cgl-subject-tag" style={{ background: 'rgba(16,185,129,0.12)', color: '#059669' }}>{q.chapter}</span>}
                    {q.topic && q.topic !== q.chapter && <span className="cgl-muted-sm">• {q.topic}</span>}
                    {q.difficulty && <span className="cgl-muted-sm" style={{ marginLeft: 'auto', fontWeight: 700 }}>{q.difficulty}</span>}
                  </div>
                  <div className="cgl-preview-q">
                    <span className="cgl-q-num">Q{idx + 1}.</span> {q.question}
                  </div>
                  <div className="cgl-preview-opts">
                    {q.options.map((opt, oi) => {
                      const isAns = oi === q.correctOption;
                      return (
                        <div key={oi} className={`cgl-preview-opt ${isAns ? 'correct' : ''}`}>
                          <strong>{String.fromCharCode(65 + oi)}.</strong>
                          <span>{opt}</span>
                          {isAns && <FiCheckCircle size={13} className="cgl-opt-check" />}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
              {parsedQuestions.length > 20 && (
                <div className="cgl-muted-sm" style={{ textAlign: 'center', paddingTop: '8px' }}>
                  + आणखी {parsedQuestions.length - 20} प्रश्न टेस्टमध्ये समाविष्ट आहेत
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default TestMaker;

// Daily Syllabus Target Engine & Weekly Mock Generator (from Solved Tests)
import masterSyllabus from '../data/masterSyllabus.json';
import {
  getMicroSyllabusProgress,
  toggleSubtopicStatus,
  getSubtopicKey
} from './syllabusTracker.js';

const DAILY_TARGETS_KEY = 'cgl_daily_syllabus_targets';
const WEEKLY_MOCKS_KEY = 'cgl_weekly_mocks';
export const FRESH_RESET_KEY = 'cgl_fresh_reset_v2';
export const FRESH_RESET_TS_KEY = 'cgl_fresh_reset_ts';

// One-time & manual fresh reset to clear ALL old MPSC tests/PYQs/history
export const performFreshCglReset = () => {
  const keysToRemove = [
    'mpsc_cached_mocks',
    'mpsc_cached_practice',
    'mpsc_solved_tests',
    'mpsc_test_history',
    'mpsc_cached_mistakes',
    'mpsc_deleted_mistakes',
    'practice_pyqs',
    'practice_pyqs_date',
    'mpsc_srs_deck',
    'mpsc_global_question_overrides',
    'cgl_weekly_mocks',
    'tests_taken',
    'practice_accuracy',
    'weekly_completed',
    'xp_total',
    'study_deficit_hours',
    'study_backlog_tasks',
    'study_penalty_history',
    'total_xp_penalties'
  ];

  try {
    keysToRemove.forEach(k => localStorage.removeItem(k));
    // Also remove all xp_*, mpsc_test_overrides_*, mpsc_active_test_* keys
    const dynamicKeys = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && (k.startsWith('xp_') || k.startsWith('mpsc_test_overrides_') || k.startsWith('mpsc_active_test_'))) {
        dynamicKeys.push(k);
      }
    }
    dynamicKeys.forEach(k => localStorage.removeItem(k));

    localStorage.setItem(FRESH_RESET_KEY, 'true');
    localStorage.setItem(FRESH_RESET_TS_KEY, new Date().toISOString());
    window.dispatchEvent(new Event('storage'));
    window.dispatchEvent(new Event('mpsc_test_submitted'));
  } catch (e) {}
};

export const ensureFreshCglWorkspace = () => {
  try {
    if (localStorage.getItem(FRESH_RESET_KEY) !== 'true') {
      performFreshCglReset();
      return true;
    }
  } catch (e) {}
  return false;
};

// Strictly checks if a test belongs to the fresh SSC CGL workspace (blocks old 983 MPSC tests!)
export const isCglFreshTest = (t) => {
  if (!t) return false;
  if (t.examTag === 'SSC_CGL_2027') return true;
  if (t.isMistakeMock) return false;
  const resetTs = localStorage.getItem(FRESH_RESET_TS_KEY);
  if (resetTs && t.createdAt) {
    const tMs = new Date(t.createdAt).getTime();
    const rMs = new Date(resetTs).getTime();
    if (!isNaN(tMs) && !isNaN(rMs) && tMs >= rMs) return true;
  }
  return false;
};

export const getTodayIso = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

// Returns ISO week key like "2026-W52" (Mon–Sun)
export const getCurrentWeekKey = (date = new Date()) => {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
};

export const getCurrentWeekRangeLabel = () => {
  const now = new Date();
  const day = now.getDay() || 7; // Mon=1 .. Sun=7
  const mon = new Date(now);
  mon.setDate(now.getDate() - day + 1);
  const sun = new Date(mon);
  sun.setDate(mon.getDate() + 6);
  const fmt = (dt) => dt.toLocaleDateString('mr-IN', { day: 'numeric', month: 'short' });
  return `${fmt(mon)} – ${fmt(sun)}`;
};

// Flatten all syllabus items for a given examKey
export const getFlatSyllabusItems = (examKey = 'SSC_CGL_TIER1') => {
  const arr = masterSyllabus?.syllabus?.[examKey] || [];
  const items = [];
  arr.forEach(subItem => {
    const subject = subItem.subject;
    (subItem.topics || []).forEach(top => {
      (top.subtopics || []).forEach(subtopic => {
        const key = getSubtopicKey(subject, top.name, subtopic);
        items.push({
          key,
          examKey,
          subject,
          topic: top.name,
          subtopic,
          priority: subItem.priority || 'medium'
        });
      });
    });
  });
  return items;
};

// Fixed daily task key for Reasoning Practice Set (NO chapter study for Reasoning!)
const REASONING_PRACTICE_PREFIX = 'daily_reasoning_practice_';
export const getTodayReasoningKey = () => `${REASONING_PRACTICE_PREFIX}${getTodayIso()}`;

const isReasoningSubject = (sub = '') => {
  const s = sub.toLowerCase();
  return s.includes('बुद्धिमत्ता') || s.includes('तर्क') || s.includes('reasoning');
};

// Smart auto-picker:
// - ALWAYS includes 1 fixed "Reasoning Practice Set" daily task (user already completed Reasoning chapters)
// - Picks 1 unstudied topic each from Quant, English, and 2 from GA (Polity -> History -> Geo -> Science -> Economy -> Static)
export const generateDailyTargetsFromSyllabus = (examKey = 'SSC_CGL_TIER1', skipKeys = new Set()) => {
  const progress = getMicroSyllabusProgress();
  const allItems = getFlatSyllabusItems(examKey);
  const bySubject = {};

  allItems.forEach(item => {
    if (!bySubject[item.subject]) bySubject[item.subject] = [];
    bySubject[item.subject].push(item);
  });

  const pickNextForSubject = (subject) => {
    const list = bySubject[subject] || [];
    const unstudied = list.filter(i => !progress.studied[i.key] && !skipKeys.has(i.key));
    if (unstudied.length > 0) return unstudied[0];
    const notSkipped = list.filter(i => !skipKeys.has(i.key));
    return notSkipped[0] || null;
  };

  // Fixed Reasoning Practice Set daily task
  const reasoningPracticeTask = {
    key: getTodayReasoningKey(),
    examKey,
    subject: 'सामान्य बुद्धिमत्ता और तर्क',
    topic: 'Practice Set (अध्याय पूर्ण)',
    subtopic: 'Reasoning Practice Set (25 प्रश्न सराव)',
    isPracticeSet: true,
    priority: 'high'
  };

  const targets = [reasoningPracticeTask];

  if (examKey === 'SSC_CGL_TIER1') {
    // Pick 1 from Quant, 1 from English (NO Reasoning chapter!)
    ['मात्रात्मक अभियोग्यता', 'English Comprehension'].forEach(sub => {
      const picked = pickNextForSubject(sub);
      if (picked) targets.push(picked);
    });

    // Pick 2 from GA subjects
    const gaSubjects = [
      'भारतीय राजव्यवस्था',
      'इतिहास',
      'भूगोल',
      'सामान्य विज्ञान',
      'अर्थव्यवस्था',
      'स्टैटिक जीके और समसामयिकी'
    ];
    let gaPicked = 0;
    for (const sub of gaSubjects) {
      if (gaPicked >= 2) break;
      const list = bySubject[sub] || [];
      const nextUnstudied = list.find(i => !progress.studied[i.key] && !skipKeys.has(i.key));
      if (nextUnstudied) {
        targets.push(nextUnstudied);
        gaPicked++;
      }
    }
    if (gaPicked === 0) {
      const fallback = pickNextForSubject('भारतीय राजव्यवस्था');
      if (fallback) targets.push(fallback);
    }
  } else {
    // Tier-II: pick 1 from each non-Reasoning section + Reasoning Practice Set
    Object.keys(bySubject).forEach(sub => {
      if (isReasoningSubject(sub)) return;
      const picked = pickNextForSubject(sub);
      if (picked) targets.push(picked);
    });
  }

  return targets;
};

export const loadTodayTargets = (examKey = 'SSC_CGL_TIER1') => {
  const today = getTodayIso();
  try {
    const raw = localStorage.getItem(DAILY_TARGETS_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      const hasReasoningPractice = Array.isArray(saved?.items) && saved.items.some(i => i.isPracticeSet && i.key === getTodayReasoningKey());
      if (saved && saved.date === today && saved.examKey === examKey && hasReasoningPractice && saved.items.length > 0) {
        const progress = getMicroSyllabusProgress();
        return saved.items.map(item => ({
          ...item,
          done: item.isPracticeSet
            ? Boolean(localStorage.getItem(item.key) === 'true')
            : Boolean(progress.studied[item.key])
        }));
      }
    }
  } catch (e) {}

  const fresh = generateDailyTargetsFromSyllabus(examKey).map(item => ({
    ...item,
    done: item.isPracticeSet ? Boolean(localStorage.getItem(item.key) === 'true') : false
  }));
  saveTodayTargets(fresh, examKey);
  return fresh;
};

export const saveTodayTargets = (items, examKey = 'SSC_CGL_TIER1') => {
  const today = getTodayIso();
  try {
    localStorage.setItem(DAILY_TARGETS_KEY, JSON.stringify({
      date: today,
      examKey,
      items
    }));
  } catch (e) {}
};

export const refreshTodayTargets = (currentItems = [], examKey = 'SSC_CGL_TIER1') => {
  const skipKeys = new Set(currentItems.filter(i => !i.isPracticeSet).map(i => i.key));
  const progress = getMicroSyllabusProgress();
  const next = generateDailyTargetsFromSyllabus(examKey, skipKeys).map(item => ({
    ...item,
    done: item.isPracticeSet
      ? Boolean(localStorage.getItem(item.key) === 'true')
      : Boolean(progress.studied[item.key])
  }));
  const finalItems = next.length > 1
    ? next
    : generateDailyTargetsFromSyllabus(examKey).map(i => ({
        ...i,
        done: i.isPracticeSet ? Boolean(localStorage.getItem(i.key) === 'true') : Boolean(progress.studied[i.key])
      }));
  saveTodayTargets(finalItems, examKey);
  return finalItems;
};

export const toggleDailyTargetItem = (key, examKey = 'SSC_CGL_TIER1') => {
  if (key.startsWith(REASONING_PRACTICE_PREFIX)) {
    const isNowDone = localStorage.getItem(key) !== 'true';
    localStorage.setItem(key, isNowDone ? 'true' : 'false');
    const updated = loadTodayTargets(examKey).map(item =>
      item.key === key ? { ...item, done: isNowDone } : item
    );
    saveTodayTargets(updated, examKey);
    return { items: updated, done: isNowDone, xpEarned: isNowDone ? 10 : 0 };
  }

  const result = toggleSubtopicStatus(key, 'studied');
  const updated = loadTodayTargets(examKey).map(item =>
    item.key === key ? { ...item, done: result.newVal } : item
  );
  saveTodayTargets(updated, examKey);
  return { items: updated, done: result.newVal, xpEarned: result.xpEarned };
};

// Returns exact counts of Solved & Unsolved fresh SSC CGL tests
export const getTestCounts = () => {
  const solvedIds = new Set();
  try {
    const s = JSON.parse(localStorage.getItem('mpsc_solved_tests') || '[]');
    if (Array.isArray(s)) s.forEach(id => id && solvedIds.add(String(id)));
  } catch {}
  try {
    const h = JSON.parse(localStorage.getItem('mpsc_test_history') || '[]');
    if (Array.isArray(h)) h.forEach(item => item?.testId && solvedIds.add(String(item.testId)));
  } catch {}

  const map = new Map();
  const add = (t) => {
    if (!t) return;
    const id = String(t._id || t.id || '');
    if (!id || t.isMistakeMock || t.isWeeklyMock || id.startsWith('weekly_mock_')) return;
    if (!isCglFreshTest(t)) return;
    map.set(id, t);
  };
  try {
    const p = JSON.parse(localStorage.getItem('mpsc_cached_practice') || '[]');
    if (Array.isArray(p)) p.forEach(add);
  } catch {}
  try {
    const m = JSON.parse(localStorage.getItem('mpsc_cached_mocks') || '[]');
    if (Array.isArray(m)) m.forEach(add);
  } catch {}

  let solved = 0;
  let unsolved = 0;
  map.forEach((t, id) => {
    const done = solvedIds.has(id) || (Array.isArray(t.attemptedBy) && t.attemptedBy.length > 0);
    if (done) solved++;
    else unsolved++;
  });

  return { total: map.size, solved, unsolved };
};

// Computes weak topics & recent wrong questions for "माझं काय चुकतंय?" analysis
export const getWeakTopicsSummary = () => {
  let history = [];
  try {
    const raw = JSON.parse(localStorage.getItem('mpsc_test_history') || '[]');
    if (Array.isArray(raw)) history = raw;
  } catch {}

  const byTopic = {};
  const wrongQuestions = [];

  history.forEach(h => {
    const topicName = (h.topic || h.title || h.subject || 'SSC CGL').trim();
    const subjectName = (h.subject || 'SSC CGL').trim();
    const key = `${subjectName}__${topicName}`;

    if (!byTopic[key]) {
      byTopic[key] = {
        key,
        subject: subjectName,
        topic: topicName,
        tests: 0,
        correct: 0,
        wrong: 0,
        accSum: 0
      };
    }
    byTopic[key].tests += 1;
    byTopic[key].correct += Number(h.correctCount) || 0;
    byTopic[key].wrong += Number(h.wrongCount) || 0;
    byTopic[key].accSum += Number(h.accuracy) || 0;

    if (Array.isArray(h.wrongQuestions)) {
      h.wrongQuestions.forEach(wq => {
        if (wq && wq.question) {
          wrongQuestions.push({
            ...wq,
            testTitle: h.title || 'Test',
            date: h.date || ''
          });
        }
      });
    }
  });

  const topicRows = Object.values(byTopic)
    .map(r => ({
      ...r,
      avgAcc: Math.round(r.accSum / r.tests)
    }))
    .sort((a, b) => a.avgAcc - b.avgAcc || b.wrong - a.wrong);

  const weakTopics = topicRows.filter(r => r.avgAcc < 70 || r.wrong >= 2);

  return {
    topicRows,
    weakTopics,
    recentWrong: wrongQuestions.slice(0, 20)
  };
};

// =======================================================
// WEEKLY MOCK TEST ENGINE (Strictly from SOLVED tests!)
// =======================================================

export const collectSolvedTestQuestions = (remoteTests = []) => {
  const solvedIds = new Set();
  const history = [];
  try {
    const solved = JSON.parse(localStorage.getItem('mpsc_solved_tests') || '[]');
    if (Array.isArray(solved)) solved.forEach(id => id && solvedIds.add(String(id)));
  } catch (e) {}

  try {
    const hist = JSON.parse(localStorage.getItem('mpsc_test_history') || '[]');
    if (Array.isArray(hist)) {
      hist.forEach(h => {
        if (h?.testId) solvedIds.add(String(h.testId));
        history.push(h);
      });
    }
  } catch (e) {}

  // Pool all candidate tests from local caches + optional remote tests
  const allTestsMap = new Map();
  const addTest = (t) => {
    if (!t) return;
    const id = String(t._id || t.id || '');
    if (!id) return;
    // Skip previous weekly mocks & ALL old pre-reset MPSC tests
    if (t.isWeeklyMock || id.startsWith('weekly_mock_')) return;
    if (!isCglFreshTest(t)) return;
    if (!allTestsMap.has(id) || ((t.questions?.length || 0) > (allTestsMap.get(id).questions?.length || 0))) {
      allTestsMap.set(id, t);
    }
  };

  try {
    const cachedMocks = JSON.parse(localStorage.getItem('mpsc_cached_mocks') || '[]');
    if (Array.isArray(cachedMocks)) cachedMocks.forEach(addTest);
  } catch (e) {}
  try {
    const cachedPractice = JSON.parse(localStorage.getItem('mpsc_cached_practice') || '[]');
    if (Array.isArray(cachedPractice)) cachedPractice.forEach(addTest);
  } catch (e) {}
  if (Array.isArray(remoteTests)) remoteTests.forEach(addTest);

  // Extract unique questions ONLY from solved tests
  const seenQ = new Set();
  const uniqueQuestions = [];
  const solvedTestsIncluded = [];

  allTestsMap.forEach((test, id) => {
    const hasAttemptedBy = Array.isArray(test.attemptedBy) && test.attemptedBy.length > 0;
    const isSolved = solvedIds.has(id) || hasAttemptedBy;
    if (!isSolved) return;

    const qList = Array.isArray(test.questions) ? test.questions : [];
    if (qList.length === 0) return;

    let addedFromThisTest = 0;
    qList.forEach(q => {
      if (!q || !q.question || !Array.isArray(q.options) || q.options.length < 2) return;
      const norm = q.question.trim().toLowerCase().replace(/\s+/g, ' ');
      if (seenQ.has(norm)) return;
      seenQ.add(norm);
      uniqueQuestions.push({
        question: q.question,
        options: [...q.options],
        correctOption: typeof q.correctOption === 'number' ? q.correctOption : 0,
        explanation: q.explanation || '',
        subject: q.subject || test.subject || 'SSC CGL',
        sourceTestTitle: test.title || 'Solved Test'
      });
      addedFromThisTest++;
    });

    if (addedFromThisTest > 0) {
      solvedTestsIncluded.push({
        id,
        title: test.title || 'Solved Test',
        subject: test.subject || 'SSC CGL',
        questionCount: addedFromThisTest
      });
    }
  });

  return {
    uniqueQuestions,
    solvedTestsIncluded,
    totalSolvedTests: solvedIds.size,
    history
  };
};

export const getWeeklyMocksList = () => {
  try {
    const raw = localStorage.getItem(WEEKLY_MOCKS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {}
  return [];
};

export const getThisWeekMock = () => {
  const weekKey = getCurrentWeekKey();
  return getWeeklyMocksList().find(m => m.weekKey === weekKey) || null;
};

export const createWeeklyMockFromSolved = (requestedCount = 25, remoteTests = []) => {
  const weekKey = getCurrentWeekKey();
  const existing = getThisWeekMock();
  if (existing) {
    return { alreadyExists: true, mock: existing };
  }

  const { uniqueQuestions, solvedTestsIncluded } = collectSolvedTestQuestions(remoteTests);
  if (uniqueQuestions.length === 0) {
    return { error: 'NO_SOLVED_QUESTIONS' };
  }

  // Shuffle questions deterministically-ish with Math.random()
  const shuffled = [...uniqueQuestions].sort(() => Math.random() - 0.5);
  const count = Math.min(Math.max(1, Number(requestedCount) || 25), shuffled.length);
  const selected = shuffled.slice(0, count).map((q, idx) => ({
    ...q,
    originalQIndex: idx
  }));

  const mockId = `weekly_mock_${weekKey}_${Date.now()}`;
  const timeLimit = Math.max(10, Math.round(selected.length * 0.9));
  const weekRange = getCurrentWeekRangeLabel();

  const weeklyMock = {
    id: mockId,
    _id: mockId,
    weekKey,
    weekRange,
    title: `साप्ताहिक मॉक टेस्ट (${weekRange})`,
    subject: 'SSC CGL Weekly Mock',
    topic: `${solvedTestsIncluded.length} सोडवलेल्या टेस्टमधून निवडलेले ${selected.length} प्रश्न`,
    timeLimit,
    markingScheme: 'mpsc_rajyaseva', // +2 / -0.5 Tier-I style compatible
    marksPerQuestion: 2,
    penaltyPerQuestion: 0.5,
    totalMarks: selected.length * 2,
    questions: selected,
    isWeeklyMock: true,
    sourceTests: solvedTestsIncluded,
    createdAt: new Date().toISOString(),
    examDate: new Date().toLocaleDateString('mr-IN'),
    attemptedBy: []
  };

  // Save in weekly mocks list
  const list = [weeklyMock, ...getWeeklyMocksList().filter(m => m.weekKey !== weekKey)];
  try {
    localStorage.setItem(WEEKLY_MOCKS_KEY, JSON.stringify(list));
  } catch (e) {}

  // Also save in mpsc_cached_mocks so /test/:testId opens it immediately!
  try {
    const cachedMocks = JSON.parse(localStorage.getItem('mpsc_cached_mocks') || '[]');
    localStorage.setItem('mpsc_cached_mocks', JSON.stringify([weeklyMock, ...cachedMocks]));
  } catch (e) {}

  return { alreadyExists: false, mock: weeklyMock };
};

// Deep Per-Question Analysis Engine for SSC CGL 2027
// Tracks every question attempt: subject, chapter, topic, difficulty, status (correct/wrong/skipped),
// exact timeSeconds, errorType (Concept mahit nahi | Calculation chuk | Ghaai | Tukka),
// Daily graph (up/down vs yesterday), Rule tiering (Strong 80%+, Medium 60-80%, Weak <60%),
// and 3-7-21 Day Spaced Re-Ask Queue for wrong questions!

export const ATTEMPTS_LOG_KEY = 'cgl_question_attempts_log';
export const REASK_QUEUE_KEY = 'cgl_wrong_reask_queue';
export const REASK_INTERVALS_DAYS = [3, 7, 21];

export const ERROR_TYPES = [
  'Concept mahit nahi',
  'Calculation chuk',
  'Ghaai',
  'Tukka'
];

export const normText = (s = '') => s.toString().trim().toLowerCase().replace(/\s+/g, ' ');

export const getDateIso = (ts = Date.now()) => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// Exact user rules:
// 80%+ -> Strong (fakt revision)
// 60-80% -> Medium (prashna practice)
// <60% -> Weak (pahile concept parat shik)
export const classifyMastery = (accuracy) => {
  const a = Number(accuracy) || 0;
  if (a >= 80) {
    return { tier: 'Strong', action: 'Fakt revision', color: '#10b981', bg: 'rgba(16,185,129,0.14)' };
  }
  if (a >= 60) {
    return { tier: 'Medium', action: 'Prashna practice', color: '#f59e0b', bg: 'rgba(245,158,11,0.14)' };
  }
  return { tier: 'Weak', action: 'Pahile concept parat shik', color: '#ef4444', bg: 'rgba(239,68,68,0.14)' };
};

export const getAttemptsLog = () => {
  try {
    const raw = JSON.parse(localStorage.getItem(ATTEMPTS_LOG_KEY) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
};

export const getReaskQueue = () => {
  try {
    const raw = JSON.parse(localStorage.getItem(REASK_QUEUE_KEY) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
};

// Called whenever a test is submitted — logs EVERY question (correct, wrong, skipped) + updates 3-7-21 queue
export const recordQuestionAttempts = ({
  testId,
  testTitle,
  testSubject,
  testTopic,
  questions = [],
  answers = {},
  questionTimes = {}
}) => {
  const now = Date.now();
  const date = getDateIso(now);
  const DAY_MS = 24 * 60 * 60 * 1000;

  const existingLog = getAttemptsLog();
  const newEntries = [];

  const queue = getReaskQueue();
  const queueMap = new Map(queue.map(item => [item.qKey, item]));

  questions.forEach((q, idx) => {
    const userIdx = answers[idx];
    const isSkipped = userIdx === undefined;
    const isCorrect = !isSkipped && userIdx === q.correctOption;
    const status = isSkipped ? 'skipped' : (isCorrect ? 'correct' : 'wrong');
    const qKey = normText(q.question);
    const timeSeconds = Math.max(0, Math.round(Number(questionTimes[idx]) || 0));

    const entry = {
      id: `att_${now}_${idx}`,
      qKey,
      testId: String(testId || ''),
      testTitle: testTitle || 'SSC CGL Test',
      subject: (q.subject || testSubject || 'General').trim(),
      chapter: (q.chapter || testTopic || q.subject || testSubject || 'General').trim(),
      topic: (q.topic || q.chapter || testTopic || 'General').trim(),
      difficulty: (q.difficulty || 'Medium').trim(),
      question: q.question || '',
      options: Array.isArray(q.options) ? [...q.options] : [],
      correctOption: typeof q.correctOption === 'number' ? q.correctOption : 0,
      userAnswerIndex: isSkipped ? null : userIdx,
      yourAnswer: isSkipped ? 'Sodla (Skipped)' : (q.options?.[userIdx] || ''),
      correctAnswer: q.options?.[q.correctOption] || '',
      explanation: q.explanation || '',
      status,
      timeSeconds,
      errorType: null, // User can tag: Concept mahit nahi | Calculation chuk | Ghaai | Tukka
      date,
      timestamp: now
    };
    newEntries.push(entry);

    // Update 3-7-21 Spaced Re-Ask Queue
    if (status === 'wrong' && qKey) {
      queueMap.set(qKey, {
        qKey,
        question: entry.question,
        options: entry.options,
        correctOption: entry.correctOption,
        explanation: entry.explanation,
        subject: entry.subject,
        chapter: entry.chapter,
        topic: entry.topic,
        difficulty: entry.difficulty,
        stageIndex: 0, // 0 => 3 days, 1 => 7 days, 2 => 21 days
        intervalDays: REASK_INTERVALS_DAYS[0],
        wrongCount: (queueMap.get(qKey)?.wrongCount || 0) + 1,
        dueAt: now + REASK_INTERVALS_DAYS[0] * DAY_MS,
        lastAttemptAt: now
      });
    } else if (status === 'correct' && queueMap.has(qKey)) {
      const existingItem = queueMap.get(qKey);
      const nextStage = (existingItem.stageIndex || 0) + 1;
      if (nextStage >= REASK_INTERVALS_DAYS.length) {
        // Mastered all 3 -> 7 -> 21 stages!
        queueMap.delete(qKey);
      } else {
        queueMap.set(qKey, {
          ...existingItem,
          stageIndex: nextStage,
          intervalDays: REASK_INTERVALS_DAYS[nextStage],
          dueAt: now + REASK_INTERVALS_DAYS[nextStage] * DAY_MS,
          lastAttemptAt: now
        });
      }
    }
  });

  // Save log (keep latest 2500 question attempts)
  const mergedLog = [...newEntries, ...existingLog].slice(0, 2500);
  try {
    localStorage.setItem(ATTEMPTS_LOG_KEY, JSON.stringify(mergedLog));
    localStorage.setItem(REASK_QUEUE_KEY, JSON.stringify(Array.from(queueMap.values())));
  } catch {}

  return { newEntries, totalLogged: mergedLog.length };
};

export const tagAttemptErrorType = (attemptId, errorType) => {
  const log = getAttemptsLog();
  const updated = log.map(item =>
    item.id === attemptId
      ? { ...item, errorType: item.errorType === errorType ? null : errorType }
      : item
  );
  try {
    localStorage.setItem(ATTEMPTS_LOG_KEY, JSON.stringify(updated));
  } catch {}
  return updated;
};

export const buildReaskTest = (items = []) => {
  if (!Array.isArray(items) || items.length === 0) return null;
  const questions = items
    .filter(q => q?.question && Array.isArray(q.options) && q.options.length >= 2)
    .map((q, idx) => ({
      question: q.question,
      options: [...q.options],
      correctOption: typeof q.correctOption === 'number' ? q.correctOption : 0,
      explanation: q.explanation || '',
      subject: q.subject || 'SSC CGL',
      chapter: q.chapter || '',
      topic: q.topic || '',
      difficulty: q.difficulty || 'Medium',
      originalQIndex: idx
    }));

  if (questions.length === 0) return null;
  const id = `reask_3721_${Date.now()}`;
  const testObj = {
    id,
    _id: id,
    title: `3-7-21 Revision Test (${questions.length} Qs)`,
    subject: '3-7-21 Wrong Revision',
    topic: 'Chuklele Prashna Revision',
    timeLimit: Math.max(5, Math.round(questions.length * 0.9)),
    markingScheme: 'mpsc_rajyaseva',
    marksPerQuestion: 2,
    penaltyPerQuestion: 0.5,
    totalMarks: questions.length * 2,
    questions,
    examTag: 'SSC_CGL_2027',
    isRetryTest: true,
    createdAt: new Date().toISOString(),
    examDate: new Date().toLocaleDateString('mr-IN'),
    attemptedBy: []
  };

  try {
    const cached = JSON.parse(localStorage.getItem('mpsc_cached_mocks') || '[]');
    localStorage.setItem('mpsc_cached_mocks', JSON.stringify([testObj, ...cached]));
  } catch {}

  return testObj;
};

// Full Computed Report matching exact user table!
// range: 'all' | '7d' | 'today'
export const computeDeepAnalysis = (range = 'all', now = Date.now()) => {
  const fullLog = getAttemptsLog();
  const reaskQueue = getReaskQueue();
  const todayIso = getDateIso(now);
  const sevenDaysAgoMs = now - 7 * 24 * 60 * 60 * 1000;

  const log = fullLog.filter(entry => {
    if (range === 'today') return (entry.date || getDateIso(entry.timestamp)) === todayIso;
    if (range === '7d') return (Number(entry.timestamp) || 0) >= sevenDaysAgoMs;
    return true;
  });

  const total = log.length;
  let correct = 0;
  let wrong = 0;
  let skipped = 0;
  let timeSum = 0;
  let timeCount = 0;

  const bySubject = {};
  const byChapter = {};
  const byDate = {};
  const errorCounts = {
    'Concept mahit nahi': 0,
    'Calculation chuk': 0,
    'Ghaai': 0,
    'Tukka': 0
  };

  log.forEach(entry => {
    if (entry.status === 'correct') correct++;
    else if (entry.status === 'wrong') wrong++;
    else skipped++;

    if (Number(entry.timeSeconds) > 0) {
      timeSum += Number(entry.timeSeconds);
      timeCount++;
    }

    if (entry.errorType && errorCounts[entry.errorType] !== undefined) {
      errorCounts[entry.errorType]++;
    }

    // Subject aggregation
    const sKey = entry.subject || 'General';
    if (!bySubject[sKey]) bySubject[sKey] = { name: sKey, total: 0, attempted: 0, correct: 0, wrong: 0, skipped: 0, timeSum: 0, timeCount: 0 };
    bySubject[sKey].total++;
    if (entry.status === 'skipped') bySubject[sKey].skipped++;
    else bySubject[sKey].attempted++;
    if (entry.status === 'correct') bySubject[sKey].correct++;
    if (entry.status === 'wrong') bySubject[sKey].wrong++;
    if (Number(entry.timeSeconds) > 0) {
      bySubject[sKey].timeSum += Number(entry.timeSeconds);
      bySubject[sKey].timeCount++;
    }

    // Chapter aggregation
    const cKey = `${sKey}__${entry.chapter || 'General'}`;
    if (!byChapter[cKey]) {
      byChapter[cKey] = {
        key: cKey,
        subject: sKey,
        chapter: entry.chapter || 'General',
        total: 0,
        attempted: 0,
        correct: 0,
        wrong: 0,
        skipped: 0,
        timeSum: 0,
        timeCount: 0
      };
    }
    byChapter[cKey].total++;
    if (entry.status === 'skipped') byChapter[cKey].skipped++;
    else byChapter[cKey].attempted++;
    if (entry.status === 'correct') byChapter[cKey].correct++;
    if (entry.status === 'wrong') byChapter[cKey].wrong++;
    if (Number(entry.timeSeconds) > 0) {
      byChapter[cKey].timeSum += Number(entry.timeSeconds);
      byChapter[cKey].timeCount++;
    }

    // Daily aggregation
    const dKey = entry.date || getDateIso(entry.timestamp);
    if (!byDate[dKey]) byDate[dKey] = { date: dKey, total: 0, attempted: 0, correct: 0, wrong: 0 };
    byDate[dKey].total++;
    if (entry.status !== 'skipped') byDate[dKey].attempted++;
    if (entry.status === 'correct') byDate[dKey].correct++;
    if (entry.status === 'wrong') byDate[dKey].wrong++;
  });

  const attempted = correct + wrong;
  const overallAccuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;
  const attemptRate = total > 0 ? Math.round((attempted / total) * 100) : 0;
  const avgSpeedSec = timeCount > 0 ? Math.round(timeSum / timeCount) : 0;

  const finalizeRow = (r) => {
    const avgSec = r.timeCount > 0 ? Math.round(r.timeSum / r.timeCount) : 0;
    if (r.attempted === 0) {
      return {
        ...r,
        accuracy: null,
        avgSec,
        mastery: {
          tier: 'Not Attempted',
          action: 'Ajun attempt kela nahi',
          color: '#64748b',
          bg: 'rgba(100,116,139,0.14)'
        }
      };
    }
    const acc = Math.round((r.correct / r.attempted) * 100);
    return { ...r, accuracy: acc, avgSec, mastery: classifyMastery(acc) };
  };

  // Real attempted weak chapters come first; Not Attempted chapters go at the bottom
  const sortMasteryRows = (a, b) => {
    if (a.attempted === 0 && b.attempted > 0) return 1;
    if (b.attempted === 0 && a.attempted > 0) return -1;
    if (a.attempted === 0 && b.attempted === 0) return b.skipped - a.skipped;
    return a.accuracy - b.accuracy || b.wrong - a.wrong;
  };

  const subjectRows = Object.values(bySubject).map(finalizeRow).sort(sortMasteryRows);
  const chapterRows = Object.values(byChapter).map(finalizeRow).sort(sortMasteryRows);

  // Build Daily Graph from full log so Aaj vs Kal trend stays visible across filters
  const fullByDate = {};
  fullLog.forEach(entry => {
    const dKey = entry.date || getDateIso(entry.timestamp);
    if (!fullByDate[dKey]) fullByDate[dKey] = { date: dKey, total: 0, attempted: 0, correct: 0, wrong: 0 };
    fullByDate[dKey].total++;
    if (entry.status !== 'skipped') fullByDate[dKey].attempted++;
    if (entry.status === 'correct') fullByDate[dKey].correct++;
    if (entry.status === 'wrong') fullByDate[dKey].wrong++;
  });

  const dailySeries = Object.values(fullByDate)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-10)
    .map(d => ({
      ...d,
      accuracy: d.attempted > 0 ? Math.round((d.correct / d.attempted) * 100) : 0,
      shortDate: d.date.slice(5) // MM-DD
    }));

  // Today vs Yesterday delta
  let trendDelta = null;
  if (dailySeries.length >= 2) {
    const last = dailySeries[dailySeries.length - 1];
    const prev = dailySeries[dailySeries.length - 2];
    trendDelta = last.accuracy - prev.accuracy;
  }

  const wrongAttempts = log.filter(e => e.status === 'wrong');
  const dueReask = reaskQueue.filter(item => (item.dueAt || 0) <= now).sort((a, b) => a.dueAt - b.dueAt);
  const upcomingReask = reaskQueue.filter(item => (item.dueAt || 0) > now).sort((a, b) => a.dueAt - b.dueAt);

  return {
    range,
    hasAnyData: fullLog.length > 0,
    total,
    attempted,
    correct,
    wrong,
    skipped,
    overallAccuracy,
    overallMastery: classifyMastery(overallAccuracy),
    attemptRate,
    tukkaCount: errorCounts['Tukka'],
    avgSpeedSec,
    subjectRows,
    chapterRows,
    dailySeries,
    trendDelta,
    errorCounts,
    wrongAttempts,
    dueReask,
    upcomingReask,
    allReaskCount: reaskQueue.length
  };
};

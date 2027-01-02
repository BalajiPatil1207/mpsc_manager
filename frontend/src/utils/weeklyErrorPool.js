// Single Weekly Wrong & Unsolved Question Pool Engine
// - Stores ALL wrong & unsolved questions in ONE place (no immediate mistake test created!)
// - Strictly deduplicates by normalized question text (even if missed 10+ times in a week, appears ONLY ONCE)
// - Auto-generates 1 test after 7 days (1 full week)
// - When that weekly test is solved:
//     * Correct answers -> REMOVED from pool
//     * Wrong & Unsolved answers -> STAY in pool and carry over into NEXT week's test!

export const WEEKLY_ERROR_POOL_KEY = 'cgl_weekly_error_pool';
export const WEEKLY_ERROR_CYCLE_KEY = 'cgl_weekly_error_cycle';
export const WEEKLY_ERROR_TESTS_KEY = 'cgl_weekly_error_tests';
export const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export const normalizeQuestionKey = (text = '') =>
  text
    .toString()
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');

const readJson = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
};

const writeJson = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
};

const notifyPoolUpdated = () => {
  try {
    if (typeof window !== 'undefined' && window.dispatchEvent) {
      window.dispatchEvent(new Event('cgl_weekly_error_updated'));
      window.dispatchEvent(new Event('storage'));
    }
  } catch {}
};

export const getWeeklyErrorPool = () => {
  const raw = readJson(WEEKLY_ERROR_POOL_KEY, []);
  return Array.isArray(raw) ? raw : [];
};

export const getWeeklyErrorTests = () => {
  const raw = readJson(WEEKLY_ERROR_TESTS_KEY, []);
  if (!Array.isArray(raw)) return [];
  // Keep only active/unsolved tests so solved mistake tests never pile up on screen
  const activeOnly = raw.filter(t => t && !t.isSolved);
  if (activeOnly.length !== raw.length) {
    writeJson(WEEKLY_ERROR_TESTS_KEY, activeOnly);
  }
  return activeOnly;
};

export const getPendingWeeklyErrorTest = () => {
  const tests = getWeeklyErrorTests();
  return tests.find(t => !t.isSolved) || null;
};

export const getWeeklyErrorCycle = (now = Date.now()) => {
  const raw = readJson(WEEKLY_ERROR_CYCLE_KEY, null);
  const pool = getWeeklyErrorPool();
  const startedAt = raw?.startedAt ? Number(raw.startedAt) : null;
  const lastGeneratedAt = raw?.lastGeneratedAt ? Number(raw.lastGeneratedAt) : null;

  if (!startedAt) {
    return {
      startedAt: null,
      lastGeneratedAt,
      daysElapsed: 0,
      daysRemaining: 7,
      progressPct: 0,
      isWeekComplete: false,
      poolCount: pool.length
    };
  }

  const elapsedMs = Math.max(0, now - startedAt);
  const daysElapsed = Math.floor(elapsedMs / (24 * 60 * 60 * 1000));
  const remainingMs = Math.max(0, WEEK_MS - elapsedMs);
  const daysRemaining = remainingMs === 0 ? 0 : Math.ceil(remainingMs / (24 * 60 * 60 * 1000));
  const progressPct = Math.min(100, Math.round((elapsedMs / WEEK_MS) * 100));
  const isWeekComplete = pool.length > 0 && elapsedMs >= WEEK_MS;

  return {
    startedAt,
    lastGeneratedAt,
    daysElapsed,
    daysRemaining,
    progressPct,
    isWeekComplete,
    poolCount: pool.length
  };
};

// Saves wrong & unsolved questions from any submitted test into the single deduplicated pool.
// If solving a Weekly Error Test (isWeeklyErrorTest = true):
//   - Correct answers are REMOVED from pool
//   - Wrong & Unsolved answers STAY in pool (carried over to next week!)
export const recordTestIntoWeeklyErrorPool = ({
  testId = '',
  testTitle = 'SSC CGL Test',
  testSubject = 'SSC CGL',
  testTopic = '',
  questions = [],
  answers = {},
  isWeeklyErrorTest = false,
  now = Date.now()
} = {}) => {
  const pool = getWeeklyErrorPool();
  const poolMap = new Map();

  // Deduplicate existing pool entries defensively
  pool.forEach(item => {
    const k = normalizeQuestionKey(item?.question || item?.qKey || '');
    if (!k) return;
    if (!poolMap.has(k)) {
      poolMap.set(k, { ...item, qKey: k });
    }
  });

  let addedCount = 0;
  let updatedCount = 0;
  let removedCount = 0;
  let carriedOverCount = 0;

  questions.forEach((q, idx) => {
    if (!q || !q.question || !Array.isArray(q.options) || q.options.length < 2) return;
    const qKey = normalizeQuestionKey(q.question);
    if (!qKey) return;

    const userAns = answers[idx];
    const isUnsolved = userAns === undefined || userAns === null;
    const isCorrect = !isUnsolved && userAns === q.correctOption;
    const isWrong = !isUnsolved && userAns !== q.correctOption;

    if (isWeeklyErrorTest) {
      if (isCorrect) {
        if (poolMap.has(qKey)) {
          poolMap.delete(qKey);
          removedCount++;
        }
        return;
      }

      // Still wrong or unsolved -> keep / carry over into next week!
      carriedOverCount++;
      const existing = poolMap.get(qKey);
      const nextSourceTests = Array.isArray(existing?.sourceTests) ? [...existing.sourceTests] : [];
      if (testTitle && !nextSourceTests.includes(testTitle)) {
        nextSourceTests.push(testTitle);
      }

      poolMap.set(qKey, {
        ...(existing || {}),
        qKey,
        question: q.question,
        options: [...q.options],
        correctOption: typeof q.correctOption === 'number' ? q.correctOption : 0,
        explanation: q.explanation || existing?.explanation || '',
        subject: (q.subject || existing?.subject || testSubject || 'SSC CGL').trim(),
        chapter: (q.chapter || existing?.chapter || testTopic || q.subject || testSubject || 'General').trim(),
        topic: (q.topic || existing?.topic || q.chapter || testTopic || 'General').trim(),
        difficulty: (q.difficulty || existing?.difficulty || 'Medium').trim(),
        missCount: (existing?.missCount || 0) + 1,
        wrongCount: (existing?.wrongCount || 0) + (isWrong ? 1 : 0),
        unsolvedCount: (existing?.unsolvedCount || 0) + (isUnsolved ? 1 : 0),
        carryOverCount: (existing?.carryOverCount || 0) + 1,
        carriedOver: true,
        lastStatus: isUnsolved ? 'unsolved' : 'wrong',
        firstSeenAt: existing?.firstSeenAt || now,
        lastSeenAt: now,
        sourceTests: nextSourceTests.slice(-5)
      });
      return;
    }

    // Normal test: ONLY store wrong & unsolved questions (strictly deduplicated!)
    if (!isWrong && !isUnsolved) return;

    const existing = poolMap.get(qKey);
    if (existing) {
      const nextSourceTests = Array.isArray(existing.sourceTests) ? [...existing.sourceTests] : [];
      if (testTitle && !nextSourceTests.includes(testTitle)) {
        nextSourceTests.push(testTitle);
      }
      poolMap.set(qKey, {
        ...existing,
        question: q.question,
        options: [...q.options],
        correctOption: typeof q.correctOption === 'number' ? q.correctOption : existing.correctOption,
        explanation: q.explanation || existing.explanation || '',
        subject: (q.subject || existing.subject || testSubject || 'SSC CGL').trim(),
        chapter: (q.chapter || existing.chapter || testTopic || q.subject || testSubject || 'General').trim(),
        topic: (q.topic || existing.topic || q.chapter || testTopic || 'General').trim(),
        difficulty: (q.difficulty || existing.difficulty || 'Medium').trim(),
        missCount: (existing.missCount || 1) + 1,
        wrongCount: (existing.wrongCount || 0) + (isWrong ? 1 : 0),
        unsolvedCount: (existing.unsolvedCount || 0) + (isUnsolved ? 1 : 0),
        lastStatus: isUnsolved ? 'unsolved' : 'wrong',
        lastSeenAt: now,
        sourceTests: nextSourceTests.slice(-5)
      });
      updatedCount++;
    } else {
      poolMap.set(qKey, {
        qKey,
        question: q.question,
        options: [...q.options],
        correctOption: typeof q.correctOption === 'number' ? q.correctOption : 0,
        explanation: q.explanation || '',
        subject: (q.subject || testSubject || 'SSC CGL').trim(),
        chapter: (q.chapter || testTopic || q.subject || testSubject || 'General').trim(),
        topic: (q.topic || q.chapter || testTopic || 'General').trim(),
        difficulty: (q.difficulty || 'Medium').trim(),
        missCount: 1,
        wrongCount: isWrong ? 1 : 0,
        unsolvedCount: isUnsolved ? 1 : 0,
        carryOverCount: 0,
        carriedOver: false,
        lastStatus: isUnsolved ? 'unsolved' : 'wrong',
        firstSeenAt: now,
        lastSeenAt: now,
        sourceTestId: String(testId || ''),
        sourceTests: testTitle ? [testTitle] : []
      });
      addedCount++;
    }
  });

  const nextPool = Array.from(poolMap.values()).sort((a, b) => (b.missCount || 0) - (a.missCount || 0) || (b.lastSeenAt || 0) - (a.lastSeenAt || 0));
  writeJson(WEEKLY_ERROR_POOL_KEY, nextPool);

  // Start the 7-day cycle when the pool first gets questions
  const rawCycle = readJson(WEEKLY_ERROR_CYCLE_KEY, null);
  if (nextPool.length > 0 && !rawCycle?.startedAt) {
    writeJson(WEEKLY_ERROR_CYCLE_KEY, {
      startedAt: now,
      lastGeneratedAt: rawCycle?.lastGeneratedAt || null
    });
  } else if (nextPool.length === 0 && isWeeklyErrorTest) {
    // Pool completely cleared -> reset cycle start until next mistake
    writeJson(WEEKLY_ERROR_CYCLE_KEY, {
      startedAt: null,
      lastGeneratedAt: rawCycle?.lastGeneratedAt || now
    });
  }

  notifyPoolUpdated();

  return {
    addedCount,
    updatedCount,
    removedCount,
    carriedOverCount,
    poolCount: nextPool.length
  };
};

// Removes a solved Weekly Error / Mistake test completely from storage so the screen stays clean
export const removeWeeklyErrorTest = (testId) => {
  const target = String(testId || '');
  if (!target) return [];

  const raw = readJson(WEEKLY_ERROR_TESTS_KEY, []);
  const remaining = Array.isArray(raw)
    ? raw.filter(t => String(t?.id || '') !== target && String(t?._id || '') !== target)
    : [];
  writeJson(WEEKLY_ERROR_TESTS_KEY, remaining);

  ['mpsc_cached_mocks', 'mpsc_cached_practice'].forEach(cacheKey => {
    try {
      const list = readJson(cacheKey, []);
      if (Array.isArray(list)) {
        const filtered = list.filter(t => String(t?._id || t?.id || '') !== target);
        writeJson(cacheKey, filtered);
      }
    } catch {}
  });

  notifyPoolUpdated();
  return remaining;
};

// When a Weekly Error Test is solved, remove it immediately so screen doesn't fill up with old mistake tests
export const markWeeklyErrorTestSolved = (testId) => {
  return removeWeeklyErrorTest(testId);
};

// Generates ONE deduplicated Weekly Wrong & Unsolved Test from the pool.
// Does NOT delete pool items on generation — only answering them correctly in the test removes them!
export const generateWeeklyErrorTest = ({ force = false, now = Date.now() } = {}) => {
  const pending = getPendingWeeklyErrorTest();
  if (pending && !force) {
    return { alreadyExists: true, test: pending };
  }

  const pool = getWeeklyErrorPool();
  if (pool.length === 0) {
    return { error: 'POOL_EMPTY' };
  }

  const cycle = getWeeklyErrorCycle(now);
  if (!force && !cycle.isWeekComplete) {
    return {
      error: 'WEEK_NOT_COMPLETE',
      daysRemaining: cycle.daysRemaining,
      poolCount: pool.length
    };
  }

  // Final defensive deduplication: every question MUST appear strictly ONCE
  const seen = new Set();
  const questions = [];
  let carriedOverIncluded = 0;

  pool.forEach(item => {
    if (!item || !item.question || !Array.isArray(item.options) || item.options.length < 2) return;
    const key = normalizeQuestionKey(item.question);
    if (!key || seen.has(key)) return;
    seen.add(key);
    if (item.carriedOver) carriedOverIncluded++;

    questions.push({
      question: item.question,
      options: [...item.options],
      correctOption: typeof item.correctOption === 'number' ? item.correctOption : 0,
      explanation: item.explanation || '',
      subject: item.subject || 'SSC CGL',
      chapter: item.chapter || '',
      topic: item.topic || '',
      difficulty: item.difficulty || 'Medium',
      missCount: item.missCount || 1,
      lastStatus: item.lastStatus || 'wrong',
      carriedOver: Boolean(item.carriedOver),
      originalQIndex: questions.length
    });
  });

  if (questions.length === 0) {
    return { error: 'POOL_EMPTY' };
  }

  const id = `weekly_err_${now}`;
  const dateLabel = new Date(now).toLocaleDateString('mr-IN', { day: 'numeric', month: 'short' });
  const testObj = {
    id,
    _id: id,
    title: `साप्ताहिक Wrong & Unsolved टेस्ट (${dateLabel} • ${questions.length} Qs)`,
    subject: 'Weekly Wrong & Unsolved',
    topic: carriedOverIncluded > 0
      ? `${questions.length} युनिक प्रश्न (${carriedOverIncluded} मागील आठवड्यातील कॅरी-ओव्हर)`
      : `${questions.length} युनिक Wrong व Unsolved प्रश्न`,
    timeLimit: Math.max(5, Math.round(questions.length * 0.9)),
    markingScheme: 'mpsc_rajyaseva',
    marksPerQuestion: 2,
    penaltyPerQuestion: 0.5,
    totalMarks: questions.length * 2,
    questions,
    examTag: 'SSC_CGL_2027',
    isWeeklyErrorTest: true,
    isSolved: false,
    carriedOverCount: carriedOverIncluded,
    createdAt: new Date(now).toISOString(),
    examDate: new Date(now).toLocaleDateString('mr-IN'),
    attemptedBy: []
  };

  // Save in dedicated list
  const existingTests = getWeeklyErrorTests();
  writeJson(WEEKLY_ERROR_TESTS_KEY, [testObj, ...existingTests].slice(0, 30));

  // Mirror into mpsc_cached_mocks so /test/:testId opens immediately
  try {
    const cachedMocks = readJson('mpsc_cached_mocks', []);
    writeJson('mpsc_cached_mocks', [testObj, ...(Array.isArray(cachedMocks) ? cachedMocks : [])]);
  } catch {}

  // Advance cycle start to NOW so next week's test triggers 7 days from today!
  writeJson(WEEKLY_ERROR_CYCLE_KEY, {
    startedAt: now,
    lastGeneratedAt: now
  });

  notifyPoolUpdated();
  return { alreadyExists: false, test: testObj };
};

// Automatically creates the Weekly Error Test once 7 days are complete (no duplicates!)
export const maybeAutoCreateWeeklyErrorTest = (now = Date.now()) => {
  const pending = getPendingWeeklyErrorTest();
  if (pending) return null;
  const cycle = getWeeklyErrorCycle(now);
  if (!cycle.isWeekComplete) return null;
  const res = generateWeeklyErrorTest({ force: false, now });
  return res?.test && !res.alreadyExists ? res.test : null;
};

// Keeps edits made in TakeTest / Practice synced inside the stored pool too
export const syncQuestionEditInWeeklyPool = (oldQuestionText, updatedPayload = {}) => {
  const oldKey = normalizeQuestionKey(oldQuestionText);
  if (!oldKey) return;

  const pool = getWeeklyErrorPool();
  let changed = false;
  const nextPool = pool.map(item => {
    if (normalizeQuestionKey(item?.question || item?.qKey) !== oldKey) return item;
    changed = true;
    const nextQuestion = updatedPayload.question !== undefined ? updatedPayload.question : item.question;
    return {
      ...item,
      qKey: normalizeQuestionKey(nextQuestion),
      question: nextQuestion,
      options: Array.isArray(updatedPayload.options) ? [...updatedPayload.options] : item.options,
      correctOption: typeof updatedPayload.correctOption === 'number' ? updatedPayload.correctOption : item.correctOption,
      explanation: updatedPayload.explanation !== undefined ? updatedPayload.explanation : item.explanation
    };
  });

  if (changed) {
    // Re-deduplicate in case renaming created a duplicate question
    const dedupMap = new Map();
    nextPool.forEach(item => {
      if (!dedupMap.has(item.qKey)) dedupMap.set(item.qKey, item);
    });
    writeJson(WEEKLY_ERROR_POOL_KEY, Array.from(dedupMap.values()));
    notifyPoolUpdated();
  }
};

export const getWeeklyErrorSummary = (now = Date.now()) => {
  const pool = getWeeklyErrorPool();
  const cycle = getWeeklyErrorCycle(now);
  const pendingTest = getPendingWeeklyErrorTest();
  const tests = getWeeklyErrorTests();

  const wrongOnlyCount = pool.filter(q => q.lastStatus === 'wrong').length;
  const unsolvedOnlyCount = pool.filter(q => q.lastStatus === 'unsolved').length;
  const carriedOverCount = pool.filter(q => q.carriedOver).length;
  const repeatedCount = pool.filter(q => (q.missCount || 1) > 1).length;

  return {
    pool,
    poolCount: pool.length,
    wrongOnlyCount,
    unsolvedOnlyCount,
    carriedOverCount,
    repeatedCount,
    cycle,
    pendingTest,
    tests
  };
};

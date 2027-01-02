import test from 'node:test';
import assert from 'node:assert/strict';

// Mock localStorage for Node test environment
const mockStorage = {};
global.localStorage = {
  getItem: (key) => (key in mockStorage ? mockStorage[key] : null),
  setItem: (key, val) => { mockStorage[key] = String(val); },
  removeItem: (key) => { delete mockStorage[key]; },
  clear: () => { Object.keys(mockStorage).forEach(k => delete mockStorage[k]); },
  key: (i) => Object.keys(mockStorage)[i] || null,
  get length() { return Object.keys(mockStorage).length; }
};

import { 
  parseDurationMinutes, 
  calculateDayGap, 
  calculateTodayProgress, 
  checkDeficitResetEligibility, 
  recordDeficitReset,
  SCHEDULE_GROUPS,
  getScheduleForDate
} from '../utils/deficitTracker.js';

import { 
  calculateNextSm2Interval, 
  getStageFromInterval,
  getCardIntervalPreviews
} from '../utils/srsEngine.js';

import {
  doesTestMatchTodaySubjects,
  getSolvedTestIds,
  PYQ_DRILLS
} from '../utils/testLauncher.js';

import {
  getWeeklyErrorPool,
  getWeeklyErrorCycle,
  getWeeklyErrorTests,
  recordTestIntoWeeklyErrorPool,
  generateWeeklyErrorTest,
  maybeAutoCreateWeeklyErrorTest,
  markWeeklyErrorTestSolved
} from '../utils/weeklyErrorPool.js';

import {
  ATTEMPTS_LOG_KEY,
  computeDeepAnalysis,
  getDateIso
} from '../utils/deepAnalysis.js';

// ==========================================
// 1. Deficit Tracker Unit Tests
// ==========================================

test('parseDurationMinutes correctly parses hours and minutes', () => {
  assert.equal(parseDurationMinutes('1 hr'), 60);
  assert.equal(parseDurationMinutes('2.5 hr'), 150);
  assert.equal(parseDurationMinutes('45 min'), 45);
  assert.equal(parseDurationMinutes(''), 30);
});

test('calculateDayGap computes correct day difference between dates', () => {
  assert.equal(calculateDayGap('10/05/2026', '10/05/2026'), 0);
  assert.equal(calculateDayGap('10/05/2026', '11/05/2026'), 1);
  assert.equal(calculateDayGap('10/05/2026', '15/05/2026'), 5);
});

test('calculateTodayProgress correctly analyzes task completion', () => {
  const sampleTasks = [
    { id: 't1', title: 'राज्यघटना कलम १४', duration: '1 hr', completed: true },
    { id: 't2', title: 'महाराष्ट्र भूगोल घाट', duration: '30 min', completed: false },
    { id: 't3', title: 'चालू घडामोडी', duration: '30 min', completed: true },
  ];

  const progress = calculateTodayProgress(sampleTasks);
  assert.equal(progress.totalTasks, 3);
  assert.equal(progress.completedCount, 2);
  assert.equal(progress.incompleteCount, 1);
  assert.equal(progress.completedHours, 1.5);
  assert.equal(progress.remainingHours, 0.5);
  assert.equal(progress.percent, 67);
  assert.equal(progress.isComplete, false);
});

test('checkDeficitResetEligibility enforces 30-day anti-abuse cooldown', () => {
  localStorage.clear();

  // Test 1: Brand new user with no previous reset -> Allowed
  const initCheck = checkDeficitResetEligibility();
  assert.equal(initCheck.allowed, true);
  assert.equal(initCheck.daysRemaining, 0);

  // Test 2: User resets deficit today -> Cooldown triggered
  recordDeficitReset();
  const immediateCheck = checkDeficitResetEligibility();
  assert.equal(immediateCheck.allowed, false);
  assert.equal(immediateCheck.daysRemaining, 30);

  // Test 3: 10 days elapsed -> Still blocked (20 days remaining)
  const tenDaysAgo = Date.now() - 10 * 24 * 60 * 60 * 1000;
  localStorage.setItem('study_last_deficit_reset_time', tenDaysAgo.toString());
  const tenDaysCheck = checkDeficitResetEligibility();
  assert.equal(tenDaysCheck.allowed, false);
  assert.equal(tenDaysCheck.daysRemaining, 20);

  // Test 4: 31 days elapsed -> Allowed again
  const thirtyOneDaysAgo = Date.now() - 31 * 24 * 60 * 60 * 1000;
  localStorage.setItem('study_last_deficit_reset_time', thirtyOneDaysAgo.toString());
  const eligibleCheck = checkDeficitResetEligibility();
  assert.equal(eligibleCheck.allowed, true);
  assert.equal(eligibleCheck.daysRemaining, 0);
});

// ==========================================
// 2. SM-2 Spaced Repetition Engine Unit Tests
// ==========================================

test('calculateNextSm2Interval: "hard" rating resets repetitions and interval to 1', () => {
  const card = { repetitions: 3, interval: 15, easeFactor: 2.5 };
  const result = calculateNextSm2Interval(card, 'hard');

  assert.equal(result.nextRepetitions, 0);
  assert.equal(result.nextInterval, 1);
  assert.equal(result.nextEf, 2.3); // EF decreased by 0.2
  assert.equal(result.nextStage, 1);
});

test('calculateNextSm2Interval: "good" progression follows 1-7-21 revision rule', () => {
  // First review: interval 1
  const card1 = { repetitions: 0, interval: 1, easeFactor: 2.5 };
  const r1 = calculateNextSm2Interval(card1, 'good');
  assert.equal(r1.nextRepetitions, 1);
  assert.equal(r1.nextInterval, 1);

  // Second review: interval 7
  const card2 = { repetitions: 1, interval: 1, easeFactor: 2.5 };
  const r2 = calculateNextSm2Interval(card2, 'good');
  assert.equal(r2.nextRepetitions, 2);
  assert.equal(r2.nextInterval, 7);

  // Third review: interval 21 (Stage 5)
  const card3 = { repetitions: 2, interval: 7, easeFactor: 2.5 };
  const r3 = calculateNextSm2Interval(card3, 'good');
  assert.equal(r3.nextRepetitions, 3);
  assert.equal(r3.nextInterval, 21);
  assert.equal(r3.nextStage, 5);
});

test('calculateNextSm2Interval: "easy" accelerates intervals with boost', () => {
  const card = { repetitions: 2, interval: 6, easeFactor: 2.5 };
  const result = calculateNextSm2Interval(card, 'easy');

  assert.equal(result.nextRepetitions, 3);
  assert.ok(result.nextInterval >= 19);
  assert.equal(result.nextEf, 2.65);
  assert.ok(result.nextStage >= 4);
});

test('getStageFromInterval correctly maps interval days to 1-5 stages', () => {
  assert.equal(getStageFromInterval(1), 1);
  assert.equal(getStageFromInterval(3), 2);
  assert.equal(getStageFromInterval(7), 3);
  assert.equal(getStageFromInterval(14), 4);
  assert.equal(getStageFromInterval(30), 5);
});

test('getCardIntervalPreviews returns preview for all 3 buttons (1-7-21)', () => {
  const card = { repetitions: 1, interval: 1, easeFactor: 2.5 };
  const previews = getCardIntervalPreviews(card);

  assert.equal(previews.hard, 1);
  assert.equal(previews.good, 7);
  assert.equal(previews.easy, 21);
});

// ==========================================
// 3. SSC CGL 2027 Timetable Unit Tests
// ==========================================

test('getScheduleForDate accurately routes Mon-Sat to SSC CGL 5-block daily routine', () => {
  const mondaySched = getScheduleForDate('18/05/2026');
  assert.equal(mondaySched.key, 'A');
  assert.equal(mondaySched.tasks.length, 5);

  const taskIds = mondaySched.tasks.map(t => t.id);
  assert.ok(taskIds.includes('cgl_lectures'));
  assert.ok(taskIds.includes('cgl_active_rev'));
  assert.ok(taskIds.includes('cgl_math_reason'));
  assert.ok(taskIds.includes('cgl_eng_gk'));
  assert.ok(taskIds.includes('cgl_error_log'));

  assert.equal(getScheduleForDate('19/05/2026').key, 'A');
  assert.equal(getScheduleForDate('20/05/2026').key, 'A');
  assert.equal(getScheduleForDate('21/05/2026').key, 'A');
  assert.equal(getScheduleForDate('22/05/2026').key, 'A');
  assert.equal(getScheduleForDate('23/05/2026').key, 'A');
});

test('getScheduleForDate routes Sunday to SSC CGL Mock & Backlog Cap', () => {
  const sunSched = getScheduleForDate('24/05/2026');
  assert.equal(sunSched.key, 'C');
  assert.equal(sunSched.tasks.length, 2);

  const taskIds = sunSched.tasks.map(t => t.id);
  assert.ok(taskIds.includes('cgl_sun_mock'));
  assert.ok(taskIds.includes('cgl_sun_backlog'));
});

// ==========================================
// 4. Test Launcher Unit Tests
// ==========================================

test('doesTestMatchTodaySubjects allows all SSC CGL Tier-I pillars daily & Sunday', () => {
  const quantTest = { subject: 'मात्रात्मक अभियोग्यता', title: 'Percentage PYQs' };
  const reasonTest = { subject: 'सामान्य बुद्धिमत्ता और तर्क', title: 'Coding-Decoding' };
  const engTest = { subject: 'English Comprehension', title: 'Cloze Test' };
  const polityTest = { subject: 'भारतीय राजव्यवस्था', title: 'मूल अधिकार' };

  assert.equal(doesTestMatchTodaySubjects(quantTest, 'A'), true);
  assert.equal(doesTestMatchTodaySubjects(reasonTest, 'A'), true);
  assert.equal(doesTestMatchTodaySubjects(engTest, 'A'), true);
  assert.equal(doesTestMatchTodaySubjects(polityTest, 'A'), true);
  assert.equal(doesTestMatchTodaySubjects(quantTest, 'C'), true);
  assert.equal(doesTestMatchTodaySubjects(polityTest, 'C'), true);
});

test('getSolvedTestIds combines solved tests and history', () => {
  localStorage.clear();
  localStorage.setItem('mpsc_solved_tests', JSON.stringify(['test_1', 'test_2']));
  localStorage.setItem('mpsc_test_history', JSON.stringify([{ testId: 'test_2' }, { testId: 'test_3' }]));

  const solvedSet = getSolvedTestIds();
  assert.equal(solvedSet.size, 3);
  assert.ok(solvedSet.has('test_1'));
  assert.ok(solvedSet.has('test_2'));
  assert.ok(solvedSet.has('test_3'));
  assert.ok(!solvedSet.has('test_4'));
});

// ==========================================
// 5. Weekly Wrong & Unsolved Pool Unit Tests
// ==========================================

test('weeklyErrorPool deduplicates a question missed 12 times in a week to strictly 1 entry', () => {
  localStorage.clear();
  const baseTime = 1_700_000_000_000;
  const repeatedQ = {
    question: 'If x + 1/x = 3, find x^3 + 1/x^3',
    options: ['18', '27', '36', '9'],
    correctOption: 0,
    subject: 'Maths',
    chapter: 'Algebra'
  };
  const unsolvedQ = {
    question: 'Capital of Maharashtra?',
    options: ['Mumbai', 'Pune', 'Nagpur', 'Nashik'],
    correctOption: 0,
    subject: 'GK'
  };

  // Miss repeatedQ 6 times as wrong and 6 times as unsolved (12 times total!)
  for (let i = 0; i < 6; i++) {
    recordTestIntoWeeklyErrorPool({
      testId: `t_wrong_${i}`,
      testTitle: `Test Wrong ${i}`,
      questions: [repeatedQ],
      answers: { 0: 1 }, // wrong
      now: baseTime + i * 1000
    });
  }
  for (let i = 0; i < 6; i++) {
    recordTestIntoWeeklyErrorPool({
      testId: `t_unsolved_${i}`,
      testTitle: `Test Unsolved ${i}`,
      questions: [repeatedQ, unsolvedQ],
      answers: {}, // both unsolved
      now: baseTime + 10_000 + i * 1000
    });
  }

  const pool = getWeeklyErrorPool();
  assert.equal(pool.length, 2, 'Pool must contain only 2 unique questions');
  const algebraItem = pool.find(item => item.question.includes('x + 1/x'));
  assert.equal(algebraItem.missCount, 12);
  assert.equal(algebraItem.wrongCount, 6);
  assert.equal(algebraItem.unsolvedCount, 6);

  // Before 7 days, auto-create must NOT create a test
  assert.equal(maybeAutoCreateWeeklyErrorTest(baseTime + 3 * 86400_000), null);
  assert.equal(generateWeeklyErrorTest({ force: false, now: baseTime + 6 * 86400_000 }).error, 'WEEK_NOT_COMPLETE');

  // After 7 days, auto-create MUST create ONE test with each question strictly ONCE
  const week1Test = maybeAutoCreateWeeklyErrorTest(baseTime + 7 * 86400_000 + 1000);
  assert.ok(week1Test);
  assert.equal(week1Test.questions.length, 2);
  const qTexts = week1Test.questions.map(q => q.question);
  assert.equal(new Set(qTexts).size, 2);
});

test('weeklyErrorPool removes correct answers after weekly test & carries over wrong/unsolved to next week', () => {
  localStorage.clear();
  const week1Start = 1_700_000_000_000;
  const q1 = { question: 'Q1 Correct Next Time', options: ['A', 'B', 'C', 'D'], correctOption: 0 };
  const q2 = { question: 'Q2 Still Wrong', options: ['A', 'B', 'C', 'D'], correctOption: 1 };
  const q3 = { question: 'Q3 Still Unsolved', options: ['A', 'B', 'C', 'D'], correctOption: 2 };
  const q4 = { question: 'Q4 New Week 2 Mistake', options: ['A', 'B', 'C', 'D'], correctOption: 3 };

  // Week 1: all 3 missed (wrong/unsolved)
  recordTestIntoWeeklyErrorPool({
    testId: 'w1_t1',
    questions: [q1, q2, q3],
    answers: { 0: 1, 1: 0 }, // q1 wrong, q2 wrong, q3 unsolved
    now: week1Start
  });

  // Week 1 test generated after 7 days
  const week1Test = maybeAutoCreateWeeklyErrorTest(week1Start + 7 * 86400_000);
  assert.ok(week1Test);
  assert.equal(week1Test.questions.length, 3);

  // User solves Week 1 test: q1 CORRECT, q2 WRONG, q3 UNSOLVED
  const answersMap = {};
  week1Test.questions.forEach((q, idx) => {
    if (q.question === q1.question) answersMap[idx] = 0; // correct
    if (q.question === q2.question) answersMap[idx] = 3; // still wrong
    // q3 omitted -> unsolved
  });

  const submitRes = recordTestIntoWeeklyErrorPool({
    testId: week1Test.id,
    questions: week1Test.questions,
    answers: answersMap,
    isWeeklyErrorTest: true,
    now: week1Start + 7 * 86400_000 + 5000
  });
  markWeeklyErrorTestSolved(week1Test.id, submitRes, week1Start + 7 * 86400_000 + 5000);

  // Solved weekly error test MUST be completely removed from active list & mock cache
  assert.equal(getWeeklyErrorTests().length, 0, 'Solved mistake/weekly error test must be removed from screen');
  const cachedMocksAfter = JSON.parse(localStorage.getItem('mpsc_cached_mocks') || '[]');
  assert.ok(!cachedMocksAfter.some(m => m.id === week1Test.id), 'Solved weekly error test must be removed from cached mocks');

  assert.equal(submitRes.removedCount, 1);
  assert.equal(submitRes.carriedOverCount, 2);
  assert.equal(getWeeklyErrorPool().length, 2);

  // Week 2: user misses q4 (new) AND q2 (repeat from Week 1!)
  recordTestIntoWeeklyErrorPool({
    testId: 'w2_t1',
    questions: [q2, q4],
    answers: { 0: 0, 1: 1 },
    now: week1Start + 9 * 86400_000
  });

  const week2Pool = getWeeklyErrorPool();
  assert.equal(week2Pool.length, 3, 'Pool must have carried-over q2, q3 + new q4 with zero duplicates');

  // After another 7 days from Week 1 generation, Week 2 test includes q2 (1x!), q3 (1x!), q4 (1x!)
  const week2Cycle = getWeeklyErrorCycle(week1Start + 14 * 86400_000);
  assert.equal(week2Cycle.isWeekComplete, true);
  const week2Test = maybeAutoCreateWeeklyErrorTest(week1Start + 14 * 86400_000);
  assert.ok(week2Test);
  assert.equal(week2Test.questions.length, 3);
  assert.equal(week2Test.carriedOverCount, 2);
  assert.ok(!week2Test.questions.some(q => q.question === q1.question));
});

// ==========================================
// 6. Deep Analysis Unit Tests
// ==========================================

test('computeDeepAnalysis marks skipped-only chapters as Not Attempted and filters Today / 7D / All', () => {
  localStorage.clear();
  const now = new Date('2027-01-02T12:00:00Z').getTime();
  const todayIso = getDateIso(now);
  const oldTs = now - 10 * 86400_000;
  const oldIso = getDateIso(oldTs);

  const entries = [
    {
      id: 'a1',
      subject: 'Maths',
      chapter: 'Mensuration',
      status: 'skipped',
      timeSeconds: 10,
      date: todayIso,
      timestamp: now
    },
    {
      id: 'a2',
      subject: 'Maths',
      chapter: 'Algebra',
      status: 'wrong',
      timeSeconds: 25,
      date: todayIso,
      timestamp: now
    },
    {
      id: 'a3',
      subject: 'GK',
      chapter: 'History',
      status: 'correct',
      timeSeconds: 12,
      date: oldIso,
      timestamp: oldTs
    }
  ];
  localStorage.setItem(ATTEMPTS_LOG_KEY, JSON.stringify(entries));

  const allReport = computeDeepAnalysis('all', now);
  assert.equal(allReport.total, 3);
  assert.equal(allReport.chapterRows[0].chapter, 'Algebra'); // real 0% Weak comes first
  const mens = allReport.chapterRows.find(c => c.chapter === 'Mensuration');
  assert.equal(mens.accuracy, null);
  assert.equal(mens.mastery.tier, 'Not Attempted');
  assert.equal(allReport.chapterRows[allReport.chapterRows.length - 1].chapter, 'Mensuration');

  const todayReport = computeDeepAnalysis('today', now);
  assert.equal(todayReport.total, 2);
  assert.equal(todayReport.dailySeries.length, 2); // full graph stays visible for Aaj vs Kal

  const weekReport = computeDeepAnalysis('7d', now);
  assert.equal(weekReport.total, 2);
});


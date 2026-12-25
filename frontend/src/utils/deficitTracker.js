// Study Deficit, Backlog & XP Penalty Engine
// Handles: Daily study deficit calculation, XP penalties for missed study days,
// subject-wise backlog tracking, and deficit recovery.

export const TASK_XP_REWARD = 15;
export const DAILY_COMPLETION_BONUS = 50;
export const MISSED_DAY_PENALTY = 50; // XP deducted when zero study done on a day
export const MISSED_TASK_PENALTY = 10; // XP deducted per incomplete task

// 🎯 SSC CGL 2027 Official Timetable, Phases & Strict Rules
export const CGL_START_DATE = '2026-12-26';
export const CGL_TARGET_YEAR = 2027;
export const CGL_DAILY_HOURS_TARGET = '7-9 तास';

export const CGL_PHASES = [
  {
    id: 'phase_1',
    phase: 'टप्पा 1: पाया (जाने-मार्च 2027)',
    shortTitle: 'पाया (Foundation)',
    window: 'जाने – मार्च 2027',
    startDate: '2026-12-26',
    endDate: '2027-03-31',
    dailyTarget: 'बॅचमधून मूलभूत संकल्पना + GK/GS 3 महिन्यांच्या नोट्स व उजळणी (Polity चे 18 विषय + आधुनिक इतिहास -> भूगोल + विज्ञान -> अर्थशास्त्र + स्टॅटिक/चालू घडामोडी)',
    computerDest: 'वेगळे दैनिक तास देऊ नका; PYQ/MCQ मध्ये आल्यास फक्त नोंदवा',
    color: '#3b82f6'
  },
  {
    id: 'phase_2',
    phase: 'टप्पा 2: खोली आणि PYQs (एप्रिल-जून 2027)',
    shortTitle: 'खोली आणि PYQs',
    window: 'एप्रिल – जून 2027',
    startDate: '2027-04-01',
    endDate: '2027-06-30',
    dailyTarget: 'Advance Maths व उर्वरित अभ्यासक्रम पूर्ण, विषयनिहाय PYQs, विभागनिहाय चाचण्या, नवीन लांब GK नोट्स बंद',
    computerDest: 'ऐच्छिक मासिक हलकी तपासणी',
    color: '#10b981'
  },
  {
    id: 'phase_3',
    phase: 'टप्पा 3: वेग आणि मॉक्स (जुलै 2027 - Tier-I पर्यंत)',
    shortTitle: 'वेग आणि मॉक्स',
    window: 'जुलै 2027 – Tier-I पर्यंत',
    startDate: '2027-07-01',
    endDate: '2027-09-30',
    dailyTarget: 'आठवड्यातून 2-3 पूर्ण मॉक्स, Error Log सराव, 6-9 महिन्यांच्या चालू घडामोडी, कमकुवत भागांची उजळणी',
    computerDest: 'Tier-I नंतरसाठी पुढे ढकललेले',
    color: '#f59e0b'
  },
  {
    id: 'phase_4',
    phase: 'टप्पा 4: Tier-I नंतर (Tier-II अंतिम तयारी)',
    shortTitle: 'Tier-II अंतिम तयारी',
    window: 'Tier-I नंतर',
    startDate: '2027-10-01',
    endDate: '2027-12-31',
    dailyTarget: 'Tier-II Paper-I मॉक्स + कॉम्प्युटर ज्ञान (CPU/मेमरी, OS, MS Office, नेटवर्किंग, सायबर सुरक्षा) + DEST टायपिंग (रोज 15-20 मि.)',
    computerDest: 'सक्रिय प्राधान्य',
    color: '#a855f7'
  }
];

export const CGL_STRICT_RULES = [
  'Polity/GK नोट्स संक्षिप्त आणि PYQ-आधारित ठेवा (MPSC सारख्या अतिखोल मजकुराऐवजी)',
  '1-7-21 उजळणी नियम वापरा आणि मॉक मधील नोंदींसाठी 30% जागा रिकामी ठेवा',
  'संकल्पना स्पष्टीकरण, Error Log निदान आणि कस्टम PYQ संचांसाठी AI वापरा'
];

export const getCurrentCglPhase = (dateInput = new Date()) => {
  const d = typeof dateInput === 'string' ? parseDateString(dateInput) : new Date(dateInput);
  const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  if (iso < '2027-04-01') return CGL_PHASES[0];
  if (iso < '2027-07-01') return CGL_PHASES[1];
  if (iso < '2027-10-01') return CGL_PHASES[2];
  return CGL_PHASES[3];
};

// 🎯 SSC CGL 2027 Daily Study Schedule Definition (Mon–Sat: 7-9 hrs | Sunday: Mock + Backlog Cap)
export const SCHEDULE_GROUPS = {
  A: {
    key: 'A',
    name: 'सोमवार ते शनिवार (SSC CGL 7-9 तास)',
    daysLabel: 'सोमवार ते शनिवार',
    days: [1, 2, 3, 4, 5, 6],
    tasks: [
      {
        id: 'cgl_lectures',
        title: '🎥 बॅच लेक्चर्स (Adda247)',
        duration: '4 hr',
        durationLabel: '3.5-4.5 तास',
        subject: 'Adda247 Batch',
        studyType: 'रोजचे 3 लेक्चर्स (रेकॉर्डेड असल्यास 1.25x वर; फक्त संक्षिप्त नोट्स)'
      },
      {
        id: 'cgl_active_rev',
        title: '⚡ त्वरित सक्रिय उजळणी (Active Revision)',
        duration: '1 hr',
        durationLabel: '1 तास',
        subject: 'Active Revision',
        studyType: 'त्याच दिवशी शिकलेले नियम, सूत्रे उजळा आणि 2-3 उदाहरणे स्वतः सोडवा'
      },
      {
        id: 'cgl_math_reason',
        title: '📐 गणित आणि तर्कशास्त्र सराव',
        duration: '1.5 hr',
        durationLabel: '1.5 तास',
        subject: 'Quant & Reasoning',
        studyType: 'लेक्चरमधील प्रकारांवर आधारित वेळेच्या मर्यादेत PYQs (गणित 20-30 प्रश्न, तर्कशास्त्र 15-25 प्रश्न)'
      },
      {
        id: 'cgl_eng_gk',
        title: '🔤 इंग्रजी + GK/GS नोट्स आणि उजळणी',
        duration: '1.75 hr',
        durationLabel: '1.5-2 तास',
        subject: 'English & GK/GS',
        studyType: 'इंग्रजी शब्दसंग्रह/व्याकरण/RC (45 मि.) + GK/GS बुलेट नोट्स, 1-7-21 उजळणी, 15-20 PYQs (60-75 मि.)'
      },
      {
        id: 'cgl_error_log',
        title: '📕 Error Log समारोप',
        duration: '20 min',
        durationLabel: '15-20 मिनिटे',
        subject: 'Error Log',
        studyType: '2-3 चुका मूळ कारणासह नोंदवा (संकल्पना, शब्दांचा अर्थ किंवा घाई)'
      }
    ]
  },
  C: {
    key: 'C',
    name: 'रविवार नियोजन (मॉक व बॅकलॉग मर्यादा)',
    daysLabel: 'रविवार',
    days: [0],
    tasks: [
      {
        id: 'cgl_sun_mock',
        title: '📋 उजळणी आणि मॉक टेस्ट',
        duration: '2.5 hr',
        durationLabel: '2-3 तास',
        subject: 'Mock Test',
        studyType: 'पूर्ण/विभागनिहाय चाचणी + Error Log अद्यतन + साप्ताहिक चालू घडामोडी'
      },
      {
        id: 'cgl_sun_backlog',
        title: '🎯 बॅकलॉग मर्यादा',
        duration: '1 hr',
        durationLabel: 'कमाल 1 तास',
        subject: 'Backlog',
        studyType: 'फक्त मर्यादेत राहिलेले लेक्चर्स/नोट्स पूर्ण करा'
      }
    ]
  }
};

export const getScheduleForDate = (dateInput) => {
  let target = new Date();
  if (!dateInput) {
    // Current time shifted by 6 AM logical boundary
    target.setHours(target.getHours() - 6);
  } else if (typeof dateInput === 'string') {
    target = parseDateString(dateInput);
    target.setHours(12, 0, 0, 0); // Midday so timezone won't alter the day
  } else if (dateInput instanceof Date) {
    target = new Date(dateInput.getTime());
    target.setHours(target.getHours() - 6);
  }

  const day = target.getDay();

  if (day === 0) return SCHEDULE_GROUPS.C;
  return SCHEDULE_GROUPS.A;
};

export const parseDurationMinutes = (durationStr = '') => {
  if (!durationStr) return 30;
  const str = durationStr.toString().toLowerCase();
  if (str.includes('hr') || str.includes('तास')) {
    const val = parseFloat(str.replace(/hr|तास/g, '').trim()) || 1;
    return Math.round(val * 60);
  }
  if (str.includes('min') || str.includes('मि')) {
    return parseInt(str.replace(/min|मिनिटे|मि\./g, '').trim(), 10) || 30;
  }
  return 30;
};

export const getLogicalDateString = () => {
  const d = new Date();
  d.setHours(d.getHours() - 6); // Shift day boundary to 6:00 AM
  return d.toLocaleDateString('en-GB'); // "DD/MM/YYYY"
};

export const parseDateString = (dateStr) => {
  if (!dateStr) return new Date();
  if (dateStr.includes('/')) {
    const parts = dateStr.split('/');
    if (parts.length === 3) {
      const day = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1;
      const year = parseInt(parts[2], 10);
      return new Date(year, month, day);
    }
  }
  if (dateStr.includes('-')) {
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const year = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);
      return new Date(year, month, day);
    }
  }
  return new Date(dateStr);
};

export const calculateDayGap = (lastDateStr, todayDateStr) => {
  if (!lastDateStr || !todayDateStr || lastDateStr === todayDateStr) return 0;
  try {
    const dLast = parseDateString(lastDateStr);
    const dToday = parseDateString(todayDateStr);
    dLast.setHours(0, 0, 0, 0);
    dToday.setHours(0, 0, 0, 0);
    const diffMs = dToday.getTime() - dLast.getTime();
    const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
    return Math.max(0, diffDays);
  } catch (e) {
    console.error("Error calculating day gap:", e);
    return 1;
  }
};

export const getDeficitState = () => {
  let deficitHours = parseFloat(localStorage.getItem('study_deficit_hours')) || 0;
  let totalPenalties = parseFloat(localStorage.getItem('total_xp_penalties')) || 0;
  let penaltyHistory = [];
  let backlogTasks = [];

  try {
    penaltyHistory = JSON.parse(localStorage.getItem('study_penalty_history') || '[]');
  } catch (e) {
    penaltyHistory = [];
  }

  try {
    backlogTasks = JSON.parse(localStorage.getItem('study_backlog_tasks') || '[]');
  } catch (e) {
    backlogTasks = [];
  }

  const xpTotal = parseFloat(localStorage.getItem('xp_total')) || 0;

  return {
    deficitHours: Math.max(0, parseFloat(deficitHours.toFixed(1))),
    totalPenalties: Math.round(totalPenalties),
    penaltyHistory,
    backlogTasks,
    xpTotal
  };
};

// Real-time analysis of today's study progress vs requirements
export const calculateTodayProgress = (dailyTasks = []) => {
  const tasks = Array.isArray(dailyTasks) ? dailyTasks : [];
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(t => t.completed);
  const incompleteTasks = tasks.filter(t => !t.completed);

  let totalMinutes = 0;
  let completedMinutes = 0;

  tasks.forEach(t => {
    const mins = parseDurationMinutes(t.duration);
    totalMinutes += mins;
    if (t.completed) completedMinutes += mins;
  });

  const remainingMinutes = Math.max(0, totalMinutes - completedMinutes);
  const remainingHours = parseFloat((remainingMinutes / 60).toFixed(1));
  const completedHours = parseFloat((completedMinutes / 60).toFixed(1));
  const totalHours = parseFloat((totalMinutes / 60).toFixed(1));

  const percent = totalTasks > 0 ? Math.round((completedTasks.length / totalTasks) * 100) : 0;

  // Potential penalty if day ends right now with no more study
  let projectedPenalty = 0;
  if (totalTasks > 0) {
    if (completedTasks.length === 0) {
      projectedPenalty = MISSED_DAY_PENALTY;
    } else if (incompleteTasks.length > 0) {
      projectedPenalty = incompleteTasks.length * MISSED_TASK_PENALTY;
    }
  }

  return {
    totalTasks,
    completedCount: completedTasks.length,
    incompleteCount: incompleteTasks.length,
    totalHours,
    completedHours,
    remainingHours,
    percent,
    projectedPenalty,
    isComplete: totalTasks > 0 && incompleteTasks.length === 0
  };
};

// Process Day Rollover & Deduct XP for Missed Study
export const processDayRollover = ({
  savedTasks = [],
  lastDateStr,
  todayDateStr,
  currentIndexes = {},
  getTitleForTask,
  topicsMap = {}
}) => {
  const currentXp = parseFloat(localStorage.getItem('xp_total')) || 0;
  const currentDeficitHours = parseFloat(localStorage.getItem('study_deficit_hours')) || 0;
  const currentTotalPenalties = parseFloat(localStorage.getItem('total_xp_penalties')) || 0;
  let penaltyHistory = [];
  let backlogTasks = [];

  try {
    penaltyHistory = JSON.parse(localStorage.getItem('study_penalty_history') || '[]');
  } catch (e) {
    penaltyHistory = [];
  }

  try {
    backlogTasks = JSON.parse(localStorage.getItem('study_backlog_tasks') || '[]');
  } catch (e) {
    backlogTasks = [];
  }

  const dayGap = calculateDayGap(lastDateStr, todayDateStr);
  const newPenaltyLogs = [];
  let totalXpDeducted = 0;
  let totalMissedHours = 0;
  let newBacklogItems = [];

  const completedTasks = savedTasks.filter(t => t.completed);
  const incompleteTasks = savedTasks.filter(t => !t.completed);

  // 1. Audit the day that just concluded (lastDateStr)
  if (savedTasks.length > 0) {
    if (completedTasks.length === 0) {
      // Zero study day!
      const missedMinutes = savedTasks.reduce((acc, t) => acc + parseDurationMinutes(t.duration), 0);
      const missedHrs = parseFloat((missedMinutes / 60).toFixed(1)) || 6.0;
      totalXpDeducted += MISSED_DAY_PENALTY;
      totalMissedHours += missedHrs;

      savedTasks.forEach(t => {
        newBacklogItems.push({
          id: `backlog_${Date.now()}_${t.id}`,
          originalId: t.id,
          title: t.title,
          duration: t.duration,
          missedDate: lastDateStr,
          subject: t.title.split(' ')[0] || 'General'
        });
      });

      newPenaltyLogs.push({
        id: `pen_${Date.now()}_1`,
        date: lastDateStr,
        type: 'zero_study',
        xpDeducted: MISSED_DAY_PENALTY,
        missedHours: missedHrs,
        missedTasksCount: savedTasks.length,
        reason: 'दिवसभरात अजिबात अभ्यास झाला नाही (Zero Study Day)',
        details: `${savedTasks.length} पैकी ० टास्क्स पूर्ण`
      });
    } else if (incompleteTasks.length > 0) {
      // Partial study day: -10 XP per uncompleted task
      const penalty = incompleteTasks.length * MISSED_TASK_PENALTY;
      const missedMinutes = incompleteTasks.reduce((acc, t) => acc + parseDurationMinutes(t.duration), 0);
      const missedHrs = parseFloat((missedMinutes / 60).toFixed(1));
      totalXpDeducted += penalty;
      totalMissedHours += missedHrs;

      incompleteTasks.forEach(t => {
        newBacklogItems.push({
          id: `backlog_${Date.now()}_${t.id}`,
          originalId: t.id,
          title: t.title,
          duration: t.duration,
          missedDate: lastDateStr,
          subject: t.title.split(' ')[0] || 'General'
        });
      });

      newPenaltyLogs.push({
        id: `pen_${Date.now()}_1`,
        date: lastDateStr,
        type: 'partial_study',
        xpDeducted: penalty,
        missedHours: missedHrs,
        missedTasksCount: incompleteTasks.length,
        reason: `${incompleteTasks.length} टास्क्स अपूर्ण राहिले (Partial Study)`,
        details: `${savedTasks.length} पैकी ${completedTasks.length} पूर्ण, ${incompleteTasks.length} बाकी`
      });
    } else {
      // 100% completed day - No penalty, give bonus +50 XP!
      newPenaltyLogs.push({
        id: `pen_${Date.now()}_bonus`,
        date: lastDateStr,
        type: 'bonus',
        xpDeducted: -DAILY_COMPLETION_BONUS, // negative deduction = bonus!
        missedHours: 0,
        missedTasksCount: 0,
        reason: '🌟 १००% अभ्यास पूर्ण! (+५० XP बोनस मिळाला)',
        details: 'सर्व टास्क्स यशस्वीरीत्या पूर्ण!'
      });
    }
  }

  // 2. Audit any gap days in between (if user didn't open app for 2+ days)
  if (dayGap > 1) {
    const gapDaysCount = dayGap - 1;
    const gapPenalty = gapDaysCount * MISSED_DAY_PENALTY;
    const gapMissedHrs = parseFloat((gapDaysCount * 8.0).toFixed(1)); // 7-9 hrs/day target (avg 8h)

    totalXpDeducted += gapPenalty;
    totalMissedHours += gapMissedHrs;

    newPenaltyLogs.push({
      id: `pen_${Date.now()}_gap`,
      date: `मागील ${gapDaysCount} दिवस गैरहजर`,
      type: 'absent_days',
      xpDeducted: gapPenalty,
      missedHours: gapMissedHrs,
      missedTasksCount: gapDaysCount * 5,
      reason: `मागील ${gapDaysCount} दिवस अभ्यास झाला नाही (Absent Days)`,
      details: `प्रत्येक दिवसासाठी -५० XP व ८ तास तूट`
    });
  }

  // Calculate new XP total (never less than 0)
  let updatedXpTotal = currentXp - totalXpDeducted;
  if (savedTasks.length > 0 && incompleteTasks.length === 0) {
    updatedXpTotal += DAILY_COMPLETION_BONUS;
  }
  updatedXpTotal = Math.max(0, parseFloat(updatedXpTotal.toFixed(2)));

  const updatedDeficitHours = parseFloat((currentDeficitHours + totalMissedHours).toFixed(1));
  const updatedTotalPenalties = currentTotalPenalties + Math.max(0, totalXpDeducted);

  const updatedPenaltyHistory = [...newPenaltyLogs, ...penaltyHistory].slice(0, 50);
  const updatedBacklogTasks = [...newBacklogItems, ...backlogTasks].slice(0, 100);

  // Advance topic indexes for completed tasks
  const newIndexes = { ...currentIndexes };
  const existingQueue = JSON.parse(localStorage.getItem('revision_queue') || '[]');
  const nowTime = new Date().getTime();

  savedTasks.forEach(t => {
    if (t.completed) {
      newIndexes[t.id] = (newIndexes[t.id] || 0) + 1;
      existingQueue.push({
        topicId: t.id,
        title: t.title,
        dueAt: nowTime + (7 * 24 * 60 * 60 * 1000)
      });
    }
  });

  // Generate clean reset tasks for the new day based on SSC CGL 2027 Timetable!
  const targetSchedule = getScheduleForDate(todayDateStr);
  const resetTasks = targetSchedule.tasks.map(t => {
    const nextTitle = getTitleForTask ? getTitleForTask(t.id, newIndexes[t.id] || 0) : t.title;
    return {
      id: t.id,
      title: nextTitle || t.title,
      duration: t.duration,
      durationLabel: t.durationLabel,
      subject: t.subject,
      studyType: t.studyType,
      completed: false
    };
  });

  return {
    totalXpDeducted,
    totalMissedHours,
    updatedXpTotal,
    updatedDeficitHours,
    updatedTotalPenalties,
    updatedPenaltyHistory,
    updatedBacklogTasks,
    newIndexes,
    resetTasks,
    existingQueue,
    dayGap,
    newPenaltyLogs,
    isBonusEarned: savedTasks.length > 0 && incompleteTasks.length === 0
  };
};

// Recover a backlog item when student studies extra to catch up
export const recoverBacklogItem = (backlogId) => {
  const state = getDeficitState();
  const targetItem = state.backlogTasks.find(b => b.id === backlogId);
  if (!targetItem) return null;

  const itemMins = parseDurationMinutes(targetItem.duration);
  const itemHrs = parseFloat((itemMins / 60).toFixed(1));

  const updatedBacklog = state.backlogTasks.filter(b => b.id !== backlogId);
  const updatedDeficitHours = Math.max(0, parseFloat((state.deficitHours - itemHrs).toFixed(1)));
  const updatedXpTotal = parseFloat((state.xpTotal + TASK_XP_REWARD).toFixed(2));

  const recoveryLog = {
    id: `rec_${Date.now()}`,
    date: getLogicalDateString(),
    type: 'recovered',
    xpDeducted: -TASK_XP_REWARD, // gained back
    missedHours: -itemHrs,
    reason: `🎯 बॅकलॉग भरून काढला: ${targetItem.title} (+१५ XP)`,
    details: `${itemHrs} तास अभ्यास तूट कमी झाली!`
  };

  const updatedHistory = [recoveryLog, ...state.penaltyHistory].slice(0, 50);

  return {
    recoveredItem: targetItem,
    itemHrs,
    xpReward: TASK_XP_REWARD,
    updatedDeficitHours,
    updatedXpTotal,
    updatedBacklog,
    updatedHistory
  };
};

// Check whether user is eligible to reset deficit (Max once per 30 days to prevent abuse)
export const checkDeficitResetEligibility = () => {
  const lastResetStr = localStorage.getItem('study_last_deficit_reset_time');
  if (!lastResetStr) {
    return { allowed: true, daysRemaining: 0, lastResetDate: null };
  }

  const lastResetTime = parseInt(lastResetStr, 10);
  const now = Date.now();
  const COOLDOWN_DAYS = 30; // 30-day anti-abuse cooldown
  const elapsedDays = Math.floor((now - lastResetTime) / (1000 * 60 * 60 * 24));

  if (elapsedDays < COOLDOWN_DAYS) {
    return {
      allowed: false,
      daysRemaining: COOLDOWN_DAYS - elapsedDays,
      lastResetDate: new Date(lastResetTime).toLocaleDateString('mr-IN')
    };
  }

  return { 
    allowed: true, 
    daysRemaining: 0, 
    lastResetDate: new Date(lastResetTime).toLocaleDateString('mr-IN') 
  };
};

export const recordDeficitReset = () => {
  const now = Date.now();
  localStorage.setItem('study_last_deficit_reset_time', now.toString());
  return now;
};

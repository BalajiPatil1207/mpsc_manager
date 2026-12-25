// Spaced Repetition System (SRS) Engine for SSC CGL 2027 Aspirants
// Implements 1-7-21 Active Revision Rule + Enhanced SM-2 Dynamic Ease Factor

export const SRS_INTERVALS_DAYS = [1, 7, 21];

// High-Yield SSC CGL 2027 Seed Cards for immediate active recall (1-7-21 rule)
const DEFAULT_SRS_CARDS = [
  {
    id: 'srs_cgl_pol_1',
    topicId: 'cgl_eng_gk',
    subject: 'भारतीय राजव्यवस्था',
    title: 'भारतीय संविधान: मूल अधिकार, DPSP व प्रमुख संशोधन',
    question: 'SSC CGL साठी अत्यावश्यक अनुच्छेद (14, 17, 19, 21, 21A, 32) आणि 42/44/73/74/86 वा संशोधन आठवा:',
    keyFacts: [
      'अनुच्छेद 14: विधि के समक्ष समानता | अनुच्छेद 17: अस्पृश्यता उन्मूलन | अनुच्छेद 32: संवैधानिक उपचार (रिट्स)',
      'अनुच्छेद 21A: 6-14 वर्ष मोफत व सक्तीचे शिक्षण (86 वा संशोधन, 2002)',
      '42 वा संशोधन (1976): प्रस्तावनेत समाजवादी, पंथनिरपेक्ष, अखंडता + मूल कर्तव्ये (स्वर्ण सिंह समिति)',
      '73 वा व 74 वा संशोधन (1992): पंचायती राज (11वी अनुसूची) व नगरपालिकाएँ (12वी अनुसूची)',
      '10 वी अनुसूची (52 वा संशोधन, 1985): दल-बदल विरोधी कानून'
    ],
    stage: 1,
    repetitions: 0,
    interval: 1,
    easeFactor: 2.5,
    lastReviewedAt: Date.now() - 1 * 24 * 60 * 60 * 1000,
    dueAt: Date.now() - 1000
  },
  {
    id: 'srs_cgl_quant_1',
    topicId: 'cgl_math_reason',
    subject: 'मात्रात्मक अभियोग्यता',
    title: 'अंकगणित व उन्नत गणित: मुख्य सूत्रे (Percentage, CI, Algebra)',
    question: 'Successive % change, 2-year CI-SI difference आणि प्रमुख Algebra identities आठवा:',
    keyFacts: [
      'Successive % change: a + b + (ab / 100)%',
      '2 वर्षांसाठी CI - SI = P × (R / 100)²',
      'a³ + b³ = (a + b)(a² - ab + b²) | a³ + b³ + c³ - 3abc = (a+b+c)(a²+b²+c²-ab-bc-ca)',
      'जर x + 1/x = k, तर x² + 1/x² = k² - 2 आणि x³ + 1/x³ = k³ - 3k'
    ],
    stage: 2,
    repetitions: 1,
    interval: 7,
    easeFactor: 2.5,
    lastReviewedAt: Date.now() - 7 * 24 * 60 * 60 * 1000,
    dueAt: Date.now() - 2000
  },
  {
    id: 'srs_cgl_eng_1',
    topicId: 'cgl_eng_gk',
    subject: 'English Comprehension',
    title: 'English Grammar: Subject-Verb Agreement & High-Yield Idioms',
    question: 'Neither-Nor नियम, Voice/Narration आणि वारंवार विचारले जाणारे Idioms आठवा:',
    keyFacts: [
      'Either...or / Neither...nor: Verb जवळच्या (nearest) subject नुसार येते',
      'Each, Every, Someone, Nobody: नेहमी Singular verb वापरले जाते',
      'Break the ice: संभाषण सुरू करून संकोच दूर करणे | Once in a blue moon: क्वचितच घडणारे',
      'Active to Passive: Object + Helping Verb + V3 + by + Subject'
    ],
    stage: 1,
    repetitions: 0,
    interval: 1,
    easeFactor: 2.5,
    lastReviewedAt: Date.now() - 1 * 24 * 60 * 60 * 1000,
    dueAt: Date.now() - 3000
  },
  {
    id: 'srs_cgl_his_1',
    topicId: 'cgl_eng_gk',
    subject: 'इतिहास',
    title: 'आधुनिक भारत: 1857 विद्रोह, काँग्रेस व गाँधी युग (PYQ बुलेट्स)',
    question: 'SSC CGL मध्ये वारंवार येणारी वर्षे आणि चळवळी आठवून पहा:',
    keyFacts: [
      '1857 विद्रोह: मेरठ सुरुवात (10 मे) — प्रमुख नेते: राणी लक्ष्मीबाई, तात्या टोपे, कुंवर सिंह, बेगम हजरत महल',
      '1885: भारतीय राष्ट्रीय काँग्रेस स्थापना (ए.ओ. ह्यूम; पहिले अध्यक्ष डब्ल्यू.सी. बॅनर्जी, मुंबई)',
      '1919: रौलेट अ‍ॅक्ट व जालियनवाला बाग | 1920: असहकार आंदोलन | 1930: दांडी मार्च (सविनय अवज्ञा)',
      '1942: भारत छोडो आंदोलन ("करो या मरो")'
    ],
    stage: 3,
    repetitions: 2,
    interval: 21,
    easeFactor: 2.6,
    lastReviewedAt: Date.now() - 21 * 24 * 60 * 60 * 1000,
    dueAt: Date.now() - 4000
  },
  {
    id: 'srs_cgl_sci_1',
    topicId: 'cgl_eng_gk',
    subject: 'सामान्य विज्ञान',
    title: 'विज्ञान: SI Units, जीवनसत्त्वे व अम्ल-क्षार (Quick Facts)',
    question: 'प्रमुख भौतिक मात्रके (SI units) आणि Vitamins चे रासायनिक नाम आठवा:',
    keyFacts: [
      'Force: Newton | Work/Energy: Joule | Power: Watt | Pressure: Pascal | Frequency: Hertz',
      'Vitamin A (Retinol - रातांधळेपणा), B1 (Thiamine - बेरी-बेरी), C (Ascorbic Acid - स्कर्वी)',
      'Vitamin D (Calciferol - रिकेट्स), E (Tocopherol), K (Phylloquinone - रक्त गोठणे)',
      'मानव रक्त pH: 7.35 - 7.45 | शुद्ध पाणी pH: 7'
    ],
    stage: 1,
    repetitions: 0,
    interval: 1,
    easeFactor: 2.5,
    lastReviewedAt: Date.now() - 24 * 60 * 60 * 1000,
    dueAt: Date.now() - 5000
  }
];

// Map interval days to 1-5 discrete stages for backward-compatible UI & retention indexing
export const getStageFromInterval = (intervalDays) => {
  if (intervalDays <= 1) return 1;
  if (intervalDays <= 3) return 2;
  if (intervalDays <= 7) return 3;
  if (intervalDays <= 15) return 4;
  return 5;
};

// Calculate next SM-2 interval and ease factor based on performance rating
export const calculateNextSm2Interval = (card, rating) => {
  const currentInterval = card?.interval || 1;
  const currentEf = card?.easeFactor || 2.5;
  const currentRepetitions = card?.repetitions || 0;

  let nextRepetitions = currentRepetitions;
  let nextInterval = 1;
  let nextEf = currentEf;

  if (rating === 'hard') {
    // Grade = 2 (Forgot / Failed recall): Reset repetitions to 0, interval to 1 day, lower EF
    nextRepetitions = 0;
    nextInterval = 1;
    nextEf = Math.max(1.3, Number((currentEf - 0.2).toFixed(2)));
  } else if (rating === 'good') {
    // 1-7-21 Revision Rule progression (then scale by EF)
    nextRepetitions = currentRepetitions + 1;
    if (nextRepetitions === 1) {
      nextInterval = 1;
    } else if (nextRepetitions === 2) {
      nextInterval = 7;
    } else if (nextRepetitions === 3) {
      nextInterval = 21;
    } else {
      nextInterval = Math.max(1, Math.round(currentInterval * currentEf));
    }
    nextEf = Math.max(1.3, Number(currentEf.toFixed(2)));
  } else if (rating === 'easy') {
    // Effortless recall: leap forward along 1-7-21 schedule with EF boost
    nextRepetitions = currentRepetitions + 1;
    if (nextRepetitions === 1) {
      nextInterval = 7;
    } else if (nextRepetitions === 2) {
      nextInterval = 21;
    } else {
      nextInterval = Math.max(1, Math.round(currentInterval * currentEf * 1.3));
    }
    nextEf = Math.max(1.3, Number((currentEf + 0.15).toFixed(2)));
  }

  return {
    nextInterval,
    nextEf,
    nextRepetitions,
    nextStage: getStageFromInterval(nextInterval)
  };
};

// Return preview intervals for UI rating buttons (e.g. "१ दिवस", "४ दिवस", "९ दिवस")
export const getCardIntervalPreviews = (card) => {
  if (!card) return { hard: 1, good: 1, easy: 3 };
  return {
    hard: calculateNextSm2Interval(card, 'hard').nextInterval,
    good: calculateNextSm2Interval(card, 'good').nextInterval,
    easy: calculateNextSm2Interval(card, 'easy').nextInterval,
  };
};

export const getSrsDeck = () => {
  try {
    const saved = localStorage.getItem('mpsc_srs_deck');
    if (saved && saved !== 'undefined' && saved !== 'null') {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        // Hydrate SM-2 fields if missing on legacy cards
        return parsed.map(c => ({
          ...c,
          interval: c.interval || (SRS_INTERVALS_DAYS[Math.min(4, (c.stage || 1) - 1)] || 1),
          easeFactor: c.easeFactor || 2.5,
          repetitions: c.repetitions !== undefined ? c.repetitions : Math.max(0, (c.stage || 1) - 1)
        }));
      }
    }
  } catch (e) {
    console.error("Error reading SRS deck:", e);
  }

  // Initialize with seed cards
  localStorage.setItem('mpsc_srs_deck', JSON.stringify(DEFAULT_SRS_CARDS));
  return DEFAULT_SRS_CARDS;
};

export const getDueSrsItems = () => {
  const deck = getSrsDeck();
  const now = Date.now();
  return deck.filter(item => (item.dueAt || 0) <= now);
};

export const reviewSrsItem = (cardId, rating) => {
  const deck = getSrsDeck();
  const now = Date.now();
  let xpEarned = 0;

  const targetCard = deck.find(i => i.id === cardId);
  const sm2Result = calculateNextSm2Interval(targetCard, rating);

  if (rating === 'hard') {
    xpEarned = 5;
  } else if (rating === 'good') {
    xpEarned = 15;
  } else if (rating === 'easy') {
    xpEarned = 25;
  }

  const updatedDeck = deck.map(item => {
    if (item.id === cardId) {
      const nextDueAt = now + sm2Result.nextInterval * 24 * 60 * 60 * 1000;

      return {
        ...item,
        stage: sm2Result.nextStage,
        interval: sm2Result.nextInterval,
        easeFactor: sm2Result.nextEf,
        repetitions: sm2Result.nextRepetitions,
        lastReviewedAt: now,
        dueAt: nextDueAt,
        reviewCount: (item.reviewCount || 0) + 1
      };
    }
    return item;
  });

  // Save deck to localStorage & DB
  localStorage.setItem('mpsc_srs_deck', JSON.stringify(updatedDeck));

  // Add XP
  const oldXp = parseFloat(localStorage.getItem('xp_total')) || 0;
  const newXp = (oldXp + xpEarned).toFixed(2);
  localStorage.setItem('xp_total', newXp);

  import('./dbStore').then(({ saveMultipleToDB }) => {
    saveMultipleToDB({
      mpsc_srs_deck: updatedDeck,
      xp_total: newXp
    });
  });

  return {
    updatedDeck,
    xpEarned,
    nextStage: sm2Result.nextStage,
    nextInterval: sm2Result.nextInterval,
    nextEf: sm2Result.nextEf,
    dueItemsCount: updatedDeck.filter(i => (i.dueAt || 0) <= now).length
  };
};

// Register a newly completed daily task into the Spaced Repetition deck
export const addTopicToSrs = ({ topicId, title, subject = 'General', keyFacts = [] }) => {
  const deck = getSrsDeck();
  const now = Date.now();

  const existingIdx = deck.findIndex(i => i.topicId === topicId || i.title === title);
  if (existingIdx !== -1) {
    // Topic already in deck, advance its schedule
    deck[existingIdx].dueAt = now + 1 * 24 * 60 * 60 * 1000; // review in 1 day
    localStorage.setItem('mpsc_srs_deck', JSON.stringify(deck));
    return deck[existingIdx];
  }

  const newCard = {
    id: `srs_${Date.now()}_${topicId || Math.random().toString(36).substring(7)}`,
    topicId: topicId || 'custom',
    subject,
    title,
    question: `${title} या घटकातील महत्त्वाचे मुद्दे व परीक्षाभिमुख तथ्ये आठवून पहा:`,
    keyFacts: keyFacts.length > 0 ? keyFacts : [
      `${title} मधील मूलभूत संकल्पना व व्याख्या`,
      'परीक्षेच्या दृष्टीने संभाव्य विचारले जाणारे प्रश्न व आकडेवारी',
      'चालू घडामोडी किंवा इतर विषयांशी असलेला परस्परसंबंध'
    ],
    stage: 1,
    repetitions: 0,
    interval: 1,
    easeFactor: 2.5,
    lastReviewedAt: now,
    dueAt: now + 1 * 24 * 60 * 60 * 1000, // Due in 1 day
    reviewCount: 0
  };

  const updatedDeck = [newCard, ...deck];
  localStorage.setItem('mpsc_srs_deck', JSON.stringify(updatedDeck));

  import('./dbStore').then(({ saveToDB }) => {
    saveToDB('mpsc_srs_deck', updatedDeck);
  });

  return newCard;
};

// Get Retention Health and Stage Stats
export const getSrsStats = () => {
  const deck = getSrsDeck();
  const now = Date.now();
  const dueItems = deck.filter(i => (i.dueAt || 0) <= now);
  const masteredItems = deck.filter(i => (i.stage >= 5 || (i.interval || 0) >= 21));

  const stageCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  deck.forEach(i => {
    const st = i.stage || getStageFromInterval(i.interval || 1);
    stageCounts[st] = (stageCounts[st] || 0) + 1;
  });

  // Retention index: weighted average of stages (Mastery = 100%)
  let totalScore = 0;
  deck.forEach(i => {
    const st = i.stage || getStageFromInterval(i.interval || 1);
    totalScore += st * 20; // Stage 1 = 20%, Stage 5 = 100%
  });
  const retentionIndex = deck.length > 0 ? Math.round(totalScore / deck.length) : 0;

  return {
    totalTopics: deck.length,
    dueCount: dueItems.length,
    masteredCount: masteredItems.length,
    retentionIndex,
    stageCounts
  };
};

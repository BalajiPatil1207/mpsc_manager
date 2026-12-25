// High-Yield XP & Subject Mastery Engine for SSC CGL 2027 Aspirants
// Reliably tracks, synchronizes, and normalizes XP across all SSC CGL Core Subjects

export const CORE_MPSC_SUBJECTS = [
  'मात्रात्मक अभियोग्यता',
  'सामान्य बुद्धिमत्ता और तर्क',
  'English Comprehension',
  'भारतीय राजव्यवस्था',
  'इतिहास',
  'भूगोल',
  'सामान्य विज्ञान',
  'अर्थव्यवस्था',
  'स्टैटिक जीके और समसामयिकी'
];

export const CORE_CGL_SUBJECTS = CORE_MPSC_SUBJECTS;

/**
 * Normalizes any variation of an SSC CGL subject name into the official core categories
 */
export const canonicalizeSubject = (rawSubject) => {
  if (!rawSubject || typeof rawSubject !== 'string') return 'मात्रात्मक अभियोग्यता';
  const s = rawSubject.toLowerCase().trim();

  // 1. Quantitative Aptitude / Maths
  if (
    s.includes('मात्रात्मक') ||
    s.includes('quant') ||
    s.includes('गणित') ||
    s.includes('math') ||
    s.includes('अंकगणित') ||
    s.includes('बीजगणित') ||
    s.includes('ज्यामिति') ||
    s.includes('त्रिकोणमिति') ||
    s.includes('क्षेत्रमिति') ||
    s.includes('algebra') ||
    s.includes('geometry') ||
    s.includes('mensuration') ||
    s.includes('trigonometry') ||
    s.includes('arithmetic')
  ) {
    return 'मात्रात्मक अभियोग्यता';
  }

  // 2. General Intelligence & Reasoning
  if (
    s.includes('बुद्धिमत्ता') ||
    s.includes('तर्क') ||
    s.includes('reasoning') ||
    s.includes('csat') ||
    s.includes('coding') ||
    s.includes('syllogism') ||
    s.includes('analogy')
  ) {
    return 'सामान्य बुद्धिमत्ता और तर्क';
  }

  // 3. English Comprehension
  if (
    s.includes('english') ||
    s.includes('इंग्रजी') ||
    s.includes('अंग्रेजी') ||
    s.includes('vocab') ||
    s.includes('grammar') ||
    s.includes('cloze') ||
    s.includes('idiom') ||
    s.includes('synonym') ||
    s.includes('antonym') ||
    s.includes('comprehension')
  ) {
    return 'English Comprehension';
  }

  // 4. Indian Polity / Constitution
  if (
    s.includes('राजव्यवस्था') ||
    s.includes('राज्यव्यवस्था') ||
    s.includes('polity') ||
    s.includes('संविधान') ||
    s.includes('राज्यघटना') ||
    s.includes('पंचायत') ||
    s.includes('मौलिक') ||
    s.includes('मूल अधिकार') ||
    s.includes('dpsp') ||
    s.includes('अनुच्छेद') ||
    s.includes('कलम')
  ) {
    return 'भारतीय राजव्यवस्था';
  }

  // 5. History
  if (
    s.includes('इतिहास') ||
    s.includes('history') ||
    s.includes('मुगल') ||
    s.includes('मौर्य') ||
    s.includes('सल्तनत') ||
    s.includes('1857') ||
    s.includes('गाँधी') ||
    s.includes('समाजसुधारक') ||
    s.includes('स्वातंत्र्य')
  ) {
    return 'इतिहास';
  }

  // 6. Geography
  if (
    s.includes('भूगोल') ||
    s.includes('geography') ||
    s.includes('नदी') ||
    s.includes('नद्या') ||
    s.includes('पर्वत') ||
    s.includes('मानसून') ||
    s.includes('राष्ट्रीय उद्यान') ||
    s.includes('सौरमंडल')
  ) {
    return 'भूगोल';
  }

  // 7. General Science
  if (
    s.includes('विज्ञान') ||
    s.includes('science') ||
    s.includes('भौतिक') ||
    s.includes('रसायन') ||
    s.includes('जीव') ||
    s.includes('physics') ||
    s.includes('chemistry') ||
    s.includes('biology') ||
    s.includes('विटामिन') ||
    s.includes('कोशिका')
  ) {
    return 'सामान्य विज्ञान';
  }

  // 8. Economy
  if (
    s.includes('अर्थ') ||
    s.includes('econ') ||
    s.includes('rbi') ||
    s.includes('बजट') ||
    s.includes('बजेट') ||
    s.includes('योजना') ||
    s.includes('मुद्रास्फीति') ||
    s.includes('कर')
  ) {
    return 'अर्थव्यवस्था';
  }

  // 9. Static GK & Current Affairs
  if (
    s.includes('स्टैटिक') ||
    s.includes('static') ||
    s.includes('समसामयिकी') ||
    s.includes('चालू घडामोडी') ||
    s.includes('घडामोडी') ||
    s.includes('current') ||
    s.includes('पुरस्कार') ||
    s.includes('नृत्य') ||
    s.includes('यूनेस्को')
  ) {
    return 'स्टैटिक जीके और समसामयिकी';
  }

  // 10. Computer Knowledge (Tier-II)
  if (
    s.includes('कंप्यूटर') ||
    s.includes('computer') ||
    s.includes('कॉम्प्युटर') ||
    s.includes('ms office') ||
    s.includes('networking') ||
    s.includes('dest')
  ) {
    return 'कंप्यूटर ज्ञान मॉड्यूल';
  }

  return rawSubject.trim();
};

/**
 * Accurately calculates total earned XP for a subject from:
 * 1. Direct localStorage key (xp_${subject})
 * 2. Aliased keys (xp_महाराष्ट्र भूगोल, etc.)
 * 3. Aggregated historical test completions from mpsc_test_history
 */
export const getSubjectXp = (subject) => {
  const canonical = canonicalizeSubject(subject);
  let totalXp = 0;

  // 1. Scan direct and aliased localStorage keys
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('xp_') && key !== 'xp_total') {
        const rawSub = key.replace('xp_', '');
        if (canonicalizeSubject(rawSub) === canonical) {
          const val = parseFloat(localStorage.getItem(key)) || 0;
          totalXp += val;
        }
      }
    }
  } catch (e) {}

  // 2. If 0, scan past test history and hydrate XP
  if (totalXp === 0) {
    try {
      const hist = JSON.parse(localStorage.getItem('mpsc_test_history') || '[]');
      hist.forEach(h => {
        const histSub = canonicalizeSubject(h.subject || h.title || '');
        if (histSub === canonical && typeof h.score === 'number' && h.score > 0) {
          totalXp += h.score;
        } else if (
          (!h.subject || h.subject.toLowerCase().includes('mega') || h.subject.toLowerCase().includes('general')) &&
          h.correctCount > 0
        ) {
          // Distributed portion for mega tests
          totalXp += Number(((h.correctCount * 2) / CORE_MPSC_SUBJECTS.length).toFixed(1));
        }
      });
      // Save hydrated XP so future reads are instant
      if (totalXp > 0) {
        localStorage.setItem(`xp_${subject}`, totalXp.toFixed(1));
      }
    } catch (e) {}
  }

  return Math.round(totalXp);
};

/**
 * Awards XP on test submission:
 * Automatically breaks down questions by subject, assigns XP, and updates localStorage immediately
 */
export const recordTestXp = ({
  testSubject = '',
  testTitle = '',
  questions = [],
  answers = {},
  netScore = 0,
  marksPerCorrect = 2.0
}) => {
  const subjectGains = {};
  let totalGained = 0;

  // 1. Evaluate per-question subject contributions
  if (Array.isArray(questions) && questions.length > 0) {
    questions.forEach((q, visualIdx) => {
      if (answers[visualIdx] === q.correctOption) {
        const qSub = canonicalizeSubject(q.subject || testSubject);
        const gain = marksPerCorrect || 2.0;
        subjectGains[qSub] = (subjectGains[qSub] || 0) + gain;
        totalGained += gain;
      }
    });
  }

  // 2. If single subject test and no questions breakdown, award net score
  if (totalGained === 0 && netScore > 0) {
    const mainSub = canonicalizeSubject(testSubject || testTitle);
    subjectGains[mainSub] = netScore;
    totalGained = netScore;
  }

  // 3. Immediately & synchronously save to localStorage
  const batchUpdates = {};
  Object.keys(subjectGains).forEach(subKey => {
    const currentXp = parseFloat(localStorage.getItem(`xp_${subKey}`)) || 0;
    const updated = Number((currentXp + subjectGains[subKey]).toFixed(1));
    localStorage.setItem(`xp_${subKey}`, updated.toString());
    batchUpdates[`xp_${subKey}`] = updated;
  });

  // 4. Update xp_total
  const currentTotal = parseFloat(localStorage.getItem('xp_total')) || 0;
  const newTotal = Number((currentTotal + totalGained).toFixed(1));
  localStorage.setItem('xp_total', newTotal.toString());
  batchUpdates['xp_total'] = newTotal;

  // 5. Fire window events for instantaneous 0ms UI reactive update
  try {
    window.dispatchEvent(new Event('mpsc_xp_updated'));
    window.dispatchEvent(new Event('storage'));
  } catch (e) {}

  return { totalGained, subjectGains, batchUpdates };
};

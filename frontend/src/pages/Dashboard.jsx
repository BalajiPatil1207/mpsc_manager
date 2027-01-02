import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import {
  FiCheck,
  FiRefreshCw,
  FiBookOpen,
  FiPlusCircle,
  FiTarget,
  FiBarChart2,
  FiChevronDown,
  FiChevronUp,
  FiSearch,
  FiCalendar,
  FiCheckCircle,
  FiClock,
  FiAlertTriangle,
  FiBell,
  FiBellOff
} from 'react-icons/fi';
import {
  DAILY_ROUTINE_SLOTS,
  getActiveRoutineSlotId,
  getRoutineDoneMap,
  toggleRoutineSlotDone,
  isRoutineAlarmEnabled,
  setRoutineAlarmEnabled,
  startAlarmRing,
  unlockAlarmAudio
} from '../utils/routineTracker';
import { requestNotificationPermission, sendPushNotification } from '../utils/notify';
import {
  loadTodayTargets,
  refreshTodayTargets,
  toggleDailyTargetItem,
  getCurrentWeekRangeLabel,
  getThisWeekMock,
  getTestCounts,
  getWeakTopicsSummary,
  getStudyStreak,
  getDue1721Revisions,
  mark1721RevisionDone,
  recordStudyActivityToday
} from '../utils/dailyTargets';
import { getWeeklyErrorSummary, maybeAutoCreateWeeklyErrorTest } from '../utils/weeklyErrorPool';
import {
  getMicroSyllabusData,
  getMicroSyllabusProgress,
  getMicroSyllabusStats,
  toggleSubtopicStatus,
  getSubtopicKey
} from '../utils/syllabusTracker';

const Dashboard = () => {
  const navigate = useNavigate();
  const [examKey, setExamKey] = useState('SSC_CGL_TIER1');
  const [targets, setTargets] = useState(() => loadTodayTargets('SSC_CGL_TIER1'));
  const [progress, setProgress] = useState(() => getMicroSyllabusProgress());
  const [testCounts, setTestCounts] = useState(() => getTestCounts());
  const [weakSummary, setWeakSummary] = useState(() => getWeakTopicsSummary());
  const [streak, setStreak] = useState(() => getStudyStreak());
  const [dueRevisions, setDueRevisions] = useState(() => getDue1721Revisions());
  const [showFullSyllabus, setShowFullSyllabus] = useState(false);
  const [expandedSubjects, setExpandedSubjects] = useState({});
  const [searchQuery, setSearchQuery] = useState('');
  const [routineDone, setRoutineDone] = useState(() => getRoutineDoneMap());
  const [activeSlotId, setActiveSlotId] = useState(() => getActiveRoutineSlotId());
  const [alarmOn, setAlarmOn] = useState(() => isRoutineAlarmEnabled());
  const [weeklyErrorSummary, setWeeklyErrorSummary] = useState(() => {
    maybeAutoCreateWeeklyErrorTest();
    return getWeeklyErrorSummary();
  });

  useEffect(() => {
    const sync = () => {
      setTestCounts(getTestCounts());
      setWeakSummary(getWeakTopicsSummary());
      setStreak(getStudyStreak());
      setDueRevisions(getDue1721Revisions());
      setWeeklyErrorSummary(getWeeklyErrorSummary());
    };
    const slotTimer = setInterval(() => {
      setActiveSlotId(getActiveRoutineSlotId());
    }, 30000);
    window.addEventListener('storage', sync);
    window.addEventListener('mpsc_test_submitted', sync);
    window.addEventListener('cgl_weekly_error_updated', sync);
    window.addEventListener('focus', sync);
    return () => {
      clearInterval(slotTimer);
      window.removeEventListener('storage', sync);
      window.removeEventListener('mpsc_test_submitted', sync);
      window.removeEventListener('cgl_weekly_error_updated', sync);
      window.removeEventListener('focus', sync);
    };
  }, []);

  const handleToggleAlarm = async () => {
    const next = !alarmOn;
    setAlarmOn(next);
    setRoutineAlarmEnabled(next);
    if (next) {
      unlockAlarmAudio();
      await requestNotificationPermission();
      toast.success('🔔 सर्व 12 स्लॉट्स व 6:00 AM Alarm ON!');
    } else {
      toast('🔕 Alarm OFF');
    }
  };

  const handleTestAlarm = async () => {
    unlockAlarmAudio();
    await requestNotificationPermission();
    startAlarmRing(DAILY_ROUTINE_SLOTS[0], sendPushNotification);
  };

  const handleToggleRoutine = (slotId) => {
    const next = toggleRoutineSlotDone(slotId);
    setRoutineDone({ ...next });
  };

  const syllabus = useMemo(
    () => getMicroSyllabusData(examKey).filter(s => !s.subject.includes('बुद्धिमत्ता') && !s.subject.includes('तर्कशक्ति')),
    [examKey]
  );
  const stats = useMemo(() => getMicroSyllabusStats(examKey), [examKey, progress]);
  const thisWeekMock = useMemo(() => getThisWeekMock(), []);

  const doneCount = targets.filter(t => t.done).length;
  const totalCount = targets.length;
  const todayPercent = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;
  const topWeak = weakSummary.weakTopics?.[0] || null;

  const handleExamSwitch = (nextKey) => {
    setExamKey(nextKey);
    setTargets(loadTodayTargets(nextKey));
    setExpandedSubjects({});
  };

  const handleToggleTarget = (item) => {
    const res = toggleDailyTargetItem(item.key, examKey);
    setTargets(res.items);
    setProgress(getMicroSyllabusProgress());
    setStreak(getStudyStreak());
    setDueRevisions(getDue1721Revisions());
    if (res.done) {
      toast.success(`✅ "${item.subtopic}" पूर्ण!`);
    } else {
      toast(`↩️ बाकी म्हणून मार्क केले`);
    }
  };

  const handleCompleteRevision = (rev) => {
    const next = mark1721RevisionDone(rev.key, rev.milestone);
    setDueRevisions(next);
    setStreak(getStudyStreak());
    toast.success(`🔄 ${rev.subtopic} (${rev.milestone}-दिवस उजळणी पूर्ण!)`);
  };

  const handleNextTargets = () => {
    const next = refreshTodayTargets(targets, examKey);
    setTargets(next);
    toast.success('पुढील टॉपिक्स लोड झाले!');
  };

  const handleToggleSyllabusItem = (key, subtopic) => {
    const res = toggleSubtopicStatus(key, 'studied');
    if (res.newVal) recordStudyActivityToday();
    setProgress({ ...res.progress });
    setStreak(getStudyStreak());
    setDueRevisions(getDue1721Revisions());
    setTargets(prev => prev.map(t => (t.key === key ? { ...t, done: res.newVal } : t)));
    if (res.newVal) {
      toast.success(`✅ "${subtopic}" पूर्ण!`);
    }
  };

  const todayFormatted = new Date().toLocaleDateString('mr-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  return (
    <div className="cgl-page">
      {/* Clean Hero Header */}
      <div className="cgl-hero-header">
        <div>
          <span className="cgl-eyebrow">
            <FiCalendar size={12} /> {todayFormatted}
          </span>
          <h1 className="cgl-page-title">SSC CGL 2027 डॅशबोर्ड</h1>
          <p className="cgl-page-subtitle">
            आजचे टार्गेट, सोडवलेल्या व बाकी टेस्टची संख्या आणि रोजचा Reasoning Practice Set.
          </p>
        </div>

        <div className="cgl-header-actions">
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '9px 15px',
              borderRadius: '12px',
              background: streak > 0 ? 'rgba(249,115,22,0.28)' : 'rgba(255,255,255,0.12)',
              border: streak > 0 ? '1px solid rgba(251,146,60,0.65)' : '1px solid rgba(255,255,255,0.24)',
              color: streak > 0 ? '#ffedd5' : 'rgba(241,245,249,0.9)',
              backdropFilter: 'blur(8px)',
              fontWeight: 800,
              fontSize: '0.84rem'
            }}
          >
            🔥 {streak > 0 ? `${streak} दिवस सलग` : '0 दिवस स्ट्रीक'}
          </span>

          <div className="cgl-segmented">
            <button
              type="button"
              onClick={() => handleExamSwitch('SSC_CGL_TIER1')}
              className={`cgl-seg-btn ${examKey === 'SSC_CGL_TIER1' ? 'active' : ''}`}
            >
              Tier-I
            </button>
            <button
              type="button"
              onClick={() => handleExamSwitch('SSC_CGL_TIER2')}
              className={`cgl-seg-btn ${examKey === 'SSC_CGL_TIER2' ? 'active' : ''}`}
            >
              Tier-II
            </button>
          </div>
        </div>
      </div>

      {/* Crisp 4-KPI Row: Solved Count, Unsolved Count, Today's Tasks, Weekly Mock */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
        <div className="cgl-kpi-card clickable" onClick={() => navigate('/practice')}>
          <div className="cgl-kpi-icon" style={{ background: 'rgba(16,185,129,0.14)', color: '#10b981' }}>
            <FiCheckCircle size={22} />
          </div>
          <div>
            <div className="cgl-kpi-label">सोडवलेल्या टेस्ट</div>
            <div className="cgl-kpi-value" style={{ color: '#10b981' }}>{testCounts.solved}</div>
            <div className="cgl-kpi-sub">एकूण: {testCounts.total}</div>
          </div>
        </div>

        <div className="cgl-kpi-card clickable" onClick={() => navigate('/practice')}>
          <div className="cgl-kpi-icon" style={{ background: 'rgba(245,158,11,0.14)', color: '#f59e0b' }}>
            <FiClock size={22} />
          </div>
          <div>
            <div className="cgl-kpi-label">बाकी (Unsolved) टेस्ट</div>
            <div className="cgl-kpi-value" style={{ color: '#f59e0b' }}>{testCounts.unsolved}</div>
            <div className="cgl-kpi-sub">सोडवायच्या बाकी</div>
          </div>
        </div>

        <div className="cgl-kpi-card">
          <div
            className="cgl-kpi-icon"
            style={{
              background: doneCount === totalCount && totalCount > 0 ? 'rgba(34,197,94,0.14)' : 'rgba(249,115,22,0.14)',
              color: doneCount === totalCount && totalCount > 0 ? 'var(--success)' : 'var(--accent-primary)'
            }}
          >
            <FiCheck size={22} strokeWidth={3} />
          </div>
          <div style={{ flex: 1 }}>
            <div className="cgl-kpi-label">आजचे टास्क</div>
            <div className="cgl-kpi-value">{doneCount} / {totalCount}</div>
            <div className="cgl-progress-track">
              <div
                className="cgl-progress-fill"
                style={{
                  width: `${todayPercent}%`,
                  background: doneCount === totalCount && totalCount > 0 ? 'var(--success)' : 'linear-gradient(90deg, #f97316, #fb923c)'
                }}
              />
            </div>
          </div>
        </div>

        <div className="cgl-kpi-card clickable" onClick={() => navigate('/mock')}>
          <div className="cgl-kpi-icon" style={{ background: 'rgba(99,102,241,0.14)', color: '#6366f1' }}>
            <FiTarget size={22} />
          </div>
          <div>
            <div className="cgl-kpi-label">आठवड्याची मॉक</div>
            <div className="cgl-kpi-value" style={{ fontSize: '1.15rem' }}>
              {thisWeekMock ? 'तयार आहे ✓' : 'बाकी आहे'}
            </div>
            <div className="cgl-kpi-sub">{getCurrentWeekRangeLabel()}</div>
          </div>
        </div>
      </div>

      {/* Compact 1-7-21 Revision Reminder Strip (only when topics are due!) */}
      {dueRevisions.length > 0 && (
        <div className="cgl-card-elevated" style={{ padding: '16px 20px', borderLeft: '4px solid #6366f1' }}>
          <div className="cgl-section-label" style={{ marginBottom: '10px', fontSize: '0.92rem' }}>
            🔄 आज 1-7-21 रिव्हिजनसाठी {dueRevisions.length} टॉपिक बाकी
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {dueRevisions.map(rev => (
              <button
                key={`${rev.key}_${rev.milestone}`}
                type="button"
                onClick={() => handleCompleteRevision(rev)}
                className="cgl-btn-ghost"
                style={{ padding: '7px 12px', fontSize: '0.8rem', borderRadius: '10px' }}
                title="उजळणी झाल्यावर क्लिक करा"
              >
                <span className="cgl-subject-tag" style={{ padding: '1px 6px' }}>Day {rev.milestone}</span>
                <span>{rev.subtopic}</span>
                <FiCheck size={13} color="var(--success)" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Tiny Smart Alert when 1-Week Wrong & Unsolved Test is ready */}
      {weeklyErrorSummary.pendingTest && (
        <div
          onClick={() => navigate(`/test/${weeklyErrorSummary.pendingTest.id}`)}
          style={{
            padding: '13px 18px',
            borderRadius: '14px',
            background: 'rgba(245, 158, 11, 0.12)',
            border: '1px solid rgba(245, 158, 11, 0.42)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            cursor: 'pointer',
            flexWrap: 'wrap'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <FiTarget color="#d97706" size={18} />
            <span style={{ fontSize: '0.88rem', color: 'var(--text-primary)' }}>
              <strong>१ आठवडा पूर्ण!</strong> {weeklyErrorSummary.pendingTest.questions?.length || 0} युनिक Wrong & Unsolved प्रश्नांची साप्ताहिक टेस्ट तयार आहे.
            </span>
          </div>
          <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#d97706' }}>
            आत्ता सोडवा →
          </span>
        </div>
      )}

      {/* Tiny Smart Weak-Topic Alert (only when data exists) */}
      {topWeak && (
        <div
          onClick={() => navigate('/analytics')}
          style={{
            padding: '13px 18px',
            borderRadius: '14px',
            background: 'rgba(239, 68, 68, 0.08)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            cursor: 'pointer',
            flexWrap: 'wrap'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <FiAlertTriangle color="var(--danger)" size={18} />
            <span style={{ fontSize: '0.88rem', color: 'var(--text-primary)' }}>
              <strong>कच्चा टॉपिक:</strong> {topWeak.topic} ({topWeak.avgAcc}% अचूकता • {topWeak.wrong} चुकीचे)
            </span>
          </div>
          <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--danger)' }}>
            ॲनालिसिस पहा →
          </span>
        </div>
      )}

      {/* Exact Daily Routine (6:00 AM Wake-up & Alarm Alerts) */}
      <div className="cgl-card-elevated">
        <div className="cgl-editor-header" style={{ marginBottom: '14px' }}>
          <div>
            <div className="cgl-section-label" style={{ marginBottom: '2px', fontSize: '1.05rem' }}>
              ⏰ माझे रोजचे वेळापत्रक (6:00 AM – 8:30+)
            </div>
            <div className="cgl-muted-sm">
              आत्ताची वेळ हायलाइट होते • ब्राउझर / App उघडे असताना 6:00 AM ला अलार्म व नोटिफिकेशन येईल.
            </div>
          </div>

          <div className="cgl-row-gap-sm">
            <button type="button" onClick={handleTestAlarm} className="cgl-btn-chip">
              🔊 Test 6 AM
            </button>
            <button
              type="button"
              onClick={handleToggleAlarm}
              className={alarmOn ? 'cgl-btn-primary' : 'cgl-btn-ghost'}
              style={{ padding: '7px 14px', fontSize: '0.8rem' }}
            >
              {alarmOn ? <FiBell size={14} /> : <FiBellOff size={14} />}
              {alarmOn ? 'Alarm ON' : 'Alarm OFF'}
            </button>
          </div>
        </div>

        <div className="routine-grid">
          {DAILY_ROUTINE_SLOTS.map((slot) => {
            const isNow = activeSlotId === slot.id;
            const isDone = Boolean(routineDone[slot.id]);
            return (
              <button
                key={slot.id}
                type="button"
                onClick={() => handleToggleRoutine(slot.id)}
                className={`routine-slot ${isNow ? 'now' : ''} ${isDone ? 'done' : ''}`}
              >
                <span className="cgl-check-circle" style={{ width: '24px', height: '24px' }}>
                  {isDone && <FiCheck size={13} strokeWidth={3} />}
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="routine-time-badge">
                    {slot.emoji} {slot.label}
                    {isNow && <span className="routine-now-pill">NOW</span>}
                  </div>
                  <div className="routine-title">{slot.title}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Today's Tasks Card (includes daily Reasoning Practice Set!) */}
      <div className="cgl-card-elevated">
        <div className="cgl-editor-header" style={{ marginBottom: '16px' }}>
          <div>
            <div className="cgl-section-label" style={{ marginBottom: '2px', fontSize: '1.05rem' }}>
              📋 आजचे टास्क (Today's Targets)
            </div>
            <div className="cgl-muted-sm">
              Reasoning चे अध्याय पूर्ण आहेत — म्हणून रोज फक्त <strong>Practice Set</strong> दिला आहे.
            </div>
          </div>

          <button type="button" onClick={handleNextTargets} className="cgl-btn-ghost">
            <FiRefreshCw size={14} /> पुढील टॉपिक्स
          </button>
        </div>

        <div className="cgl-target-list">
          {targets.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => handleToggleTarget(item)}
              className={`cgl-target-card ${item.done ? 'done' : ''}`}
            >
              <span className="cgl-check-circle">
                {item.done && <FiCheck size={15} strokeWidth={3} />}
              </span>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="cgl-target-title">{item.subtopic}</div>
                <div className="cgl-target-meta">
                  <span
                    className="cgl-subject-tag"
                    style={item.isPracticeSet ? { background: 'rgba(16,185,129,0.14)', color: '#10b981' } : {}}
                  >
                    {item.isPracticeSet ? 'Daily Practice' : item.subject}
                  </span>
                  <span>{item.topic}</span>
                </div>
              </div>

              <span className={`cgl-status-pill ${item.done ? 'done' : 'pending'}`}>
                {item.done ? 'पूर्ण ✓' : 'बाकी'}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Quick Access to the other 4 features */}
      <div className="cgl-quick-grid">
        <button type="button" onClick={() => navigate('/test-maker')} className="cgl-quick-tile">
          <div className="cgl-quick-icon" style={{ background: 'rgba(249,115,22,0.12)', color: '#f97316' }}>
            <FiPlusCircle size={20} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>टेस्ट बनवा</div>
            <div className="cgl-muted-sm">JSON Only</div>
          </div>
        </button>

        <button type="button" onClick={() => navigate('/practice')} className="cgl-quick-tile">
          <div className="cgl-quick-icon" style={{ background: 'rgba(59,130,246,0.12)', color: '#3b82f6' }}>
            <FiBookOpen size={20} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>टेस्ट सोडवा</div>
            <div className="cgl-muted-sm">{testCounts.unsolved} बाकी</div>
          </div>
        </button>

        <button type="button" onClick={() => navigate('/mock')} className="cgl-quick-tile">
          <div className="cgl-quick-icon" style={{ background: 'rgba(16,185,129,0.12)', color: '#10b981' }}>
            <FiTarget size={20} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>साप्ताहिक मॉक</div>
            <div className="cgl-muted-sm">1 Mock / Week</div>
          </div>
        </button>

        <button type="button" onClick={() => navigate('/analytics')} className="cgl-quick-tile">
          <div className="cgl-quick-icon" style={{ background: 'rgba(168,85,247,0.12)', color: '#a855f7' }}>
            <FiBarChart2 size={20} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>ॲनालिसिस</div>
            <div className="cgl-muted-sm">काय चुकतंय पहा</div>
          </div>
        </button>
      </div>

      {/* Collapsible Full Syllabus Checklist (excluding Reasoning chapters) */}
      <div className="cgl-card-elevated">
        <div
          onClick={() => setShowFullSyllabus(prev => !prev)}
          className="cgl-accordion-head"
        >
          <div>
            <div className="cgl-section-label" style={{ marginBottom: '2px', fontSize: '1rem' }}>
              📚 संपूर्ण {examKey === 'SSC_CGL_TIER1' ? 'Tier-I' : 'Tier-II'} अभ्यासक्रम ({stats.studiedCount}/{stats.totalSubtopics})
            </div>
            <div className="cgl-muted-sm">Reasoning चे अध्याय पूर्ण आहेत (रोज फक्त Practice Set)</div>
          </div>
          {showFullSyllabus ? <FiChevronUp size={20} /> : <FiChevronDown size={20} />}
        </div>

        {showFullSyllabus && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '16px' }}>
            <div className="cgl-search-box">
              <FiSearch color="var(--text-muted)" />
              <input
                type="text"
                placeholder="टॉपिक शोधा (उदा. प्रतिशत, मूल अधिकार, Synonyms...)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            {syllabus.map(subItem => {
              const subName = subItem.subject;
              const isOpen = expandedSubjects[subName] || searchQuery.trim().length > 0;
              const subStat = stats.subjectStats[subName] || { studied: 0, total: 0, percent: 0 };

              const filteredTopics = (subItem.topics || []).map(top => ({
                ...top,
                subtopics: (top.subtopics || []).filter(st =>
                  !searchQuery.trim() ||
                  st.toLowerCase().includes(searchQuery.toLowerCase()) ||
                  subName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                  top.name.toLowerCase().includes(searchQuery.toLowerCase())
                )
              })).filter(top => top.subtopics.length > 0);

              if (searchQuery.trim() && filteredTopics.length === 0) return null;

              return (
                <div key={subName} style={{ border: '1px solid var(--border-color)', borderRadius: '14px', overflow: 'hidden' }}>
                  <div
                    onClick={() => setExpandedSubjects(prev => ({ ...prev, [subName]: !prev[subName] }))}
                    style={{
                      padding: '13px 16px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      cursor: 'pointer',
                      background: 'var(--glass-bg)'
                    }}
                  >
                    <div>
                      <strong style={{ fontSize: '0.94rem', color: 'var(--text-primary)' }}>{subName}</strong>
                      <div className="cgl-muted-sm">{subStat.studied} / {subStat.total} पूर्ण ({subStat.percent}%)</div>
                    </div>
                    {isOpen ? <FiChevronUp size={18} /> : <FiChevronDown size={18} />}
                  </div>

                  {isOpen && (
                    <div style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {filteredTopics.map(top => (
                        <div key={top.name} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--accent-primary)' }}>
                            {top.name}
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '8px' }}>
                            {top.subtopics.map(st => {
                              const k = getSubtopicKey(subName, top.name, st);
                              const isDone = Boolean(progress.studied[k]);
                              return (
                                <button
                                  key={k}
                                  type="button"
                                  onClick={() => handleToggleSyllabusItem(k, st)}
                                  className={`cgl-target-card ${isDone ? 'done' : ''}`}
                                  style={{ padding: '9px 12px', gap: '10px', borderRadius: '10px' }}
                                >
                                  <span className="cgl-check-circle" style={{ width: '20px', height: '20px' }}>
                                    {isDone && <FiCheck size={12} strokeWidth={3} />}
                                  </span>
                                  <span style={{
                                    fontSize: '0.82rem',
                                    fontWeight: isDone ? 600 : 500,
                                    color: isDone ? 'var(--text-muted)' : 'var(--text-primary)',
                                    textDecoration: isDone ? 'line-through' : 'none'
                                  }}>
                                    {st}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;

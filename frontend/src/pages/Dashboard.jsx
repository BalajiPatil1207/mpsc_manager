import React, { useState, useMemo } from 'react';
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
  FiCalendar
} from 'react-icons/fi';
import {
  loadTodayTargets,
  refreshTodayTargets,
  toggleDailyTargetItem,
  getCurrentWeekRangeLabel,
  getThisWeekMock
} from '../utils/dailyTargets';
import {
  getMicroSyllabusData,
  getMicroSyllabusProgress,
  getMicroSyllabusStats,
  toggleSubtopicStatus,
  getSubtopicKey
} from '../utils/syllabusTracker';

const Dashboard = ({ user }) => {
  const navigate = useNavigate();
  const [examKey, setExamKey] = useState('SSC_CGL_TIER1');
  const [targets, setTargets] = useState(() => loadTodayTargets('SSC_CGL_TIER1'));
  const [progress, setProgress] = useState(() => getMicroSyllabusProgress());
  const [showFullSyllabus, setShowFullSyllabus] = useState(false);
  const [expandedSubjects, setExpandedSubjects] = useState({});
  const [searchQuery, setSearchQuery] = useState('');

  const syllabus = useMemo(() => getMicroSyllabusData(examKey), [examKey]);
  const stats = useMemo(() => getMicroSyllabusStats(examKey), [examKey, progress]);
  const thisWeekMock = useMemo(() => getThisWeekMock(), []);

  const doneCount = targets.filter(t => t.done).length;
  const totalCount = targets.length;
  const todayPercent = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  const handleExamSwitch = (nextKey) => {
    setExamKey(nextKey);
    setTargets(loadTodayTargets(nextKey));
    setExpandedSubjects({});
  };

  const handleToggleTarget = (item) => {
    const res = toggleDailyTargetItem(item.key, examKey);
    setTargets(res.items);
    setProgress(getMicroSyllabusProgress());
    if (res.done) {
      toast.success(`✅ "${item.subtopic}" पूर्ण झाले!`);
    } else {
      toast(`↩️ "${item.subtopic}" बाकी म्हणून मार्क केले`);
    }
  };

  const handleNextTargets = () => {
    const next = refreshTodayTargets(targets, examKey);
    setTargets(next);
    toast.success('🔄 आजचे पुढील अभ्यासक्रम टार्गेट लोड झाले!');
  };

  const handleToggleSyllabusItem = (key, subtopic) => {
    const res = toggleSubtopicStatus(key, 'studied');
    setProgress({ ...res.progress });
    setTargets(prev => prev.map(t => (t.key === key ? { ...t, done: res.newVal } : t)));
    if (res.newVal) {
      toast.success(`✅ "${subtopic}" पूर्ण झाले!`);
    }
  };

  const todayFormatted = new Date().toLocaleDateString('mr-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  return (
    <div className="flex-col gap-6" style={{ paddingBottom: '50px', animation: 'fadeIn 0.3s ease-out' }}>
      {/* Clean Header */}
      <div className="flex-row justify-between align-center" style={{ flexWrap: 'wrap', gap: '16px' }}>
        <div className="flex-col gap-1">
          <span style={{ color: 'var(--accent-primary)', fontWeight: 700, fontSize: '0.8rem', letterSpacing: '1.5px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <FiCalendar size={14} /> {todayFormatted}
          </span>
          <h1 className="heading-gradient" style={{ fontSize: '2.1rem', margin: 0 }}>
            आजचे अभ्यास टार्गेट (SSC CGL 2027)
          </h1>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            आज काय वाचायचे आहे ते थेट अभ्यासक्रमातून — अभ्यास झाल्यावर क्लिक करून टिक (✓) करा.
          </p>
        </div>

        {/* Tier Switcher */}
        <div style={{
          display: 'flex',
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border-color)',
          borderRadius: '12px',
          padding: '4px',
          gap: '4px'
        }}>
          <button
            onClick={() => handleExamSwitch('SSC_CGL_TIER1')}
            style={{
              padding: '8px 14px',
              borderRadius: '8px',
              border: 'none',
              fontWeight: 700,
              fontSize: '0.85rem',
              cursor: 'pointer',
              background: examKey === 'SSC_CGL_TIER1' ? 'var(--accent-primary)' : 'transparent',
              color: examKey === 'SSC_CGL_TIER1' ? '#fff' : 'var(--text-muted)'
            }}
          >
            Tier-I
          </button>
          <button
            onClick={() => handleExamSwitch('SSC_CGL_TIER2')}
            style={{
              padding: '8px 14px',
              borderRadius: '8px',
              border: 'none',
              fontWeight: 700,
              fontSize: '0.85rem',
              cursor: 'pointer',
              background: examKey === 'SSC_CGL_TIER2' ? 'var(--accent-primary)' : 'transparent',
              color: examKey === 'SSC_CGL_TIER2' ? '#fff' : 'var(--text-muted)'
            }}
          >
            Tier-II
          </button>
        </div>
      </div>

      {/* Simple Summary Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '14px' }}>
        <div className="glass-card" style={{ padding: '18px' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>आजचे टार्गेट पूर्ण</div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: doneCount === totalCount && totalCount > 0 ? 'var(--success)' : 'var(--accent-primary)', margin: '4px 0' }}>
            {doneCount} / {totalCount}
          </div>
          <div className="progress-container" style={{ height: '7px' }}>
            <div className="progress-bar" style={{ width: `${todayPercent}%`, background: doneCount === totalCount && totalCount > 0 ? 'var(--success)' : 'var(--accent-primary)' }} />
          </div>
        </div>

        <div className="glass-card" style={{ padding: '18px' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>एकूण अभ्यासक्रम पूर्ण</div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--info)', margin: '4px 0' }}>
            {stats.overallPercent}%
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
            {stats.studiedCount} / {stats.totalSubtopics} घटक पूर्ण
          </div>
        </div>

        <div
          className="glass-card"
          onClick={() => navigate('/mock')}
          style={{ padding: '18px', cursor: 'pointer' }}
        >
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>आठवड्याची मॉक टेस्ट</div>
          <div style={{ fontSize: '1.15rem', fontWeight: 800, color: thisWeekMock ? 'var(--success)' : 'var(--warning)', margin: '8px 0 4px' }}>
            {thisWeekMock ? '✅ तयार आहे' : '⏳ बाकी आहे'}
          </div>
          <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
            {getCurrentWeekRangeLabel()}
          </div>
        </div>
      </div>

      {/* Today's Syllabus Targets Card */}
      <div className="glass-panel" style={{ padding: '24px' }}>
        <div className="flex-row justify-between align-center" style={{ flexWrap: 'wrap', gap: '12px', marginBottom: '18px' }}>
          <div>
            <h2 style={{ fontSize: '1.25rem', margin: 0 }}>📋 आज करायचा अभ्यास</h2>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              अभ्यास झाला की डाव्या बाजूच्या गोल बटनावर / कार्डवर क्लिक करा.
            </span>
          </div>
          <button
            onClick={handleNextTargets}
            className="btn"
            style={{
              background: 'var(--glass-bg)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-primary)',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 14px',
              fontSize: '0.85rem',
              fontWeight: 600
            }}
          >
            <FiRefreshCw size={14} /> पुढील टॉपिक्स घ्या
          </button>
        </div>

        <div className="flex-col gap-3">
          {targets.map((item) => (
            <div
              key={item.key}
              onClick={() => handleToggleTarget(item)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleToggleTarget(item); }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '14px',
                padding: '16px 18px',
                borderRadius: '14px',
                cursor: 'pointer',
                background: item.done ? 'rgba(34, 197, 94, 0.08)' : 'var(--glass-bg)',
                border: item.done ? '1.5px solid rgba(34, 197, 94, 0.45)' : '1px solid var(--border-color)',
                transition: 'all 0.15s ease'
              }}
            >
              <div
                style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '50%',
                  flexShrink: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: item.done ? 'var(--success)' : 'transparent',
                  border: item.done ? '2px solid var(--success)' : '2px solid var(--text-muted)',
                  color: '#fff'
                }}
              >
                {item.done && <FiCheck size={16} strokeWidth={3} />}
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{
                  fontWeight: 700,
                  fontSize: '1rem',
                  color: item.done ? 'var(--text-muted)' : 'var(--text-primary)',
                  textDecoration: item.done ? 'line-through' : 'none'
                }}>
                  {item.subtopic}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                  {item.subject} • {item.topic}
                </div>
              </div>

              <span style={{
                padding: '5px 12px',
                borderRadius: '8px',
                fontSize: '0.78rem',
                fontWeight: 700,
                background: item.done ? 'rgba(34, 197, 94, 0.2)' : 'rgba(249, 115, 22, 0.12)',
                color: item.done ? 'var(--success)' : 'var(--accent-primary)',
                whiteSpace: 'nowrap'
              }}>
                {item.done ? 'पूर्ण ✓' : 'बाकी'}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Shortcuts to ONLY the other 4 Features */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
        <button
          onClick={() => navigate('/test-maker')}
          className="glass-card"
          style={{ padding: '18px', border: '1px solid var(--border-color)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '12px', textAlign: 'left', color: 'var(--text-primary)' }}
        >
          <FiPlusCircle size={24} color="var(--accent-primary)" />
          <div>
            <div style={{ fontWeight: 700 }}>टेस्ट बनवा</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Create Test</div>
          </div>
        </button>

        <button
          onClick={() => navigate('/practice')}
          className="glass-card"
          style={{ padding: '18px', border: '1px solid var(--border-color)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '12px', textAlign: 'left', color: 'var(--text-primary)' }}
        >
          <FiBookOpen size={24} color="#3b82f6" />
          <div>
            <div style={{ fontWeight: 700 }}>टेस्ट सोडवा</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Solve Tests</div>
          </div>
        </button>

        <button
          onClick={() => navigate('/mock')}
          className="glass-card"
          style={{ padding: '18px', border: '1px solid var(--border-color)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '12px', textAlign: 'left', color: 'var(--text-primary)' }}
        >
          <FiTarget size={24} color="#10b981" />
          <div>
            <div style={{ fontWeight: 700 }}>साप्ताहिक मॉक</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>1 Mock / Week</div>
          </div>
        </button>

        <button
          onClick={() => navigate('/analytics')}
          className="glass-card"
          style={{ padding: '18px', border: '1px solid var(--border-color)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '12px', textAlign: 'left', color: 'var(--text-primary)' }}
        >
          <FiBarChart2 size={24} color="#a855f7" />
          <div>
            <div style={{ fontWeight: 700 }}>ॲनालिसिस</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Performance Report</div>
          </div>
        </button>
      </div>

      {/* Expandable Full Syllabus Checklist */}
      <div className="glass-panel" style={{ padding: '20px 24px' }}>
        <div
          onClick={() => setShowFullSyllabus(prev => !prev)}
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: '1.1rem' }}>
              📚 संपूर्ण {examKey === 'SSC_CGL_TIER1' ? 'Tier-I' : 'Tier-II'} अभ्यासक्रम यादी ({stats.studiedCount}/{stats.totalSubtopics})
            </h3>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              कोणताही टॉपिक थेट येथून पूर्ण (✓) / बाकी मार्क करा
            </span>
          </div>
          {showFullSyllabus ? <FiChevronUp size={22} /> : <FiChevronDown size={22} />}
        </div>

        {showFullSyllabus && (
          <div className="flex-col gap-4" style={{ marginTop: '18px' }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              background: 'var(--bg-tertiary)',
              border: '1px solid var(--border-color)',
              borderRadius: '10px',
              padding: '8px 12px'
            }}>
              <FiSearch color="var(--text-muted)" />
              <input
                type="text"
                placeholder="टॉपिक शोधा (उदा. प्रतिशत, मूल अधिकार, Synonyms...)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ background: 'transparent', border: 'none', outline: 'none', color: 'var(--text-primary)', width: '100%', fontSize: '0.9rem' }}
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
                    style={{ padding: '14px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', background: 'rgba(255,255,255,0.03)' }}
                  >
                    <div>
                      <strong style={{ fontSize: '1rem' }}>{subName}</strong>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                        {subStat.studied} / {subStat.total} पूर्ण ({subStat.percent}%)
                      </div>
                    </div>
                    {isOpen ? <FiChevronUp /> : <FiChevronDown />}
                  </div>

                  {isOpen && (
                    <div style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                      {filteredTopics.map(top => (
                        <div key={top.name} className="flex-col gap-2">
                          <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--accent-secondary)' }}>
                            • {top.name}
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '8px' }}>
                            {top.subtopics.map(st => {
                              const k = getSubtopicKey(subName, top.name, st);
                              const isDone = Boolean(progress.studied[k]);
                              return (
                                <button
                                  key={k}
                                  type="button"
                                  onClick={() => handleToggleSyllabusItem(k, st)}
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '8px',
                                    padding: '9px 12px',
                                    borderRadius: '10px',
                                    cursor: 'pointer',
                                    textAlign: 'left',
                                    background: isDone ? 'rgba(34, 197, 94, 0.1)' : 'var(--glass-bg)',
                                    border: isDone ? '1px solid rgba(34, 197, 94, 0.4)' : '1px solid var(--border-color)',
                                    color: isDone ? 'var(--success)' : 'var(--text-primary)',
                                    fontSize: '0.82rem',
                                    fontWeight: isDone ? 700 : 500
                                  }}
                                >
                                  <span style={{
                                    width: '18px',
                                    height: '18px',
                                    borderRadius: '50%',
                                    flexShrink: 0,
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    background: isDone ? 'var(--success)' : 'transparent',
                                    border: isDone ? '1.5px solid var(--success)' : '1.5px solid var(--text-muted)',
                                    color: '#fff'
                                  }}>
                                    {isDone && <FiCheck size={11} strokeWidth={3} />}
                                  </span>
                                  <span style={{ textDecoration: isDone ? 'line-through' : 'none' }}>{st}</span>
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

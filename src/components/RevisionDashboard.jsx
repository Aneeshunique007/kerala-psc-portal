import React, { useState, useMemo } from 'react';
import {
  ArrowRightIcon,
  BookOpenIcon,
  BookmarkFilledIcon,
  BookmarkIcon,
  CheckIcon,
  ChevronLeftIcon,
  SearchIcon,
  XIcon
} from './Icons';
import FormattedQuestion from './FormattedQuestion';
import { cleanExplanation } from '../utils/cleanExplanation';

export default function RevisionDashboard({
  topics = [],
  questionBank = [],
  userSolvedSet = new Set(),
  scertIncludeMaths = false,
  onToggleScertMaths,
  onToggleBookmark,
  isBookmarked,
  onStartTopic
}) {
  const [activeTab, setActiveTab] = useState('scert'); // 'scert', 'ncert', or 'topics'
  const [selectedScertClass, setSelectedScertClass] = useState('all'); // 'all' or 5..10
  const [selectedNcertClass, setSelectedNcertClass] = useState('all'); // 'all', 11, or 12
  const [searchQuery, setSearchQuery] = useState('');
  const [readingTopic, setReadingTopic] = useState(null);
  const [readingSearchQuery, setReadingSearchQuery] = useState('');

  const SCERT_CLASSES = [5, 6, 7, 8, 9, 10];
  const NCERT_CLASSES = [
    { num: 11, label: 'Plus One' },
    { num: 12, label: 'Plus Two' }
  ];

  // Helper to identify maths/numerical questions
  const isQuestionMaths = (q) => {
    return Boolean(
      q.is_maths ||
      q.is_arithmetic ||
      String(q.sub_topic || '').includes('arithmetic') ||
      (String(q.id || '').includes('_num_') && !String(q.sub_topic || '').includes('matching'))
    );
  };

  // Active question bank respecting the scertIncludeMaths preference
  const activeQuestionBank = useMemo(() => {
    if (scertIncludeMaths) return questionBank;
    return questionBank.filter(q => {
      const isScert = String(q.topic || '').startsWith('scert_');
      if (isScert && isQuestionMaths(q)) return false;
      return true;
    });
  }, [questionBank, scertIncludeMaths]);

  // Split topics into Classroom Notes, SCERT Chapters, and NCERT Chapters
  const classroomTopics = useMemo(() => {
    return topics.filter(t => t.category !== 'scert' && t.category !== 'ncert');
  }, [topics]);

  const scertChapters = useMemo(() => {
    return topics.filter(t => t.category === 'scert');
  }, [topics]);

  const ncertChapters = useMemo(() => {
    return topics.filter(t => t.category === 'ncert');
  }, [topics]);

  // Active tab scope for Progress Bar
  const activeScopeTopics = useMemo(() => {
    if (activeTab === 'scert') {
      return selectedScertClass === 'all'
        ? scertChapters
        : scertChapters.filter(c => Number(c.classNum) === Number(selectedScertClass));
    }
    if (activeTab === 'ncert') {
      return selectedNcertClass === 'all'
        ? ncertChapters
        : ncertChapters.filter(c => Number(c.classNum) === Number(selectedNcertClass));
    }
    return classroomTopics;
  }, [activeTab, selectedScertClass, selectedNcertClass, scertChapters, ncertChapters, classroomTopics]);

  const tabStats = useMemo(() => {
    const ids = new Set(activeScopeTopics.map(t => t.id));
    const scopeQs = activeQuestionBank.filter(q => ids.has(q.topic));
    const totalQs = scopeQs.length;
    const solvedQs = scopeQs.filter(q => userSolvedSet.has(q.id)).length;
    const masteryPercent = totalQs > 0 ? Math.round((solvedQs / totalQs) * 100) : 0;
    let completed = 0;
    activeScopeTopics.forEach(t => {
      const qs = activeQuestionBank.filter(q => q.topic === t.id);
      if (qs.length > 0 && qs.every(q => userSolvedSet.has(q.id))) completed += 1;
    });
    return {
      totalQs,
      solvedQs,
      masteryPercent,
      totalItems: activeScopeTopics.length,
      completed
    };
  }, [activeScopeTopics, activeQuestionBank, userSolvedSet]);

  const totalScertMathsCount = useMemo(() => {
    const ids = new Set(scertChapters.map(t => t.id));
    return questionBank.filter(q => ids.has(q.topic) && isQuestionMaths(q)).length;
  }, [scertChapters, questionBank]);

  // Filter Classroom Topics
  const filteredClassroomTopics = useMemo(() => {
    if (!searchQuery.trim()) return classroomTopics;
    const q = searchQuery.trim().toLowerCase();
    return classroomTopics.filter(topic => {
      const matchName = String(topic.name || '').toLowerCase().includes(q);
      const matchEng = String(topic.englishName || '').toLowerCase().includes(q);
      const matchDesc = String(topic.desc || '').toLowerCase().includes(q);
      return matchName || matchEng || matchDesc;
    });
  }, [classroomTopics, searchQuery]);

  // Filter SCERT Chapters by selected class (Std 5–10) and search query
  const filteredScertChapters = useMemo(() => {
    let list = scertChapters;
    if (selectedScertClass !== 'all') {
      list = list.filter(topic => Number(topic.classNum) === Number(selectedScertClass));
    }
    if (!searchQuery.trim()) return list;
    const q = searchQuery.trim().toLowerCase();
    return list.filter(topic => {
      const matchStd = String(topic.std || '').toLowerCase().includes(q);
      const matchName = String(topic.name || '').toLowerCase().includes(q);
      const matchEng = String(topic.englishName || '').toLowerCase().includes(q);
      const matchDesc = String(topic.desc || '').toLowerCase().includes(q);
      return matchStd || matchName || matchEng || matchDesc;
    });
  }, [scertChapters, selectedScertClass, searchQuery]);

  // Filter NCERT Chapters by selected class (Plus One / Plus Two) and search query
  const filteredNcertChapters = useMemo(() => {
    let list = ncertChapters;
    if (selectedNcertClass !== 'all') {
      list = list.filter(topic => Number(topic.classNum) === Number(selectedNcertClass));
    }
    if (!searchQuery.trim()) return list;
    const q = searchQuery.trim().toLowerCase();
    return list.filter(topic => {
      const matchStd = String(topic.std || '').toLowerCase().includes(q);
      const matchName = String(topic.name || '').toLowerCase().includes(q);
      const matchEng = String(topic.englishName || '').toLowerCase().includes(q);
      const matchDesc = String(topic.desc || '').toLowerCase().includes(q);
      return matchStd || matchName || matchEng || matchDesc;
    });
  }, [ncertChapters, selectedNcertClass, searchQuery]);

  // Questions for the currently opened Read Q&A topic/chapter
  const readingTopicMeta = useMemo(() => {
    if (!readingTopic) return null;
    const allQs = questionBank.filter(q => q.topic === readingTopic.id);
    const isScert = String(readingTopic.id || '').startsWith('scert_');
    const mathCount = allQs.filter(q => isQuestionMaths(q)).length;
    const baseQs = (isScert && !scertIncludeMaths)
      ? allQs.filter(q => !isQuestionMaths(q))
      : allQs;
    const solvedCount = baseQs.filter(q => userSolvedSet.has(q.id)).length;
    const progressPct = baseQs.length > 0 ? Math.round((solvedCount / baseQs.length) * 100) : 0;

    let filteredQs = baseQs;
    if (readingSearchQuery.trim()) {
      const q = readingSearchQuery.trim().toLowerCase();
      filteredQs = baseQs.filter(item => {
        const ansText = Array.isArray(item.options) && typeof item.answer === 'number'
          ? String(item.options[item.answer] || '')
          : '';
        return (
          String(item.question || '').toLowerCase().includes(q) ||
          ansText.toLowerCase().includes(q) ||
          String(item.explanation || '').toLowerCase().includes(q)
        );
      });
    }

    return {
      isScert,
      mathCount,
      totalCount: baseQs.length,
      solvedCount,
      progressPct,
      isCompleted: baseQs.length > 0 && solvedCount === baseQs.length,
      questions: filteredQs
    };
  }, [readingTopic, questionBank, scertIncludeMaths, userSolvedSet, readingSearchQuery]);

  const handleOpenReadMode = (topicObj) => {
    setReadingTopic(topicObj);
    setReadingSearchQuery('');
  };

  // READ Q&A VIEW (Matching Retrain Hub)
  if (readingTopic && readingTopicMeta) {
    return (
      <div className="blueprint-dashboard-page revision-dashboard-page">
        <div className="retrain-paper-read-view">
          <div className="retrain-paper-header-card">
            <div className="retrain-paper-nav-bar">
              <button
                type="button"
                className="retrain-paper-back-btn"
                onClick={() => setReadingTopic(null)}
                title="Back to Revision Dashboard"
              >
                <ChevronLeftIcon size={16} />
                <span>Back</span>
              </button>

              <div className="retrain-paper-nav-status">
                {readingTopicMeta.isCompleted ? (
                  <span className="retrain-paper-status-badge completed">
                    <CheckIcon size={12} /> 100% Completed
                  </span>
                ) : (
                  <span className="retrain-paper-status-badge in-progress">
                    {readingTopicMeta.solvedCount}/{readingTopicMeta.totalCount} Learned ({readingTopicMeta.progressPct}%)
                  </span>
                )}
              </div>
            </div>

            <div className="retrain-paper-identity">
              <h2 className="retrain-paper-code-title">{readingTopic.name}</h2>
              {readingTopic.englishName && (
                <div className="bp-topic-eng-title" style={{ marginTop: '0.15rem' }}>
                  {readingTopic.englishName}
                </div>
              )}
              <div className="retrain-paper-badges-row" style={{ marginTop: '0.45rem' }}>
                {readingTopic.std && (
                  <span className="retrain-paper-year-pill">
                    {readingTopic.std}{readingTopic.subjectTag ? ` • ${readingTopic.subjectTag}` : ''}
                  </span>
                )}
                <span className="retrain-paper-count-pill">
                  {readingTopicMeta.totalCount} Questions
                  {readingTopicMeta.isScert && readingTopicMeta.mathCount > 0
                    ? (scertIncludeMaths ? ' (Incl. Maths)' : ' (Theory Only)')
                    : ''}
                </span>
              </div>
            </div>

            <button
              type="button"
              className="retrain-action-btn-primary retrain-paper-start-btn"
              onClick={() => {
                const tid = readingTopic.id;
                setReadingTopic(null);
                onStartTopic(tid);
              }}
              title={`Start practicing ${readingTopic.name}`}
            >
              <span>Start Practice ({readingTopicMeta.totalCount} Qs)</span>
              <ArrowRightIcon size={15} />
            </button>

            <div className="retrain-paper-filter-section">
              <div className="retrain-search-box">
                <SearchIcon size={15} className="search-icon" />
                <input
                  type="text"
                  className="retrain-search-input"
                  placeholder="Search questions or answers in this chapter..."
                  value={readingSearchQuery}
                  onChange={(e) => setReadingSearchQuery(e.target.value)}
                />
                {readingSearchQuery && (
                  <button
                    type="button"
                    className="retrain-search-clear"
                    onClick={() => setReadingSearchQuery('')}
                    title="Clear search"
                  >
                    <XIcon size={13} />
                  </button>
                )}
              </div>

              {readingTopicMeta.isScert && readingTopicMeta.mathCount > 0 && (
                <label className="retrain-paper-maths-toggle">
                  <input
                    type="checkbox"
                    checked={scertIncludeMaths}
                    onChange={(e) => onToggleScertMaths && onToggleScertMaths(e.target.checked)}
                  />
                  <span className="maths-toggle-text">
                    Include Maths ({readingTopicMeta.mathCount} Qs)
                  </span>
                </label>
              )}
            </div>
          </div>

          <div className="retrain-qa-stack">
            {readingTopicMeta.questions.length === 0 ? (
              <div className="retrain-no-results">
                <p>No questions matched your search.</p>
              </div>
            ) : (
              readingTopicMeta.questions.map((item, localIdx) => {
                const isQBookmarked = isBookmarked ? isBookmarked(item.id) : false;
                const isQLearned = userSolvedSet.has(item.id);
                const answerText =
                  Array.isArray(item.options) && typeof item.answer === 'number'
                    ? item.options[item.answer] || ''
                    : '';
                const expText = item.explanation ? cleanExplanation(item.explanation) : '';

                return (
                  <article key={item.id || localIdx} className="retrain-qa-card">
                    <div className="retrain-qa-header">
                      <div className="retrain-qa-badges">
                        <span className="retrain-qa-number">#{localIdx + 1}</span>
                        {isQLearned && (
                          <span
                            className="retrain-qa-badge"
                            style={{ color: '#34d399', borderColor: 'rgba(16,185,129,0.35)', background: 'rgba(16,185,129,0.12)' }}
                          >
                            Learned
                          </span>
                        )}
                        {isQuestionMaths(item) && (
                          <span className="retrain-qa-badge maths-badge">Maths</span>
                        )}
                      </div>

                      {onToggleBookmark && (
                        <button
                          type="button"
                          className={`retrain-bookmark-btn ${isQBookmarked ? 'bookmarked' : ''}`}
                          onClick={() => onToggleBookmark(item.id)}
                          title={isQBookmarked ? 'Remove bookmark' : 'Bookmark this question'}
                        >
                          {isQBookmarked ? <BookmarkFilledIcon size={16} /> : <BookmarkIcon size={16} />}
                        </button>
                      )}
                    </div>

                    <div className="retrain-qa-question">
                      <FormattedQuestion
                        text={item.question}
                        answerText={answerText}
                        verdictOverride={item.statementVerdicts}
                        options={item.options}
                        answerIndex={item.answer}
                      />
                    </div>

                    <div className="retrain-qa-answer-row">
                      <span className="retrain-qa-answer-label">Answer:</span>
                      <span className="retrain-qa-answer-text">{answerText}</span>
                    </div>

                    {expText && (
                      <div className="rev-read-explanation">
                        <span className="rev-read-exp-label">Explanation: </span>
                        <span>{expText}</span>
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="blueprint-dashboard-page revision-dashboard-page">
      {/* Hero Banner */}
      <div className="blueprint-hero">
        <div className="blueprint-hero-content">
          <div className="blueprint-hero-badge">
            <span className="badge-dot" />
            <span>Classroom Notes & SCERT Syllabus Revision • Kerala PSC</span>
          </div>

          <h1 className="blueprint-hero-title">
            Revision & Study Notes
          </h1>

          <p className="blueprint-hero-subtitle">
            Topic-wise revision question bank from verified classroom notes, SCERT & NCERT chapters.
          </p>

          <div className="blueprint-hero-stats">
            <div className="hero-stat-card">
              <span className="hero-stat-label">
                {activeTab === 'scert' ? 'SCERT Questions' : activeTab === 'ncert' ? 'NCERT Questions' : 'Topic Questions'}
              </span>
              <strong className="hero-stat-value">{tabStats.totalQs.toLocaleString()} Qs</strong>
            </div>
            <div className="hero-stat-card">
              <span className="hero-stat-label">Questions Learned</span>
              <strong className="hero-stat-value">{tabStats.solvedQs} / {tabStats.totalQs}</strong>
            </div>
            <div className="hero-stat-card">
              <span className="hero-stat-label">
                {activeTab === 'topics' ? 'Topics Completed' : 'Chapters Completed'}
              </span>
              <strong className="hero-stat-value">{tabStats.completed} / {tabStats.totalItems}</strong>
            </div>
            <div className="hero-stat-card">
              <span className="hero-stat-label">Mastery</span>
              <strong className="hero-stat-value">{tabStats.masteryPercent}%</strong>
            </div>
          </div>
        </div>
      </div>

      {/* 3 Options Switcher: SCERT, NCERT and Topics */}
      <div className="blueprint-filter-tabs" style={{ overflowX: 'visible' }}>
        <button
          type="button"
          className={`bp-tab-btn ${activeTab === 'scert' ? 'active' : ''}`}
          onClick={() => setActiveTab('scert')}
        >
          SCERT
        </button>
        <button
          type="button"
          className={`bp-tab-btn ${activeTab === 'ncert' ? 'active' : ''}`}
          onClick={() => setActiveTab('ncert')}
        >
          NCERT
        </button>
        <button
          type="button"
          className={`bp-tab-btn ${activeTab === 'topics' ? 'active' : ''}`}
          onClick={() => setActiveTab('topics')}
        >
          Topics
        </button>
      </div>

      {/* Compact Tab Progress Bar (SCERT / NCERT / Topics) */}
      <div className="revision-card-progress-section" style={{ marginTop: '0.25rem', marginBottom: '0.25rem' }}>
        <div className="revision-card-progress-labels">
          <span className="revision-card-learned-text">
            <strong className="learned-highlight">{tabStats.solvedQs}</strong> / {tabStats.totalQs} Learned
            {tabStats.totalItems > 0 && (
              <span style={{ opacity: 0.75 }}>
                {' '}• {tabStats.completed} / {tabStats.totalItems} {activeTab === 'topics' ? 'Topics' : 'Chapters'} Completed
              </span>
            )}
          </span>
          <span className="revision-card-percent-text">{tabStats.masteryPercent}%</span>
        </div>
        <div className="revision-card-progress-bar">
          <div
            className="revision-card-progress-fill"
            style={{
              width: `${tabStats.masteryPercent}%`,
              background: activeTab === 'topics'
                ? undefined
                : 'linear-gradient(90deg, #10b981, #34d399)'
            }}
          />
        </div>
      </div>

      {/* Integrated Live Search Bar */}
      <div className="revision-search-toolbar">
        <div className="retrain-search-box">
          <SearchIcon size={15} className="search-icon" />
          <input
            type="text"
            className="retrain-search-input"
            placeholder={
              activeTab === 'topics'
                ? "Search topics in English or Malayalam (e.g. French, Napoleon, അമേരിക്ക, Simon Bolivar, 1688)..."
                : activeTab === 'ncert'
                ? "Search NCERT chapters (Plus One, Plus Two)..."
                : "Search SCERT textbooks (e.g. Std 9, Std 10, പ്രവൃത്തി, ഊർജ്ജം, യാന്ത്രികലാഭം, Physics)..."
            }
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              className="retrain-search-clear"
              onClick={() => setSearchQuery('')}
              title="Clear search"
            >
              <XIcon size={14} />
            </button>
          )}
        </div>
        {searchQuery && (
          <div className="retrain-results-counter">
            {activeTab === 'topics'
              ? `${filteredClassroomTopics.length} of ${classroomTopics.length} topics`
              : activeTab === 'ncert'
              ? `${filteredNcertChapters.length} of ${ncertChapters.length} chapters`
              : `${filteredScertChapters.length} of ${scertChapters.length} chapters`}
          </div>
        )}
      </div>

      {/* TAB 1: REVISION TOPICS (CLASSROOM NOTES) */}
      {activeTab === 'topics' && (
        <div className="bp-section-card">
          <div className="bp-section-header">
            <div className="bp-section-title-wrap">
              <h2 className="bp-section-title">Verified Classroom Notes</h2>
              <p className="bp-section-desc">
                World History & Revolutions classroom notes. Select a topic below to read or practice.
              </p>
            </div>
            <span className="bp-section-badge badge-gk">
              {filteredClassroomTopics.length} {filteredClassroomTopics.length === 1 ? 'Topic' : 'Topics'}
            </span>
          </div>

          {filteredClassroomTopics.length === 0 ? (
            <div className="revision-empty-search">
              <p>No topics matching <strong>"{searchQuery}"</strong></p>
              <button
                type="button"
                className="btn btn-secondary bp-tab-btn"
                onClick={() => setSearchQuery('')}
              >
                Clear Search
              </button>
            </div>
          ) : (
            <div className="bp-topics-grid">
              {filteredClassroomTopics.map((topic, idx) => {
                const topicQuestions = activeQuestionBank.filter(q => q.topic === topic.id);
                const total = topicQuestions.length;
                const solved = topicQuestions.filter(q => userSolvedSet.has(q.id)).length;
                const topicPercent = total > 0 ? Math.min(100, Math.round((solved / total) * 100)) : 0;
                const numStr = String(idx + 1).padStart(2, '0');

                return (
                  <div key={topic.id} className="bp-topic-card revision-bp-card">
                    <div className="bp-topic-top">
                      <div className="bp-topic-identity">
                        <span className="bp-topic-num-badge">{numStr}</span>
                        <div className="bp-topic-title-group">
                          <div className="bp-topic-subtag">Topic {idx + 1}</div>
                          <h3 className="bp-topic-title">{topic.name}</h3>
                          {topic.englishName && (
                            <div className="bp-topic-eng-title">{topic.englishName}</div>
                          )}
                        </div>
                      </div>
                      <span className="bp-topic-marks-pill">{total} Qs</span>
                    </div>

                    <div className="revision-card-progress-section">
                      <div className="revision-card-progress-labels">
                        <span className="revision-card-learned-text">
                          <strong className="learned-highlight">{solved}</strong> / {total} Learned
                        </span>
                        <span className="revision-card-percent-text">{topicPercent}%</span>
                      </div>
                      <div className="revision-card-progress-bar">
                        <div
                          className="revision-card-progress-fill"
                          style={{ width: `${topicPercent}%` }}
                        />
                      </div>
                    </div>

                    <div className="bp-topic-footer">
                      <span className="bp-topic-count">{total} Qs available</span>
                      <div className="rev-card-actions">
                        <button
                          type="button"
                          className="rev-read-action-btn"
                          onClick={() => handleOpenReadMode(topic)}
                          title={`Read Q&A for ${topic.name}`}
                        >
                          <BookOpenIcon size={13} />
                          <span>Read</span>
                        </button>
                        <button
                          type="button"
                          className="bp-practice-action-btn"
                          onClick={() => onStartTopic(topic.id)}
                          title={`Start practicing ${topic.name}`}
                        >
                          <span>Practice</span>
                          <ArrowRightIcon size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB: NCERT TEXTBOOKS (PLUS ONE & PLUS TWO) */}
      {activeTab === 'ncert' && (
        <div className="scert-dashboard-view">
          <div className="bp-section-card">
            <div className="bp-section-header">
              <div className="bp-section-title-wrap">
                <h2 className="bp-section-title">
                  {selectedNcertClass === 'all'
                    ? 'NCERT Textbooks (Plus One & Plus Two)'
                    : selectedNcertClass === 11
                    ? 'NCERT Plus One'
                    : 'NCERT Plus Two'}
                </h2>
                <p className="bp-section-desc">
                  NCERT Class 11 (Plus One) and Class 12 (Plus Two) textbook chapters for Degree & Plus Two level Kerala PSC exams.
                </p>
              </div>
              <span className="bp-section-badge badge-gk" style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#10b981', borderColor: 'rgba(16, 185, 129, 0.3)' }}>
                {filteredNcertChapters.length} {filteredNcertChapters.length === 1 ? 'Chapter' : 'Chapters'}
              </span>
            </div>

            <div className="scert-class-tabs">
              <button
                type="button"
                className={`scert-class-tab-btn ${selectedNcertClass === 'all' ? 'active' : ''}`}
                onClick={() => setSelectedNcertClass('all')}
              >
                <span>All</span>
                {ncertChapters.length > 0 && <span className="scert-class-count">{ncertChapters.length}</span>}
              </button>
              {NCERT_CLASSES.map(({ num, label }) => {
                const count = ncertChapters.filter(c => Number(c.classNum) === num).length;
                return (
                  <button
                    key={num}
                    type="button"
                    className={`scert-class-tab-btn ${selectedNcertClass === num ? 'active' : ''} ${count === 0 ? 'empty' : ''}`}
                    onClick={() => setSelectedNcertClass(num)}
                  >
                    <span>{label}</span>
                    {count > 0 && <span className="scert-class-count">{count}</span>}
                  </button>
                );
              })}
            </div>

            {filteredNcertChapters.length === 0 ? (
              <div className="revision-empty-search">
                {searchQuery ? (
                  <>
                    <p>No NCERT chapters matching <strong>"{searchQuery}"</strong></p>
                    <button
                      type="button"
                      className="btn btn-secondary bp-tab-btn"
                      onClick={() => setSearchQuery('')}
                    >
                      Clear Search
                    </button>
                  </>
                ) : (
                  <p>
                    No chapters added for{' '}
                    <strong>
                      {selectedNcertClass === 'all'
                        ? 'NCERT (Plus One & Plus Two)'
                        : selectedNcertClass === 11
                        ? 'Plus One'
                        : 'Plus Two'}
                    </strong>{' '}
                    yet.
                  </p>
                )}
              </div>
            ) : (
              <div className="bp-topics-grid">
                {filteredNcertChapters.map((chapter) => {
                  const chapterQuestions = activeQuestionBank.filter(q => q.topic === chapter.id);
                  const total = chapterQuestions.length;
                  const solved = chapterQuestions.filter(q => userSolvedSet.has(q.id)).length;
                  const chapterPercent = total > 0 ? Math.min(100, Math.round((solved / total) * 100)) : 0;

                  return (
                    <div key={chapter.id} className="bp-topic-card revision-bp-card" style={{ borderLeft: '3px solid #10b981' }}>
                      <div className="bp-topic-top">
                        <div className="bp-topic-identity">
                          <span className="bp-topic-num-badge" style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#10b981', borderColor: 'rgba(16, 185, 129, 0.3)' }}>
                            {chapter.std || 'NCERT'}
                          </span>
                          <div className="bp-topic-title-group">
                            <div className="bp-topic-subtag">{chapter.subjectTag || chapter.section || chapter.std}</div>
                            <h3 className="bp-topic-title">{chapter.name}</h3>
                            {chapter.englishName && (
                              <div className="bp-topic-eng-title">{chapter.englishName}</div>
                            )}
                          </div>
                        </div>
                        <span className="bp-topic-marks-pill" style={{ color: '#10b981', background: 'rgba(16, 185, 129, 0.1)' }}>
                          {total} Qs
                        </span>
                      </div>

                      <div className="revision-card-progress-section">
                        <div className="revision-card-progress-labels">
                          <span className="revision-card-learned-text">
                            <strong className="learned-highlight">{solved}</strong> / {total} Learned
                          </span>
                          <span className="revision-card-percent-text">{chapterPercent}%</span>
                        </div>
                        <div className="revision-card-progress-bar">
                          <div
                            className="revision-card-progress-fill"
                            style={{ width: `${chapterPercent}%`, background: 'linear-gradient(90deg, #10b981, #34d399)' }}
                          />
                        </div>
                      </div>

                      <div className="bp-topic-footer">
                        <span className="bp-topic-count">{total} Qs available</span>
                        <div className="rev-card-actions">
                          <button
                            type="button"
                            className="rev-read-action-btn"
                            onClick={() => handleOpenReadMode(chapter)}
                            title={`Read Q&A for ${chapter.name}`}
                          >
                            <BookOpenIcon size={13} />
                            <span>Read</span>
                          </button>
                          <button
                            type="button"
                            className="bp-practice-action-btn"
                            style={{ background: 'linear-gradient(90deg, #059669, #10b981)' }}
                            onClick={() => onStartTopic(chapter.id)}
                            title={`Start practicing ${chapter.name}`}
                          >
                            <span>Practice</span>
                            <ArrowRightIcon size={13} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: SCERT TEXTBOOKS */}
      {activeTab === 'scert' && (
        <div className="scert-dashboard-view">
          <div className="bp-section-card">
            <div className="bp-section-header">
              <div className="bp-section-title-wrap">
                <h2 className="bp-section-title">
                  {selectedScertClass === 'all' ? 'SCERT Textbooks (Class 5–10)' : `SCERT Class ${selectedScertClass}`}
                </h2>
                <p className="bp-section-desc">
                  Official SCERT syllabus textbook chapters with comprehensive theory, concepts & verified Kerala PSC arithmetic numerical problems.
                </p>
              </div>
              <span className="bp-section-badge badge-gk" style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#10b981', borderColor: 'rgba(16, 185, 129, 0.3)' }}>
                {filteredScertChapters.length} {filteredScertChapters.length === 1 ? 'Chapter' : 'Chapters'}
              </span>
            </div>

            {/* SCERT Class 5 to 10 Filter Tabs */}
            <div className="scert-class-tabs">
              <button
                type="button"
                className={`scert-class-tab-btn ${selectedScertClass === 'all' ? 'active' : ''}`}
                onClick={() => setSelectedScertClass('all')}
              >
                <span>All</span>
                <span className="scert-class-count">{scertChapters.length}</span>
              </button>
              {SCERT_CLASSES.map((cls) => {
                const count = scertChapters.filter(c => Number(c.classNum) === cls).length;
                return (
                  <button
                    key={cls}
                    type="button"
                    className={`scert-class-tab-btn ${selectedScertClass === cls ? 'active' : ''} ${count === 0 ? 'empty' : ''}`}
                    onClick={() => setSelectedScertClass(cls)}
                  >
                    <span>Class {cls}</span>
                    {count > 0 && <span className="scert-class-count">{count}</span>}
                  </button>
                );
              })}
            </div>

            {/* Maths & Numerical Problems Toggle Row */}
            <div className="pyq-maths-toggle-row revision-scert-maths-toggle">
              <label className="pyq-maths-checkbox-label">
                <input
                  type="checkbox"
                  className="pyq-maths-checkbox"
                  checked={scertIncludeMaths}
                  onChange={(e) => onToggleScertMaths && onToggleScertMaths(e.target.checked)}
                />
                <span className="pyq-maths-custom-checkbox">
                  {scertIncludeMaths && (
                    <svg width="12" height="12" viewBox="0 0 14 14" fill="none">
                      <path d="M2.5 7.5L5.5 10.5L11.5 3.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  )}
                </span>
                <span className="pyq-maths-checkbox-text">
                  Include Maths
                </span>
              </label>
              <span className={`pyq-maths-status-badge ${scertIncludeMaths ? 'included' : 'excluded'}`}>
                {scertIncludeMaths ? `Maths Included (${totalScertMathsCount} Qs)` : 'Theory Only (No Maths)'}
              </span>
            </div>

            {filteredScertChapters.length === 0 ? (
              <div className="revision-empty-search">
                {searchQuery ? (
                  <>
                    <p>
                      No SCERT chapters matching <strong>"{searchQuery}"</strong>
                      {selectedScertClass !== 'all' ? ` in Class ${selectedScertClass}` : ''}
                    </p>
                    <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn btn-secondary bp-tab-btn"
                        onClick={() => setSearchQuery('')}
                      >
                        Clear Search
                      </button>
                      {selectedScertClass !== 'all' && (
                        <button
                          type="button"
                          className="btn btn-secondary bp-tab-btn"
                          onClick={() => setSelectedScertClass('all')}
                        >
                          Search All Classes
                        </button>
                      )}
                    </div>
                  </>
                ) : (
                  <>
                    <p>No chapters added for <strong>Class {selectedScertClass}</strong> yet.</p>
                    <button
                      type="button"
                      className="btn btn-secondary bp-tab-btn"
                      onClick={() => setSelectedScertClass('all')}
                    >
                      View Active Chapters
                    </button>
                  </>
                )}
              </div>
            ) : (
              <div className="bp-topics-grid">
                {filteredScertChapters.map((chapter) => {
                  const chapterQuestions = activeQuestionBank.filter(q => q.topic === chapter.id);
                  const total = chapterQuestions.length;
                  const solved = chapterQuestions.filter(q => userSolvedSet.has(q.id)).length;
                  const chapterPercent = total > 0 ? Math.min(100, Math.round((solved / total) * 100)) : 0;

                  const fullChapterQs = questionBank.filter(q => q.topic === chapter.id);
                  const mathsCount = fullChapterQs.filter(q => isQuestionMaths(q)).length;
                  const theoryCount = fullChapterQs.filter(q => !isQuestionMaths(q)).length;

                  return (
                    <div key={chapter.id} className="bp-topic-card revision-bp-card" style={{ borderLeft: '3px solid #10b981' }}>
                      <div className="bp-topic-top">
                        <div className="bp-topic-identity">
                          <span className="bp-topic-num-badge" style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#10b981', borderColor: 'rgba(16, 185, 129, 0.3)' }}>
                            {chapter.std || 'SCERT'}
                          </span>
                          <div className="bp-topic-title-group">
                            <div className="bp-topic-subtag">{chapter.subjectTag || chapter.section || chapter.std}</div>
                            <h3 className="bp-topic-title">{chapter.name}</h3>
                            {chapter.englishName && (
                              <div className="bp-topic-eng-title">{chapter.englishName}</div>
                            )}
                          </div>
                        </div>
                        <span className="bp-topic-marks-pill" style={{ color: '#10b981', background: 'rgba(16, 185, 129, 0.1)' }}>
                          {total} Qs
                        </span>
                      </div>

                      <div className="revision-card-progress-section">
                        <div className="revision-card-progress-labels">
                          <span className="revision-card-learned-text">
                            <strong className="learned-highlight">{solved}</strong> / {total} Learned
                          </span>
                          <span className="revision-card-percent-text">{chapterPercent}%</span>
                        </div>
                        <div className="revision-card-progress-bar">
                          <div
                            className="revision-card-progress-fill"
                            style={{ width: `${chapterPercent}%`, background: 'linear-gradient(90deg, #10b981, #34d399)' }}
                          />
                        </div>
                      </div>

                      <div className="bp-topic-footer">
                        <span className="bp-topic-count">
                          {scertIncludeMaths
                            ? `${theoryCount} Theory + ${mathsCount} Numerical Qs`
                            : `Theory Only (${total} Qs)`}
                        </span>
                        <div className="rev-card-actions">
                          <button
                            type="button"
                            className="rev-read-action-btn"
                            onClick={() => handleOpenReadMode(chapter)}
                            title={`Read Q&A for ${chapter.name}`}
                          >
                            <BookOpenIcon size={13} />
                            <span>Read</span>
                          </button>
                          <button
                            type="button"
                            className="bp-practice-action-btn"
                            style={{ background: 'linear-gradient(90deg, #059669, #10b981)' }}
                            onClick={() => onStartTopic(chapter.id)}
                            title={`Start practicing ${chapter.name}`}
                          >
                            <span>Practice</span>
                            <ArrowRightIcon size={13} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

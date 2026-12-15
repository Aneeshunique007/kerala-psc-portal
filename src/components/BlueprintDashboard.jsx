import React, { useMemo, useState } from 'react';
import {
  QUESTION_BANK,
  ENGLISH_QUESTION_BANK,
  PYQ_QUESTION_BANK,
  CURRENT_AFFAIRS_QUESTION_BANK,
  MY_NOTES_QUESTION_BANK
} from '../data/questions';
import { ArrowRightIcon } from './Icons';

export default function BlueprintDashboard({
  currentUser,
  topicProgress = {},
  onStartPractice,
  onStartMock,
  onOpenRevision
}) {
  const [expandedTopicSubject, setExpandedTopicSubject] = useState(null);
  const stats = currentUser?.stats || { correct: 0, total: 0, streak: 0, maxStreak: 0 };
  const totalAttended = stats.total || 0;
  const totalCorrect = stats.correct || 0;
  const accuracy = totalAttended > 0 ? Math.round((totalCorrect / totalAttended) * 100) : 0;
  const currentStreak = stats.streak || 0;
  const bestStreak = stats.maxStreak || 0;
  const repeatQueue = currentUser?.repeatQueue || [];

  const {
    totalBankQs,
    totalLearnedCount,
    overallMasteryPercent,
    subjectCards
  } = useMemo(() => {
    const learnedSet = new Set(currentUser?.learnedQuestions || []);
    const solvedOrLearnedSet = new Set([
      ...(currentUser?.solvedQuestions || []),
      ...(currentUser?.learnedQuestions || [])
    ]);
    const queueIdSet = new Set(repeatQueue.map(item => item.id));

    const banks = [
      {
        id: 'malayalam',
        title: 'Malayalam',
        subtitle: 'Grammar, Vocabulary & Literature',
        bank: QUESTION_BANK,
        topics: topicProgress.malayalam || [],
        actionLabel: 'Practice'
      },
      {
        id: 'english',
        title: 'General English',
        subtitle: 'Grammar, Idioms & Vocabulary',
        bank: ENGLISH_QUESTION_BANK,
        topics: topicProgress.english || [],
        actionLabel: 'Practice'
      },
      {
        id: 'current_affairs',
        title: 'Current Affairs 2026',
        subtitle: 'Monthly Capsules & Govt Schemes',
        bank: CURRENT_AFFAIRS_QUESTION_BANK,
        topics: topicProgress.current_affairs || [],
        actionLabel: 'Practice'
      },
      {
        id: 'pyq',
        title: 'Previous Year Questions',
        subtitle: '2020–2026 Kerala PSC Exams',
        bank: PYQ_QUESTION_BANK,
        topics: topicProgress.pyq || [],
        actionLabel: 'Practice'
      },
      {
        id: 'my_notes',
        title: 'Revision & Study Notes',
        subtitle: 'SCERT, NCERT & Study Topics',
        bank: MY_NOTES_QUESTION_BANK,
        topics: topicProgress.my_notes || [],
        actionLabel: 'Open Revision'
      }
    ];

    let allTotal = 0;
    let allLearned = 0;

    const cards = banks.map((item) => {
      const total = item.bank.length;
      let learned = 0;
      let solved = 0;
      let due = 0;

      for (const q of item.bank) {
        if (learnedSet.has(q.id)) learned += 1;
        if (solvedOrLearnedSet.has(q.id)) solved += 1;
        if (queueIdSet.has(q.id)) due += 1;
      }

      allTotal += total;
      allLearned += learned;

      return {
        ...item,
        total,
        learned,
        solved,
        due,
        completedTopics: item.topics.filter(topic => topic.percent === 100).length,
        totalTopics: item.topics.length,
        masteryPercent: total > 0 ? Math.min(100, Math.round((learned / total) * 100)) : 0
      };
    });

    return {
      totalBankQs: allTotal,
      totalLearnedCount: allLearned,
      overallMasteryPercent: allTotal > 0 ? Math.min(100, Math.round((allLearned / allTotal) * 100)) : 0,
      subjectCards: cards
    };
  }, [currentUser, repeatQueue, topicProgress]);

  return (
    <div className="blueprint-dashboard-page home-progress-dashboard">
      {/* Compact Header & Summary Metrics */}
      <div className="blueprint-hero home-progress-hero">
        <div className="blueprint-hero-content">
          <h1 className="blueprint-hero-title">
            {currentUser?.name ? `Welcome back, ${currentUser.name}` : 'Study Progress Dashboard'}
          </h1>
          <p className="blueprint-hero-subtitle">
            Your attended questions, accuracy, and subject-wise progress across {totalBankQs.toLocaleString()} questions.
          </p>

          {/* Summary Metrics */}
          <div className="blueprint-hero-stats home-stats-grid">
            <div className="hero-stat-card">
              <span className="hero-stat-label">Total Attended</span>
              <strong className="hero-stat-value">{totalAttended.toLocaleString()}</strong>
              <span className="hero-stat-sub">{totalCorrect.toLocaleString()} correct</span>
            </div>

            <div className="hero-stat-card">
              <span className="hero-stat-label">Accuracy</span>
              <strong className="hero-stat-value" style={{ color: '#10b981' }}>{accuracy}%</strong>
              <span className="hero-stat-sub">{totalAttended > 0 ? `${totalCorrect}/${totalAttended}` : 'No attempts yet'}</span>
            </div>

            <div className="hero-stat-card">
              <span className="hero-stat-label">Questions Learned</span>
              <strong className="hero-stat-value">{totalLearnedCount.toLocaleString()}</strong>
              <span className="hero-stat-sub">{overallMasteryPercent}% of bank</span>
            </div>

            <div className="hero-stat-card">
              <span className="hero-stat-label">Review Queue</span>
              <strong className="hero-stat-value" style={{ color: repeatQueue.length > 0 ? '#f59e0b' : '#10b981' }}>
                {repeatQueue.length}
              </strong>
              <span className="hero-stat-sub">{repeatQueue.length > 0 ? 'Pending repeat' : 'All clear'}</span>
            </div>

            <div className="hero-stat-card">
              <span className="hero-stat-label">Best Streak</span>
              <strong className="hero-stat-value" style={{ color: '#a78bfa' }}>{bestStreak}</strong>
              <span className="hero-stat-sub">Current: {currentStreak}</span>
            </div>
          </div>

          {/* Primary Action */}
          <div className="blueprint-hero-actions">
            <button
              type="button"
              className="btn btn-primary blueprint-cta-btn"
              onClick={() => onStartMock('pyq', 'all')}
            >
              <span>Start 100-Mark Mock Exam</span>
              <ArrowRightIcon size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Subject-wise Attended & Progress */}
      <div className="bp-section-card">
        <div className="bp-section-header">
          <div className="bp-section-title-wrap">
            <h2 className="bp-section-title">Subject Progress</h2>
            <p className="bp-section-desc">
              Learned questions, solved progress, and direct practice links for each section.
            </p>
          </div>
        </div>

        <div className="bp-topics-grid home-subjects-grid">
          {subjectCards.map((subj) => (
            <div
              key={subj.id}
              className="bp-topic-card home-subject-card"
            >
              <div className="bp-topic-top">
                <div className="bp-topic-identity">
                  <div>
                    <h3 className="bp-topic-title" style={{ marginBottom: '0.2rem' }}>{subj.title}</h3>
                    <div className="home-subject-sub">{subj.subtitle}</div>
                  </div>
                </div>
                <span className="bp-topic-marks-pill home-question-count">
                  {subj.total.toLocaleString()} Qs
                </span>
              </div>

              <div className="revision-card-progress-section">
                <div className="revision-card-progress-labels">
                  <span className="revision-card-learned-text">
                    <strong className="learned-highlight">{subj.learned.toLocaleString()}</strong> / {subj.total.toLocaleString()} Learned
                  </span>
                  <span className="revision-card-percent-text">{subj.masteryPercent}%</span>
                </div>
                <div className="revision-card-progress-bar">
                  <div
                    className="revision-card-progress-fill"
                    style={{ width: `${subj.masteryPercent}%` }}
                  />
                </div>
              </div>

              <button
                type="button"
                className="home-topic-toggle"
                aria-expanded={expandedTopicSubject === subj.id}
                onClick={() => setExpandedTopicSubject(current =>
                  current === subj.id ? null : subj.id
                )}
              >
                <span>{subj.completedTopics} / {subj.totalTopics} topics complete</span>
                <span>{expandedTopicSubject === subj.id ? 'Hide topics' : 'View topics'}</span>
              </button>

              {expandedTopicSubject === subj.id && (
                <div className="home-topic-progress-list">
                  {subj.topics.map(topic => (
                    <button
                      type="button"
                      key={topic.id}
                      className="home-topic-progress-item"
                      onClick={() => onStartPractice(subj.id, topic.id)}
                    >
                      <span className="home-topic-progress-heading">
                        <span className="home-topic-progress-name">{topic.name}</span>
                        <span>{topic.learned.toLocaleString()} / {topic.total.toLocaleString()}</span>
                      </span>
                      <span className="home-topic-progress-track">
                        <span style={{ width: `${topic.percent}%` }} />
                      </span>
                    </button>
                  ))}
                </div>
              )}

              <div className="bp-topic-footer">
                <span className="bp-topic-count">
                  {subj.solved.toLocaleString()} solved{subj.due > 0 ? ` • ${subj.due} in review` : ''}
                </span>
                <button
                  type="button"
                  className="bp-practice-action-btn"
                  onClick={() => {
                    if (subj.id === 'my_notes' && onOpenRevision) {
                      onOpenRevision();
                    } else {
                      onStartPractice(subj.id, 'all');
                    }
                  }}
                >
                  <span>{subj.actionLabel}</span>
                  <ArrowRightIcon size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

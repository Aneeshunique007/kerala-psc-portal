import React, { useState } from 'react';
import { ArrowRightIcon, ChevronDownIcon } from './Icons';

export default function SubjectProgressPage({
  title,
  topics,
  learnedQuestions,
  totalQuestions,
  completedTopics,
  completionLabel,
  progressSectionTitle = 'Topic',
  viewMode,
  viewModeOptions,
  onChangeViewMode,
  yearOptions,
  selectedYear,
  onChangeYear,
  onPracticeTopic
}) {
  const [isYearMenuOpen, setIsYearMenuOpen] = useState(false);
  const masteryPercent = totalQuestions > 0
    ? Math.round((learnedQuestions / totalQuestions) * 100)
    : 0;
  const selectedYearOption = yearOptions?.find(year => year.id === selectedYear);
  const progressUnit = progressSectionTitle === 'Capsule'
    ? 'capsule'
    : progressSectionTitle === 'Question Paper'
    ? 'question paper'
    : 'topic';

  return (
    <div className="blueprint-dashboard-page subject-progress-page">
      <div className="blueprint-hero home-progress-hero">
        <div className="blueprint-hero-content">
          <h1 className="blueprint-hero-title">{title} Progress</h1>
          <p className="blueprint-hero-subtitle">
            See what you have learned and continue with any topic.
          </p>
          <div className="subject-progress-summary">
            <div className="hero-stat-card">
              <span className="hero-stat-label">Total Questions</span>
              <strong className="hero-stat-value">{totalQuestions.toLocaleString()}</strong>
            </div>
            <div className="hero-stat-card">
              <span className="hero-stat-label">Questions Learned</span>
              <strong className="hero-stat-value">{learnedQuestions.toLocaleString()} / {totalQuestions.toLocaleString()}</strong>
            </div>
            <div className="hero-stat-card">
              <span className="hero-stat-label">{completionLabel}</span>
              <strong className="hero-stat-value">{completedTopics} / {topics.length}</strong>
            </div>
            <div className="hero-stat-card">
              <span className="hero-stat-label">Mastery</span>
              <strong className="hero-stat-value">{masteryPercent}%</strong>
            </div>
            <button
              type="button"
              className="btn btn-primary blueprint-cta-btn"
              onClick={() => onPracticeTopic('all')}
            >
              <span>Practice All</span>
              <ArrowRightIcon size={16} />
            </button>
          </div>
        </div>
      </div>

      <div className="bp-section-card">
        <div className="bp-section-header">
          <div className="bp-section-title-wrap">
            <h2 className="bp-section-title">{progressSectionTitle} Progress</h2>
            <p className="bp-section-desc">
              Choose a {progressUnit} to practice.
            </p>
          </div>
          {(viewModeOptions || yearOptions) && (
            <div className="subject-progress-controls">
              {viewModeOptions && (
                <div
                  className={`subject-progress-view-switcher${yearOptions ? ' with-year-selector' : ''}`}
                  role="group"
                  aria-label={`${title} view`}
                >
                  {viewModeOptions.map(option => (
                    <React.Fragment key={option.value}>
                      <button
                        type="button"
                        className={viewMode === option.value ? 'active' : ''}
                        aria-pressed={viewMode === option.value}
                        onClick={() => onChangeViewMode(option.value)}
                      >
                        {option.label}
                      </button>
                      {yearOptions && option.value === 'paper' && (
                        <label className="subject-progress-year-select">
                          <span>Exam year</span>
                          <div
                            className="subject-progress-year-dropdown"
                            onBlur={event => {
                              if (!event.currentTarget.contains(event.relatedTarget)) {
                                setIsYearMenuOpen(false);
                              }
                            }}
                          >
                            <button
                              type="button"
                              className="subject-progress-year-trigger"
                              aria-haspopup="listbox"
                              aria-expanded={isYearMenuOpen}
                              onClick={() => setIsYearMenuOpen(open => !open)}
                              onKeyDown={event => {
                                if (event.key === 'Escape') setIsYearMenuOpen(false);
                              }}
                            >
                              <span>{selectedYearOption?.shortLabel || selectedYear}</span>
                              <ChevronDownIcon size={16} className={isYearMenuOpen ? 'open' : ''} />
                            </button>
                            {isYearMenuOpen && (
                              <div className="subject-progress-year-menu" role="listbox" aria-label="Exam year">
                                {yearOptions.map(year => (
                                  <button
                                    type="button"
                                    key={year.id}
                                    role="option"
                                    aria-selected={selectedYear === year.id}
                                    className={selectedYear === year.id ? 'selected' : ''}
                                    onClick={() => {
                                      onChangeYear(year.id);
                                      setIsYearMenuOpen(false);
                                    }}
                                  >
                                    <span>{year.label}</span>
                                    <span>{year.count.toLocaleString()} Qs</span>
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        </label>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
        <div className="bp-topics-grid home-subjects-grid">
          {topics.map(topic => (
            <div className="bp-topic-card subject-topic-card" key={topic.id}>
              <div className="bp-topic-top">
                <h3 className="bp-topic-title">{topic.name}</h3>
                <span className={`subject-topic-status${topic.percent === 100 ? ' complete' : ''}`}>
                  {topic.percent === 100 ? 'Complete' : `${topic.percent}%`}
                </span>
              </div>
              <div className="revision-card-progress-section">
                <div className="revision-card-progress-labels">
                  <span className="revision-card-learned-text">
                    <strong className="learned-highlight">{topic.learned.toLocaleString()}</strong> / {topic.total.toLocaleString()} Learned
                  </span>
                  <span className="revision-card-percent-text">{topic.percent}%</span>
                </div>
                <div className="revision-card-progress-bar">
                  <div
                    className="revision-card-progress-fill"
                    style={{ width: `${topic.percent}%` }}
                  />
                </div>
              </div>
              <div className="bp-topic-footer">
                <span className="bp-topic-count">
                  {topic.total.toLocaleString()} questions
                </span>
                <button
                  type="button"
                  className="bp-practice-action-btn"
                  onClick={() => onPracticeTopic(topic.id)}
                >
                  <span>Practice</span>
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

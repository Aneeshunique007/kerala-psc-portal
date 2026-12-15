import React, { useState, useEffect, useMemo, useRef } from 'react';
import confetti from 'canvas-confetti';
import {
  SYLLABUS_TOPICS,
  QUESTION_BANK,
  ENGLISH_SYLLABUS_TOPICS,
  ENGLISH_QUESTION_BANK,
  PYQ_TOPICS,
  PYQ_PAPER_TOPICS_BY_YEAR,
  PYQ_QUESTION_BANK,
  CURRENT_AFFAIRS_TOPICS,
  CURRENT_AFFAIRS_MONTH_TOPICS,
  CURRENT_AFFAIRS_SUBJECT_TOPICS,
  CURRENT_AFFAIRS_QUESTION_BANK,
  MY_NOTES_TOPICS,
  MY_NOTES_QUESTION_BANK,
  PYQ_YEARS
} from './data/questions';
import { soundFX } from './utils/soundEffects';
import AuthModal from './components/AuthModal';
import ProfileModal from './components/ProfileModal';
import ConfirmModal from './components/ConfirmModal';
import BlueprintDashboard from './components/BlueprintDashboard';
import SubjectProgressPage from './components/SubjectProgressPage';
import MockExamPage from './components/MockExamPage';
import FormattedQuestion from './components/FormattedQuestion';
import BookmarksPage from './components/BookmarksPage';
import LearnedRetrainPage from './components/LearnedRetrainPage';
import ReviewQueuePage from './components/ReviewQueuePage';
import InviteGate from './components/InviteGate';
import AdminPanel from './components/AdminPanel';
import AdminLoginModal from './components/AdminLoginModal';
import AdminDashboardView from './components/AdminDashboardView';
import RevisionDashboard from './components/RevisionDashboard';
import { cleanExplanation } from './utils/cleanExplanation';
import {
  consumeInviteCode,
  approveUser,
  isUserApproved,
  isAdminLoggedIn,
  revokeUser,
  adminLogout,
  ADMIN_USERNAME
} from './utils/adminAuth';
import {
  syncUserProgressToCloud,
  fetchUserProgressFromCloud
} from './utils/supabaseClient';
import {
  BookmarkIcon,
  RotateIcon,
  CheckIcon,
  XIcon,
  ChevronDownIcon,
  FileTextIcon,
  BookOpenIcon,
  LanguagesIcon,
  CalendarIcon,
  TargetIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  TrophyIcon,
  InfoIcon,
  ShieldIcon,
  ShieldCheckIcon,
  LogOutIcon,
  GraduationCapIcon,
  LightbulbIcon,
  NotebookIcon
} from './components/Icons';
import './App.css';

const MALAYALAM_TOPIC_ALIASES = {
  ottapadam: ['ottapadam', 'ഒറ്റപ്പദം'],
  viparitham: ['viparitham', 'വിപരീതപദം'],
  samanapadham: ['samanapadham'],
  paryayam: ['paryayam', 'പര്യായപദം', 'പര്യായം'],
  arthavyathyasam: ['arthavyathyasam', 'ശബ്ദാർത്ഥം', 'അർത്ഥവ്യത്യാസം'],
  shaylikal: ['shaylikal', 'shailikal', 'ശൈലികൾ'],
  pirichezhuthal: ['pirichezhuthal', 'പിരിച്ചെഴുത്ത്'],
  sandhi: ['sandhi', 'സന്ധി'],
  cherkkayzhuthuka: ['cherkkayzhuthuka'],
  padashuddhi: ['padashuddhi', 'പദശുദ്ധി'],
  vakyashuddhi: ['vakyashuddhi'],
  lingam: ['lingam', 'ethirlingam', 'എതിർലിംഗം'],
  vachanam: ['vachanam'],
  krithikal: ['krithikal', 'sahithyam', 'കൃതികളും കഥാപാത്രങ്ങളും'],
  varikal: ['varikal', 'കാവ്യവരികളും കവികളും'],
  paribhasha: ['paribhasha'],
  ghadakapadam: ['ghadakapadam']
};

function QuestionDisplay({ text }) {
  return <FormattedQuestion text={text} />;
}

const getFreshQuestion = (q) => {
  if (!q) return q;
  const freshNotes = MY_NOTES_QUESTION_BANK.find(nq => nq.id === q.id);
  if (freshNotes) return freshNotes;
  const freshCA = CURRENT_AFFAIRS_QUESTION_BANK.find(cq => cq.id === q.id);
  if (freshCA) return freshCA;
  const freshPYQ = PYQ_QUESTION_BANK.find(pq => pq.id === q.id);
  if (freshPYQ) return freshPYQ;
  const freshEng = ENGLISH_QUESTION_BANK.find(eq => eq.id === q.id);
  if (freshEng) return freshEng;
  const freshMal = QUESTION_BANK.find(mq => mq.id === q.id);
  if (freshMal) return freshMal;
  return q;
};

export default function App() {
  // Users and Auth State: Only Admin and Permitted users can use this portal
  const [activeUserId, setActiveUserId] = useState(() => {
    const savedAuth = localStorage.getItem('psc_auth_user');
    if (savedAuth) {
      try {
        const u = JSON.parse(savedAuth);
        if (u && (u.isAdmin || u.email === ADMIN_USERNAME || isUserApproved(u.id))) {
          const isAdminUser = Boolean(u.isAdmin || u.email === ADMIN_USERNAME);
          return isAdminUser ? '0da821a4-e665-4907-bb81-d058eb83b939' : u.id;
        }
      } catch {}
    }
    try {
      localStorage.removeItem('psc_active_user_id');
      localStorage.removeItem('psc_auth_user');
    } catch {}
    return null;
  });

  const [users, setUsers] = useState(() => {
    const savedAuth = localStorage.getItem('psc_auth_user');
    if (savedAuth) {
      try {
        const u = JSON.parse(savedAuth);
        if (u && (u.isAdmin || u.email === ADMIN_USERNAME || isUserApproved(u.id))) {
          const isAdminUser = Boolean(u.isAdmin || u.email === ADMIN_USERNAME);
          const targetId = isAdminUser ? '0da821a4-e665-4907-bb81-d058eb83b939' : u.id;
          let cached = null;
          try {
            const rawCached = localStorage.getItem(`psc_cached_progress_${targetId}`);
            if (rawCached) cached = JSON.parse(rawCached);
          } catch {}

          return [{
            id: targetId,
            name: u.name || (isAdminUser ? 'Aneesh (Admin)' : 'User'),
            email: isAdminUser ? ADMIN_USERNAME : (u.email || ''),
            avatar: u.avatar || (isAdminUser ? 'A' : (u.name?.[0] || 'U')).toUpperCase(),
            isAdmin: isAdminUser,
            stats: cached?.stats || { correct: 0, total: 0, streak: 0, maxStreak: 0, topicStats: {} },
            bookmarkedQuestions: cached?.bookmarkedQuestions || [],
            repeatQueue: (cached?.repeatQueue || []).map((r) => ({ ...r, ...getFreshQuestion(r) })),
            upcomingRepeats: (cached?.upcomingRepeats || []).map((r) => ({ ...r, ...getFreshQuestion(r) })),
            learnedQuestions: cached?.learnedQuestions || [],
            solvedQuestions: cached?.solvedQuestions || [],
            questionHistory: cached?.questionHistory || [],
            progressResetAt: cached?.progressResetAt || null,
          }];
        }
      } catch {}
    }
    return [];
  });

  const [activeSubject, setActiveSubject] = useState(() => {
    return localStorage.getItem('psc_active_subject') || 'malayalam';
  });

  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  // Admin / Invite Gate state
  const [showInviteGate, setShowInviteGate] = useState(false);
  const [pendingInviteCode, setPendingInviteCode] = useState(null);
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [adminUnlocked, setAdminUnlocked] = useState(() => isAdminLoggedIn());

  const currentUser = users.find(u => u.id === activeUserId) || null;
  const userRepeatTarget = currentUser?.repeatTarget ? Number(currentUser.repeatTarget) : 3;

  // Selected Topic & Practice State
  const [viewMode, setViewMode] = useState('blueprint'); // 'blueprint' (homepage), 'quiz', or 'bookmarks'
  const [previousViewMode, setPreviousViewMode] = useState('blueprint');
  const [selectedTopic, setSelectedTopic] = useState('all');
  const [selectedYear, setSelectedYear] = useState('2026');
  const [pyqViewMode, setPyqViewMode] = useState(() => {
    return localStorage.getItem('psc_pyq_view_mode') || 'topic';
  });
  const [pyqPaperIncludeMaths, setPyqPaperIncludeMaths] = useState(false);

  const handleTogglePyqMaths = (included) => {
    setPyqPaperIncludeMaths(included);
  };

  const [scertIncludeMaths, setScertIncludeMaths] = useState(false);

  const handleToggleScertMaths = (included) => {
    setScertIncludeMaths(included);
  };
  const [caViewMode, setCaViewMode] = useState(() => {
    return localStorage.getItem('psc_ca_view_mode') || 'month';
  });
  const [revViewMode, setRevViewMode] = useState('topics');
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [selectedOption, setSelectedOption] = useState(null);
  const [optionScratchMarks, setOptionScratchMarks] = useState({});
  const [showHint, setShowHint] = useState(false);
  const [isAnswered, setIsAnswered] = useState(false);
  const [questionHistoryStack, setQuestionHistoryStack] = useState([]);
  const [historyPointer, setHistoryPointer] = useState(-1);
  const [showRepeatModal, setShowRepeatModal] = useState(false);
  const [isRepeatOnlyMode, setIsRepeatOnlyMode] = useState(false);
  const [isTopicReviewMode, setIsTopicReviewMode] = useState(false);
  const [showMockExam, setShowMockExam] = useState(false);
  const [topicDropdownOpen, setTopicDropdownOpen] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [sidebarYearDropdownOpen, setSidebarYearDropdownOpen] = useState(false);
  const [sidebarCaDropdownOpen, setSidebarCaDropdownOpen] = useState(false);
  const sidebarYearDropdownRef = React.useRef(null);
  const sidebarCaDropdownRef = React.useRef(null);
  const quizContentAreaRef = React.useRef(null);
  const feedbackCardRef = React.useRef(null);
  const roundRobinIndexRef = React.useRef(0);

  // Reset option scratch marks and hint on question change
  useEffect(() => {
    setOptionScratchMarks({});
    setShowHint(false);
  }, [currentQuestion?.id]);

  // Extract shortcut tip if present in current question
  const currentQuestionHint = useMemo(() => {
    if (!currentQuestion?.explanation) return null;
    const exp = currentQuestion.explanation;
    const match = exp.match(/(?:💡\s*)?എളുപ്പവഴി:[\s\S]*/);
    if (!match) return null;
    const rawTip = cleanExplanation(match[0].trim());
    return rawTip.replace(/^(?:💡\s*)?എളുപ്പവഴി:\s*/, '').trim();
  }, [currentQuestion?.id, currentQuestion?.explanation]);

  // Themed Confirmation Modal State
  const [confirmDialog, setConfirmDialog] = useState({
    isOpen: false,
    title: '',
    highlight: '',
    message: '',
    details: '',
    confirmText: 'Confirm',
    cancelText: 'Cancel',
    icon: '⚠️',
    variant: 'warning',
    onConfirm: () => {}
  });

  const closeConfirmDialog = () => {
    setConfirmDialog(prev => ({ ...prev, isOpen: false }));
  };

  // Subject-specific lists
  const currentYearPapers = PYQ_PAPER_TOPICS_BY_YEAR[selectedYear] || [];

  const currentSyllabusTopics = activeSubject === 'english'
    ? ENGLISH_SYLLABUS_TOPICS
    : activeSubject === 'pyq'
    ? (pyqViewMode === 'paper' ? currentYearPapers : PYQ_TOPICS)
    : activeSubject === 'current_affairs'
    ? (caViewMode === 'topic'
        ? [CURRENT_AFFAIRS_TOPICS[0], ...CURRENT_AFFAIRS_SUBJECT_TOPICS]
        : [CURRENT_AFFAIRS_TOPICS[0], ...CURRENT_AFFAIRS_MONTH_TOPICS])
    : activeSubject === 'my_notes'
    ? MY_NOTES_TOPICS
    : SYLLABUS_TOPICS;

  const currentQuestionBank = activeSubject === 'english'
    ? ENGLISH_QUESTION_BANK
    : activeSubject === 'pyq'
    ? PYQ_QUESTION_BANK
    : activeSubject === 'current_affairs'
    ? CURRENT_AFFAIRS_QUESTION_BANK
    : activeSubject === 'my_notes'
    ? MY_NOTES_QUESTION_BANK
    : QUESTION_BANK;

  // Strict Access Gate: Only Admin and Admin-Permitted users can access this portal
  useEffect(() => {
    if (!currentUser) {
      setShowAuthModal(true);
    } else {
      const isPermitted = currentUser.isAdmin || currentUser.email === ADMIN_USERNAME || isUserApproved(currentUser.id);
      if (!isPermitted) {
        setActiveUserId(null);
        localStorage.removeItem('psc_active_user_id');
        localStorage.removeItem('psc_auth_user');
        setShowAuthModal(true);
      } else {
        setShowAuthModal(false);
      }
    }
  }, [currentUser]);

  const cloudSyncTimeoutRef = React.useRef(null);
  const [cloudSyncStatus, setCloudSyncStatus] = useState('idle'); // 'idle' | 'syncing' | 'synced'

  // Ref to hold latest currentUser for beforeunload sync flush
  const currentUserRef = React.useRef(currentUser);
  useEffect(() => {
    currentUserRef.current = currentUser;
  }, [currentUser]);

  useEffect(() => {
    const handleBeforeUnload = () => {
      if (currentUserRef.current && (currentUserRef.current.email || (currentUserRef.current.id && currentUserRef.current.id.includes('-')))) {
        syncUserProgressToCloud(currentUserRef.current);
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, []);

  // Update in-memory user state and sync directly to Supabase Cloud DB (no local progress saving)
  const persistUsers = (updatedUsers, immediate = false) => {
    setUsers(updatedUsers);
    // Purge any legacy localStorage progress
    try {
      localStorage.removeItem('psc_malayalam_users');
    } catch {}

    // Cloud sync to Supabase (authoritative cloud DB)
    if (activeUserId) {
      const active = updatedUsers.find((u) => u.id === activeUserId);
      if (active && (active.email || (active.id && active.id.includes('-')))) {
        // Cache progress locally for instant zero-latency loading on reload / reopen
        try {
          localStorage.setItem(`psc_cached_progress_${active.id}`, JSON.stringify(active));
        } catch {}

        if (cloudSyncTimeoutRef.current) {
          clearTimeout(cloudSyncTimeoutRef.current);
        }
        if (immediate) {
          setCloudSyncStatus('syncing');
          syncUserProgressToCloud(active).then((res) => {
            if (res?.success) {
              setCloudSyncStatus('synced');
              setTimeout(() => setCloudSyncStatus('idle'), 2500);
            } else {
              setCloudSyncStatus('idle');
            }
          });
        } else {
          cloudSyncTimeoutRef.current = setTimeout(async () => {
            setCloudSyncStatus('syncing');
            const res = await syncUserProgressToCloud(active);
            if (res?.success) {
              setCloudSyncStatus('synced');
              setTimeout(() => setCloudSyncStatus('idle'), 2500);
            } else {
              setCloudSyncStatus('idle');
            }
          }, 800);
        }
      }
    }
  };

  // Manual trigger for user profile sync: Fetch latest from cloud DB first to ensure consistent cross-device progress
  const handleManualCloudSync = async () => {
    if (!currentUser) return;
    setCloudSyncStatus('syncing');
    
    const identifier = currentUser.email || currentUser.id;
    const remote = await fetchUserProgressFromCloud(identifier);
    if (remote) {
      const updatedUser = {
        ...currentUser,
        avatar: remote.avatar || currentUser.avatar || (currentUser.name?.[0] || 'A').toUpperCase(),
        repeatTarget: remote.repeatTarget || currentUser.repeatTarget || 3,
        stats: remote.stats || { correct: 0, total: 0, streak: 0, maxStreak: 0, topicStats: {} },
        bookmarkedQuestions: remote.bookmarkedQuestions || [],
        repeatQueue: (remote.repeatQueue || []).map((item) => ({ ...item, ...getFreshQuestion(item) })),
        upcomingRepeats: (remote.upcomingRepeats || []).map((item) => ({ ...item, ...getFreshQuestion(item) })),
        questionHistory: remote.questionHistory || [],
        learnedQuestions: remote.learnedQuestions || [],
        solvedQuestions: remote.solvedQuestions || [],
        progressResetAt: remote.progressResetAt || null,
      };
      setUsers(users.map((u) => (u.id === currentUser.id ? updatedUser : u)));
      try {
        localStorage.setItem(`psc_cached_progress_${currentUser.id}`, JSON.stringify(updatedUser));
      } catch {}
      setCloudSyncStatus('synced');
      setTimeout(() => setCloudSyncStatus('idle'), 3000);
    } else {
      // If no remote yet, push current in-memory progress to cloud
      await syncUserProgressToCloud(currentUser);
      setCloudSyncStatus('synced');
      setTimeout(() => setCloudSyncStatus('idle'), 3000);
    }
  };

  // Clean up any legacy unapproved or dummy "Aspirant" sessions from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('psc_auth_user');
    if (saved) {
      try {
        const u = JSON.parse(saved);
        if (u.name === 'Aspirant' && !u.isAdmin && !isUserApproved(u.id)) {
          localStorage.removeItem('psc_auth_user');
          localStorage.removeItem('psc_active_user_id');
          setActiveUserId(null);
          setUsers([]);
          setShowAuthModal(true);
        }
      } catch {}
    }
  }, []);

  // Fetch fresh progress from Supabase Cloud DB & automatically migrate highest legacy local progress if present
  useEffect(() => {
    if (!activeUserId) return;

    let cancelled = false;
    const active = users.find((u) => u.id === activeUserId);
    const identifier = (active && active.email) ? active.email : activeUserId;

    // Check for legacy local device progress to safely preserve highest streak / progress
    let legacyLocalUser = null;
    try {
      const rawLocal = localStorage.getItem('psc_malayalam_users');
      if (rawLocal) {
        const parsed = JSON.parse(rawLocal);
        legacyLocalUser = parsed.find(
          (u) =>
            u.id === activeUserId ||
            (u.email && active?.email && u.email.toLowerCase().trim() === active.email.toLowerCase().trim()) ||
            (activeUserId.includes('@') && u.email && u.email.toLowerCase().trim() === activeUserId.toLowerCase().trim())
        ) || parsed[0] || null;
      }
    } catch {}

    setCloudSyncStatus('syncing');
    fetchUserProgressFromCloud(identifier).then(async (cloudProgress) => {
      if (cancelled) return;

      const cloudStats = cloudProgress?.stats || { correct: 0, total: 0, streak: 0, maxStreak: 0, topicStats: {} };
      const localStats = legacyLocalUser?.stats || null;

      let mergedStats = cloudStats;
      let mergedBookmarks = cloudProgress?.bookmarkedQuestions || [];
      let mergedLearned = cloudProgress?.learnedQuestions || [];
      let mergedSolved = cloudProgress?.solvedQuestions || [];
      let mergedRepeats = (cloudProgress?.repeatQueue || []).map((item) => ({ ...item, ...getFreshQuestion(item) }));
      let mergedUpcoming = (cloudProgress?.upcomingRepeats || []).map((item) => ({ ...item, ...getFreshQuestion(item) }));
      let mergedHistory = cloudProgress?.questionHistory || [];

      let needsCloudUpload = false;

      // If legacy local data exists on this device, combine and preserve highest stats & highest streak!
      if (localStats) {
        const highestMaxStreak = Math.max(
          cloudStats.maxStreak || 0,
          localStats.maxStreak || 0,
          cloudStats.streak || 0,
          localStats.streak || 0
        );
        const highestTotal = Math.max(cloudStats.total || 0, localStats.total || 0);
        const highestCorrect = Math.max(cloudStats.correct || 0, localStats.correct || 0);
        // If local total was ahead, keep local current streak; otherwise keep cloud streak
        const highestStreak = (localStats.total || 0) > (cloudStats.total || 0)
          ? (localStats.streak || 0)
          : Math.max(cloudStats.streak || 0, localStats.streak || 0);

        // Merge topicStats to ensure no topic progress is lost
        const mergedTopicStats = { ...(cloudStats.topicStats || {}) };
        for (const [topId, topVal] of Object.entries(localStats.topicStats || {})) {
          if (!mergedTopicStats[topId] || (topVal.total || 0) > (mergedTopicStats[topId].total || 0)) {
            mergedTopicStats[topId] = topVal;
          }
        }

        mergedStats = {
          correct: highestCorrect,
          total: highestTotal,
          streak: highestStreak,
          maxStreak: highestMaxStreak,
          topicStats: mergedTopicStats,
        };

        mergedBookmarks = Array.from(
          new Set([...mergedBookmarks, ...(legacyLocalUser.bookmarkedQuestions || [])])
        );
        mergedLearned = Array.from(
          new Set([...mergedLearned, ...(legacyLocalUser.learnedQuestions || [])])
        );
        mergedSolved = Array.from(
          new Set([...mergedSolved, ...(legacyLocalUser.solvedQuestions || [])])
        );

        if (!mergedRepeats.length && legacyLocalUser.repeatQueue?.length) {
          mergedRepeats = (legacyLocalUser.repeatQueue || []).map((item) => ({ ...item, ...getFreshQuestion(item) }));
        }
        if (!mergedUpcoming.length && legacyLocalUser.upcomingRepeats?.length) {
          mergedUpcoming = (legacyLocalUser.upcomingRepeats || []).map((item) => ({ ...item, ...getFreshQuestion(item) }));
        }

        needsCloudUpload = (localStats.total || 0) > (cloudStats.total || 0) || (localStats.maxStreak || 0) > (cloudStats.maxStreak || 0);
      }

      const updatedUser = {
        ...(users.find((u) => u.id === activeUserId) || {}),
        id: activeUserId,
        name: active?.name || legacyLocalUser?.name || 'Aspirant',
        email: active?.email || legacyLocalUser?.email || (activeUserId.includes('@') ? activeUserId : ''),
        avatar: cloudProgress?.avatar || active?.avatar || (active?.name?.[0] || 'A').toUpperCase(),
        stats: mergedStats,
        bookmarkedQuestions: mergedBookmarks,
        repeatQueue: mergedRepeats,
        upcomingRepeats: mergedUpcoming,
        questionHistory: mergedHistory,
        learnedQuestions: mergedLearned,
        solvedQuestions: mergedSolved,
        repeatTarget: cloudProgress?.repeatTarget || legacyLocalUser?.repeatTarget || active?.repeatTarget || 3,
        progressResetAt: cloudProgress?.progressResetAt || null,
      };

      setUsers((prevUsers) => {
        const userExists = prevUsers.some((u) => u.id === activeUserId);
        if (!userExists) return [updatedUser];
        return prevUsers.map((u) => (u.id === activeUserId ? updatedUser : u));
      });

      try {
        localStorage.setItem(`psc_cached_progress_${activeUserId}`, JSON.stringify(updatedUser));
      } catch {}

      // If local stats were higher than cloud, upload the new record to Supabase
      if (needsCloudUpload) {
        await syncUserProgressToCloud(updatedUser);
      }

      // Safe to purge legacy local cache on this device now
      try {
        localStorage.removeItem('psc_malayalam_users');
      } catch {}

      setCloudSyncStatus('synced');
      setTimeout(() => setCloudSyncStatus('idle'), 2500);
    }).catch((err) => {
      console.warn('Cloud progress fetch error:', err);
      if (!cancelled) setCloudSyncStatus('idle');
    });

    return () => {
      cancelled = true;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeUserId]);

  const handleSelectUser = (userId) => {
    setActiveUserId(userId);
    localStorage.setItem('psc_active_user_id', userId);
    setViewMode('blueprint');
    setShowAuthModal(false);
  };

  // Called when user logs in or is approved from Supabase
  const handleUserAuthenticated = async (dbUser) => {
    const cleanEmail = dbUser.email?.toLowerCase().trim();

    // Always fetch the freshest progress from Supabase (dbUser.progress may be stale from login query)
    let cloudProgress = null;
    const fetchId = dbUser.id || cleanEmail;
    if (fetchId) {
      cloudProgress = await fetchUserProgressFromCloud(fetchId);
    }
    // Fallback: use progress embedded in login response if cloud fetch failed
    if (!cloudProgress && dbUser.progress) {
      cloudProgress = dbUser.progress;
    }

    const restoredBookmarks = cloudProgress?.bookmarkedQuestions || [];
    const restoredStats = cloudProgress?.stats || {
      correct: 0,
      total: 0,
      streak: 0,
      maxStreak: 0,
      topicStats: {},
    };
    const restoredRepeats = (cloudProgress?.repeatQueue || []).map((cr) => ({ ...cr, ...getFreshQuestion(cr) }));
    const restoredUpcoming = (cloudProgress?.upcomingRepeats || []).map((cr) => ({ ...cr, ...getFreshQuestion(cr) }));
    const restoredHistory = cloudProgress?.questionHistory || [];

    const activeUser = {
      id: dbUser.id || `user_${Date.now()}`,
      name: dbUser.name || 'Aspirant',
      email: dbUser.email || cleanEmail,
      avatar: cloudProgress?.avatar || (dbUser.name?.[0] || 'U').toUpperCase(),
      createdAt: dbUser.created_at ? new Date(dbUser.created_at).getTime() : Date.now(),
      stats: restoredStats,
      bookmarkedQuestions: restoredBookmarks,
      repeatQueue: restoredRepeats,
      upcomingRepeats: restoredUpcoming,
      questionHistory: restoredHistory,
      learnedQuestions: cloudProgress?.learnedQuestions || [],
      solvedQuestions: cloudProgress?.solvedQuestions || [],
      repeatTarget: cloudProgress?.repeatTarget || 3,
      progressResetAt: cloudProgress?.progressResetAt || null,
    };

    // Store only auth session in localStorage (NO progress data)
    localStorage.setItem('psc_active_user_id', activeUser.id);
    localStorage.setItem(
      'psc_auth_user',
      JSON.stringify({
        id: activeUser.id,
        name: activeUser.name,
        email: activeUser.email,
        avatar: activeUser.avatar,
        isAdmin: activeUser.isAdmin || false,
      })
    );
    try {
      localStorage.setItem(`psc_cached_progress_${activeUser.id}`, JSON.stringify(activeUser));
    } catch {}
    try {
      localStorage.removeItem('psc_malayalam_users');
    } catch {}

    setUsers([activeUser]);
    approveUser(activeUser.id);
    setActiveUserId(activeUser.id);
    setShowAuthModal(false);
    setViewMode('blueprint');
    setCloudSyncStatus('synced');
    setTimeout(() => setCloudSyncStatus('idle'), 2500);
  };

  const handleAdminAuthenticated = async () => {
    setAdminUnlocked(true);
    const adminEmail = 'crazyaneeshus007@gmail.com';
    setCloudSyncStatus('syncing');
    const cloudProgress = await fetchUserProgressFromCloud(adminEmail);
    const restoredStats = cloudProgress?.stats || { correct: 0, total: 0, streak: 0, maxStreak: 0, topicStats: {} };
    const restoredBookmarks = cloudProgress?.bookmarkedQuestions || [];
    const restoredLearned = cloudProgress?.learnedQuestions || [];
    const restoredSolved = cloudProgress?.solvedQuestions || [];
    const restoredRepeats = (cloudProgress?.repeatQueue || []).map((item) => ({ ...item, ...getFreshQuestion(item) }));
    const restoredUpcoming = (cloudProgress?.upcomingRepeats || []).map((item) => ({ ...item, ...getFreshQuestion(item) }));
    const restoredHistory = cloudProgress?.questionHistory || [];

    const adminUser = {
      id: '0da821a4-e665-4907-bb81-d058eb83b939',
      name: 'Aneesh (Admin)',
      email: adminEmail,
      isAdmin: true,
      avatar: cloudProgress?.avatar || 'A',
      createdAt: Date.now(),
      stats: restoredStats,
      bookmarkedQuestions: restoredBookmarks,
      repeatQueue: restoredRepeats,
      upcomingRepeats: restoredUpcoming,
      questionHistory: restoredHistory,
      learnedQuestions: restoredLearned,
      solvedQuestions: restoredSolved,
      repeatTarget: cloudProgress?.repeatTarget || 3,
      progressResetAt: cloudProgress?.progressResetAt || null,
    };

    localStorage.setItem('psc_active_user_id', adminUser.id);
    localStorage.setItem(
      'psc_auth_user',
      JSON.stringify({
        id: adminUser.id,
        name: adminUser.name,
        email: adminUser.email,
        avatar: adminUser.avatar,
        isAdmin: true,
      })
    );
    try {
      localStorage.setItem(`psc_cached_progress_${adminUser.id}`, JSON.stringify(adminUser));
    } catch {}

    approveUser(adminUser.id);
    setUsers([adminUser]);
    setActiveUserId(adminUser.id);
    setShowAuthModal(false);
    setViewMode('admin');
    setCloudSyncStatus('synced');
    setTimeout(() => setCloudSyncStatus('idle'), 2500);
  };

  // Called from InviteGate after code validated
  const handleInviteCodeValid = (codeObj) => {
    setPendingInviteCode(codeObj);
    setShowInviteGate(false);
    setShowAuthModal(true);
  };

  const handleCreateUser = (newUser) => {
    if (pendingInviteCode) {
      consumeInviteCode(pendingInviteCode.id, newUser.name);
      setPendingInviteCode(null);
    }
    approveUser(newUser.id);
    const updatedUsers = [...users, newUser];
    persistUsers(updatedUsers);
    setActiveUserId(newUser.id);
    localStorage.setItem('psc_active_user_id', newUser.id);
    setShowAuthModal(false);
    setShowInviteGate(false);
  };

  const handleRevokeUserFromAdmin = (userId) => {
    revokeUser(userId);
    // If the active user is being revoked, sign them out
    if (activeUserId === userId) {
      setActiveUserId(null);
      localStorage.removeItem('psc_active_user_id');
    }
  };

  const handleDeleteUserFromAdmin = (userId) => {
    revokeUser(userId);
    const updated = users.filter(u => u.id !== userId);
    persistUsers(updated);
    if (activeUserId === userId) {
      setActiveUserId(null);
      localStorage.removeItem('psc_active_user_id');
    }
  };

  const handleUpdateUser = (updatedUser) => {
    const target = updatedUser.repeatTarget ? Number(updatedUser.repeatTarget) : 3;
    // When repeatTarget is updated, immediately cap any existing repeat items so they respect the new target
    const adjustedUpcoming = (updatedUser.upcomingRepeats || []).map(r => ({
      ...r,
      remainingRepeats: r.remainingRepeats != null ? Math.min(r.remainingRepeats, target) : target
    }));
    const adjustedQueue = (updatedUser.repeatQueue || []).map(r => ({
      ...r,
      remainingRepeats: r.remainingRepeats != null ? Math.min(r.remainingRepeats, target) : target
    }));

    const finalUser = {
      ...updatedUser,
      repeatTarget: target,
      upcomingRepeats: adjustedUpcoming,
      repeatQueue: adjustedQueue
    };

    const updated = users.map(u => u.id === finalUser.id ? finalUser : u);
    persistUsers(updated);
  };

  const handleResetProgress = (userId) => {
    const resetTimestamp = new Date().toISOString();
    const updated = users.map(u => {
      if (u.id === userId) {
        return {
          ...u,
          stats: { correct: 0, total: 0, streak: 0, maxStreak: 0, topicStats: {} },
          repeatQueue: [],
          upcomingRepeats: [],
          questionHistory: [],
          learnedQuestions: [],
          solvedQuestions: [],
          progressResetAt: resetTimestamp
        };
      }
      return u;
    });
    roundRobinIndexRef.current = 0;
    try {
      localStorage.removeItem(`psc_rr_idx_${activeSubject}`);
    } catch {
      // ignore
    }
    persistUsers(updated, true);
  };

  const handleResetTopicProgress = (userId, topicId, subject) => {
    const updated = users.map(u => {
      if (u.id === userId) {
        const tStat = u.stats?.topicStats?.[topicId] || { correct: 0, total: 0 };
        const newCorrect = Math.max(0, (u.stats?.correct || 0) - (tStat.correct || 0));
        const newTotal = Math.max(0, (u.stats?.total || 0) - (tStat.total || 0));

        const newTopicStats = { ...(u.stats?.topicStats || {}) };
        delete newTopicStats[topicId];

        const isTopicMatch = (q) => {
          if (!q) return false;
          if (subject === 'current_affairs') {
            if (topicId === 'all') return true;
            const caTopic = CURRENT_AFFAIRS_TOPICS.find(t => t.id === topicId);
            if (caTopic && caTopic.qp_code) {
              return q.qp_code === caTopic.qp_code;
            }
            return q.category === topicId || q.topic === topicId;
          }
          if (subject === 'my_notes') {
            if (String(topicId).startsWith('scert_') && !scertIncludeMaths && isMathsQuestion(q)) return false;
            return q.topic === topicId;
          }
          if (subject === 'english' || subject === 'pyq') {
            if (subject === 'pyq' && String(topicId).startsWith('qp:')) {
              if (!pyqPaperIncludeMaths && isMathsQuestion(q)) return false;
              return q.qp_code === String(topicId).slice(3);
            }
            return q.topic === topicId;
          }
          const aliases = MALAYALAM_TOPIC_ALIASES[topicId] || [topicId];
          return aliases.includes(q.topic);
        };

        const subjectBank = subject === 'english'
          ? ENGLISH_QUESTION_BANK
          : subject === 'pyq'
          ? PYQ_QUESTION_BANK
          : subject === 'current_affairs'
          ? CURRENT_AFFAIRS_QUESTION_BANK
          : QUESTION_BANK;
        const topicQuestionIds = new Set(subjectBank.filter(isTopicMatch).map(q => q.id));

        // Repeat items are flat question objects; history/learned/solved are plain ID lists
        const newRepeatQueue = (u.repeatQueue || []).filter(q => !isTopicMatch(getFreshQuestion(q)));
        const newUpcoming = (u.upcomingRepeats || []).filter(item => !isTopicMatch(getFreshQuestion(item)));
        const newHistory = (u.questionHistory || []).filter(id => !topicQuestionIds.has(id));
        const newLearned = (u.learnedQuestions || []).filter(id => !topicQuestionIds.has(id));
        const newSolved = (u.solvedQuestions || []).filter(id => !topicQuestionIds.has(id));

        return {
          ...u,
          stats: {
            ...u.stats,
            correct: newCorrect,
            total: newTotal,
            topicStats: newTopicStats
          },
          repeatQueue: newRepeatQueue,
          upcomingRepeats: newUpcoming,
          questionHistory: newHistory,
          learnedQuestions: newLearned,
          solvedQuestions: newSolved
        };
      }
      return u;
    });
    persistUsers(updated, true);
  };

  const handleDeleteAccount = (userId) => {
    const updated = users.filter(u => u.id !== userId);
    persistUsers(updated);
    if (activeUserId === userId) {
      const nextUser = updated[0] || null;
      const nextId = nextUser ? nextUser.id : null;
      setActiveUserId(nextId);
      if (nextId) {
        localStorage.setItem('psc_active_user_id', nextId);
      } else {
        localStorage.removeItem('psc_active_user_id');
      }
    }
    setShowProfileModal(false);
  };

  // Request Confirmation Handlers using custom themed popup
  const handleRequestResetTopic = (topic) => {
    const { solved } = getTopicCounts(topic.id);
    setConfirmDialog({
      isOpen: true,
      title: 'Reset Topic Progress',
      highlight: `${topic.icon} ${topic.name}`,
      message: 'Are you sure you want to reset your progress for this topic?',
      details: solved > 0 
        ? `This will clear your ${solved} solved questions for this topic and reset progress back to 0.`
        : 'This will reset this topic\'s progress and mistake history back to 0.',
      confirmText: 'Reset Topic',
      cancelText: 'Cancel',
      icon: '↺',
      variant: 'warning',
      onConfirm: () => {
        handleResetTopicProgress(activeUserId, topic.id, activeSubject);
      }
    });
  };

  const handleRequestResetAllProgress = (userId) => {
    const targetUser = users.find(u => u.id === userId) || currentUser;
    setConfirmDialog({
      isOpen: true,
      title: 'Reset All Practice Progress',
      highlight: `Aspirant: ${targetUser?.name || 'Aspirant'}`,
      message: 'Are you sure you want to reset ALL practice progress across all topics and subjects?',
      details: 'This will reset your overall score to 0, clear all topic progress bars, and empty your mistake repeat queues.',
      confirmText: 'Reset All Progress',
      cancelText: 'Cancel',
      icon: '🔄',
      variant: 'danger',
      onConfirm: () => {
        handleResetProgress(userId);
      }
    });
  };

  const handleRequestDeleteAccount = (userId) => {
    const targetUser = users.find(u => u.id === userId) || currentUser;
    setConfirmDialog({
      isOpen: true,
      title: 'Delete Aspirant Profile',
      highlight: `Profile: ${targetUser?.name || 'Aspirant'}`,
      message: `Are you sure you want to permanently delete profile "${targetUser?.name || 'Aspirant'}"?`,
      details: 'All practice statistics, accuracy history, and saved data will be permanently removed.',
      confirmText: 'Delete Profile',
      cancelText: 'Cancel',
      icon: '🗑️',
      variant: 'danger',
      onConfirm: () => {
        handleDeleteAccount(userId);
      }
    });
  };

  const handleSwitchAccount = () => {
    setShowProfileModal(false);
    setShowAuthModal(true);
  };

  const handleLogout = () => {
    setActiveUserId(null);
    localStorage.removeItem('psc_active_user_id');
    localStorage.removeItem('psc_auth_user');
    try {
      localStorage.removeItem('psc_malayalam_users');
    } catch {}
    localStorage.removeItem('psc_pending_verification_email');
    localStorage.removeItem('psc_pending_verification_name');
    setUsers([]);
    adminLogout();
    setAdminUnlocked(false);
    setViewMode('blueprint');
    setShowProfileModal(false);
    setShowAuthModal(true);
  };

  const handleSwitchSubject = (subject) => {
    setActiveSubject(subject);
    localStorage.setItem('psc_active_subject', subject);
    const defaultTopic = (subject === 'pyq' && pyqViewMode === 'paper')
      ? ((PYQ_PAPER_TOPICS_BY_YEAR[selectedYear] || [])[0]?.id || 'all')
      : subject === 'my_notes'
      ? (MY_NOTES_TOPICS[0]?.id || 'my_notes_glorious_rev')
      : 'all';
    setSelectedTopic(defaultTopic);
    setIsRepeatOnlyMode(false);
    setTopicDropdownOpen(false);
    setMobileSidebarOpen(false);
    setQuestionHistoryStack([]);
    setHistoryPointer(-1);
    if (subject === 'my_notes') {
      setViewMode('revision');
    } else {
      setViewMode('subject');
    }
  };

  const handleSelectPyqMode = (mode, yearOverride = selectedYear, showSubjectProgress = true) => {
    setPyqViewMode(mode);
    localStorage.setItem('psc_pyq_view_mode', mode);
    setActiveSubject('pyq');
    localStorage.setItem('psc_active_subject', 'pyq');
    setIsRepeatOnlyMode(false);
    setQuestionHistoryStack([]);
    setHistoryPointer(-1);

    const papersForYear = PYQ_PAPER_TOPICS_BY_YEAR[yearOverride] || [];
    if (mode === 'paper') {
      const isCurrentValidPaper = papersForYear.some(p => p.id === selectedTopic);
      const nextPaperId = isCurrentValidPaper ? selectedTopic : (papersForYear[0]?.id || 'all');
      setSelectedTopic(nextPaperId);
    } else {
      if (String(selectedTopic).startsWith('qp:')) {
        setSelectedTopic('all');
      }
    }
    if (showSubjectProgress) {
      setViewMode('subject');
    }
  };

  const handleChooseTopic = (subject, topicId) => {
    setActiveSubject(subject);
    localStorage.setItem('psc_active_subject', subject);
    if (subject === 'pyq') {
      const nextPyqMode = String(topicId).startsWith('qp:') ? 'paper' : 'topic';
      if (pyqViewMode !== nextPyqMode) {
        setPyqViewMode(nextPyqMode);
        localStorage.setItem('psc_pyq_view_mode', nextPyqMode);
      }
    }
    setSelectedTopic(topicId);
    setQuestionHistoryStack([]);
    setHistoryPointer(-1);
    if (topicId === 'all') {
      try {
        const saved = parseInt(localStorage.getItem(`psc_rr_idx_${subject}`), 10);
        roundRobinIndexRef.current = Number.isNaN(saved) ? 0 : saved;
      } catch {
        roundRobinIndexRef.current = 0;
      }
    }
    setViewMode('quiz');
    setIsRepeatOnlyMode(false);
    setTopicDropdownOpen(false);
    setMobileSidebarOpen(false);
  };

  const handleSelectSubjectTopic = (subject, topicId) => {
    handleChooseTopic(subject, topicId);
  };

  const handleStartPracticeFromBlueprint = (subject, topicId) => {
    handleChooseTopic(subject, topicId);
  };

  const handleStartMockFromBlueprint = () => {
    setPreviousViewMode(viewMode);
    setViewMode('mock');
  };

  // Stats & repeat queues for current active user
  const userStats = currentUser?.stats || { correct: 0, total: 0, streak: 0, maxStreak: 0, topicStats: {} };
  const userRepeatQueue = currentUser?.repeatQueue || [];
  const userUpcomingRepeats = currentUser?.upcomingRepeats || [];
  const userHistory = currentUser?.questionHistory || [];
  // Topic progress counts only questions explicitly marked as learned.
  const userSolvedSet = new Set(currentUser?.learnedQuestions || []);

  // Bookmarked questions tracking
  const userBookmarks = currentUser?.bookmarkedQuestions || [];
  const isCurrentBookmarked = currentQuestion ? userBookmarks.includes(currentQuestion.id) : false;

  const handleToggleBookmark = (qId = currentQuestion?.id) => {
    if (!qId || !currentUser) return;
    const isBookmarked = userBookmarks.includes(qId);
    const updatedBookmarks = isBookmarked
      ? userBookmarks.filter(id => id !== qId)
      : [...userBookmarks, qId];

    const updated = users.map(u => {
      if (u.id === activeUserId) {
        return {
          ...u,
          bookmarkedQuestions: updatedBookmarks
        };
      }
      return u;
    });

    persistUsers(updated);
  };

  const handleClearAllBookmarks = () => {
    if (!currentUser) return;
    const updated = users.map(u => {
      if (u.id === activeUserId) {
        return {
          ...u,
          bookmarkedQuestions: []
        };
      }
      return u;
    });
    persistUsers(updated);
  };

  const handleOpenBookmarks = () => {
    if (viewMode === 'bookmarks') {
      setViewMode(previousViewMode || 'blueprint');
    } else {
      setPreviousViewMode(viewMode === 'bookmarks' ? 'blueprint' : viewMode);
      setViewMode('bookmarks');
    }
  };

  const handleOpenRetrain = () => {
    if (viewMode === 'retrain') {
      setViewMode(previousViewMode || 'blueprint');
    } else {
      setPreviousViewMode(viewMode === 'retrain' ? 'blueprint' : viewMode);
      setViewMode('retrain');
    }
  };

  const handleOpenReview = () => {
    if (viewMode === 'review') {
      setViewMode(previousViewMode || 'blueprint');
    } else {
      setPreviousViewMode(viewMode === 'review' ? 'blueprint' : viewMode);
      setViewMode('review');
    }
  };

  const handleSendToReviewQueue = (question) => {
    if (!currentUser || !question) return;
    const qId = question.id;
    const freshQ = getFreshQuestion(question);
    const repeatItem = {
      ...freshQ,
      id: qId,
      difficulty: 'hard',
      remainingRepeats: userRepeatTarget,
      minAvailableAt: (currentUser?.stats?.total || 0) + 2
    };
    let updatedRepeatQueue = [...(currentUser?.repeatQueue || [])];
    if (!updatedRepeatQueue.some(item => item.id === qId)) {
      updatedRepeatQueue.push(repeatItem);
    } else {
      updatedRepeatQueue = updatedRepeatQueue.map(item => item.id === qId ? repeatItem : item);
    }
    let updatedUpcoming = [...(currentUser?.upcomingRepeats || [])];
    if (!updatedUpcoming.some(item => item.id === qId)) {
      updatedUpcoming.push(repeatItem);
    } else {
      updatedUpcoming = updatedUpcoming.map(item => item.id === qId ? repeatItem : item);
    }
    const updatedLearned = (currentUser?.learnedQuestions || []).filter(id => id !== qId);
    const updated = users.map(u => {
      if (u.id === activeUserId) {
        return {
          ...u,
          repeatQueue: updatedRepeatQueue,
          upcomingRepeats: updatedUpcoming,
          learnedQuestions: updatedLearned
        };
      }
      return u;
    });
    persistUsers(updated);
  };

  const getBookmarkedQuestionsList = () => {
    return userBookmarks.map(id => {
      const qPyq = PYQ_QUESTION_BANK.find(q => q.id === id);
      if (qPyq) return { ...qPyq, subject: qPyq.subject || 'pyq' };
      const qCa = CURRENT_AFFAIRS_QUESTION_BANK.find(q => q.id === id);
      if (qCa) return { ...qCa, subject: qCa.subject || 'current_affairs' };
      const qMal = QUESTION_BANK.find(q => q.id === id);
      if (qMal) return { ...qMal, subject: qMal.subject || 'malayalam' };
      const qEng = ENGLISH_QUESTION_BANK.find(q => q.id === id);
      if (qEng) return { ...qEng, subject: qEng.subject || 'english' };
      return null;
    }).filter(Boolean);
  };

  const bookmarkedList = getBookmarkedQuestionsList();

  // Close year dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (sidebarYearDropdownRef.current && !sidebarYearDropdownRef.current.contains(e.target)) {
        setSidebarYearDropdownOpen(false);
      }
    };
    if (sidebarYearDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [sidebarYearDropdownOpen]);

  // Close CA dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (sidebarCaDropdownRef.current && !sidebarCaDropdownRef.current.contains(e.target)) {
        setSidebarCaDropdownOpen(false);
      }
    };
    if (sidebarCaDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [sidebarCaDropdownOpen]);

  // Filter mistake queue by current subject
  const currentSubjectRepeatQueue = userRepeatQueue.filter(q => {
    if (activeSubject === 'english') {
      return ENGLISH_QUESTION_BANK.some(eq => eq.id === q.id) || String(q.id).startsWith('eng_');
    } else if (activeSubject === 'current_affairs') {
      return CURRENT_AFFAIRS_QUESTION_BANK.some(cq => cq.id === q.id) || String(q.id).startsWith('ca_');
    } else if (activeSubject === 'pyq') {
      return PYQ_QUESTION_BANK.some(pq => pq.id === q.id) || String(q.id).startsWith('pyq_');
    } else if (activeSubject === 'my_notes') {
      return MY_NOTES_QUESTION_BANK.some(nq => nq.id === q.id) || String(q.id).startsWith('note_q_');
    } else {
      return QUESTION_BANK.some(mq => mq.id === q.id);
    }
  });

  // Maths / Simple Arithmetic / Mental Ability detection for PYQ papers and SCERT
  const isMathsQuestion = (question) => {
    if (!question) return false;
    if (question.is_maths || question.is_arithmetic) return true;
    const t = String(question.topic || '').trim().toLowerCase();
    const st = String(question.sub_topic || '').trim().toLowerCase();
    const qid = String(question.id || '').trim().toLowerCase();
    if (t === 'pq_maths' || t === 'pq_arithmetic' || t === 'pq_mental_ability' || t === 'pq_simple_arithmetic' || t === 'pq_quantitative_aptitude' || t === 'mensuration') {
      return true;
    }
    if (t.includes('math') || t.includes('arithmetic') || t.includes('mental ability') || t.includes('quantitative') || t.includes('mensuration')) {
      return true;
    }
    if (st.includes('arithmetic') || st.includes('numerical')) {
      return true;
    }
    if (qid.includes('_num_') && !st.includes('matching')) {
      return true;
    }
    return false;
  };

  // Topic matching uses the module-level MALAYALAM_TOPIC_ALIASES (one topic per question)

  const matchesTopic = (question, targetTopicId, subject = activeSubject) => {
    if (!question) return false;
    if (targetTopicId === 'all') {
      if (subject === 'pyq') {
        return !isMathsQuestion(question);
      }
      if (subject === 'my_notes' && !scertIncludeMaths) {
        return !isMathsQuestion(question);
      }
      return true;
    }
    if (subject === 'my_notes') {
      if (String(targetTopicId).startsWith('scert_') && !scertIncludeMaths && isMathsQuestion(question)) {
        return false;
      }
      return question.topic === targetTopicId;
    }
    if (subject === 'current_affairs') {
      const caTopic = CURRENT_AFFAIRS_TOPICS.find(t => t.id === targetTopicId);
      if (caTopic && caTopic.qp_code) {
        return question.qp_code === caTopic.qp_code;
      }
      return question.category === targetTopicId || question.topic === targetTopicId;
    }
    if (subject === 'english' || subject === 'pyq') {
      if (subject === 'pyq' && String(targetTopicId).startsWith('qp:')) {
        if (!pyqPaperIncludeMaths && isMathsQuestion(question)) {
          return false;
        }
        return question.qp_code === String(targetTopicId).slice(3);
      }
      if (subject === 'pyq') {
        if (targetTopicId === 'pq_history') return ['pq_kerala_history', 'pq_indian_history', 'pq_world_history'].includes(question.topic);
        if (targetTopicId === 'pq_geography') return ['pq_basic_geography', 'pq_indian_geography', 'pq_kerala_geography'].includes(question.topic);
        if (targetTopicId === 'pq_science') return ['pq_biology', 'pq_physics', 'pq_chemistry'].includes(question.topic);
        if (targetTopicId === 'pq_arts_sports') return ['pq_arts_culture', 'pq_sports', 'pq_literature_cinema'].includes(question.topic);
        if (targetTopicId === 'pq_maths') return ['pq_arithmetic', 'pq_mental_ability'].includes(question.topic);
        if (targetTopicId === 'pq_english') return ['pq_english_grammar', 'pq_english_vocabulary'].includes(question.topic);
      }
      return question.topic === targetTopicId;
    }
    if (targetTopicId === 'samasam') {
      return question.topic === 'ghadakapadam'
        && (String(question.id).startsWith('sam_') || String(question.question).includes('സമാസ'));
    }
    if (targetTopicId === 'ghadakapadam') {
      return question.topic === 'ghadakapadam'
        && !String(question.id).startsWith('sam_')
        && !String(question.question).includes('സമാസ');
    }
    const aliases = MALAYALAM_TOPIC_ALIASES[targetTopicId] || [targetTopicId];
    return aliases.includes(question.topic);
  };

  const getTopicCounts = (topicId) => {
    const bank = activeSubject === 'pyq'
      ? (selectedYear === 'all'
          ? currentQuestionBank
          : currentQuestionBank.filter(q => q.year === selectedYear || String(q.id || '').includes(`_${selectedYear}_`)))
      : currentQuestionBank;
    const topicQuestions = topicId === 'all'
      ? (activeSubject === 'pyq' ? bank.filter(q => !isMathsQuestion(q)) : bank)
      : bank.filter(q => matchesTopic(q, topicId));
    const total = topicQuestions.length;
    // Count each question only once, and only if it was answered correctly
    const solved = topicQuestions.filter(q => userSolvedSet.has(q.id)).length;
    return { solved, total };
  };

  const dashboardTopicProgress = useMemo(() => {
    const learnedQuestions = new Set(currentUser?.learnedQuestions || []);
    const groups = [
      { subject: 'malayalam', topics: SYLLABUS_TOPICS, bank: QUESTION_BANK },
      { subject: 'english', topics: ENGLISH_SYLLABUS_TOPICS, bank: ENGLISH_QUESTION_BANK },
      {
        subject: 'current_affairs',
        topics: [
          CURRENT_AFFAIRS_TOPICS[0],
          ...(caViewMode === 'month' ? CURRENT_AFFAIRS_MONTH_TOPICS : CURRENT_AFFAIRS_SUBJECT_TOPICS)
        ],
        bank: CURRENT_AFFAIRS_QUESTION_BANK
      },
      { subject: 'pyq', topics: PYQ_TOPICS, bank: PYQ_QUESTION_BANK },
      { subject: 'my_notes', topics: MY_NOTES_TOPICS, bank: MY_NOTES_QUESTION_BANK }
    ];

    return Object.fromEntries(groups.map(({ subject, topics, bank }) => [
      subject,
      topics
        .filter(topic => topic.id !== 'all')
        .map(topic => {
          const questions = bank.filter(question => matchesTopic(question, topic.id, subject));
          const learned = questions.filter(question => learnedQuestions.has(question.id)).length;
          return {
            id: topic.id,
            name: topic.name,
            total: questions.length,
            learned,
            percent: questions.length > 0 ? Math.round((learned / questions.length) * 100) : 0
          };
        })
        .filter(topic => topic.total > 0)
    ]));
  }, [currentUser?.learnedQuestions, scertIncludeMaths, caViewMode]);

  const subjectPageProgress = useMemo(() => {
    const learnedQuestions = new Set(currentUser?.learnedQuestions || []);
    const yearBank = activeSubject === 'pyq' && selectedYear !== 'all'
      ? currentQuestionBank.filter(question =>
          question.year === selectedYear || String(question.id || '').includes(`_${selectedYear}_`)
        )
      : currentQuestionBank;
    const availableQuestions = yearBank.filter(question =>
      matchesTopic(question, 'all', activeSubject)
    );
    const topics = currentSyllabusTopics
      .filter(topic => topic.id !== 'all')
      .map(topic => {
        const questions = yearBank.filter(question =>
          matchesTopic(question, topic.id, activeSubject)
        );
        const learned = questions.filter(question => learnedQuestions.has(question.id)).length;
        return {
          id: topic.id,
          name: topic.name,
          total: questions.length,
          learned,
          percent: questions.length > 0 ? Math.round((learned / questions.length) * 100) : 0
        };
      })
      .filter(topic => topic.total > 0);

    return {
      topics,
      learnedQuestions: availableQuestions.filter(question => learnedQuestions.has(question.id)).length,
      totalQuestions: availableQuestions.length,
      completedTopics: topics.filter(topic => topic.percent === 100).length
    };
  }, [
    activeSubject,
    currentQuestionBank,
    currentSyllabusTopics,
    currentUser?.learnedQuestions,
    selectedYear,
    scertIncludeMaths,
    pyqPaperIncludeMaths
  ]);

  const isInActiveSubject = (qId) => {
    if (activeSubject === 'english') return ENGLISH_QUESTION_BANK.some(eq => eq.id === qId) || String(qId).startsWith('eng_');
    if (activeSubject === 'my_notes') {
      return MY_NOTES_QUESTION_BANK.some(nq => nq.id === qId) || String(qId).startsWith('note_q_');
    }
    if (activeSubject === 'current_affairs') {
      return CURRENT_AFFAIRS_QUESTION_BANK.some(cq => cq.id === qId) || String(qId).startsWith('ca_');
    }
    if (activeSubject === 'pyq') {
      return PYQ_QUESTION_BANK.some(pq => pq.id === qId) || String(qId).startsWith('pyq_');
    }
    return QUESTION_BANK.some(mq => mq.id === qId);
  };

  const matchesYearFilter = (q) =>
    activeSubject !== 'pyq' || selectedYear === 'all' || q?.year === selectedYear || String(q?.id || '').includes(`_${selectedYear}_`);

  const getPaperQuestionNumber = (q) => {
    const m = String(q?.id || '').match(/_q?(\d+)$/);
    return m ? parseInt(m[1], 10) : 9999;
  };

  const getFilteredPool = (repeatQueueList = userRepeatQueue) => {
    let pool;
    if (isRepeatOnlyMode) {
      pool = repeatQueueList.filter(q => isInActiveSubject(q.id));
      if (activeSubject === 'pyq') {
        if (selectedTopic === 'all') {
          pool = pool.filter(q => !isMathsQuestion(q));
        } else if (String(selectedTopic).startsWith('qp:')) {
          pool = pool.filter(q => matchesTopic(q, selectedTopic));
        }
      } else if (activeSubject === 'my_notes') {
        if (!scertIncludeMaths && (selectedTopic === 'all' || String(selectedTopic).startsWith('scert_'))) {
          pool = pool.filter(q => !isMathsQuestion(q));
        }
      }
    } else if (selectedTopic === 'all') {
      pool = activeSubject === 'pyq'
        ? currentQuestionBank.filter(q => !isMathsQuestion(q))
        : (activeSubject === 'my_notes' && !scertIncludeMaths
            ? currentQuestionBank.filter(q => !isMathsQuestion(q))
            : [...currentQuestionBank]);
    } else {
      pool = currentQuestionBank.filter(q => matchesTopic(q, selectedTopic));
    }
    const yearFiltered = pool.filter(matchesYearFilter);
    if (activeSubject === 'pyq' && String(selectedTopic).startsWith('qp:')) {
      return [...yearFiltered].sort((a, b) => getPaperQuestionNumber(a) - getPaperQuestionNumber(b));
    }
    return yearFiltered;
  };

  const pickSequentialPaperQuestion = (candidatePool, fullPool, currentId) => {
    if (!candidatePool || candidatePool.length === 0) return null;
    if (!currentId || !fullPool || fullPool.length === 0) return candidatePool[0];
    const currentQnNum = getPaperQuestionNumber({ id: currentId });
    const nextInOrder = candidatePool.find(q => getPaperQuestionNumber(q) > currentQnNum);
    return nextInOrder || candidatePool[0];
  };

  // Selects questions in balanced round-robin rotation across all topics in the syllabus
  const pickRoundRobinQuestion = (candidatePool) => {
    if (!candidatePool || candidatePool.length === 0) return null;
    const availableTopics = currentSyllabusTopics.filter(t =>
      t.id !== 'all' && (activeSubject !== 'pyq' || t.id !== 'pq_maths')
    );
    if (availableTopics.length === 0) {
      const randIndex = Math.floor(Math.random() * candidatePool.length);
      return candidatePool[randIndex];
    }

    const totalTopics = availableTopics.length;
    let startIndex = roundRobinIndexRef.current;
    if (typeof startIndex !== 'number' || startIndex < 0 || startIndex >= totalTopics) {
      try {
        const saved = parseInt(localStorage.getItem(`psc_rr_idx_${activeSubject}`), 10);
        startIndex = !Number.isNaN(saved) && saved >= 0 && saved < totalTopics ? saved : 0;
      } catch {
        startIndex = 0;
      }
    }

    // Search cyclically for the next topic that has candidate questions
    for (let offset = 0; offset < totalTopics; offset++) {
      const topicIndex = (startIndex + offset) % totalTopics;
      const topicCandidate = availableTopics[topicIndex];
      const matchingQuestions = candidatePool.filter(q => matchesTopic(q, topicCandidate.id));

      if (matchingQuestions.length > 0) {
        // Advance cursor to the next topic for subsequent turns
        const nextIndex = (topicIndex + 1) % totalTopics;
        roundRobinIndexRef.current = nextIndex;
        try {
          localStorage.setItem(`psc_rr_idx_${activeSubject}`, String(nextIndex));
        } catch {
          // ignore storage error
        }
        const randInTopic = Math.floor(Math.random() * matchingQuestions.length);
        return matchingQuestions[randInTopic];
      }
    }

    // Fallback if no topic matched specifically
    const randFallback = Math.floor(Math.random() * candidatePool.length);
    return candidatePool[randFallback];
  };

  // overrideUsers: pass the freshly-updated users array when calling right after persistUsers(),
  // so this function never overwrites the just-saved state with stale data.
  // reviewMode: allow re-practising already completed questions once a topic is finished.
  const loadNextQuestion = ({ overrideUsers = null, reviewMode = null, clearHistory = false } = {}) => {
    // If user is currently reviewing an earlier question in history, advance forward towards current
    if (!clearHistory && historyPointer >= 0 && historyPointer < questionHistoryStack.length - 1) {
      const nextPointer = historyPointer + 1;
      const nextSnapshot = questionHistoryStack[nextPointer];
      if (nextSnapshot && nextSnapshot.question) {
        setHistoryPointer(nextPointer);
        setCurrentQuestion(nextSnapshot.question);
        setSelectedOption(nextSnapshot.selectedOption);
        setIsAnswered(nextSnapshot.isAnswered);
        return;
      }
    }

    setIsAnswered(false);
    setSelectedOption(null);

    const baseUsers = Array.isArray(overrideUsers) ? overrideUsers : users;
    const baseUser = baseUsers.find(u => u.id === activeUserId) || currentUser;
    const upcomingList = baseUser?.upcomingRepeats || [];
    const repeatQueueList = baseUser?.repeatQueue || [];
    const historyList = baseUser?.questionHistory || [];
    const baseTotal = baseUser?.stats?.total || 0;
    const learnedSet = new Set(baseUser?.learnedQuestions || []);
    const solvedSet = new Set(baseUser?.solvedQuestions || []);
    const activeUpcomingIds = new Set(
      upcomingList.filter(r => (r.remainingRepeats ?? 1) > 0).map(r => r.id)
    );
    const currentId = clearHistory ? null : currentQuestion?.id;
    const allowReview = reviewMode ?? isTopicReviewMode;

    const pool = getFilteredPool(repeatQueueList);

    if (pool.length === 0) {
      setCurrentQuestion(null);
      return;
    }

    let nextQ = null;
    let isRepeat = false;

    if (isRepeatOnlyMode) {
      // In Mistake Queue mode: pick from the subject's repeat queue without immediate repeats
      const candidates = pool.length > 1 ? pool.filter(q => q.id !== currentId) : pool;
      const chosen = selectedTopic === 'all'
        ? pickRoundRobinQuestion(candidates)
        : candidates[Math.floor(Math.random() * candidates.length)];
      nextQ = getFreshQuestion(chosen);
      isRepeat = true;
    } else {
      // All pending repeats for this subject / topic / year (excluding questions already learned)
      const topicRepeats = upcomingList.filter(rep => {
        const freshQ = getFreshQuestion(rep);
        return isInActiveSubject(freshQ.id)
          && !learnedSet.has(freshQ.id)
          && matchesTopic(freshQ, selectedTopic)
          && matchesYearFilter(freshQ)
          && (rep.remainingRepeats ?? 1) > 0;
      });

      // Repeats that are due: passed the 5-question gap, not recent, not the current question
      const recent = historyList.slice(-5);
      const dueRepeats = topicRepeats.filter(rep =>
        (!rep.minAvailableAt || baseTotal >= rep.minAvailableAt)
        && !recent.includes(rep.id)
        && rep.id !== currentId
      );

      // Fresh questions: not yet learned and not waiting in active repeat queue
      // (Uses learnedSet as the single source of truth matching getTopicCounts & RevisionDashboard)
      const allFresh = pool.filter(q =>
        !learnedSet.has(q.id)
        && !activeUpcomingIds.has(q.id)
      );
      const nonCurrentFresh = allFresh.filter(q => q.id !== currentId);
      const freshCandidates = nonCurrentFresh.length > 0 ? nonCurrentFresh : allFresh;

      if (dueRepeats.length > 0 && (freshCandidates.length === 0 || Math.random() > 0.3)) {
        const chosenRepeat = dueRepeats[Math.floor(Math.random() * dueRepeats.length)];
        nextQ = getFreshQuestion(chosenRepeat);
        isRepeat = true;
        soundFX.playRepeatAlert();
      } else if (freshCandidates.length > 0) {
        const chosen = selectedTopic === 'all'
          ? pickRoundRobinQuestion(freshCandidates)
          : (activeSubject === 'pyq' && String(selectedTopic).startsWith('qp:'))
          ? pickSequentialPaperQuestion(freshCandidates, pool, currentId)
          : freshCandidates[Math.floor(Math.random() * freshCandidates.length)];
        nextQ = getFreshQuestion(chosen);
      } else if (topicRepeats.length > 0) {
        // No fresh questions left: finish the pending repeats (earliest due first)
        const waiting = topicRepeats.filter(r => r.id !== currentId);
        const ordered = [...(waiting.length > 0 ? waiting : topicRepeats)]
          .sort((a, b) => (a.minAvailableAt || 0) - (b.minAvailableAt || 0));
        nextQ = getFreshQuestion(ordered[0]);
        isRepeat = true;
        soundFX.playRepeatAlert();
      } else if (allowReview) {
        // Topic finished and the user chose to review it again
        const reviewPool = pool.filter(q => q.id !== currentId && !recent.includes(q.id));
        const fallback = pool.filter(q => q.id !== currentId);
        const selectionPool = reviewPool.length > 0 ? reviewPool : (fallback.length > 0 ? fallback : pool);
        const chosen = selectedTopic === 'all'
          ? pickRoundRobinQuestion(selectionPool)
          : (activeSubject === 'pyq' && String(selectedTopic).startsWith('qp:'))
          ? pickSequentialPaperQuestion(selectionPool, pool, currentId)
          : selectionPool[Math.floor(Math.random() * selectionPool.length)];
        nextQ = getFreshQuestion(chosen);
      }
      // Otherwise nextQ stays null -> "Topic Completely Mastered" screen
    }

    if (nextQ) {
      const isAuthenticKeyOrder = activeSubject === 'pyq';
      let finalOptions = [...nextQ.options];
      const correctText = typeof nextQ.answer === 'number'
        ? nextQ.options[nextQ.answer]
        : (nextQ.options.includes(nextQ.answer) ? nextQ.answer : nextQ.options[0]);
      let finalAnswer = finalOptions.indexOf(correctText);
      if (finalAnswer === -1) finalAnswer = 0;

      if (!isAuthenticKeyOrder) {
        // Randomize option order dynamically ONLY for regular syllabus practice, NOT for PYQs
        const shuffledOptions = [...nextQ.options];
        for (let i = shuffledOptions.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [shuffledOptions[i], shuffledOptions[j]] = [shuffledOptions[j], shuffledOptions[i]];
        }
        finalAnswer = shuffledOptions.indexOf(correctText);
        if (finalAnswer === -1) finalAnswer = 0;
        finalOptions = shuffledOptions;
      }

      const activeRep = upcomingList.find(r => r.id === nextQ.id)
        || repeatQueueList.find(r => r.id === nextQ.id);

      const newQuestionObj = {
        ...nextQ,
        options: finalOptions,
        answer: finalAnswer,
        isRepeat,
        repeatDifficulty: activeRep?.difficulty || nextQ.difficulty || null,
        remainingRepeats: isRepeat ? Math.min(activeRep?.remainingRepeats ?? userRepeatTarget, userRepeatTarget) : null
      };

      setCurrentQuestion(newQuestionObj);

      setQuestionHistoryStack(prev => {
        const base = clearHistory ? [] : prev;
        const newStack = [
          ...base,
          { question: newQuestionObj, selectedOption: null, isAnswered: false }
        ].slice(-60);
        setHistoryPointer(newStack.length - 1);
        return newStack;
      });

      if (baseUser) {
        const updatedHistory = [...historyList.slice(-20), nextQ.id];
        const updated = baseUsers.map(u => u.id === activeUserId ? { ...u, questionHistory: updatedHistory } : u);
        persistUsers(updated);
      }
    } else {
      setCurrentQuestion(null);
      setQuestionHistoryStack([]);
      setHistoryPointer(-1);
    }
  };

  const handleGoPrevious = () => {
    if (historyPointer > 0 && questionHistoryStack.length > 0) {
      const prevPointer = historyPointer - 1;
      const prevSnapshot = questionHistoryStack[prevPointer];
      if (prevSnapshot && prevSnapshot.question) {
        setHistoryPointer(prevPointer);
        setCurrentQuestion(prevSnapshot.question);
        setSelectedOption(prevSnapshot.selectedOption);
        setIsAnswered(prevSnapshot.isAnswered);
      }
    }
  };

  const handleGoNext = () => {
    if (historyPointer < questionHistoryStack.length - 1) {
      const nextPointer = historyPointer + 1;
      const nextSnapshot = questionHistoryStack[nextPointer];
      if (nextSnapshot && nextSnapshot.question) {
        setHistoryPointer(nextPointer);
        setCurrentQuestion(nextSnapshot.question);
        setSelectedOption(nextSnapshot.selectedOption);
        setIsAnswered(nextSnapshot.isAnswered);
      }
    } else {
      loadNextQuestion();
    }
  };

  // Load question when topic, mode, subject, year, or active user changes
  useEffect(() => {
    if (currentUser && viewMode === 'quiz') {
      setIsTopicReviewMode(false);
      setQuestionHistoryStack([]);
      setHistoryPointer(-1);
      loadNextQuestion({ reviewMode: false, clearHistory: true });
    }
  }, [selectedTopic, isRepeatOnlyMode, activeSubject, selectedYear, activeUserId, viewMode, pyqPaperIncludeMaths, scertIncludeMaths]);

  // Reset scroll to top whenever a new question is loaded so the question is never stuck at previous bottom
  useEffect(() => {
    if (currentQuestion) {
      if (quizContentAreaRef.current) {
        quizContentAreaRef.current.scrollTo({ top: 0, behavior: 'instant' });
      }
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [currentQuestion?.id]);

  // When answered, smoothly reveal explanation within quizContentAreaRef without scrolling outer window
  useEffect(() => {
    if (isAnswered && feedbackCardRef.current && quizContentAreaRef.current) {
      const container = quizContentAreaRef.current;
      const feedbackEl = feedbackCardRef.current;

      const timer = setTimeout(() => {
        if (!container || !feedbackEl) return;
        const containerRect = container.getBoundingClientRect();
        const feedbackRect = feedbackEl.getBoundingClientRect();

        // If the bottom of the feedback card exceeds the visible container bottom
        if (feedbackRect.bottom > containerRect.bottom) {
          const scrollDistance = feedbackRect.bottom - containerRect.bottom + 32;
          container.scrollBy({
            top: scrollDistance,
            behavior: 'smooth'
          });
        }
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [isAnswered]);

  const handleOptionSelect = (rawOptionIndex) => {
    if (isAnswered || !currentQuestion || !currentUser || historyPointer < questionHistoryStack.length - 1) return;

    // Some questions contain the correct answer text twice; treat an identical option as the correct one
    const correctText = currentQuestion.options?.[currentQuestion.answer];
    const optionIndex = currentQuestion.options?.[rawOptionIndex] === correctText
      ? currentQuestion.answer
      : rawOptionIndex;

    setIsAnswered(true);
    setSelectedOption(optionIndex);

    setQuestionHistoryStack(prev => {
      if (historyPointer >= 0 && historyPointer < prev.length) {
        const nextStack = [...prev];
        nextStack[historyPointer] = {
          ...nextStack[historyPointer],
          selectedOption: optionIndex,
          isAnswered: true
        };
        return nextStack;
      }
      return prev;
    });

    const isCorrect = optionIndex === currentQuestion.answer;

    // Find topic ID for stats
    const matchedSyllabus = currentSyllabusTopics.find(t => t.id !== 'all' && matchesTopic(currentQuestion, t.id));
    const topicIdKey = matchedSyllabus ? matchedSyllabus.id : currentQuestion.topic || 'other';

    const prevTopicStat = userStats.topicStats?.[topicIdKey] || { correct: 0, total: 0 };
    const newTopicStats = {
      ...(userStats.topicStats || {}),
      [topicIdKey]: {
        correct: isCorrect ? prevTopicStat.correct + 1 : prevTopicStat.correct,
        total: prevTopicStat.total + 1
      }
    };

    if (isCorrect) {
      soundFX.playCorrect();
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 }
      });
      const newStreak = userStats.streak + 1;

      const qId = currentQuestion.id;
      const currentTotal = (userStats.total || 0) + 1;
      let updatedUpcoming = [...userUpcomingRepeats];
      let updatedRepeatQueue = [...userRepeatQueue];
      let updatedLearned = [...(currentUser?.learnedQuestions || [])];
      const prevSolved = currentUser?.solvedQuestions || [];
      const updatedSolved = prevSolved.includes(qId) ? prevSolved : [...prevSolved, qId];

      if (currentQuestion.isRepeat) {
        // When an active repeat question is answered correctly: automatically advance repeat countdown!
        const existingRepeat = userUpcomingRepeats.find(item => item.id === qId);
        const rawRemaining = currentQuestion.remainingRepeats ?? existingRepeat?.remainingRepeats ?? userRepeatTarget;
        const prevRemaining = Math.min(rawRemaining, userRepeatTarget);
        const nextRemaining = prevRemaining > 1 ? prevRemaining - 1 : 0;

        if (nextRemaining === 0) {
          // Completed repeat target! Mastered and graduated
          updatedUpcoming = updatedUpcoming.filter(item => item.id !== qId);
          updatedRepeatQueue = updatedRepeatQueue.filter(item => item.id !== qId);
          if (!updatedLearned.includes(qId)) {
            updatedLearned.push(qId);
          }
        } else {
          const freshQ = getFreshQuestion(currentQuestion);
          const repeatItem = {
            ...freshQ,
            id: qId,
            difficulty: 'hard',
            remainingRepeats: nextRemaining,
            minAvailableAt: currentTotal + 5
          };
          updatedUpcoming = [
            ...updatedUpcoming.filter(item => item.id !== qId),
            repeatItem
          ];
          if (!updatedRepeatQueue.some(item => item.id === qId)) {
            updatedRepeatQueue.push(repeatItem);
          } else {
            updatedRepeatQueue = updatedRepeatQueue.map(item => item.id === qId ? repeatItem : item);
          }
        }
      }

      const updated = users.map(u => {
        if (u.id === activeUserId) {
          return {
            ...u,
            repeatQueue: updatedRepeatQueue,
            upcomingRepeats: updatedUpcoming,
            learnedQuestions: updatedLearned,
            solvedQuestions: updatedSolved,
            stats: {
              correct: u.stats.correct + 1,
              total: currentTotal,
              streak: newStreak,
              maxStreak: Math.max(u.stats.maxStreak || 0, newStreak),
              topicStats: newTopicStats
            }
          };
        }
        return u;
      });
      persistUsers(updated);
    } else {
      soundFX.playWrong();

      const currentTotal = (userStats.total || 0) + 1;
      const qId = currentQuestion.id;
      const freshQ = getFreshQuestion(currentQuestion);

      const repeatItem = {
        ...freshQ,
        id: qId,
        difficulty: 'hard',
        remainingRepeats: userRepeatTarget,
        minAvailableAt: currentTotal + 5
      };

      const updatedUpcoming = [
        ...userUpcomingRepeats.filter(item => item.id !== qId),
        repeatItem
      ];
      let updatedRepeatQueue = [...userRepeatQueue];
      if (!updatedRepeatQueue.some(item => item.id === qId)) {
        updatedRepeatQueue.push(repeatItem);
      } else {
        updatedRepeatQueue = updatedRepeatQueue.map(item => item.id === qId ? repeatItem : item);
      }
      const updatedLearned = (currentUser?.learnedQuestions || []).filter(id => id !== qId);
      // A wrong answer means the question is no longer counted as solved until answered correctly again
      const updatedSolved = (currentUser?.solvedQuestions || []).filter(id => id !== qId);

      const updated = users.map(u => {
        if (u.id === activeUserId) {
          return {
            ...u,
            repeatQueue: updatedRepeatQueue,
            upcomingRepeats: updatedUpcoming,
            learnedQuestions: updatedLearned,
            solvedQuestions: updatedSolved,
            stats: {
              ...u.stats,
              total: currentTotal,
              streak: 0,
              topicStats: newTopicStats
            }
          };
        }
        return u;
      });
      persistUsers(updated);
    }
  };

  // Difficulty Selection (Easy, Medium, Hard)
  const handleDifficultySelect = (difficulty) => {
    if (!currentQuestion || !currentUser) return;
    if (difficulty === 'easy' && (
      currentQuestion.isRepeat
      || !isAnswered
      || selectedOption !== currentQuestion.answer
    )) return;

    const currentTotal = userStats.total || 0;
    const qId = currentQuestion.id;
    const freshQ = getFreshQuestion(currentQuestion);

    const existingRepeat = userUpcomingRepeats.find(item => item.id === qId);

    let updatedUpcoming = [...userUpcomingRepeats];
    let updatedRepeatQueue = [...userRepeatQueue];
    let updatedLearned = [...(currentUser?.learnedQuestions || [])];

    let updatedSolved = [...(currentUser?.solvedQuestions || [])];

    if (difficulty === 'easy') {
      // Find current question ID and any identical/duplicate sister question IDs in the bank
      const targetIds = new Set([qId]);
      const normQText = currentQuestion?.question ? currentQuestion.question.replace(/[\s\-_–.,;:()/?!\"\'\[\]{}]+/g, '').trim() : '';
      const correctAnsText = currentQuestion?.options?.[currentQuestion.answer]?.trim()?.toLowerCase() || '';

      if (normQText && correctAnsText) {
        currentQuestionBank.forEach(q => {
          if (!q) return;
          const qNorm = (q.question || '').replace(/[\s\-_–.,;:()/?!\"\'\[\]{}]+/g, '').trim();
          const qAns = (q.options?.[q.answer] || '').trim().toLowerCase();
          if (qAns === correctAnsText && (qNorm === normQText || (qNorm.length > 15 && (qNorm.includes(normQText) || normQText.includes(qNorm))))) {
            targetIds.add(q.id);
          }
        });
      }

      // Marked as learned! Removed from repeat queues
      updatedUpcoming = updatedUpcoming.filter(item => !targetIds.has(item.id));
      updatedRepeatQueue = updatedRepeatQueue.filter(item => !targetIds.has(item.id));
      targetIds.forEach(id => {
        if (!updatedLearned.includes(id)) {
          updatedLearned.push(id);
        }
        if (!updatedSolved.includes(id)) {
          updatedSolved.push(id);
        }
      });
    } else if (difficulty === 'medium') {
      // Repeats based on target (min of 2 and userRepeatTarget)
      const prevRemaining = existingRepeat?.remainingRepeats;
      const targetMedium = Math.min(2, userRepeatTarget);
      const nextRemaining = (existingRepeat && prevRemaining > 1) ? prevRemaining - 1 : targetMedium;

      const repeatItem = {
        ...freshQ,
        id: qId,
        difficulty: 'medium',
        remainingRepeats: nextRemaining,
        minAvailableAt: currentTotal + 5
      };

      updatedUpcoming = [
        ...updatedUpcoming.filter(item => item.id !== qId),
        repeatItem
      ];
      if (!updatedRepeatQueue.some(item => item.id === qId)) {
        updatedRepeatQueue.push(repeatItem);
      } else {
        updatedRepeatQueue = updatedRepeatQueue.map(item => item.id === qId ? repeatItem : item);
      }
      updatedLearned = updatedLearned.filter(id => id !== qId);
    } else if (difficulty === 'hard') {
      // Fresh question marked Hard: schedules for userRepeatTarget repeats with min 5 question gap
      const repeatItem = {
        ...freshQ,
        id: qId,
        difficulty: 'hard',
        remainingRepeats: userRepeatTarget,
        minAvailableAt: currentTotal + 5
      };

      updatedUpcoming = [
        ...updatedUpcoming.filter(item => item.id !== qId),
        repeatItem
      ];
      if (!updatedRepeatQueue.some(item => item.id === qId)) {
        updatedRepeatQueue.push(repeatItem);
      } else {
        updatedRepeatQueue = updatedRepeatQueue.map(item => item.id === qId ? repeatItem : item);
      }
      updatedLearned = updatedLearned.filter(id => id !== qId);
    }

    const updated = users.map(u => {
      if (u.id === activeUserId) {
        return {
          ...u,
          repeatQueue: updatedRepeatQueue,
          upcomingRepeats: updatedUpcoming,
          learnedQuestions: updatedLearned,
          solvedQuestions: updatedSolved
        };
      }
      return u;
    });

    persistUsers(updated);
    // Pass the updated users so loadNextQuestion doesn't overwrite this choice with stale state
    loadNextQuestion({ overrideUsers: updated });
  };

  // Keyboard shortcut listener for Easy (1/e) & Hard (2/h) when correct, Next (Enter/Space/1/ArrowRight), or Previous (ArrowLeft)
  useEffect(() => {
    if (!currentQuestion) return;

    const handleKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;

      // Allow ArrowLeft to go back to previous question at any time if history exists
      if (e.key === 'ArrowLeft') {
        if (historyPointer > 0) {
          e.preventDefault();
          handleGoPrevious();
        }
        return;
      }

      // If user is currently reviewing an earlier question in history:
      if (historyPointer < questionHistoryStack.length - 1) {
        if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleGoNext();
        }
        return;
      }

      if (!isAnswered) return;

      const isCorrect = selectedOption === currentQuestion.answer;

      if (isCorrect && !currentQuestion.isRepeat) {
        // Fresh question answered correctly: 1/h for Hard, 2/e for Easy
        if (e.key === '1' || e.key.toLowerCase() === 'h') {
          e.preventDefault();
          handleDifficultySelect('hard');
        } else if (e.key === '2' || e.key.toLowerCase() === 'e') {
          e.preventDefault();
          handleDifficultySelect('easy');
        }
      } else {
        // Repeat question answered correctly OR incorrect answer: Enter/Space/1/ArrowRight advances!
        if (e.key === 'Enter' || e.key === ' ' || e.key === '1' || e.key === 'ArrowRight') {
          e.preventDefault();
          handleGoNext();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAnswered, currentQuestion, selectedOption, userUpcomingRepeats, userRepeatQueue, userStats, users, historyPointer, questionHistoryStack]);

  const currentTopicData = (activeSubject === 'current_affairs'
    ? CURRENT_AFFAIRS_TOPICS.find(t => t.id === selectedTopic)
    : currentSyllabusTopics.find(t => t.id === selectedTopic)) || currentSyllabusTopics[0];
  const currentTopicProgress = getTopicCounts(selectedTopic);
  const isPracticeMode = viewMode === 'subject' || viewMode === 'quiz' || viewMode === 'revision';
  const isSubjectActive = (subjectKey) => isPracticeMode && activeSubject === subjectKey;
  const subjectProgressTitle = activeSubject === 'english'
    ? 'General English'
    : activeSubject === 'current_affairs'
    ? 'Current Affairs 2026'
    : activeSubject === 'pyq'
    ? 'Previous Year Questions'
    : activeSubject === 'my_notes'
    ? 'Revision & Study Notes'
    : 'Malayalam';
  const subjectCompletionLabel = activeSubject === 'pyq' && pyqViewMode === 'paper'
    ? 'Papers Complete'
    : activeSubject === 'current_affairs' && caViewMode === 'month'
    ? 'Capsules Complete'
    : 'Topics Complete';

  return (
    <div className={`app-container${viewMode === 'admin' ? ' admin-mode' : ''}${viewMode === 'mock' ? ' mock-mode' : ''}`}>
      {/* Invite Gate — shown to new users who need an invite code */}
      {showInviteGate && (
        <InviteGate onValidCode={handleInviteCodeValid} />
      )}

      {/* Auth Modal when not logged in or switching */}
      {showAuthModal && (
        <AuthModal
          users={users}
          onSelectUser={handleSelectUser}
          onUserAuthenticated={handleUserAuthenticated}
          onAdminAuthenticated={handleAdminAuthenticated}
        />
      )}

      {/* Admin Login Modal */}
      {showAdminLogin && (
        <AdminLoginModal
          onSuccess={() => {
            setAdminUnlocked(true);
            setShowAdminLogin(false);
            setShowAdminPanel(true);
          }}
          onClose={() => setShowAdminLogin(false)}
        />
      )}

      {/* Admin Panel */}
      {showAdminPanel && (
        <AdminPanel
          onClose={() => setShowAdminPanel(false)}
          users={users}
          onRevokeUser={handleRevokeUserFromAdmin}
        />
      )}

      {/* User Profile Modal */}
      {showProfileModal && currentUser && (
        <ProfileModal
          user={currentUser}
          onClose={() => setShowProfileModal(false)}
          onLogout={handleLogout}
          onResetProgress={handleRequestResetAllProgress}
          onDeleteAccount={handleRequestDeleteAccount}
          onUpdateUser={handleUpdateUser}
          onRestoreFromCloud={handleManualCloudSync}
          cloudSyncStatus={cloudSyncStatus}
        />
      )}

      {/* Sidebar: Syllabus Topics */}
      <aside className={`sidebar ${mobileSidebarOpen ? 'mobile-open' : ''} ${viewMode === 'admin' || viewMode === 'mock' ? 'sidebar-hidden' : ''}`}>
        <div className="sidebar-header">
          <button
            type="button"
            className={`sidebar-brand-seal-btn ${viewMode === 'blueprint' ? 'active' : ''}`}
            onClick={() => {
              setViewMode('blueprint');
              setIsRepeatOnlyMode(false);
              setMobileSidebarOpen(false);
            }}
            title="Go to Progress Dashboard"
          >
            {/* Kerala PSC Logo Image */}
            <div className="sidebar-brand-seal">
              <img src="/kerala-psc-logo.jpg" alt="Kerala PSC Logo" className="sidebar-brand-img" />
            </div>
            <div className="sidebar-brand-text">
              <span className="sidebar-brand-title">Kerala PSC</span>
              <span className="sidebar-brand-sub">LDC Practice Portal</span>
            </div>
          </button>
        </div>

        {/* Subject Switcher Tabs: Malayalam & English side-by-side, PYQ with Year Dropdown below */}
        <div className="sidebar-subject-switcher">
          <div className="subject-switch-top-row">
            <button
              type="button"
              className={`subject-switch-btn ${isSubjectActive('malayalam') ? 'active' : ''}`}
              onClick={() => handleSwitchSubject('malayalam')}
            >
              <span className="subject-btn-label">Malayalam</span>
              <span className="subject-qcount">{QUESTION_BANK.length.toLocaleString()} Qs</span>
            </button>
            <button
              type="button"
              className={`subject-switch-btn ${isSubjectActive('english') ? 'active' : ''}`}
              onClick={() => handleSwitchSubject('english')}
            >
              <span className="subject-btn-label">General English</span>
              <span className="subject-qcount">{ENGLISH_QUESTION_BANK.length.toLocaleString()} Qs</span>
            </button>
          </div>

          <div className={`ca-switch-row ${isSubjectActive('current_affairs') ? 'active' : ''}`}>
            <button
              type="button"
              className="ca-switch-btn-left"
              onClick={() => handleSwitchSubject('current_affairs')}
            >
              <div className="ca-btn-left">
                <span className="ca-btn-badge">NEW</span>
                <span className="ca-btn-title">Current Affairs 2026</span>
              </div>
              <span className="subject-qcount">{CURRENT_AFFAIRS_QUESTION_BANK.length.toLocaleString()} Qs</span>
            </button>

            <div className="ca-mode-custom-dropdown-container" ref={sidebarCaDropdownRef}>
              <button
                type="button"
                className={`sidebar-ca-trigger-btn ${sidebarCaDropdownOpen ? 'active' : ''}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setSidebarCaDropdownOpen(!sidebarCaDropdownOpen);
                }}
                title="Select View Mode"
              >
                <span>{caViewMode === 'topic' ? 'Topics' : 'Months'}</span>
                <ChevronDownIcon size={14} className={`sidebar-ca-chevron ${sidebarCaDropdownOpen ? 'open' : ''}`} />
              </button>

              {sidebarCaDropdownOpen && (
                <div className="sidebar-ca-dropdown-menu">
                  <div className="sidebar-year-dropdown-header">
                    <span>Current Affairs View</span>
                  </div>
                  <div className="sidebar-year-list">
                    <button
                      type="button"
                      className={`sidebar-year-item ${caViewMode === 'month' ? 'selected' : ''}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setCaViewMode('month');
                        localStorage.setItem('psc_ca_view_mode', 'month');
                        if (activeSubject !== 'current_affairs') {
                          handleSwitchSubject('current_affairs');
                        }
                        setViewMode('subject');
                        setSidebarCaDropdownOpen(false);
                      }}
                    >
                      <div className="sidebar-year-item-left">
                        <span className="sidebar-year-item-num">Month-wise</span>
                        <span className="sidebar-year-item-count">({CURRENT_AFFAIRS_MONTH_TOPICS.length} Capsules)</span>
                      </div>
                      {caViewMode === 'month' && <span className="sidebar-year-check">✓</span>}
                    </button>

                    <button
                      type="button"
                      className={`sidebar-year-item ${caViewMode === 'topic' ? 'selected' : ''}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setCaViewMode('topic');
                        localStorage.setItem('psc_ca_view_mode', 'topic');
                        if (activeSubject !== 'current_affairs') {
                          handleSwitchSubject('current_affairs');
                        }
                        setViewMode('subject');
                        setSidebarCaDropdownOpen(false);
                      }}
                    >
                      <div className="sidebar-year-item-left">
                        <span className="sidebar-year-item-num">Topic-wise</span>
                        <span className="sidebar-year-item-count">({CURRENT_AFFAIRS_SUBJECT_TOPICS.length} Topics)</span>
                      </div>
                      {caViewMode === 'topic' && <span className="sidebar-year-check">✓</span>}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className={`pyq-switch-bottom-row ${isSubjectActive('pyq') ? 'active' : ''}`}>
            <div className="pyq-switch-top-line">
              <button
                type="button"
                className="pyq-switch-btn-left"
                onClick={() => handleSwitchSubject('pyq')}
              >
                <span className="pyq-btn-title">Previous Year Papers</span>
                <span className="subject-qcount">
                  {`${(PYQ_YEARS.find(y => y.id === selectedYear) || PYQ_YEARS[0]).count.toLocaleString()} Qs`}
                </span>
              </button>

              <div className="pyq-year-custom-dropdown-container" ref={sidebarYearDropdownRef}>
                <button
                  type="button"
                  className={`sidebar-year-trigger-btn ${sidebarYearDropdownOpen ? 'active' : ''}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSidebarYearDropdownOpen(!sidebarYearDropdownOpen);
                  }}
                  title="Select Exam Year"
                >
                  <span>{(PYQ_YEARS.find(y => y.id === selectedYear)?.shortLabel) || selectedYear}</span>
                  <ChevronDownIcon size={14} className={`sidebar-year-chevron ${sidebarYearDropdownOpen ? 'open' : ''}`} />
                </button>

                {sidebarYearDropdownOpen && (
                  <div className="sidebar-year-dropdown-menu">
                    <div className="sidebar-year-dropdown-header">
                      <span>Select Exam Year</span>
                    </div>
                    <div className="sidebar-year-list">
                      {PYQ_YEARS.map(yr => {
                        const isSelected = selectedYear === yr.id;
                        return (
                          <button
                            key={yr.id}
                            type="button"
                            className={`sidebar-year-item ${isSelected ? 'selected' : ''}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedYear(yr.id);
                              if (activeSubject !== 'pyq') {
                                setActiveSubject('pyq');
                                localStorage.setItem('psc_active_subject', 'pyq');
                              }
                              if (pyqViewMode === 'paper') {
                                const firstPaper = (PYQ_PAPER_TOPICS_BY_YEAR[yr.id] || [])[0]?.id || 'all';
                                setSelectedTopic(firstPaper);
                                setViewMode('subject');
                              } else if (activeSubject !== 'pyq') {
                                setSelectedTopic('all');
                                setViewMode('subject');
                              }
                              setSidebarYearDropdownOpen(false);
                            }}
                          >
                            <div className="sidebar-year-item-left">
                              <span className="sidebar-year-item-num">{yr.id}</span>
                              <span className="sidebar-year-item-count">({yr.count.toLocaleString()} Qs)</span>
                            </div>
                            {isSelected && <span className="sidebar-year-check">✓</span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="pyq-mode-switch-row">
              <button
                type="button"
                className={`pyq-mode-switch-btn ${isSubjectActive('pyq') && pyqViewMode === 'topic' ? 'active' : ''}`}
                onClick={() => handleSelectPyqMode('topic')}
                title="Practice PYQs Topic-wise"
              >
                <span className="pyq-mode-btn-label">Topic-wise</span>
                <span className="pyq-mode-btn-count">{PYQ_TOPICS.length - 1} Topics</span>
              </button>
              <button
                type="button"
                className={`pyq-mode-switch-btn ${isSubjectActive('pyq') && pyqViewMode === 'paper' ? 'active' : ''}`}
                onClick={() => handleSelectPyqMode('paper')}
                title="Attend Full Question Papers (QP Code-wise)"
              >
                <span className="pyq-mode-btn-label">Qn Paper-wise</span>
                <span className="pyq-mode-btn-count">{currentYearPapers.length} Papers</span>
              </button>
            </div>
            {isSubjectActive('pyq') && pyqViewMode === 'paper' && (
              <div className="pyq-maths-toggle-row pyq-maths-toggle-sidebar">
                <label className="pyq-maths-checkbox-label">
                  <input
                    type="checkbox"
                    className="pyq-maths-checkbox"
                    checked={pyqPaperIncludeMaths}
                    onChange={(e) => handleTogglePyqMaths(e.target.checked)}
                  />
                  <span className="pyq-maths-custom-checkbox">
                    {pyqPaperIncludeMaths && (
                      <svg width="12" height="12" viewBox="0 0 14 14" fill="none">
                        <path d="M2.5 7.5L5.5 10.5L11.5 3.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    )}
                  </span>
                  <span className="pyq-maths-checkbox-text">
                    Include Maths
                  </span>
                </label>
                <span className={`pyq-maths-status-badge ${pyqPaperIncludeMaths ? 'included' : 'excluded'}`}>
                  {pyqPaperIncludeMaths ? 'ON' : 'OFF'}
                </span>
              </div>
            )}
          </div>

          {/* Revision / Classroom Notes Switcher */}
          <div className={`my-notes-switch-row ${activeSubject === 'my_notes' && (viewMode === 'revision' || viewMode === 'quiz') ? 'active' : ''}`}>
            <button
              type="button"
              className="my-notes-switch-btn"
              onClick={() => {
                handleSwitchSubject('my_notes');
                setViewMode('revision');
              }}
            >
              <div className="my-notes-btn-left">
                <span className="my-notes-badge">REV</span>
                <span className="my-notes-btn-title">Revision</span>
              </div>
              <span className="subject-qcount">
                {scertIncludeMaths
                  ? MY_NOTES_QUESTION_BANK.length
                  : MY_NOTES_QUESTION_BANK.filter(q => !q.topic?.startsWith('scert_') || !isMathsQuestion(q)).length} Qs
              </span>
            </button>
          </div>
        </div>


        {/* Topic filters remain available while practicing. */}
        {viewMode === 'quiz' && <div className="topics-list">
          {currentSyllabusTopics.map((topic) => {
            const { solved, total } = getTopicCounts(topic.id);
            const isActive = selectedTopic === topic.id
              && !isRepeatOnlyMode
              && viewMode === 'quiz';
            const progressPercent = total > 0 ? Math.min(100, Math.max(solved > 0 ? 3 : 0, (solved / total) * 100)) : 0;

            return (
              <React.Fragment key={topic.id}>
                <div
                  role="button"
                  tabIndex={0}
                  className={`topic-item ${isActive ? 'active' : ''}`}
                  onClick={() => {
                    handleChooseTopic(activeSubject, topic.id);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      handleChooseTopic(activeSubject, topic.id);
                    }
                  }}
                >
                  <span className="topic-icon">
                    {topic.id === 'all' ? (
                      <TargetIcon size={16} />
                    ) : String(topic.id).startsWith('qp:') ? (
                      <FileTextIcon size={15} />
                    ) : (
                      <span className="topic-accent-dot" />
                    )}
                  </span>
                  <div className="topic-details">
                    <div className="topic-name-row">
                      <div className="topic-name">{topic.name}</div>
                    </div>
                    <div className="topic-count">
                      <span style={{ color: solved > 0 ? '#38bdf8' : '#94a3b8', fontWeight: 600 }}>
                        {solved} / {total}
                      </span>
                    </div>
                    <div className="topic-progress-mini-bar">
                      <div
                        className="topic-progress-mini-fill"
                        style={{
                          width: `${progressPercent}%`,
                          background: 'linear-gradient(90deg, #0284c7, #38bdf8)'
                        }}
                      />
                    </div>
                  </div>
                  {topic.id !== 'all' && (
                    <button
                      type="button"
                      className="topic-reset-btn"
                      title={`Reset progress for ${topic.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRequestResetTopic(topic);
                      }}
                    >
                      ↺
                    </button>
                  )}
                </div>
              </React.Fragment>
            );
          })}
        </div>
        }
      </aside>

      {/* Mobile Drawer Backdrop */}
      {mobileSidebarOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setMobileSidebarOpen(false)}
          aria-label="Close menu"
        />
      )}

      {/* Main Practice Area */}
      <main className="quiz-main">
        {/* Top Navbar */}
        {viewMode !== 'mock' && (
          <header className="top-nav">
          <div className="top-nav-row-main">
            <div className="nav-left">
              {/* Kerala PSC logo and home navigation */}
              <button
                type="button"
                className={`nav-brand-btn ${viewMode === 'blueprint' ? 'active' : ''}`}
                onClick={() => setViewMode('blueprint')}
                title="Go to Homescreen"
              >
                <div className="nav-brand-seal">
                  <img src="/kerala-psc-logo.jpg" alt="Kerala PSC Logo" className="nav-brand-img" />
                </div>
              </button>

              {/* Subject navigation - hidden in admin mode */}
              {viewMode !== 'admin' ? (
                <div className="mobile-subject-nav-toggle mobile-only">
                    <button
                      type="button"
                      className={`mob-subj-btn ${isSubjectActive('malayalam') ? 'active' : ''}`}
                      onClick={() => handleSwitchSubject('malayalam')}
                    >
                      MAL
                    </button>
                    <button
                      type="button"
                      className={`mob-subj-btn ${isSubjectActive('english') ? 'active' : ''}`}
                      onClick={() => handleSwitchSubject('english')}
                    >
                      ENG
                    </button>
                    <button
                      type="button"
                      className={`mob-subj-btn ${isSubjectActive('current_affairs') ? 'active' : ''}`}
                      onClick={() => handleSwitchSubject('current_affairs')}
                    >
                      CA
                    </button>
                    <button
                      type="button"
                      className={`mob-subj-btn ${isSubjectActive('pyq') ? 'active' : ''}`}
                      onClick={() => handleSwitchSubject('pyq')}
                    >
                      PYQ
                    </button>
                    <button
                      type="button"
                      className={`mob-subj-btn ${activeSubject === 'my_notes' && (viewMode === 'revision' || viewMode === 'quiz') ? 'active' : ''}`}
                      onClick={() => {
                        handleSwitchSubject('my_notes');
                        setViewMode('revision');
                      }}
                    >
                      REV
                    </button>
                </div>
              ) : (
                <div className="mobile-admin-title mobile-only">
                  <ShieldCheckIcon size={14} />
                  <span>Admin Mode</span>
                </div>
              )}

            </div>

            {viewMode !== 'admin' && (
              <div className="desktop-subject-nav-row desktop-only">
                <div className="desktop-subject-nav-toggle" aria-label="Select subject">
                  <button
                    type="button"
                    className={`nav-btn nav-subject-btn nav-subject-malayalam ${isSubjectActive('malayalam') ? 'active' : ''}`}
                    onClick={() => handleSwitchSubject('malayalam')}
                  >
                    <BookOpenIcon size={16} className="nav-icon-blue" />
                    <span>Malayalam</span>
                  </button>
                  <button
                    type="button"
                    className={`nav-btn nav-subject-btn nav-subject-english ${isSubjectActive('english') ? 'active' : ''}`}
                    onClick={() => handleSwitchSubject('english')}
                  >
                    <LanguagesIcon size={16} className="nav-icon-green" />
                    <span>English</span>
                  </button>
                  <button
                    type="button"
                    className={`nav-btn nav-subject-btn nav-subject-current-affairs ${isSubjectActive('current_affairs') ? 'active' : ''}`}
                    onClick={() => handleSwitchSubject('current_affairs')}
                  >
                    <CalendarIcon size={16} className="nav-icon-gold" />
                    <span>Current Affairs</span>
                  </button>
                  <button
                    type="button"
                    className={`nav-btn nav-subject-btn nav-subject-pyq ${isSubjectActive('pyq') ? 'active' : ''}`}
                    onClick={() => handleSwitchSubject('pyq')}
                  >
                    <FileTextIcon size={16} className="nav-icon-cyan" />
                    <span>PYQ</span>
                  </button>
                  <button
                    type="button"
                    className={`nav-btn nav-subject-btn nav-subject-revision ${activeSubject === 'my_notes' && (viewMode === 'revision' || viewMode === 'quiz') ? 'active' : ''}`}
                    onClick={() => {
                      handleSwitchSubject('my_notes');
                      setViewMode('revision');
                    }}
                  >
                    <NotebookIcon size={16} className="nav-icon-emerald" />
                    <span>Revision</span>
                  </button>
                </div>
              </div>
            )}

            <div className="nav-right">
              {/* Admin Center Navbar Button */}
              {adminUnlocked && (
                <button
                  type="button"
                  className={`nav-btn nav-admin-center-btn ${viewMode === 'admin' ? 'active' : ''}`}
                  onClick={() => {
                    if (viewMode === 'admin') {
                      setViewMode(previousViewMode || 'quiz');
                    } else {
                      setPreviousViewMode(viewMode);
                      setViewMode('admin');
                    }
                  }}
                  title={viewMode === 'admin' ? "Return to Practice Quiz" : "Administrator Control Center"}
                >
                  {viewMode === 'admin' ? (
                    <>
                      <ArrowRightIcon size={14} style={{ transform: 'rotate(180deg)' }} />
                      <span className="desktop-only">Back to Practice</span>
                    </>
                  ) : (
                    <>
                      <ShieldIcon size={14} className="nav-icon-gold" />
                      <span className="desktop-only">Admin Center</span>
                    </>
                  )}
                </button>
              )}

              {/* Bookmarks Navbar Button */}
              {viewMode !== 'admin' && (
                <button
                  type="button"
                  className={`nav-btn nav-bookmark-btn ${viewMode === 'bookmarks' ? 'active' : ''}`}
                  onClick={handleOpenBookmarks}
                  title="View Bookmarks Library"
                >
                  <BookmarkIcon size={14} className="nav-icon-blue" />
                  <span className="desktop-only">Bookmarks</span>
                </button>
              )}

              {/* Retrain Hub Navbar Button */}
              {viewMode !== 'admin' && (
                <button
                  type="button"
                  className={`nav-btn nav-retrain-btn ${viewMode === 'retrain' ? 'active' : ''}`}
                  onClick={handleOpenRetrain}
                  title="Learned Questions & Retrain Hub"
                >
                  <GraduationCapIcon size={15} className="nav-icon-green" />
                  <span className="desktop-only">Retrain Hub</span>
                </button>
              )}

              {/* Spaced Review Queue Pill on Navbar */}
              {viewMode !== 'admin' && userRepeatQueue.length > 0 && (
                <button
                  type="button"
                  className={`nav-btn nav-queue-btn ${viewMode === 'review' ? 'active' : ''}`}
                  onClick={handleOpenReview}
                  title={`Open Review Page (${userRepeatQueue.length} questions waiting)`}
                >
                  <RotateIcon size={13} className="nav-icon-cyan" />
                  <span className="desktop-only">Review Queue</span>
                </button>
              )}

              {/* User Profile Capsule + Quick Logout */}
              {currentUser && (
                <div className="nav-user-group">
                  <button
                    type="button"
                    className="user-nav-badge"
                    onClick={() => setShowProfileModal(true)}
                    title="View Profile and Topic Mastery Analytics"
                  >
                    <span className="user-nav-avatar-initials">
                      {currentUser.avatar && (currentUser.avatar.startsWith('data:') || currentUser.avatar.startsWith('http')) ? (
                        <img
                          src={currentUser.avatar}
                          alt={currentUser.name || 'User'}
                          style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover', display: 'block' }}
                        />
                      ) : (
                        currentUser.name ? currentUser.name[0].toUpperCase() : 'U'
                      )}
                    </span>
                    <span className="user-nav-name desktop-only">{currentUser.name}</span>
                  </button>
                  <button
                    type="button"
                    className="user-nav-logout-btn"
                    onClick={handleLogout}
                    title="Log Out"
                    aria-label="Log Out"
                  >
                    <LogOutIcon size={14} />
                    <span className="desktop-only">Log Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Keep topic selection available while practicing. */}
          {viewMode === 'quiz' && (
            <div className="mobile-topic-bar">
            <button
              type="button"
              className={`custom-topic-trigger ${topicDropdownOpen ? 'active' : ''}`}
              onClick={() => setTopicDropdownOpen(!topicDropdownOpen)}
              aria-expanded={topicDropdownOpen}
            >
              <div className="trigger-left">
                <span className="trigger-icon">{isRepeatOnlyMode ? <RotateIcon size={15} /> : <TargetIcon size={15} />}</span>
                <span className="trigger-name">{isRepeatOnlyMode ? 'Review Queue Practice' : currentTopicData.name}</span>
              </div>
              <span
                className="mobile-topic-count"
                aria-label={`${currentTopicProgress.solved} of ${currentTopicProgress.total} questions learned`}
                title={`${currentTopicProgress.solved} of ${currentTopicProgress.total} questions learned`}
              >
                {currentTopicProgress.solved} / {currentTopicProgress.total}
              </span>
              <ChevronDownIcon size={15} className={`trigger-chevron ${topicDropdownOpen ? 'open' : ''}`} />
            </button>

            {/* Custom Themed Dropdown Menu */}
            {topicDropdownOpen && (
              <>
                <div
                  className="custom-dropdown-backdrop"
                  onClick={() => setTopicDropdownOpen(false)}
                />
                <div className="custom-topic-dropdown-menu">
                  <div className="dropdown-menu-header">
                    <span>
                      Select Topic ({activeSubject === 'english' ? 'English' : activeSubject === 'pyq' ? (selectedYear === 'all' ? '2026–2021 All PYQs' : `${selectedYear} PYQ Papers`) : activeSubject === 'current_affairs' ? 'Current Affairs 2026' : activeSubject === 'my_notes' ? 'Revision' : 'Malayalam'})
                    </span>
                    <button
                      className="dropdown-close-btn"
                      onClick={() => setTopicDropdownOpen(false)}
                    >
                      ✕
                    </button>
                  </div>

                  {/* PYQ Year Switcher Tabs inside dropdown */}
                  {activeSubject === 'pyq' && (
                    <>
                      {/* Master "All Topics 2026-2021 (Excl. Maths)" Option BEFORE Exam Year */}
                      {(() => {
                        const allPyqNonMaths = PYQ_QUESTION_BANK.filter(q => !isMathsQuestion(q));
                        const allPyqTotal = allPyqNonMaths.length;
                        const allPyqSolved = allPyqNonMaths.filter(q => userSolvedSet.has(q.id)).length;
                        const allProgress = allPyqTotal > 0 ? Math.min(100, Math.max(allPyqSolved > 0 ? 3 : 0, (allPyqSolved / allPyqTotal) * 100)) : 0;
                        const isMasterSelected = selectedYear === 'all' && selectedTopic === 'all' && !isRepeatOnlyMode;

                        return (
                          <div className="dropdown-master-all-wrapper">
                            <div
                              className={`custom-dropdown-option dropdown-master-all-card ${isMasterSelected ? 'selected' : ''}`}
                              onClick={() => {
                                setSelectedYear('all');
                                handleChooseTopic('pyq', 'all');
                              }}
                            >
                              <span className="opt-icon"><TargetIcon size={16} /></span>
                              <div className="opt-details">
                                <div className="opt-title">
                                  All Topics (2026–2021 Excl. Maths)
                                </div>
                                <div className="opt-count">
                                  <span style={{ color: allPyqSolved > 0 ? '#38bdf8' : '#94a3b8', fontWeight: 600 }}>
                                    {allPyqSolved} / {allPyqTotal}
                                  </span>
                                </div>
                                <div className="topic-progress-mini-bar">
                                  <div
                                    className="topic-progress-mini-fill"
                                    style={{
                                      width: `${allProgress}%`,
                                      background: 'linear-gradient(90deg, #0284c7, #38bdf8)'
                                    }}
                                  />
                                </div>
                              </div>
                              {isMasterSelected && <span className="opt-check">✓</span>}
                            </div>
                          </div>
                        );
                      })()}

                      <div className="dropdown-year-switcher">
                        <span className="dropdown-year-title">Exam Year:</span>
                        <div className="dropdown-year-chips">
                          {PYQ_YEARS.map(yr => (
                            <button
                              key={yr.id}
                              type="button"
                              className={`dropdown-year-chip ${selectedYear === yr.id ? 'active' : ''}`}
                              onClick={() => {
                                setSelectedYear(yr.id);
                                if (pyqViewMode === 'paper') {
                                  const firstPaper = (PYQ_PAPER_TOPICS_BY_YEAR[yr.id] || [])[0]?.id || 'all';
                                  setSelectedTopic(firstPaper);
                                }
                              }}
                            >
                              {yr.shortLabel || yr.id}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="dropdown-ca-switcher">
                        <button
                          type="button"
                          className={`dropdown-ca-chip ${pyqViewMode === 'topic' ? 'active' : ''}`}
                          onClick={() => handleSelectPyqMode('topic', selectedYear, false)}
                        >
                          Topic-wise ({PYQ_TOPICS.length - 1})
                        </button>
                        <button
                          type="button"
                          className={`dropdown-ca-chip ${pyqViewMode === 'paper' ? 'active' : ''}`}
                          onClick={() => handleSelectPyqMode('paper', selectedYear, false)}
                        >
                          Qn Paper-wise ({currentYearPapers.length})
                        </button>
                      </div>
                      {pyqViewMode === 'paper' && (
                        <div className="pyq-maths-toggle-row">
                          <label className="pyq-maths-checkbox-label">
                            <input
                              type="checkbox"
                              className="pyq-maths-checkbox"
                              checked={pyqPaperIncludeMaths}
                              onChange={(e) => handleTogglePyqMaths(e.target.checked)}
                            />
                            <span className="pyq-maths-custom-checkbox">
                              {pyqPaperIncludeMaths && (
                                <svg width="12" height="12" viewBox="0 0 14 14" fill="none">
                                  <path d="M2.5 7.5L5.5 10.5L11.5 3.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
                                </svg>
                              )}
                            </span>
                            <span className="pyq-maths-checkbox-text">
                              Include Maths (Simple Arithmetic & Mental Ability)
                            </span>
                          </label>
                          <span className={`pyq-maths-status-badge ${pyqPaperIncludeMaths ? 'included' : 'excluded'}`}>
                            {pyqPaperIncludeMaths ? 'Maths Included' : 'No Maths'}
                          </span>
                        </div>
                      )}
                    </>
                  )}

                  {/* Current Affairs Switcher Tabs inside dropdown */}
                  {activeSubject === 'current_affairs' && (
                    <div className="dropdown-ca-switcher">
                      <button
                        type="button"
                        className={`dropdown-ca-chip ${caViewMode === 'month' ? 'active' : ''}`}
                        onClick={() => {
                          setCaViewMode('month');
                          localStorage.setItem('psc_ca_view_mode', 'month');
                        }}
                      >
                        Month-wise ({CURRENT_AFFAIRS_MONTH_TOPICS.length})
                      </button>
                      <button
                        type="button"
                        className={`dropdown-ca-chip ${caViewMode === 'topic' ? 'active' : ''}`}
                        onClick={() => {
                          setCaViewMode('topic');
                          localStorage.setItem('psc_ca_view_mode', 'topic');
                        }}
                      >
                        Topic-wise ({CURRENT_AFFAIRS_SUBJECT_TOPICS.length})
                      </button>
                    </div>
                  )}

                  {/* Revision / SCERT Switcher Tabs inside dropdown */}
                  {activeSubject === 'my_notes' && (
                    <>
                      <div className="dropdown-ca-switcher">
                        <button
                          type="button"
                          className={`dropdown-ca-chip ${revViewMode === 'scert' ? 'active' : ''}`}
                          onClick={() => setRevViewMode('scert')}
                        >
                          SCERT ({MY_NOTES_TOPICS.filter(t => t.category === 'scert').length})
                        </button>
                        <button
                          type="button"
                          className={`dropdown-ca-chip ${revViewMode === 'ncert' ? 'active' : ''}`}
                          onClick={() => setRevViewMode('ncert')}
                        >
                          NCERT ({MY_NOTES_TOPICS.filter(t => t.category === 'ncert').length})
                        </button>
                        <button
                          type="button"
                          className={`dropdown-ca-chip ${revViewMode === 'topics' ? 'active' : ''}`}
                          onClick={() => setRevViewMode('topics')}
                        >
                          Topics ({MY_NOTES_TOPICS.filter(t => t.category !== 'scert' && t.category !== 'ncert').length})
                        </button>
                      </div>
                      {revViewMode === 'scert' && (
                        <div className="pyq-maths-toggle-row">
                          <label className="pyq-maths-checkbox-label">
                            <input
                              type="checkbox"
                              className="pyq-maths-checkbox"
                              checked={scertIncludeMaths}
                              onChange={(e) => handleToggleScertMaths(e.target.checked)}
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
                            {scertIncludeMaths ? 'Maths Included' : 'No Maths'}
                          </span>
                        </div>
                      )}
                    </>
                  )}

                  <div className="dropdown-options-list">
                    {/* All Topics (hidden in PYQ Paper-wise mode and My Notes) */}
                    {!(activeSubject === 'pyq' && pyqViewMode === 'paper') && activeSubject !== 'my_notes' && (() => {
                      const { solved, total } = getTopicCounts('all');
                      const progressPercent = total > 0 ? Math.min(100, Math.max(solved > 0 ? 3 : 0, (solved / total) * 100)) : 0;
                      return (
                        <div
                          className={`custom-dropdown-option ${selectedTopic === 'all' && !isRepeatOnlyMode ? 'selected' : ''}`}
                          onClick={() => {
                            handleChooseTopic(activeSubject, 'all');
                          }}
                        >
                          <span className="opt-icon"><TargetIcon size={16} /></span>
                          <div className="opt-details">
                            <div className="opt-title">
                              {activeSubject === 'pyq'
                                ? (selectedYear === 'all' ? 'All Topics (2026–2021 Excl. Maths)' : `${selectedYear} All Topics (Excl. Maths)`)
                                : 'All Topics (Full Mock)'}
                            </div>
                            <div className="opt-count">
                              <span style={{ color: solved > 0 ? '#38bdf8' : '#94a3b8', fontWeight: 600 }}>
                                {solved} / {total}
                              </span>
                            </div>
                            <div className="topic-progress-mini-bar">
                              <div
                                className="topic-progress-mini-fill"
                                style={{ width: `${progressPercent}%`, background: 'linear-gradient(90deg, #0284c7, #38bdf8)' }}
                              />
                            </div>
                          </div>
                          {selectedTopic === 'all' && !isRepeatOnlyMode && <span className="opt-check">✓</span>}
                        </div>
                      );
                    })()}

                    {(() => {
                      const dropdownItems = currentSyllabusTopics.filter(t => {
                        if (t.id === 'all') return false;
                        if (activeSubject === 'my_notes') {
                          if (revViewMode === 'scert') return t.category === 'scert';
                          if (revViewMode === 'ncert') return t.category === 'ncert';
                          return t.category !== 'scert' && t.category !== 'ncert';
                        }
                        return true;
                      });
                      return (
                        <>
                          <div className="dropdown-section-label">
                            {activeSubject === 'english'
                              ? 'General English Topics'
                              : activeSubject === 'pyq'
                              ? (pyqViewMode === 'paper' ? (selectedYear === 'all' ? '2026–2021 Question Papers' : `${selectedYear} Question Papers`) : 'PYQ Topics')
                              : activeSubject === 'current_affairs'
                              ? (caViewMode === 'topic' ? 'Current Affairs Topics' : 'Current Affairs Capsules')
                              : activeSubject === 'my_notes'
                              ? (revViewMode === 'scert' ? 'SCERT Textbooks' : revViewMode === 'ncert' ? 'NCERT Textbooks' : 'Revision Topics')
                              : 'Malayalam Topics'} ({dropdownItems.length})
                          </div>

                          {/* All Subject Topics / Papers */}
                          {dropdownItems.map(topic => {
                      const { solved, total } = getTopicCounts(topic.id);
                      const isSelected = selectedTopic === topic.id && !isRepeatOnlyMode;
                      const progressPercent = total > 0 ? Math.min(100, Math.max(solved > 0 ? 3 : 0, (solved / total) * 100)) : 0;

                      return (
                        <div
                          key={topic.id}
                          className={`custom-dropdown-option ${isSelected ? 'selected' : ''}`}
                          onClick={() => {
                            handleChooseTopic(activeSubject, topic.id);
                          }}
                        >
                          <span className="opt-icon">
                            {String(topic.id).startsWith('qp:') ? (
                              <FileTextIcon size={15} />
                            ) : (
                              <span className="topic-accent-dot" />
                            )}
                          </span>
                          <div className="opt-details">
                            <div className="opt-title">{topic.name}</div>
                            <div className="opt-count">
                              <span style={{ color: solved > 0 ? '#38bdf8' : '#94a3b8', fontWeight: 600 }}>
                                {solved} / {total}
                              </span>
                            </div>
                            <div className="topic-progress-mini-bar">
                              <div
                                className="topic-progress-mini-fill"
                                style={{
                                  width: `${progressPercent}%`,
                                  background: 'linear-gradient(90deg, #0284c7, #38bdf8)'
                                }}
                              />
                            </div>
                          </div>
                          <div className="opt-right-actions">
                            <button
                              type="button"
                              className="topic-reset-btn"
                              title={`Reset progress for ${topic.name}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRequestResetTopic(topic);
                              }}
                            >
                              ↺
                            </button>
                            {isSelected && <span className="opt-check">✓</span>}
                          </div>
                        </div>
                      );
                    })}
                        </>
                      );
                    })()}
                  </div>
                </div>
              </>
            )}
          </div>
        )}
          </header>
        )}

        {/* Main Content Viewport */}
        <div className="quiz-content-area" ref={quizContentAreaRef}>
          {viewMode === 'admin' ? (
            <AdminDashboardView
              onStartPractice={() => {
                setPreviousViewMode('admin');
                setViewMode('quiz');
              }}
              onStartBlueprint={() => setViewMode('blueprint')}
              onRevokeUser={handleRevokeUserFromAdmin}
              onDeleteUser={handleDeleteUserFromAdmin}
              onLogout={handleLogout}
            />
          ) : viewMode === 'blueprint' ? (
            <BlueprintDashboard
              currentUser={currentUser}
              onStartPractice={handleStartPracticeFromBlueprint}
              onStartMock={handleStartMockFromBlueprint}
              topicProgress={dashboardTopicProgress}
              onOpenRevision={() => {
                handleSwitchSubject('my_notes');
                setViewMode('revision');
              }}
            />
          ) : viewMode === 'subject' ? (
            <SubjectProgressPage
              title={subjectProgressTitle}
              topics={subjectPageProgress.topics}
              learnedQuestions={subjectPageProgress.learnedQuestions}
              totalQuestions={subjectPageProgress.totalQuestions}
              completedTopics={subjectPageProgress.completedTopics}
              completionLabel={subjectCompletionLabel}
              progressSectionTitle={
                activeSubject === 'current_affairs' && caViewMode === 'month'
                  ? 'Capsule'
                  : activeSubject === 'pyq' && pyqViewMode === 'paper'
                  ? 'Question Paper'
                  : 'Topic'
              }
              viewMode={activeSubject === 'current_affairs' ? caViewMode : activeSubject === 'pyq' ? pyqViewMode : undefined}
              viewModeOptions={
                activeSubject === 'current_affairs'
                  ? [{ value: 'month', label: 'Month-wise' }, { value: 'topic', label: 'Topic-wise' }]
                  : activeSubject === 'pyq'
                  ? [{ value: 'paper', label: 'Qn Paper-wise' }, { value: 'topic', label: 'Topic-wise' }]
                  : null
              }
              yearOptions={activeSubject === 'pyq' && pyqViewMode === 'paper' ? PYQ_YEARS : null}
              selectedYear={selectedYear}
              onChangeYear={(year) => {
                setSelectedYear(year);
                if (pyqViewMode === 'paper') {
                  setSelectedTopic((PYQ_PAPER_TOPICS_BY_YEAR[year] || [])[0]?.id || 'all');
                }
              }}
              onChangeViewMode={(mode) => {
                if (activeSubject === 'current_affairs') {
                  setCaViewMode(mode);
                  localStorage.setItem('psc_ca_view_mode', mode);
                } else if (activeSubject === 'pyq') {
                  handleSelectPyqMode(mode, selectedYear, false);
                }
              }}
              onPracticeTopic={(topicId) => handleChooseTopic(activeSubject, topicId)}
            />
          ) : viewMode === 'bookmarks' ? (
            <BookmarksPage
              bookmarkedQuestions={bookmarkedList}
              onRemoveBookmark={handleToggleBookmark}
              onClearAll={handleClearAllBookmarks}
              onBack={() => setViewMode(previousViewMode || 'blueprint')}
              onPracticeTopic={(subject, topicId) => {
                handleSelectSubjectTopic(subject, topicId);
              }}
              syllabusTopics={SYLLABUS_TOPICS}
              englishTopics={ENGLISH_SYLLABUS_TOPICS}
              pyqTopics={PYQ_TOPICS}
            />
          ) : viewMode === 'retrain' ? (
            <LearnedRetrainPage
              currentUser={currentUser}
              onBack={() => setViewMode(previousViewMode || 'blueprint')}
              onToggleBookmark={handleToggleBookmark}
              isBookmarked={(id) => userBookmarks.includes(id)}
              onSendToReviewQueue={handleSendToReviewQueue}
            />
          ) : viewMode === 'review' ? (
            <ReviewQueuePage
              repeatQueue={userRepeatQueue}
              initialSubject={activeSubject}
              onBack={() => setViewMode(previousViewMode || 'blueprint')}
              onToggleBookmark={handleToggleBookmark}
              isBookmarked={(id) => userBookmarks.includes(id)}
            />
          ) : viewMode === 'mock' ? (
            <MockExamPage
              year={selectedYear}
              onExit={() => setViewMode(previousViewMode || 'blueprint')}
            />
          ) : viewMode === 'revision' ? (
            <RevisionDashboard
              currentUser={currentUser}
              topics={MY_NOTES_TOPICS}
              questionBank={MY_NOTES_QUESTION_BANK}
              userSolvedSet={userSolvedSet}
              scertIncludeMaths={scertIncludeMaths}
              onToggleScertMaths={handleToggleScertMaths}
              onToggleBookmark={handleToggleBookmark}
              isBookmarked={(id) => userBookmarks.includes(id)}
              onStartTopic={(topicId) => {
                setActiveSubject('my_notes');
                setRevViewMode(
                  String(topicId).startsWith('scert_')
                    ? 'scert'
                    : String(topicId).startsWith('ncert_')
                    ? 'ncert'
                    : 'topics'
                );
                setSelectedTopic(topicId);
                setIsRepeatOnlyMode(false);
                setViewMode('quiz');
              }}
              onBackToHome={() => setViewMode('blueprint')}
            />
          ) : currentQuestion ? (
            <div className="practice-question-wrapper">
              {activeSubject === 'my_notes' && (
                <button
                  type="button"
                  className="back-to-revision-btn"
                  onClick={() => setViewMode('revision')}
                  title="Back to Revision Dashboard"
                >
                  <ArrowLeftIcon size={14} />
                  <span>Back to Revision</span>
                </button>
              )}
              <div className="question-card">
              {/* Question Header & Badges */}
              <div className="card-top-bar">
                <div className="card-top-bar-left">
                  <span className="topic-badge">
                    {(activeSubject === 'pyq'
                      ? PYQ_TOPICS.find(t => t.id !== 'all' && t.id === currentQuestion.topic)?.name
                      : currentSyllabusTopics.find(t => t.id !== 'all' && matchesTopic(currentQuestion, t.id))?.name
                    ) || currentQuestion.topic || 'Practice Question'}
                    {activeSubject === 'pyq' && currentQuestion.subtopic ? ` • ${currentQuestion.subtopic}` : ''}
                  </span>
                  {activeSubject === 'pyq' && (currentQuestion.year || currentQuestion.id) && (
                    <span className="pyq-year-badge">
                      {currentQuestion.year || String(currentQuestion.id || '').match(/20\d\d/)?.[0] || 'PYQ'} Exam
                    </span>
                  )}
                  {activeSubject === 'current_affairs' && (
                    <span className="ca-year-badge">
                      2026 Current Affairs
                    </span>
                  )}
                  {(activeSubject === 'pyq' || activeSubject === 'current_affairs') && currentQuestion.qp_code && (
                    <span className="pyq-paper-code-badge" title="Question Paper / Capsule Code">
                      <FileTextIcon size={12} />
                      <span>
                        {activeSubject === 'pyq' ? 'QP:' : 'Capsule:'} <strong>{currentQuestion.qp_code}</strong>
                        {activeSubject === 'pyq' && String(currentQuestion.id || '').match(/_q?(\d+)$/) && (
                          <> • Qn. <strong>{String(currentQuestion.id).match(/_q?(\d+)$/)[1]}</strong></>
                        )}
                      </span>
                    </span>
                  )}
                  {((activeSubject === 'pyq' && String(selectedTopic).startsWith('qp:') && !pyqPaperIncludeMaths) ||
                    (activeSubject === 'my_notes' && String(selectedTopic).startsWith('scert_') && !scertIncludeMaths)) && (
                    <span className="pyq-no-maths-pill" title="Maths & numerical arithmetic questions excluded">
                      No Maths
                    </span>
                  )}
                  {historyPointer < questionHistoryStack.length - 1 && (
                    <span className="history-review-badge">
                      Reviewing ({historyPointer + 1} of {questionHistoryStack.length})
                    </span>
                  )}
                </div>

                <div className="card-top-bar-right">
                  {/* Shortcut Hint Bulb Button */}
                  {currentQuestionHint && (
                    <button
                      type="button"
                      className={`card-hint-btn ${showHint ? 'active' : ''}`}
                      onClick={() => setShowHint(prev => !prev)}
                      title={showHint ? "Hide Shortcut Hint" : "Show Shortcut Hint / എളുപ്പവഴി"}
                      aria-label="Toggle shortcut hint"
                    >
                      <LightbulbIcon size={15} />
                      <span className="hint-btn-text">{showHint ? 'Hide Hint' : 'Hint'}</span>
                    </button>
                  )}

                  {/* Bookmark Button */}
                  <button
                    type="button"
                    className={`card-bookmark-btn ${isCurrentBookmarked ? 'bookmarked' : ''}`}
                    onClick={() => handleToggleBookmark(currentQuestion.id)}
                    title={isCurrentBookmarked ? "Remove Bookmark" : "Bookmark this question"}
                    aria-label="Bookmark question"
                  >
                    <BookmarkIcon size={15} />
                    <span className="bookmark-btn-text">{isCurrentBookmarked ? 'Bookmarked' : 'Bookmark'}</span>
                  </button>
                </div>
              </div>

              {/* Spaced Review Queue Banner */}
              {currentQuestion.isRepeat && (
                <div className="repeat-alert-banner">
                  <RotateIcon size={13} />
                  <span>Review Queue {currentQuestion.repeatDifficulty ? `• Level: ${currentQuestion.repeatDifficulty.toUpperCase()}` : ''} {currentQuestion.remainingRepeats ? (
                    isAnswered && selectedOption === currentQuestion.answer
                      ? `(${Math.max(0, currentQuestion.remainingRepeats - 1)} repeat${Math.max(0, currentQuestion.remainingRepeats - 1) === 1 ? '' : 's'} left)`
                      : `(${currentQuestion.remainingRepeats} repeat${currentQuestion.remainingRepeats > 1 ? 's' : ''} left)`
                  ) : ''} — Practice until mastered</span>
                </div>
              )}

              {/* Question Text */}
              <div className="question-text">
                <QuestionDisplay text={currentQuestion.question} />
              </div>

              {/* Collapsible Shortcut Hint Banner */}
              {showHint && currentQuestionHint && (
                <div className="question-hint-card">
                  <div className="hint-card-header">
                    <LightbulbIcon size={16} className="hint-bulb-icon" />
                    <span className="hint-heading">എളുപ്പവഴി / Shortcut Tip:</span>
                    <button
                      type="button"
                      className="hint-close-btn"
                      onClick={() => setShowHint(false)}
                      title="Close hint"
                      aria-label="Close hint"
                    >
                      <XIcon size={14} />
                    </button>
                  </div>
                  <div className="hint-card-body">
                    {currentQuestionHint}
                  </div>
                </div>
              )}

              {/* Options Grid */}
              <div className="options-grid">
                {currentQuestion.options.map((option, idx) => {
                  let optClass = 'option-btn';
                  const scratchStatus = optionScratchMarks[idx] || 'none';
                  if (!isAnswered) {
                    if (scratchStatus === 'correct') optClass += ' scratch-candidate';
                    if (scratchStatus === 'wrong') optClass += ' scratch-eliminated';
                  }
                  if (isAnswered) {
                    if (idx === currentQuestion.answer) {
                      optClass += ' correct';
                    } else if (idx === selectedOption) {
                      optClass += ' wrong';
                    } else {
                      optClass += ' disabled';
                    }
                  }

                  const optionLetters = ['A', 'B', 'C', 'D'];

                  return (
                    <div
                      key={idx}
                      className={optClass}
                    >
                      <button
                        type="button"
                        className="option-main-btn"
                        onClick={() => handleOptionSelect(idx)}
                        disabled={isAnswered}
                      >
                        <span className="option-letter">{optionLetters[idx]}</span>
                        <span className="option-text">{option}</span>
                      </button>
                      {!isAnswered && (
                        <button
                          type="button"
                          className={`option-scratch-zone ${scratchStatus}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setOptionScratchMarks(prev => {
                              const cur = prev[idx] || 'none';
                              const next = cur === 'none' ? 'correct' : cur === 'correct' ? 'wrong' : 'none';
                              return { ...prev, [idx]: next };
                            });
                          }}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setOptionScratchMarks(prev => ({
                              ...prev,
                              [idx]: prev[idx] === 'wrong' ? 'none' : 'wrong'
                            }));
                          }}
                          aria-label={`Mark option ${optionLetters[idx]}`}
                          title="Mark candidate or scratch"
                        >
                          <span className={`scratch-checkbox option-scratch ${scratchStatus}`}>
                            {scratchStatus === 'correct' && <CheckIcon size={18} />}
                            {scratchStatus === 'wrong' && <XIcon size={18} />}
                          </span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Instant Feedback Card with Explanation */}
              {isAnswered && (
                <div
                  ref={feedbackCardRef}
                  className={`feedback-card ${selectedOption === currentQuestion.answer ? 'correct' : 'wrong'}`}
                >

                  {currentQuestion.explanation && (
                    <div className="explanation-box">
                      <div className="explanation-header-title">
                        <InfoIcon size={14} />
                        <span className="explanation-heading">Explanation / വിശദീകരണം:</span>
                      </div>
                      <div className="explanation-text-body">
                        {cleanExplanation(currentQuestion.explanation)}
                      </div>
                    </div>
                  )}

                  {historyPointer < questionHistoryStack.length - 1 ? (
                    /* PREVIOUS QUESTION REVIEW MODE */
                    <div className="difficulty-prompt-container history-review-prompt">
                      <div className="history-review-banner">
                        <InfoIcon size={16} />
                        <div className="history-review-text">
                          <strong>Previous Question ({historyPointer + 1} of {questionHistoryStack.length})</strong>
                          <span>Viewing previously answered question in this session.</span>
                        </div>
                      </div>
                      <div className="action-row" style={{ marginTop: '0.85rem' }}>
                        <button
                          type="button"
                          className="prev-btn"
                          onClick={handleGoPrevious}
                          disabled={historyPointer <= 0}
                          title="Go to previous question (ArrowLeft)"
                        >
                          <ArrowLeftIcon size={15} />
                          <span>Previous Question</span>
                        </button>
                        <button
                          type="button"
                          className="next-btn"
                          onClick={handleGoNext}
                          title="Forward (ArrowRight / Enter)"
                        >
                          <span>{historyPointer === questionHistoryStack.length - 2 ? 'Current Question' : 'Next Question'}</span>
                          <ArrowRightIcon size={15} />
                        </button>
                      </div>
                    </div>
                  ) : selectedOption === currentQuestion.answer && !currentQuestion.isRepeat ? (
                    /* FOR FRESH RIGHT ANSWER: Show Hard (repeat 3x) and Easy (mark learned) */
                    <div className="difficulty-prompt-container">
                      <div className="difficulty-prompt-header">
                        <span className="difficulty-prompt-title">
                          Rate recall to continue:
                        </span>
                        {historyPointer > 0 && (
                          <button
                            type="button"
                            className="prev-text-btn"
                            onClick={handleGoPrevious}
                            title="Review previous question (ArrowLeft)"
                          >
                            <ArrowLeftIcon size={13} />
                            <span>Previous Question</span>
                          </button>
                        )}
                      </div>

                      <div className="difficulty-buttons-grid two-options">
                        <button
                          type="button"
                          className="diff-btn diff-btn-hard"
                          onClick={() => handleDifficultySelect('hard')}
                          title="Will repeat 3 times (minimum 5 question gap)"
                        >
                          <span className="diff-indicator diff-hard" />
                          <div className="diff-btn-content">
                            <span className="diff-btn-name">Hard</span>
                            <span className="diff-btn-desc">Repeats 3 times</span>
                          </div>
                        </button>

                        <button
                          type="button"
                          className="diff-btn diff-btn-easy"
                          onClick={() => handleDifficultySelect('easy')}
                          title="Mark as learned (will not repeat)"
                        >
                          <span className="diff-indicator diff-easy" />
                          <div className="diff-btn-content">
                            <span className="diff-btn-name">Easy</span>
                            <span className="diff-btn-desc">Mark as Learned</span>
                          </div>
                        </button>
                      </div>
                    </div>
                  ) : selectedOption === currentQuestion.answer && currentQuestion.isRepeat ? (
                    /* FOR REPEAT QUESTION ANSWERED CORRECTLY */
                    <div className="difficulty-prompt-container repeat-correct-prompt">
                      <div className="auto-queue-banner repeat-success-banner">
                        <span className="auto-queue-icon">
                          {(currentQuestion.remainingRepeats ?? userRepeatTarget) <= 1 ? <CheckIcon size={18} /> : <RotateIcon size={18} />}
                        </span>
                        <div className="auto-queue-text">
                          <strong>
                            {(currentQuestion.remainingRepeats ?? userRepeatTarget) <= 1
                              ? 'Mastered! Graduated to learned questions'
                              : `Repeat completed! (${(currentQuestion.remainingRepeats ?? userRepeatTarget) - 1} left)`}
                          </strong>
                          <span>
                            {(currentQuestion.remainingRepeats ?? userRepeatTarget) <= 1
                              ? 'Question successfully mastered and marked as learned!'
                              : 'Will reappear after at least 5 questions'}
                          </span>
                        </div>
                      </div>

                      <div className="action-row" style={{ marginTop: '0.85rem' }}>
                        {historyPointer > 0 && (
                          <button
                            type="button"
                            className="prev-btn"
                            onClick={handleGoPrevious}
                            title="Review previous question (ArrowLeft)"
                          >
                            <ArrowLeftIcon size={15} />
                            <span>Previous Question</span>
                          </button>
                        )}
                        <button
                          type="button"
                          className="next-btn"
                          onClick={handleGoNext}
                          title="Advance to next question (Enter / Space)"
                        >
                          <span>Next Question</span>
                          <ArrowRightIcon size={15} />
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* FOR INCORRECT ANSWER: Auto-queued for 3 repeats (min 5 gap) */
                    <div className="difficulty-prompt-container incorrect-prompt">
                      <div className="auto-queue-banner">
                        <span className="auto-queue-icon">
                          <RotateIcon size={18} />
                        </span>
                        <div className="auto-queue-text">
                          <strong>
                            {currentQuestion.isRepeat
                              ? 'Repeat counter reset — 3 more correct repeats needed'
                              : 'Scheduled to repeat 3 times'}
                          </strong>
                          <span>Will reappear after at least 5 questions</span>
                        </div>
                      </div>

                      <div className="action-row" style={{ marginTop: '0.85rem' }}>
                        {historyPointer > 0 && (
                          <button
                            type="button"
                            className="prev-btn"
                            onClick={handleGoPrevious}
                            title="Review previous question (ArrowLeft)"
                          >
                            <ArrowLeftIcon size={15} />
                            <span>Previous Question</span>
                          </button>
                        )}
                        <button
                          type="button"
                          className="next-btn"
                          onClick={handleGoNext}
                          title="Proceed to next question (Enter / Space)"
                        >
                          <span>Next Question</span>
                          <ArrowRightIcon size={15} />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
          ) : (
            <div className="empty-state-card">
              <div style={{ marginBottom: '1rem', color: '#10b981', display: 'flex', justifyContent: 'center' }}>
                <TrophyIcon size={44} />
              </div>
              <h2>{String(selectedTopic).startsWith('qp:') ? 'Question Paper Completed!' : 'Topic Completely Mastered!'}</h2>
              <p>Every question here has been answered correctly and all repeats are finished. Switch topics or choose another subject to practice.</p>
              <div className="empty-state-actions">
                {activeSubject === 'my_notes' && (
                  <button
                    type="button"
                    className="next-btn"
                    style={{ background: 'linear-gradient(90deg, #ea580c, #f97316)', borderColor: '#f97316' }}
                    onClick={() => setViewMode('revision')}
                  >
                    Back to Revision Topics
                  </button>
                )}
                {!isRepeatOnlyMode && (
                  <button
                    type="button"
                    id="review-topic-again-btn"
                    className="next-btn"
                    onClick={() => {
                      setIsTopicReviewMode(true);
                      loadNextQuestion({ reviewMode: true });
                    }}
                  >
                    {String(selectedTopic).startsWith('qp:') ? 'Review This Paper Again' : 'Review This Topic Again'}
                  </button>
                )}
                <button
                  type="button"
                  className="next-btn"
                  onClick={() => {
                    setIsRepeatOnlyMode(false);
                    if (activeSubject === 'pyq' && pyqViewMode === 'paper' && currentYearPapers.length > 0) {
                      const currIdx = currentYearPapers.findIndex(p => p.id === selectedTopic);
                      const nextPaper = currentYearPapers[(currIdx + 1) % currentYearPapers.length];
                      if (nextPaper) {
                        handleChooseTopic('pyq', nextPaper.id);
                        return;
                      }
                    }
                    setSelectedTopic('all');
                  }}
                >
                  {activeSubject === 'pyq' && pyqViewMode === 'paper' ? 'Next Question Paper' : 'Switch to All Topics'}
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Review Queue Modal / Sheet */}
      {showRepeatModal && (
        <div className="modal-overlay" onClick={() => setShowRepeatModal(false)}>
          <div className="modal-content bmark-paper-sheet" style={{ maxWidth: '900px', width: '95%', maxHeight: '92vh', overflowY: 'auto', padding: '1.25rem 1.5rem' }} onClick={e => e.stopPropagation()}>
            <ReviewQueuePage
              repeatQueue={userRepeatQueue}
              initialSubject={activeSubject}
              onBack={() => setShowRepeatModal(false)}
              onToggleBookmark={handleToggleBookmark}
              isBookmarked={(id) => userBookmarks.includes(id)}
            />
          </div>
        </div>
      )}

      {/* Themed Confirmation Modal */}
      <ConfirmModal
        {...confirmDialog}
        onCancel={closeConfirmDialog}
      />
    </div>
  );
}

'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { PortfolioItem, TopicId } from '@/data/curriculum';
import {
  appendAnswerLogs,
  deriveActiveTopicId,
  deriveActiveWrongQueue,
  deriveAverageScore,
  deriveTopicScores,
  deriveWrongQueue,
  type AnswerLogEntry,
  type TopicScoresMap,
} from '@/lib/analytics';
import {
  createDefaultPersistedState,
  CURRENT_SCHEMA_VERSION,
  isSafeHttpUrl,
  sanitizeState,
  STORAGE_KEY,
  type PersistedAppState,
  type QuizRecord,
  type StartupIdea,
} from '@/lib/stateSchema';

export { isSafeHttpUrl };
export type { AnswerLogEntry, QuizRecord, StartupIdea, TopicScoresMap };

export interface AppState extends PersistedAppState {
  topicScores: TopicScoresMap;
  avgScore: number | null;
  measuredCount: number;
  wrongQueue: AnswerLogEntry[];
  activeWrongQueue: AnswerLogEntry[];
  activeTopicId: TopicId | null;
}

interface StoreContextValue {
  state: AppState;
  hydrated: boolean;
  toast: string | null;
  showToast: (msg: string) => void;
  setLearnerName: (name: string) => void;
  toggleMasteredLesson: (lessonId: string) => void;
  recordQuizResult: (record: Omit<QuizRecord, 'id' | 'date'>, answers: AnswerLogEntry[]) => void;
  toggleSetupItem: (id: string) => void;
  updatePortfolioItem: (id: string, patch: Partial<PortfolioItem>) => void;
  addStartupIdea: (title: string, pain: string) => void;
  removeStartupIdea: (id: string) => void;
  resetProgress: () => void;
  exportBackup: () => void;
  importBackup: (jsonText: string) => boolean;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [persisted, setPersisted] = useState<PersistedAppState>(createDefaultPersistedState);
  const [hydrated, setHydrated] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Hydrate once from localStorage using Zod schema + v1 -> v2 migration
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const { state: clean, migratedFromV1 } = sanitizeState(parsed);
        if (migratedFromV1 && !clean.migratedFromV1NoticeShown) {
          setPersisted({ ...clean, migratedFromV1NoticeShown: true });
          showToast('Đã nâng cấp lên thang đo thực tế — hãy làm Đánh giá 5 phút để vẽ Radar nhé!');
        } else {
          setPersisted(clean);
        }
      }
    } catch {
      // Fallback safely to default persisted state
    }
    setHydrated(true);
  }, [showToast]);

  // Persist to localStorage only after hydration
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));
    } catch {
      // Ignore storage quota errors
    }
  }, [persisted, hydrated]);

  // Derived read-only analytics from single source of truth (answerLog + masteredLessons)
  const state = useMemo<AppState>(() => {
    const topicScores = deriveTopicScores(persisted.answerLog);
    const { avg: avgScore, measuredCount } = deriveAverageScore(topicScores);
    const wrongQueue = deriveWrongQueue(persisted.answerLog);
    const activeWrongQueue = deriveActiveWrongQueue(persisted.answerLog, persisted.masteredLessons);
    const activeTopicId = deriveActiveTopicId(
      persisted.masteredLessons,
      topicScores,
      persisted.portfolio
    );
    return {
      ...persisted,
      topicScores,
      avgScore,
      measuredCount,
      wrongQueue,
      activeWrongQueue,
      activeTopicId,
    };
  }, [persisted]);

  const setLearnerName = useCallback(
    (name: string) => {
      const clean = name.trim().slice(0, 32);
      if (!clean) {
        showToast('Tên học viên không được để trống.');
        return;
      }
      setPersisted((prev) => ({ ...prev, learnerName: clean }));
      showToast('Đã cập nhật tên học viên!');
    },
    [showToast]
  );

  const toggleMasteredLesson = useCallback((lessonId: string) => {
    setPersisted((prev) => {
      const exists = prev.masteredLessons.includes(lessonId);
      const next = exists
        ? prev.masteredLessons.filter((x) => x !== lessonId)
        : [...prev.masteredLessons, lessonId];
      return { ...prev, masteredLessons: next };
    });
  }, []);

  const recordQuizResult = useCallback(
    (record: Omit<QuizRecord, 'id' | 'date'>, answers: AnswerLogEntry[]) => {
      setPersisted((prev) => {
        const nextAnswerLog = appendAnswerLogs(prev.answerLog, answers);
        const now = new Date();
        const entry: QuizRecord = {
          ...record,
          id: `quiz-${Date.now()}`,
          date:
            now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) +
            ' · ' +
            now.toLocaleDateString('vi-VN'),
        };
        return {
          ...prev,
          answerLog: nextAnswerLog,
          quizHistory: [entry, ...prev.quizHistory].slice(0, 30),
        };
      });
    },
    []
  );

  const toggleSetupItem = useCallback((id: string) => {
    setPersisted((prev) => {
      const exists = prev.setupChecked.includes(id);
      return {
        ...prev,
        setupChecked: exists ? prev.setupChecked.filter((x) => x !== id) : [...prev.setupChecked, id],
      };
    });
  }, []);

  const updatePortfolioItem = useCallback(
    (id: string, patch: Partial<PortfolioItem>) => {
      setPersisted((prev) => ({
        ...prev,
        portfolio: prev.portfolio.map((item) => (item.id === id ? { ...item, ...patch } : item)),
      }));
      showToast('Đã lưu cập nhật dự án Portfolio!');
    },
    [showToast]
  );

  const addStartupIdea = useCallback(
    (title: string, pain: string) => {
      const cleanTitle = title.trim().slice(0, 100);
      if (!cleanTitle) return;
      setPersisted((prev) => ({
        ...prev,
        startupIdeas: [
          {
            id: `idea-${Date.now()}`,
            title: cleanTitle,
            pain: pain.trim().slice(0, 300) || 'Ghi chú nhanh để phỏng vấn thêm 10–15 người.',
            createdAt: new Date().toLocaleDateString('vi-VN'),
          },
          ...prev.startupIdeas,
        ].slice(0, 50),
      }));
      showToast('Đã lưu ý tưởng vào Sổ Startup!');
    },
    [showToast]
  );

  const removeStartupIdea = useCallback((id: string) => {
    setPersisted((prev) => ({
      ...prev,
      startupIdeas: prev.startupIdeas.filter((x) => x.id !== id),
    }));
  }, []);

  const resetProgress = useCallback(() => {
    setPersisted(createDefaultPersistedState());
    showToast('Đã đặt lại toàn bộ tiến độ về mặc định!');
  }, [showToast]);

  const exportBackup = useCallback(() => {
    const payload = {
      app: 'PREP_AIBA',
      version: CURRENT_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      data: persisted,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `prep-aiba-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã xuất file sao lưu .json!');
  }, [persisted, showToast]);

  const importBackup = useCallback(
    (jsonText: string): boolean => {
      try {
        const parsed = JSON.parse(jsonText);
        const incoming = parsed && parsed.app === 'PREP_AIBA' && parsed.data ? parsed.data : parsed;
        const { state: clean, valid, migratedFromV1 } = sanitizeState(incoming);
        if (!valid) {
          showToast('File sao lưu không hợp lệ.');
          return false;
        }
        setPersisted({ ...clean, migratedFromV1NoticeShown: true });
        showToast(
          migratedFromV1
            ? 'Đã khôi phục hồ sơ bản cũ (Radar sẽ đo lại từ kết quả luyện đề mới).'
            : 'Đã khôi phục toàn bộ tiến độ học tập!'
        );
        return true;
      } catch {
        showToast('Không thể đọc file JSON này.');
        return false;
      }
    },
    [showToast]
  );

  const value = useMemo<StoreContextValue>(
    () => ({
      state,
      hydrated,
      toast,
      showToast,
      setLearnerName,
      toggleMasteredLesson,
      recordQuizResult,
      toggleSetupItem,
      updatePortfolioItem,
      addStartupIdea,
      removeStartupIdea,
      resetProgress,
      exportBackup,
      importBackup,
    }),
    [
      state,
      hydrated,
      toast,
      showToast,
      setLearnerName,
      toggleMasteredLesson,
      recordQuizResult,
      toggleSetupItem,
      updatePortfolioItem,
      addStartupIdea,
      removeStartupIdea,
      resetProgress,
      exportBackup,
      importBackup,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useAppStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useAppStore must be used inside AppProvider');
  return ctx;
}

export type { TopicId };

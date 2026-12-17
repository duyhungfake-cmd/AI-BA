import { z } from 'zod';
import {
  DEFAULT_PORTFOLIO,
  KNOWLEDGE_LESSONS,
  SETUP_CHECKLIST,
  type PortfolioItem,
  type TopicId,
} from '@/data/curriculum';
import { appendAnswerLogs, MAX_LOGS_PER_TOPIC, type AnswerLogEntry } from '@/lib/analytics';

export const CURRENT_SCHEMA_VERSION = 2;
export const STORAGE_KEY = 'prep_aiba_nextjs_v1';

const TOPIC_ID_ENUM = z.enum(['git-py', 'sql-erd', 'ba', 'ml-api', 'genai']);
const QUIZ_TOPIC_ENUM = z.enum(['git-py', 'sql-erd', 'ba', 'ml-api', 'genai', 'all', 'placement', 'review']);

const VALID_LESSON_IDS = new Set(KNOWLEDGE_LESSONS.map((l) => l.id));
const VALID_SETUP_IDS = new Set(SETUP_CHECKLIST.map((s) => s.id));

export const AnswerLogEntrySchema = z.object({
  questionId: z.string().min(1).max(64),
  topicId: TOPIC_ID_ENUM,
  lessonId: z.string().min(1).max(64),
  correct: z.boolean(),
  timestamp: z.number().finite().nonnegative(),
});

export const QuizRecordSchema = z.object({
  id: z.string().min(1).max(64),
  title: z.string().min(1).max(160),
  topicId: QUIZ_TOPIC_ENUM,
  score: z.number().min(0).max(100),
  correct: z.number().int().min(0),
  total: z.number().int().min(1),
  date: z.string().min(1).max(64),
});

export const PortfolioItemSchema = z.object({
  id: z.string().min(1).max(64),
  phase: z.string().min(1).max(120),
  title: z.string().min(1).max(200),
  status: z.enum(['pending', 'doing', 'done']),
  repoUrl: z.string().max(300),
});

export const StartupIdeaSchema = z.object({
  id: z.string().min(1).max(64),
  title: z.string().min(1).max(120),
  pain: z.string().max(400),
  createdAt: z.string().min(1).max(40),
});

export type QuizRecord = z.infer<typeof QuizRecordSchema>;
export type StartupIdea = z.infer<typeof StartupIdeaSchema>;

export interface PersistedAppState {
  schemaVersion: number;
  learnerName: string;
  masteredLessons: string[];
  answerLog: AnswerLogEntry[];
  quizHistory: QuizRecord[];
  setupChecked: string[];
  portfolio: PortfolioItem[];
  startupIdeas: StartupIdea[];
  migratedFromV1NoticeShown: boolean;
}

export function isSafeHttpUrl(raw: string): boolean {
  if (!raw || typeof raw !== 'string') return false;
  try {
    const u = new URL(raw.trim());
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

export function createDefaultPersistedState(): PersistedAppState {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    learnerName: 'Sinh viên HTTT',
    masteredLessons: [],
    answerLog: [],
    quizHistory: [],
    setupChecked: ['setup-git', 'setup-node'],
    portfolio: DEFAULT_PORTFOLIO.map((p) => ({ ...p })),
    startupIdeas: [
      {
        id: 'idea-1',
        title: 'Trợ lý gom đơn hàng từ tin nhắn cho shop nhỏ',
        pain: 'Chủ shop mất 2 tiếng mỗi tối copy tin nhắn Zalo/Facebook vào Excel và hay nhầm size.',
        createdAt: 'Khởi tạo sẵn',
      },
    ],
    migratedFromV1NoticeShown: true,
  };
}

/**
 * Safely parse and sanitize persisted localStorage or imported backup JSON.
 * - Never trusts hardcoded v1 topicScores (always derived from answerLog).
 * - Automatically migrates v1 state -> schemaVersion 2 while preserving user profile & progress.
 */
export function sanitizeState(raw: unknown): {
  state: PersistedAppState;
  migratedFromV1: boolean;
  valid: boolean;
} {
  const base = createDefaultPersistedState();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { state: base, migratedFromV1: false, valid: false };
  }

  const obj = raw as Record<string, unknown>;
  const rawVersion = typeof obj.schemaVersion === 'number' ? obj.schemaVersion : 1;
  const migratedFromV1 = rawVersion < CURRENT_SCHEMA_VERSION && ('topicScores' in obj || 'learnerName' in obj);

  const learnerName =
    typeof obj.learnerName === 'string' && obj.learnerName.trim().length > 0
      ? obj.learnerName.trim().slice(0, 32)
      : base.learnerName;

  const masteredLessons = Array.isArray(obj.masteredLessons)
    ? Array.from(
        new Set(
          obj.masteredLessons.filter((x): x is string => typeof x === 'string' && VALID_LESSON_IDS.has(x))
        )
      )
    : [];

  const validAnswerLogs: AnswerLogEntry[] = [];
  if (Array.isArray(obj.answerLog)) {
    for (const item of obj.answerLog) {
      const parsed = AnswerLogEntrySchema.safeParse(item);
      if (parsed.success) {
        validAnswerLogs.push(parsed.data);
      }
    }
  }
  const answerLog = appendAnswerLogs([], validAnswerLogs, MAX_LOGS_PER_TOPIC);

  const quizHistory: QuizRecord[] = [];
  if (Array.isArray(obj.quizHistory)) {
    for (const item of obj.quizHistory) {
      const parsed = QuizRecordSchema.safeParse(item);
      if (parsed.success) {
        quizHistory.push(parsed.data);
      }
      if (quizHistory.length >= 30) break;
    }
  }

  const setupChecked = Array.isArray(obj.setupChecked)
    ? Array.from(
        new Set(obj.setupChecked.filter((x): x is string => typeof x === 'string' && VALID_SETUP_IDS.has(x)))
      )
    : base.setupChecked;

  const parsedPortfolio: PortfolioItem[] = [];
  if (Array.isArray(obj.portfolio)) {
    for (const item of obj.portfolio) {
      const parsed = PortfolioItemSchema.safeParse(item);
      if (parsed.success) {
        const cleanUrl =
          parsed.data.repoUrl.trim() && isSafeHttpUrl(parsed.data.repoUrl) ? parsed.data.repoUrl.trim() : '';
        parsedPortfolio.push({ ...parsed.data, repoUrl: cleanUrl });
      }
      if (parsedPortfolio.length >= 10) break;
    }
  }
  const portfolio = parsedPortfolio.length > 0 ? parsedPortfolio : base.portfolio;

  const parsedIdeas: StartupIdea[] = [];
  if (Array.isArray(obj.startupIdeas)) {
    for (const item of obj.startupIdeas) {
      const parsed = StartupIdeaSchema.safeParse(item);
      if (parsed.success) {
        parsedIdeas.push(parsed.data);
      }
      if (parsedIdeas.length >= 50) break;
    }
  }
  const startupIdeas = Array.isArray(obj.startupIdeas) ? parsedIdeas : base.startupIdeas;

  const hasRecognizedField =
    typeof obj.learnerName === 'string' ||
    Array.isArray(obj.masteredLessons) ||
    Array.isArray(obj.answerLog) ||
    Array.isArray(obj.quizHistory);

  return {
    state: {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      learnerName,
      masteredLessons,
      answerLog,
      quizHistory,
      setupChecked,
      portfolio,
      startupIdeas,
      migratedFromV1NoticeShown: migratedFromV1
        ? false
        : typeof obj.migratedFromV1NoticeShown === 'boolean'
          ? obj.migratedFromV1NoticeShown
          : true,
    },
    migratedFromV1,
    valid: hasRecognizedField,
  };
}

export type { TopicId };

import { KNOWLEDGE_LESSONS, TOPICS, type PortfolioItem, type TopicId } from '@/data/curriculum';
import { PRACTICE_QUESTIONS, type PracticeQuestion } from '@/data/questions';

export const PHASE_ORDER: TopicId[] = ['git-py', 'sql-erd', 'ba', 'ml-api', 'genai'];
export const MAX_LOGS_PER_TOPIC = 80;
export const SCORING_UNIQUE_WINDOW = 10;

export const PORTFOLIO_STAGES: {
  stage: number;
  portfolioId: string;
  topics: TopicId[];
}[] = [
  { stage: 1, portfolioId: 'port-1', topics: ['git-py', 'sql-erd', 'ba'] },
  { stage: 2, portfolioId: 'port-2', topics: ['ml-api'] },
  { stage: 3, portfolioId: 'port-3', topics: ['genai'] },
];

export interface AnswerLogEntry {
  questionId: string;
  topicId: TopicId;
  lessonId: string;
  correct: boolean;
  timestamp: number;
}

export type TopicScoresMap = Record<TopicId, number | null>;

export interface SessionStep {
  label: string;
  detail: string;
  href?: string;
}

export interface NextActionRecommendation {
  kind:
    | 'placement'
    | 'review-wrong'
    | 'read-next-lesson'
    | 'practice-topic'
    | 'portfolio-gate'
    | 'mastery';
  badge: string;
  title: string;
  reason: string;
  ctaLabel: string;
  href: string;
  portfolioId?: string;
  secondaryCta?: {
    label: string;
    href: string;
  };
  sessionSteps?: SessionStep[];
}

const VALID_QUESTION_IDS = new Set(PRACTICE_QUESTIONS.map((q) => q.id));

/**
 * Append new answer logs and cap retention PER TOPIC (not globally)
 * so heavy practice in one topic never wipes scores of other topics.
 */
export function appendAnswerLogs(
  existing: AnswerLogEntry[],
  incoming: AnswerLogEntry[],
  maxPerTopic = MAX_LOGS_PER_TOPIC
): AnswerLogEntry[] {
  const combined = [...existing, ...incoming];
  const byTopic: Record<TopicId, AnswerLogEntry[]> = {
    'git-py': [],
    'sql-erd': [],
    ba: [],
    'ml-api': [],
    genai: [],
  };

  for (const entry of combined) {
    if (byTopic[entry.topicId]) {
      byTopic[entry.topicId].push(entry);
    }
  }

  const kept: AnswerLogEntry[] = [];
  for (const topicId of PHASE_ORDER) {
    const bucket = byTopic[topicId];
    const trimmed = bucket.length > maxPerTopic ? bucket.slice(bucket.length - maxPerTopic) : bucket;
    kept.push(...trimmed);
  }

  return kept.sort((a, b) => a.timestamp - b.timestamp);
}

/**
 * Derive honest Radar scores from answerLog.
 * Uses the latest attempt of up to 10 UNIQUE questionIds per topic.
 * Returns null ("Chưa đo") when no questions in that topic have been attempted.
 */
export function deriveTopicScores(
  answerLog: AnswerLogEntry[],
  uniqueWindow = SCORING_UNIQUE_WINDOW
): TopicScoresMap {
  const result: TopicScoresMap = {
    'git-py': null,
    'sql-erd': null,
    ba: null,
    'ml-api': null,
    genai: null,
  };

  for (const topicId of PHASE_ORDER) {
    const latestByQuestion = new Map<string, boolean>();
    for (let i = answerLog.length - 1; i >= 0; i--) {
      const entry = answerLog[i];
      if (entry.topicId !== topicId) continue;
      if (latestByQuestion.has(entry.questionId)) continue;
      latestByQuestion.set(entry.questionId, entry.correct);
      if (latestByQuestion.size >= uniqueWindow) break;
    }

    if (latestByQuestion.size === 0) {
      result[topicId] = null;
    } else {
      let correctCount = 0;
      latestByQuestion.forEach((ok) => {
        if (ok) correctCount += 1;
      });
      result[topicId] = Math.round((correctCount / latestByQuestion.size) * 100);
    }
  }

  return result;
}

/**
 * Derive average score across measured topics only.
 * Returns avg: null when 0 topics are measured (prevents NaN).
 */
export function deriveAverageScore(scores: TopicScoresMap): {
  avg: number | null;
  measuredCount: number;
} {
  const measured = PHASE_ORDER.map((id) => scores[id]).filter((v): v is number => v !== null);
  if (measured.length === 0) {
    return { avg: null, measuredCount: 0 };
  }
  const sum = measured.reduce((acc, v) => acc + v, 0);
  return {
    avg: Math.round(sum / measured.length),
    measuredCount: measured.length,
  };
}

/**
 * Derive all pending wrong questions.
 * A wrong question is ONLY cleared when the learner answers that EXACT questionId correctly.
 */
export function deriveWrongQueue(answerLog: AnswerLogEntry[]): AnswerLogEntry[] {
  const latestByQuestion = new Map<string, AnswerLogEntry>();
  for (let i = answerLog.length - 1; i >= 0; i--) {
    const entry = answerLog[i];
    if (!VALID_QUESTION_IDS.has(entry.questionId)) continue;
    if (!latestByQuestion.has(entry.questionId)) {
      latestByQuestion.set(entry.questionId, entry);
    }
  }

  const wrong: AnswerLogEntry[] = [];
  latestByQuestion.forEach((entry) => {
    if (!entry.correct) {
      wrong.push(entry);
    }
  });

  return wrong.sort((a, b) => b.timestamp - a.timestamp);
}

/**
 * Wrong questions belonging to lessons the learner HAS already mastered.
 * Prevents future-topic Placement failures from hijacking the active study flow.
 */
export function deriveActiveWrongQueue(
  answerLog: AnswerLogEntry[],
  masteredLessons: string[]
): AnswerLogEntry[] {
  const masteredSet = new Set(masteredLessons);
  return deriveWrongQueue(answerLog).filter((entry) => masteredSet.has(entry.lessonId));
}

/**
 * First topic in PORTFOLIO_STAGES that still has unmastered lessons or Radar score < 75.
 * Returns null if the learner is currently paused at a Portfolio Hard Gate (`status === 'pending'`)
 * or has completed all stages.
 */
export function deriveActiveTopicId(
  masteredLessons: string[],
  topicScores: TopicScoresMap,
  portfolio: PortfolioItem[] = []
): TopicId | null {
  const masteredSet = new Set(masteredLessons);
  for (const stageDef of PORTFOLIO_STAGES) {
    for (const topicId of stageDef.topics) {
      const topicLessons = KNOWLEDGE_LESSONS.filter((l) => l.topicId === topicId);
      const hasUnread = topicLessons.some((l) => !masteredSet.has(l.id));
      const score = topicScores[topicId];
      if (hasUnread || score === null || score < 75) {
        return topicId;
      }
    }
    const stageProject = portfolio.find((p) => p.id === stageDef.portfolioId);
    if (stageProject && stageProject.status === 'pending') {
      return null;
    }
  }
  return null;
}

export function shuffleArray<T>(items: T[], rng: () => number = Math.random): T[] {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Select questions from a strict pool, prioritizing unseen -> currently wrong -> already correct.
 * Never pulls questions outside the provided pool.
 */
export function selectQuestionsUnseenFirst(
  pool: PracticeQuestion[],
  answerLog: AnswerLogEntry[],
  count: number,
  rng: () => number = Math.random
): PracticeQuestion[] {
  const latestStatus = new Map<string, boolean>();
  for (let i = answerLog.length - 1; i >= 0; i--) {
    const entry = answerLog[i];
    if (!latestStatus.has(entry.questionId)) {
      latestStatus.set(entry.questionId, entry.correct);
    }
  }

  const unseen: PracticeQuestion[] = [];
  const wrong: PracticeQuestion[] = [];
  const correct: PracticeQuestion[] = [];

  for (const q of pool) {
    if (!latestStatus.has(q.id)) {
      unseen.push(q);
    } else if (latestStatus.get(q.id) === false) {
      wrong.push(q);
    } else {
      correct.push(q);
    }
  }

  const ordered = [
    ...shuffleArray(unseen, rng),
    ...shuffleArray(wrong, rng),
    ...shuffleArray(correct, rng),
  ];

  return ordered.slice(0, Math.min(count, pool.length));
}

/**
 * Select stratified Placement Test questions: `perTopic` questions per topic (2 x 5 = 10).
 */
export function selectPlacementQuestions(
  allQuestions: PracticeQuestion[] = PRACTICE_QUESTIONS,
  perTopic = 2,
  rng: () => number = Math.random
): PracticeQuestion[] {
  const picked: PracticeQuestion[] = [];
  for (const topicId of PHASE_ORDER) {
    const bucket = shuffleArray(
      allQuestions.filter((q) => q.topicId === topicId),
      rng
    );
    picked.push(...bucket.slice(0, perTopic));
  }
  return picked;
}

/**
 * Warm, low-pressure Vietnamese greeting by time of day.
 */
export function getTimeGreeting(hour: number = new Date().getHours()): string {
  if (hour >= 5 && hour < 12) return 'Chào buổi sáng';
  if (hour >= 12 && hour < 18) return 'Chào buổi chiều';
  if (hour >= 18 && hour < 22) return 'Chào buổi tối';
  return 'Khuya rồi, học nhẹ nhàng thôi nhé';
}

/**
 * Sequential Mentor routing with Portfolio Hard Gate & real 5p vs 20p session plans.
 */
export function getNextAction(params: {
  answerLog: AnswerLogEntry[];
  masteredLessons: string[];
  topicScores: TopicScoresMap;
  wrongQueue?: AnswerLogEntry[];
  activeWrongQueue?: AnswerLogEntry[];
  portfolio?: PortfolioItem[];
  setupCheckedCount?: number;
  minutes?: 5 | 20;
}): NextActionRecommendation {
  const {
    answerLog,
    masteredLessons,
    topicScores,
    portfolio = [],
    setupCheckedCount = 4,
    minutes = 5,
  } = params;
  const masteredSet = new Set(masteredLessons);
  const activeWrong =
    params.activeWrongQueue ?? deriveActiveWrongQueue(answerLog, masteredLessons);
  const firstLesson = KNOWLEDGE_LESSONS[0];

  // 1. Brand new learner -> Placement Test (never blocks reading Lesson 1)
  if (answerLog.length === 0 && masteredLessons.length === 0) {
    const isDeep = minutes === 20;
    const steps: SessionStep[] | undefined = isDeep
      ? setupCheckedCount < 4
        ? [
            {
              label: 'Bước 1 (5p)',
              detail: 'Kiểm tra & hoàn tất cài đặt Git / Python trên máy',
              href: '/lab?tab=setup',
            },
            {
              label: 'Bước 2 (5p)',
              detail: 'Làm bài Đánh giá đầu vào 10 câu để vẽ Biểu đồ Radar thực tế',
              href: '/practice?mode=placement',
            },
            {
              label: 'Bước 3 (10p)',
              detail: `Đọc bài đầu tiên: ${firstLesson.title}`,
              href: `/knowledge/${firstLesson.id}`,
            },
          ]
        : [
            {
              label: 'Bước 1 (5p)',
              detail: 'Làm bài Đánh giá đầu vào 10 câu để vẽ Biểu đồ Radar thực tế',
              href: '/practice?mode=placement',
            },
            {
              label: 'Bước 2 (5p)',
              detail: `Đọc bài đầu tiên: ${firstLesson.title}`,
              href: `/knowledge/${firstLesson.id}`,
            },
            {
              label: 'Bước 3 (10p)',
              detail: 'Thực hành lệnh Git đầu tiên trong study-workspace/ và xem Phòng Lab',
              href: '/lab',
            },
          ]
      : undefined;

    return {
      kind: 'placement',
      badge: isDeep ? 'Khởi động · Phiên 20 phút' : 'Bước đầu · 5 phút',
      title: 'Làm bài Đánh giá đầu vào 5 phút',
      reason:
        '10 câu nhẹ nhàng phủ đều 5 mảng để vẽ Biểu đồ Radar thực tế của bạn — sai cũng không sao, mình chỉ cần biết bạn đang mạnh mảng nào.',
      ctaLabel: 'Đánh giá đầu vào (5 phút)',
      href: '/practice?mode=placement',
      secondaryCta: {
        label: 'Hoặc đọc bài đầu tiên (Git & Python)',
        href: `/knowledge/${firstLesson.id}`,
      },
      sessionSteps: steps,
    };
  }

  // 2. Wrong answers ONLY on lessons already mastered -> reinforce before moving forward
  if (activeWrong.length > 0) {
    const first = activeWrong[0];
    const firstTopic = TOPICS.find((t) => t.id === first.topicId);
    const firstWrongLesson = KNOWLEDGE_LESSONS.find((l) => l.id === first.lessonId);
    const isDeep = minutes === 20;
    const reviewCount = isDeep ? activeWrong.length : Math.min(3, activeWrong.length);

    return {
      kind: 'review-wrong',
      badge: isDeep
        ? `Ôn sâu · 20 phút (${activeWrong.length} câu)`
        : `Ôn nhanh · ${reviewCount} câu`,
      title: isDeep
        ? `Gỡ triệt để ${activeWrong.length} câu vừa vấp sau khi học`
        : `Làm lại nhanh ${reviewCount} câu vừa vấp để xóa điểm mù`,
      reason: `Bạn đã đọc bài ${firstTopic ? `mảng ${firstTopic.shortName}` : 'này'} rồi nhưng vẫn bị nhầm — chốt lại ngay lúc trí nhớ còn nóng nhé.`,
      ctaLabel: isDeep ? `Ôn đủ ${activeWrong.length} câu sai` : `Ôn gọn ${reviewCount} câu sai`,
      href: isDeep ? '/practice?mode=review' : '/practice?mode=review&limit=3',
      secondaryCta: firstWrongLesson
        ? {
            label: 'Đọc lại bài gốc',
            href: `/knowledge/${firstWrongLesson.id}`,
          }
        : undefined,
      sessionSteps: isDeep
        ? [
            {
              label: 'Bước 1 (5p)',
              detail: `Làm lại toàn bộ ${activeWrong.length} câu sai thuộc bài đã học`,
              href: '/practice?mode=review',
            },
            {
              label: 'Bước 2 (5p)',
              detail: firstWrongLesson
                ? `Đọc kỹ mục Lỗi hay gặp của bài "${firstWrongLesson.title}"`
                : 'Đọc lại các bài vừa sai trong Kho Kiến Thức',
              href: firstWrongLesson ? `/knowledge/${firstWrongLesson.id}` : '/knowledge',
            },
            {
              label: 'Bước 3 (10p)',
              detail: 'Tự gõ lại ví dụ & kiểm chứng trong study-workspace/ hoặc Phòng Lab',
              href: '/lab',
            },
          ]
        : undefined,
    };
  }

  // 3. Walk Portfolio Stages sequentially with Hard Gate at each stage boundary
  for (const stageDef of PORTFOLIO_STAGES) {
    for (const topicId of stageDef.topics) {
      const topic = TOPICS.find((t) => t.id === topicId)!;
      const topicLessons = KNOWLEDGE_LESSONS.filter((l) => l.topicId === topicId);
      const nextUnread = topicLessons.find((l) => !masteredSet.has(l.id));
      const score = topicScores[topicId];

      if (nextUnread) {
        const isDeep = minutes === 20;
        return {
          kind: 'read-next-lesson',
          badge: isDeep
            ? `${topic.phase} · Phiên sâu 20 phút`
            : `${topic.phase} · ${nextUnread.duration}`,
          title: `Học tiếp: ${nextUnread.title}`,
          reason: isDeep
            ? `Phiên 20 phút gọn gàng: đọc bài ${topic.shortName}, luyện ngay 4 câu kiểm tra rồi thực hành 10 phút để nhớ lâu.`
            : `Theo đúng thứ tự Chặng ${stageDef.stage}, chỉ mất ${nextUnread.duration} để nắm thêm 1 mảnh ghép lõi của ${topic.shortName}.`,
          ctaLabel: 'Đọc bài ngay',
          href: `/knowledge/${nextUnread.id}`,
          secondaryCta: {
            label: `Luyện 4 câu ${topic.shortName}`,
            href: `/practice?topic=${topicId}`,
          },
          sessionSteps: isDeep
            ? [
                {
                  label: 'Bước 1 (5p)',
                  detail: `Đọc tập trung & đánh dấu đã nắm: ${nextUnread.title}`,
                  href: `/knowledge/${nextUnread.id}`,
                },
                {
                  label: 'Bước 2 (5p)',
                  detail: `Làm 4 câu luyện đề chuyên đề ${topic.shortName}`,
                  href: `/practice?topic=${topicId}`,
                },
                {
                  label: 'Bước 3 (10p)',
                  detail: 'Thực hiện thử thách thực hành trong study-workspace/ hoặc vẽ sơ đồ tại Phòng Lab',
                  href: '/lab',
                },
              ]
            : undefined,
        };
      }

      if (score === null || score < 75) {
        const isDeep = minutes === 20;
        return {
          kind: 'practice-topic',
          badge: isDeep
            ? `${topic.phase} · Phiên sâu 20 phút`
            : `${topic.phase} · 4 câu (~3 phút)`,
          title: `Chốt chuyên đề ${topic.shortName}`,
          reason:
            score === null
              ? `Bạn đã nắm đủ 4 bài ${topic.shortName}! Làm nhanh 4 câu để đo trục Radar này đạt >= 75% nhé.`
              : `Bạn đã đọc đủ 4 bài ${topic.shortName} (Radar hiện ${score}%) — kéo vững lên >= 75% trước khi bước sang phần tiếp theo nhé.`,
          ctaLabel: `Luyện 4 câu ${topic.shortName}`,
          href: `/practice?topic=${topicId}`,
          secondaryCta: {
            label: 'Ôn lại bài trong mảng này',
            href: `/knowledge?topic=${topicId}`,
          },
          sessionSteps: isDeep
            ? [
                {
                  label: 'Bước 1 (5p)',
                  detail: `Làm đề chốt 4 câu chuyên đề ${topic.shortName}`,
                  href: `/practice?topic=${topicId}`,
                },
                {
                  label: 'Bước 2 (5p)',
                  detail: `Soi lại các bài còn phân vân của ${topic.shortName}`,
                  href: `/knowledge?topic=${topicId}`,
                },
                {
                  label: 'Bước 3 (10p)',
                  detail: 'Áp dụng vào bài thực hành mini ở study-workspace/ hoặc vẽ sơ đồ Phòng Lab',
                  href: '/lab',
                },
              ]
            : undefined,
        };
      }
    }

    // HARD GATE: all topics in this stage are mastered & >= 75% -> require Portfolio #k started
    const stageProject = portfolio.find((p) => p.id === stageDef.portfolioId);
    if (stageProject && stageProject.status === 'pending') {
      const isDeep = minutes === 20;
      return {
        kind: 'portfolio-gate',
        portfolioId: stageProject.id,
        badge: `Cột mốc Portfolio #${stageDef.stage} · Chặng ${stageDef.stage}`,
        title: `Bắt đầu ${stageProject.title}`,
        reason: `Xuất sắc! Bạn đã hoàn thành toàn bộ kiến thức & Radar >= 75% của Chặng ${stageDef.stage}. Hãy chuyển Portfolio #${stageDef.stage} sang "Đang thực hiện" để chốt kiến thức bằng sản phẩm thật trước khi mở Chặng tiếp theo.`,
        ctaLabel: 'Mở Hồ sơ Portfolio',
        href: '/profile',
        secondaryCta: {
          label: 'Vẽ sơ đồ trên Phòng Lab',
          href: '/lab',
        },
        sessionSteps: isDeep
          ? [
              {
                label: 'Bước 1 (5p)',
                detail: `Đổi trạng thái Portfolio #${stageDef.stage} sang "Đang thực hiện" trên Hồ sơ`,
                href: '/profile',
              },
              {
                label: 'Bước 2 (5p)',
                detail: 'Phác thảo sơ đồ ERD / Sequence / Kiến trúc bằng Mermaid ở Phòng Lab',
                href: '/lab',
              },
              {
                label: 'Bước 3 (10p)',
                detail: 'Khởi tạo thư mục & khung dự án trong study-workspace/ cùng AI Mentor',
              },
            ]
          : undefined,
      };
    }
  }

  // 4. All stages & portfolio gates cleared
  const isDeep = minutes === 20;
  return {
    kind: 'mastery',
    badge: isDeep ? 'Phong độ xuất sắc · 20 phút' : 'Phong độ xuất sắc · 5 phút',
    title: isDeep ? 'Hoàn thiện Portfolio & Sổ Ý tưởng Startup' : 'Giữ phản xạ với Đề tổng hợp 10 câu',
    reason: isDeep
      ? 'Toàn bộ 5 trục Radar và các cột mốc Portfolio đã vào guồng! Hãy dành 20 phút nâng cấp sơ đồ kiến trúc và cập nhật repo GitHub.'
      : '5 mảng kỹ năng đều vững >= 75% — làm nhanh 1 đề tổng hợp 10 câu để giữ phản xạ nhé.',
    ctaLabel: isDeep ? 'Mở Phòng Lab' : 'Làm Đề tổng hợp',
    href: isDeep ? '/lab' : '/practice?topic=all',
    secondaryCta: {
      label: 'Xem Hồ sơ Portfolio',
      href: '/profile',
    },
    sessionSteps: isDeep
      ? [
          {
            label: 'Bước 1 (5p)',
            detail: 'Làm 1 lượt Đề tổng hợp 10 câu giữ phản xạ liên mảng',
            href: '/practice?topic=all',
          },
          {
            label: 'Bước 2 (5p)',
            detail: 'Chỉnh sửa & xuất sơ đồ kiến trúc .SVG cho README dự án',
            href: '/lab',
          },
          {
            label: 'Bước 3 (10p)',
            detail: 'Cập nhật link GitHub Portfolio & ghi thêm nỗi đau người dùng vào Sổ Startup',
            href: '/profile',
          },
        ]
      : undefined,
  };
}

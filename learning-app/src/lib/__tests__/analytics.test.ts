import { describe, expect, it } from 'vitest';
import { DEFAULT_PORTFOLIO, KNOWLEDGE_LESSONS, type PortfolioItem } from '@/data/curriculum';
import { PRACTICE_QUESTIONS } from '@/data/questions';
import {
  appendAnswerLogs,
  deriveActiveTopicId,
  deriveActiveWrongQueue,
  deriveAverageScore,
  deriveTopicScores,
  deriveWrongQueue,
  getNextAction,
  PHASE_ORDER,
  selectPlacementQuestions,
  selectQuestionsUnseenFirst,
  type AnswerLogEntry,
} from '@/lib/analytics';

function makeCorrectLogsForTopics(topics: ('git-py' | 'sql-erd' | 'ba' | 'ml-api' | 'genai')[]): AnswerLogEntry[] {
  return PRACTICE_QUESTIONS.filter((q) => topics.includes(q.topicId)).map((q, i) => ({
    questionId: q.id,
    topicId: q.topicId,
    lessonId: q.lessonId,
    correct: true,
    timestamp: 100 + i,
  }));
}

function lessonIdsForTopics(topics: ('git-py' | 'sql-erd' | 'ba' | 'ml-api' | 'genai')[]): string[] {
  return KNOWLEDGE_LESSONS.filter((l) => topics.includes(l.topicId)).map((l) => l.id);
}

describe('analytics engine — honest scoring, activeWrongQueue, 5p/20p & Hard Gate Portfolio', () => {
  it('returns null (Chưa đo) for all topics and null avgScore (never NaN) when answerLog is empty', () => {
    const scores = deriveTopicScores([]);
    expect(scores).toEqual({
      'git-py': null,
      'sql-erd': null,
      ba: null,
      'ml-api': null,
      genai: null,
    });

    const avg = deriveAverageScore(scores);
    expect(avg).toEqual({ avg: null, measuredCount: 0 });
    expect(Number.isNaN(avg.avg)).toBe(false);
  });

  it('prevents score gaming by deduplicating on unique questionId (uses latest attempt per question)', () => {
    const logs: AnswerLogEntry[] = [
      { questionId: 'q-git-1', topicId: 'git-py', lessonId: 'k-git-1', correct: true, timestamp: 1 },
      { questionId: 'q-git-1', topicId: 'git-py', lessonId: 'k-git-1', correct: true, timestamp: 2 },
      { questionId: 'q-git-1', topicId: 'git-py', lessonId: 'k-git-1', correct: true, timestamp: 3 },
      { questionId: 'q-git-2', topicId: 'git-py', lessonId: 'k-git-1', correct: false, timestamp: 4 },
    ];
    const scores = deriveTopicScores(logs);
    expect(scores['git-py']).toBe(50);
    expect(scores['sql-erd']).toBeNull();
  });

  it('caps answerLog PER TOPIC so 100 SQL drills never erase other topics', () => {
    let logs: AnswerLogEntry[] = [
      { questionId: 'q-git-1', topicId: 'git-py', lessonId: 'k-git-1', correct: true, timestamp: 1 },
    ];
    const sqlDrill: AnswerLogEntry[] = Array.from({ length: 100 }, (_, i) => ({
      questionId: 'q-sql-1',
      topicId: 'sql-erd',
      lessonId: 'k-sql-3',
      correct: true,
      timestamp: 10 + i,
    }));
    logs = appendAnswerLogs(logs, sqlDrill, 40);

    expect(logs.filter((l) => l.topicId === 'git-py')).toHaveLength(1);
    expect(logs.filter((l) => l.topicId === 'sql-erd')).toHaveLength(40);
    expect(deriveTopicScores(logs)['git-py']).toBe(100);
  });

  it('clears wrongQueue only when answering the EXACT same questionId correctly', () => {
    const logs: AnswerLogEntry[] = [
      { questionId: 'q-git-1', topicId: 'git-py', lessonId: 'k-git-1', correct: false, timestamp: 1 },
      { questionId: 'q-git-2', topicId: 'git-py', lessonId: 'k-git-1', correct: true, timestamp: 2 },
    ];
    expect(deriveWrongQueue(logs).map((w) => w.questionId)).toEqual(['q-git-1']);

    const cleared = deriveWrongQueue([
      ...logs,
      { questionId: 'q-git-1', topicId: 'git-py', lessonId: 'k-git-1', correct: true, timestamp: 3 },
    ]);
    expect(cleared).toEqual([]);
  });

  it('deriveActiveWrongQueue excludes unmastered future Placement failures so novices never jump ahead', () => {
    const placementLogs: AnswerLogEntry[] = [
      { questionId: 'q-ai-1', topicId: 'genai', lessonId: 'k-ai-1', correct: false, timestamp: 10 },
      { questionId: 'q-ml-1', topicId: 'ml-api', lessonId: 'k-ml-2', correct: false, timestamp: 11 },
      { questionId: 'q-git-1', topicId: 'git-py', lessonId: 'k-git-1', correct: false, timestamp: 12 },
    ];

    // No lessons mastered yet -> activeWrongQueue is EMPTY even though Radar records real 0% scores
    expect(deriveActiveWrongQueue(placementLogs, [])).toEqual([]);
    const scores = deriveTopicScores(placementLogs);
    expect(scores.genai).toBe(0);
    expect(deriveActiveTopicId([], scores)).toBe('git-py');

    // Mentor guides sequentially to Lesson 1 (/knowledge/k-git-1), NOT to GenAI or review trap
    const action = getNextAction({
      answerLog: placementLogs,
      masteredLessons: [],
      topicScores: scores,
      portfolio: DEFAULT_PORTFOLIO,
      minutes: 5,
    });
    expect(action.kind).toBe('read-next-lesson');
    expect(action.href).toBe('/knowledge/k-git-1');

    // Once k-git-1 IS mastered, q-git-1 enters activeWrongQueue (while unmastered q-ai-1 stays out!)
    const activeAfterRead = deriveActiveWrongQueue(placementLogs, ['k-git-1']);
    expect(activeAfterRead.map((e) => e.questionId)).toEqual(['q-git-1']);

    const review5 = getNextAction({
      answerLog: placementLogs,
      masteredLessons: ['k-git-1'],
      topicScores: scores,
      activeWrongQueue: activeAfterRead,
      portfolio: DEFAULT_PORTFOLIO,
      minutes: 5,
    });
    expect(review5.kind).toBe('review-wrong');
    expect(review5.href).toBe('/practice?mode=review&limit=3');
    expect(review5.sessionSteps).toBeUndefined();

    const review20 = getNextAction({
      answerLog: placementLogs,
      masteredLessons: ['k-git-1'],
      topicScores: scores,
      activeWrongQueue: activeAfterRead,
      portfolio: DEFAULT_PORTFOLIO,
      minutes: 20,
    });
    expect(review20.kind).toBe('review-wrong');
    expect(review20.href).toBe('/practice?mode=review');
    expect(review20.sessionSteps?.length).toBeGreaterThanOrEqual(2);
  });

  it('enforces Portfolio Hard Gate for port-1, port-2, and port-3 when stage is mastered & >= 75%', () => {
    // Stage 1 complete (git-py + sql-erd + ba) with port-1 still pending -> Hard Gate!
    const stage1Lessons = lessonIdsForTopics(['git-py', 'sql-erd', 'ba']);
    const stage1Logs = makeCorrectLogsForTopics(['git-py', 'sql-erd', 'ba']);
    const stage1Scores = deriveTopicScores(stage1Logs);
    const portfolio: PortfolioItem[] = DEFAULT_PORTFOLIO.map((p) => ({ ...p }));

    const gate1 = getNextAction({
      answerLog: stage1Logs,
      masteredLessons: stage1Lessons,
      topicScores: stage1Scores,
      portfolio,
      minutes: 5,
    });
    expect(gate1.kind).toBe('portfolio-gate');
    expect(gate1.portfolioId).toBe('port-1');
    expect(gate1.sessionSteps).toBeUndefined();

    const gate1Deep = getNextAction({
      answerLog: stage1Logs,
      masteredLessons: stage1Lessons,
      topicScores: stage1Scores,
      portfolio,
      minutes: 20,
    });
    expect(gate1Deep.kind).toBe('portfolio-gate');
    expect(gate1Deep.sessionSteps?.length).toBe(3);

    // Once port-1 switches to 'doing', Mentor unlocks Stage 2 (ml-api first lesson)
    portfolio[0].status = 'doing';
    const unlockStage2 = getNextAction({
      answerLog: stage1Logs,
      masteredLessons: stage1Lessons,
      topicScores: stage1Scores,
      portfolio,
      minutes: 5,
    });
    expect(unlockStage2.kind).toBe('read-next-lesson');
    expect(unlockStage2.href).toBe('/knowledge/k-ml-0');

    // Stage 2 complete -> Hard Gate port-2
    const stage2Lessons = lessonIdsForTopics(['git-py', 'sql-erd', 'ba', 'ml-api']);
    const stage2Logs = makeCorrectLogsForTopics(['git-py', 'sql-erd', 'ba', 'ml-api']);
    const gate2 = getNextAction({
      answerLog: stage2Logs,
      masteredLessons: stage2Lessons,
      topicScores: deriveTopicScores(stage2Logs),
      portfolio,
      minutes: 5,
    });
    expect(gate2.kind).toBe('portfolio-gate');
    expect(gate2.portfolioId).toBe('port-2');

    // Unlock port-2 & complete Stage 3 -> Hard Gate port-3
    portfolio[1].status = 'done';
    const allLessons = lessonIdsForTopics(['git-py', 'sql-erd', 'ba', 'ml-api', 'genai']);
    const allLogs = makeCorrectLogsForTopics(['git-py', 'sql-erd', 'ba', 'ml-api', 'genai']);
    const gate3 = getNextAction({
      answerLog: allLogs,
      masteredLessons: allLessons,
      topicScores: deriveTopicScores(allLogs),
      portfolio,
      minutes: 5,
    });
    expect(gate3.kind).toBe('portfolio-gate');
    expect(gate3.portfolioId).toBe('port-3');

    // Unlock port-3 -> Mastery with distinct 5p vs 20p
    portfolio[2].status = 'doing';
    const mastery5 = getNextAction({
      answerLog: allLogs,
      masteredLessons: allLessons,
      topicScores: deriveTopicScores(allLogs),
      portfolio,
      minutes: 5,
    });
    const mastery20 = getNextAction({
      answerLog: allLogs,
      masteredLessons: allLessons,
      topicScores: deriveTopicScores(allLogs),
      portfolio,
      minutes: 20,
    });
    expect(mastery5.kind).toBe('mastery');
    expect(mastery5.sessionSteps).toBeUndefined();
    expect(mastery20.kind).toBe('mastery');
    expect(mastery20.sessionSteps?.length).toBe(3);
  });

  it('produces real 20-minute sessionSteps on new-learner Placement (including setup step when setupCheckedCount < 4)', () => {
    const new5 = getNextAction({
      answerLog: [],
      masteredLessons: [],
      topicScores: deriveTopicScores([]),
      setupCheckedCount: 2,
      minutes: 5,
    });
    expect(new5.kind).toBe('placement');
    expect(new5.sessionSteps).toBeUndefined();
    expect(new5.secondaryCta?.href).toBe('/knowledge/k-git-1');

    const new20 = getNextAction({
      answerLog: [],
      masteredLessons: [],
      topicScores: deriveTopicScores([]),
      setupCheckedCount: 2,
      minutes: 20,
    });
    expect(new20.kind).toBe('placement');
    expect(new20.sessionSteps?.length).toBe(3);
    expect(new20.sessionSteps?.[0].href).toBe('/lab?tab=setup');
  });

  it('selects Placement Test stratified (2x5=10) and isolates topic drill with unseen-first', () => {
    const placement = selectPlacementQuestions(PRACTICE_QUESTIONS, 2, () => 0.42);
    expect(placement).toHaveLength(10);

    const sqlPool = PRACTICE_QUESTIONS.filter((q) => q.topicId === 'sql-erd');
    const seenLog: AnswerLogEntry[] = [
      { questionId: 'q-sql-1', topicId: 'sql-erd', lessonId: 'k-sql-3', correct: true, timestamp: 1 },
      { questionId: 'q-sql-2', topicId: 'sql-erd', lessonId: 'k-sql-2', correct: true, timestamp: 2 },
    ];
    const picked = selectQuestionsUnseenFirst(sqlPool, seenLog, 4, () => 0.1);
    expect(picked).toHaveLength(4);
    expect(picked.every((q) => q.topicId === 'sql-erd')).toBe(true);
    // None of the 4 picked questions should be the 2 already-seen ones since 6 unseen SQL questions exist
    expect(picked.some((q) => q.id === 'q-sql-1' || q.id === 'q-sql-2')).toBe(false);
  });

  it('syncs deriveActiveTopicId with Portfolio Hard Gate (null while port-1 pending, ml-api once doing)', () => {
    const stage1Lessons = lessonIdsForTopics(['git-py', 'sql-erd', 'ba']);
    const stage1Scores = deriveTopicScores(makeCorrectLogsForTopics(['git-py', 'sql-erd', 'ba']));
    const portfolio: PortfolioItem[] = DEFAULT_PORTFOLIO.map((p) => ({ ...p }));

    expect(deriveActiveTopicId(stage1Lessons, stage1Scores, portfolio)).toBeNull();

    portfolio[0].status = 'doing';
    expect(deriveActiveTopicId(stage1Lessons, stage1Scores, portfolio)).toBe('ml-api');
  });
});

describe('curriculum & question bank data integrity (Full Expansion — 42 lessons / 84 questions)', () => {
  it('has 42 unique lessons (8/8/8/10/8), starts with k-git-1, and ALL 42 lessons have deep cores >= 850 chars without raw ### headings', () => {
    expect(KNOWLEDGE_LESSONS).toHaveLength(42);
    expect(KNOWLEDGE_LESSONS[0].id).toBe('k-git-1');

    const lessonIds = new Set(KNOWLEDGE_LESSONS.map((l) => l.id));
    expect(lessonIds.size).toBe(42);

    const expectedLessonCounts: Record<string, number> = {
      'git-py': 8,
      'sql-erd': 8,
      ba: 8,
      'ml-api': 10,
      genai: 8,
    };
    for (const topicId of PHASE_ORDER) {
      const lessons = KNOWLEDGE_LESSONS.filter((l) => l.topicId === topicId);
      expect(lessons, `lesson count for ${topicId}`).toHaveLength(expectedLessonCounts[topicId]);
    }

    for (const lesson of KNOWLEDGE_LESSONS) {
      expect(lesson.practiceChallenge, `${lesson.id} practiceChallenge`).toBeDefined();
      expect(lesson.practiceChallenge!.title.trim().length).toBeGreaterThan(0);
      expect(lesson.practiceChallenge!.workspacePath.trim().startsWith('study-workspace/')).toBe(true);
      expect(lesson.practiceChallenge!.task.trim().length).toBeGreaterThan(0);
      expect(lesson.core.length, `${lesson.id} core depth (${lesson.core.length})`).toBeGreaterThanOrEqual(850);
      expect(lesson.core.includes('###'), `${lesson.id} no raw ### heading`).toBe(false);
    }
  });

  it('has exactly 84 unique questions (16/16/16/20/16) with exactly 2 questions per lesson', () => {
    expect(PRACTICE_QUESTIONS).toHaveLength(84);
    const ids = new Set(PRACTICE_QUESTIONS.map((q) => q.id));
    expect(ids.size).toBe(84);

    const expectedQuestionCounts: Record<string, number> = {
      'git-py': 16,
      'sql-erd': 16,
      ba: 16,
      'ml-api': 20,
      genai: 16,
    };
    for (const topicId of PHASE_ORDER) {
      const topicQuestions = PRACTICE_QUESTIONS.filter((q) => q.topicId === topicId);
      expect(topicQuestions, `question count for ${topicId}`).toHaveLength(expectedQuestionCounts[topicId]);
    }

    for (const lesson of KNOWLEDGE_LESSONS) {
      const lessonQuestions = PRACTICE_QUESTIONS.filter((q) => q.lessonId === lesson.id);
      expect(lessonQuestions, `lesson ${lesson.id}`).toHaveLength(2);
    }
  });

  it('validates every spot-bug bugLine range and every multiple-choice options integrity', () => {
    for (const q of PRACTICE_QUESTIONS) {
      if (q.kind === 'spot-bug') {
        expect(q.lines && q.lines.length > 0, `${q.id} lines`).toBe(true);
        expect(typeof q.bugLine, `${q.id} bugLine`).toBe('number');
        expect(q.bugLine! >= 1 && q.bugLine! <= q.lines!.length, `${q.id} bugLine bounds`).toBe(true);
      }
      if (q.options) {
        expect(q.options, `${q.id} options length`).toHaveLength(4);
        const correctCount = q.options.filter((o) => o.correct).length;
        expect(correctCount, `${q.id} exactly 1 correct option`).toBe(1);
      }
    }
  });
});

import { describe, expect, it } from 'vitest';
import {
  createDefaultPersistedState,
  CURRENT_SCHEMA_VERSION,
  isSafeHttpUrl,
  sanitizeState,
} from '@/lib/stateSchema';

describe('stateSchema — SSR safety, Zod validation & v1 -> v2 migration', () => {
  it('uses static SSR-safe createdAt in default state (no Date hydration mismatch)', () => {
    const def = createDefaultPersistedState();
    expect(def.startupIdeas[0]?.createdAt).toBe('Khởi tạo sẵn');
  });

  it('migrates v1 state cleanly, preserving learnerName & masteredLessons while dropping fake topicScores', () => {
    const v1Raw = {
      learnerName: 'Nguyễn Minh Hùng',
      masteredLessons: ['k-git-1', 'k-sql-2', 'invalid-lesson-id'],
      topicScores: { 'git-py': 35, 'sql-erd': 30, ba: 40, 'ml-api': 20, genai: 20 },
      quizHistory: [
        {
          id: 'quiz-1',
          title: 'Đề tổng hợp',
          topicId: 'all',
          score: 80,
          correct: 8,
          total: 10,
          date: '20:00 · 15/12/2026',
        },
      ],
      setupChecked: ['setup-git', 'unknown-setup'],
      startupIdeas: [
        {
          id: 'idea-99',
          title: 'App ghi chú bài giảng',
          pain: 'Hay quên deadline ôn thi',
          createdAt: '15/12/2026',
        },
      ],
    };

    const { state, migratedFromV1, valid } = sanitizeState(v1Raw);
    expect(valid).toBe(true);
    expect(migratedFromV1).toBe(true);
    expect(state.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    expect(state.learnerName).toBe('Nguyễn Minh Hùng');
    expect(state.masteredLessons).toEqual(['k-git-1', 'k-sql-2']);
    expect(state.answerLog).toEqual([]);
    expect(state.setupChecked).toEqual(['setup-git']);
    expect(state.startupIdeas).toHaveLength(1);
    expect(state.migratedFromV1NoticeShown).toBe(false);
    expect('topicScores' in state).toBe(false);
  });

  it('rejects corrupt/malicious URLs and invalid payloads safely', () => {
    expect(isSafeHttpUrl('https://github.com/hung/prep')).toBe(true);
    expect(isSafeHttpUrl('javascript:alert(1)')).toBe(false);

    const bad = sanitizeState({
      schemaVersion: 2,
      learnerName: '   ',
      answerLog: [
        {
          questionId: 'q-git-1',
          topicId: 'not-a-topic',
          lessonId: 'k-git-1',
          correct: true,
          timestamp: 1,
        },
      ],
      portfolio: [
        {
          id: 'port-1',
          phase: 'GĐ 1',
          title: 'Project 1',
          status: 'doing',
          repoUrl: 'javascript:alert(1)',
        },
      ],
    });

    expect(bad.state.learnerName).toBe('Sinh viên HTTT');
    expect(bad.state.answerLog).toEqual([]);
    expect(bad.state.portfolio[0].repoUrl).toBe('');
  });
});

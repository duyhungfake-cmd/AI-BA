import { TOPICS, type KnowledgeLesson, type PortfolioItem } from '@/data/curriculum';
import type { PracticeQuestion } from '@/data/questions';
import type { TopicScoresMap } from '@/lib/analytics';

const MAX_INLINE_URI_LEN = 1800;

/**
 * Build a safe `antigravity://open?prompt=...` deep link URI synchronously
 * so native `<a href=...>` clicks preserve browser user-gesture activation.
 */
export function buildAntigravityUri(fullPrompt: string): string {
  const encoded = encodeURIComponent(fullPrompt);
  const targetPrompt =
    encoded.length <= MAX_INLINE_URI_LEN
      ? encoded
      : encodeURIComponent(
          'Mình vừa copy bối cảnh bài học từ PREP AI-BA vào Clipboard — bấm Ctrl+V rồi Enter để AI Mentor hỗ trợ ngay nhé!'
        );
  return `antigravity://open?prompt=${targetPrompt}`;
}

/**
 * Fire-and-forget clipboard copy alongside a native `<a href="antigravity://...">` click.
 * Never awaited before protocol navigation so Chromium never drops user activation.
 */
export function copyPromptInBackground(fullPrompt: string, onDone?: (copied: boolean) => void): void {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    navigator.clipboard
      .writeText(fullPrompt)
      .then(() => onDone?.(true))
      .catch(() => onDone?.(false));
  } else {
    onDone?.(false);
  }
}

export function buildWrongQuestionPrompt(question: PracticeQuestion, explanation: string): string {
  const topic = TOPICS.find((t) => t.id === question.topicId)?.shortName || question.topicId;
  return [
    `Mình vừa làm sai 1 câu mảng ${topic} trên PREP AI-BA:`,
    `- Tiêu đề: ${question.title}`,
    `- Tình huống: ${question.scenario}`,
    `- Giải thích ngắn: ${explanation}`,
    '',
    'Hãy đóng vai AI Mentor (theo AGENTS.md): giải thích lại bản chất thật ngắn gọn bằng 1 ví dụ đời thực dễ nhớ cho sinh viên năm 2 HTTT, sau đó hỏi mình 1 câu kiểm tra nhỏ để chắc chắn mình đã hiểu nhé!',
  ].join('\n');
}

export function buildMermaidReviewPrompt(mermaidCode: string): string {
  return [
    'Mình vừa vẽ sơ đồ hệ thống bằng Mermaid trong Phòng Lab của PREP AI-BA:',
    '```mermaid',
    mermaidCode.trim(),
    '```',
    '',
    'Hãy đóng vai Senior BA + AI Engineer review ngắn gọn giúp mình: (1) 2 điểm đã làm tốt, (2) 2 lỗi thiết kế hoặc edge case thực tế cần bổ sung, và gợi ý cách sửa (không cần viết lại toàn bộ trừ khi mình hỏi).',
  ].join('\n');
}

export function buildStatusMentorPrompt(params: {
  learnerName: string;
  masteredCount: number;
  totalLessons: number;
  topicScores: TopicScoresMap;
  wrongCount: number;
}): string {
  const scoreSummary = TOPICS.map((t) => {
    const val = params.topicScores[t.id];
    return `- ${t.shortName}: ${val !== null ? `${val}%` : 'Chưa đo'}`;
  }).join('\n');

  return [
    `Chào AI Mentor! Đây là tình trạng học tập hiện tại của mình (${params.learnerName}) trên PREP AI-BA:`,
    `- Kho Kiến Thức: Đã nắm ${params.masteredCount}/${params.totalLessons} bài`,
    `- Số câu đang cần ôn lại: ${params.wrongCount}`,
    '- Biểu đồ Radar 5 kỹ năng:',
    scoreSummary,
    '',
    'Dựa trên trạng thái này, hãy gợi ý cho mình 1 bài tập thực hành nhỏ 15–20 phút trong study-workspace phù hợp nhất lúc này (không gây áp lực deadline).',
  ].join('\n');
}

export function buildLessonPracticePrompt(lesson: KnowledgeLesson): string {
  const workspacePath = lesson.practiceChallenge?.workspacePath || 'study-workspace/';
  const task =
    lesson.practiceChallenge?.task ||
    `Tự viết lại và mở rộng ví dụ "${lesson.exampleTitle}" trong bài "${lesson.title}" để kiểm chứng cách tránh lỗi: ${lesson.pitfall}`;

  return [
    `Mình vừa đọc xong bài "${lesson.title}" (${lesson.chapter}) trên PREP AI-BA và muốn làm thử thách thực hành 15 phút:`,
    `- Thư mục thực hành: ${workspacePath}`,
    `- Đề bài: ${task}`,
    '',
    'Hãy đóng vai AI Mentor (theo AGENTS.md): hướng dẫn mình từng bước nhỏ (không làm hộ hết), sau khi mình gửi bài làm thì nhận xét và gợi ý tối ưu nhé!',
  ].join('\n');
}

export function buildPortfolioKickoffPrompt(item: PortfolioItem): string {
  return [
    `Mình vừa đạt mốc mở dự án Portfolio trên PREP AI-BA:`,
    `- Chặng: ${item.phase}`,
    `- Tên dự án: ${item.title}`,
    `- Trạng thái hiện tại: ${item.status}`,
    '',
    'Hãy đóng vai AI Mentor + Senior AI-BA (theo AGENTS.md): gợi ý giúp mình cấu trúc thư mục gọn trong study-workspace/, 3 mốc nhỏ đầu tiên (mỗi mốc 20–30 phút) và tiêu chí hoàn thành (Definition of Done) cho dự án này nhé!',
  ].join('\n');
}

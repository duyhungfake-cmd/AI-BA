'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FolderCode,
  Sparkles,
  Target,
} from 'lucide-react';
import { KNOWLEDGE_LESSONS, type TopicId } from '@/data/curriculum';
import {
  buildAntigravityUri,
  buildLessonPracticePrompt,
  copyPromptInBackground,
} from '@/lib/antigravityBridge';
import { useAppStore } from '@/lib/store';
import { FormattedText } from '@/components/FormattedText';

const DEFAULT_WORKSPACE_DIR: Record<TopicId, string> = {
  'git-py': 'study-workspace/phase-1-core-ba-sql/',
  'sql-erd': 'study-workspace/phase-1-core-ba-sql/',
  ba: 'study-workspace/phase-1-core-ba-sql/',
  'ml-api': 'study-workspace/phase-2-ml-fastapi/',
  genai: 'study-workspace/phase-3-genai-rag-agent/',
};

export default function LessonReaderClient() {
  const params = useParams<{ lessonId: string }>();
  const router = useRouter();
  const { state, hydrated, toggleMasteredLesson, showToast } = useAppStore();
  const [copied, setCopied] = useState(false);

  const lesson = KNOWLEDGE_LESSONS.find((l) => l.id === params?.lessonId);

  if (!lesson) {
    return (
      <div className="pt-32 pb-24 bg-[#F8FAFC] min-h-[100dvh] px-4">
        <div className="max-w-xl mx-auto rounded-3xl bg-white border border-slate-200 p-8 text-center space-y-4">
          <h1 className="text-xl font-extrabold text-[#233876]">Không tìm thấy bài học này</h1>
          <p className="text-sm text-slate-500">
            Đường dẫn bài học có thể đã thay đổi. Hãy quay lại Kho Kiến Thức để chọn bài phù hợp nhé.
          </p>
          <Link
            href="/knowledge"
            className="inline-flex items-center gap-2 rounded-full bg-[#0071F9] text-white text-sm font-bold px-6 py-3"
          >
            <ArrowLeft className="w-4 h-4" /> Về Kho Kiến Thức
          </Link>
        </div>
      </div>
    );
  }

  const topicLessons = KNOWLEDGE_LESSONS.filter((l) => l.topicId === lesson.topicId);
  const idxInTopic = topicLessons.findIndex((l) => l.id === lesson.id);
  const prevLesson = idxInTopic > 0 ? topicLessons[idxInTopic - 1] : null;
  const nextLesson = idxInTopic >= 0 && idxInTopic + 1 < topicLessons.length ? topicLessons[idxInTopic + 1] : null;
  const isMastered = hydrated && state.masteredLessons.includes(lesson.id);

  const challenge = lesson.practiceChallenge ?? {
    title: `Tự tái hiện & mở rộng ví dụ "${lesson.exampleTitle}"`,
    workspacePath: DEFAULT_WORKSPACE_DIR[lesson.topicId],
    task: `Tạo file nhỏ trong \`${DEFAULT_WORKSPACE_DIR[lesson.topicId]}\` mô phỏng lại \`${lesson.exampleTitle}\`, cố tình tạo thử tình huống lỗi ở mục "Lỗi hay gặp" rồi tự sửa lại để kiểm chứng bản chất.`,
  };

  const practicePrompt = buildLessonPracticePrompt(lesson);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(lesson.example);
      setCopied(true);
      showToast('Đã copy ví dụ mẫu!');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast('Không thể tự copy — hãy bôi đen và nhấn Ctrl+C.');
    }
  };

  const handleCompleteAndNext = () => {
    if (!isMastered) {
      toggleMasteredLesson(lesson.id);
      showToast('Tuyệt vời! Đã đánh dấu nắm vững bài học.');
    }
    if (nextLesson) {
      router.push(`/knowledge/${nextLesson.id}`);
    } else {
      router.push(`/practice?topic=${lesson.topicId}`);
    }
  };

  return (
    <div className="pt-28 pb-24 bg-[#F8FAFC] min-h-[100dvh]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
        {/* Top Back Navigation & Position */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href={`/knowledge?topic=${lesson.topicId}`}
            className="inline-flex items-center gap-2 rounded-full bg-white hover:bg-slate-50 border border-slate-200 px-4 py-2 text-xs font-bold text-[#233876] shadow-sm transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại Kho Kiến Thức</span>
          </Link>

          <div className="flex items-center gap-2">
            <span className="rounded-full bg-[#DFF1FF] text-[#0071F9] text-xs font-bold px-3.5 py-1.5">
              {lesson.chapter} · Bài {idxInTopic + 1}/{topicLessons.length}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white border border-slate-200 text-slate-500 text-xs font-semibold px-3 py-1.5">
              <Clock className="w-3.5 h-3.5" /> {lesson.duration}
            </span>
          </div>
        </div>

        {/* Focused Lesson Reader */}
        <article className="rounded-[32px] bg-white border border-slate-100 shadow-[0_16px_44px_rgba(0,27,94,0.08)] p-6 sm:p-10 space-y-6 overflow-hidden">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#233876] leading-tight">
              {lesson.title}
            </h1>
            {isMastered && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold px-3.5 py-1.5 shrink-0">
                <CheckCircle2 className="w-4 h-4" /> Đã nắm vững
              </span>
            )}
          </div>

          <FormattedText
            text={lesson.core}
            className="text-slate-600 leading-relaxed text-[15px]"
          />

          {/* Code / Example Block */}
          <div className="rounded-2xl bg-[#0F172A] text-slate-100 overflow-hidden border border-slate-800">
            <div className="flex items-center justify-between px-4 py-2.5 bg-white/5 border-b border-white/10">
              <span className="font-mono text-xs text-slate-300">{lesson.exampleTitle}</span>
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-300 hover:text-white"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Đã copy' : 'Copy'}</span>
              </button>
            </div>
            <pre className="p-4 sm:p-5 font-mono text-xs sm:text-[13px] leading-relaxed overflow-x-auto whitespace-pre">
              {lesson.example}
            </pre>
          </div>

          {/* Pitfall Callout */}
          <div className="rounded-2xl bg-amber-50/80 border border-amber-200/80 p-4 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-sm text-amber-950 min-w-0">
              <strong className="font-bold">Lỗi hay gặp cần tránh: </strong>
              <FormattedText text={lesson.pitfall} inline />
            </div>
          </div>

          {/* 15-Minute Practical Challenge */}
          <div className="rounded-2xl bg-[#EBF5FF]/70 border border-blue-200/80 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#0071F9]">
                <FolderCode className="w-4 h-4" /> Thử thách thực hành 15 phút
              </span>
              <code className="rounded-full bg-white px-3 py-1 font-mono text-[11px] font-semibold text-[#233876] border border-blue-100">
                {challenge.workspacePath}
              </code>
            </div>
            <div className="font-bold text-sm text-[#233876]">{challenge.title}</div>
            <FormattedText text={challenge.task} className="text-sm text-slate-700 leading-relaxed" />
            <div className="pt-1">
              <a
                href={buildAntigravityUri(practicePrompt)}
                onClick={() =>
                  copyPromptInBackground(practicePrompt, (ok) =>
                    showToast(
                      ok
                        ? 'Đã copy đề thử thách & gọi Antigravity (nếu đang mở trong tab nội bộ, chỉ cần Ctrl+V vào khung chat)!'
                        : 'Đang gọi Antigravity...'
                    )
                  )
                }
                className="inline-flex items-center gap-2 rounded-full bg-white hover:bg-blue-50 border border-[#0071F9]/30 text-[#0071F9] text-xs font-extrabold px-4 py-2.5 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Nhờ AI Mentor hướng dẫn / chấm bài này</span>
              </a>
            </div>
          </div>

          {/* Bottom Step Controls */}
          <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              {prevLesson && (
                <Link
                  href={`/knowledge/${prevLesson.id}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs px-4 py-2.5 transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Bài trước
                </Link>
              )}
              <button
                type="button"
                onClick={() => {
                  toggleMasteredLesson(lesson.id);
                  showToast(isMastered ? 'Đã bỏ đánh dấu bài học.' : 'Tuyệt vời! Đã đánh dấu nắm vững bài học.');
                }}
                className={`inline-flex items-center gap-1.5 rounded-full font-bold text-xs px-4 py-2.5 transition-colors ${
                  isMastered
                    ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{isMastered ? 'Bỏ đánh dấu đã nắm' : 'Đánh dấu đã nắm'}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href={`/practice?topic=${lesson.topicId}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-white hover:bg-slate-50 border border-slate-200 text-[#233876] font-bold text-xs px-4 py-3 transition-colors"
              >
                <Target className="w-3.5 h-3.5 text-[#0071F9]" />
                <span>Luyện đề chuyên đề</span>
              </Link>

              <button
                type="button"
                onClick={handleCompleteAndNext}
                className="inline-flex items-center gap-2 rounded-full bg-[#0071F9] hover:bg-[#005DD1] text-white font-extrabold text-sm px-6 py-3 shadow-sm transition-all active:scale-[0.98]"
              >
                <span>
                  {nextLesson
                    ? isMastered
                      ? 'Sang bài tiếp theo'
                      : 'Đánh dấu đã nắm & Bài tiếp theo'
                    : isMastered
                      ? 'Luyện đề chốt chuyên đề'
                      : 'Đánh dấu đã nắm & Luyện đề chốt mảng'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}

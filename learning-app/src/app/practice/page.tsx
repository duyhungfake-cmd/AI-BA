'use client';

import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Lightbulb,
  MessageSquareText,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Target,
  XCircle,
} from 'lucide-react';
import { KNOWLEDGE_LESSONS, TOPICS, type TopicId } from '@/data/curriculum';
import { PRACTICE_QUESTIONS, type PracticeQuestion } from '@/data/questions';
import {
  selectPlacementQuestions,
  selectQuestionsUnseenFirst,
  shuffleArray,
  type AnswerLogEntry,
} from '@/lib/analytics';
import {
  buildAntigravityUri,
  buildWrongQuestionPrompt,
  copyPromptInBackground,
} from '@/lib/antigravityBridge';
import { useAppStore } from '@/lib/store';
import { RadarChart } from '@/components/RadarChart';
import { FormattedText } from '@/components/FormattedText';

type ExamSelection = TopicId | 'all' | 'placement' | 'review';

interface AnswerRecord {
  question: PracticeQuestion;
  correct: boolean;
  explanation: string;
}

function randomizeOptions(list: PracticeQuestion[]): PracticeQuestion[] {
  return list.map((q) => (q.options ? { ...q, options: shuffleArray(q.options) } : q));
}

function PracticeContent() {
  const searchParams = useSearchParams();
  const { state, hydrated, recordQuizResult, showToast } = useAppStore();

  const [selectedMode, setSelectedMode] = useState<ExamSelection>('all');
  const [phase, setPhase] = useState<'lobby' | 'exam' | 'result'>('lobby');
  const [questions, setQuestions] = useState<PracticeQuestion[]>([]);
  const [idx, setIdx] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const [answered, setAnswered] = useState<{
    correct: boolean;
    explanation: string;
    pickedIndex?: number;
    pickedLine?: number;
  } | null>(null);
  const [records, setRecords] = useState<AnswerRecord[]>([]);
  const autoStartHandledRef = useRef<string | null>(null);
  const stageTopRef = useRef<HTMLDivElement | null>(null);

  const scrollToStageTop = () => {
    if (typeof window === 'undefined') return;
    if (stageTopRef.current) {
      stageTopRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const reviewPool =
    state.activeWrongQueue.length > 0 ? state.activeWrongQueue : state.wrongQueue;

  const startExam = useCallback(
    (choice: ExamSelection, limit?: number) => {
      setSelectedMode(choice);
      let picked: PracticeQuestion[] = [];

      if (choice === 'placement') {
        picked = selectPlacementQuestions(PRACTICE_QUESTIONS, 2);
      } else if (choice === 'review') {
        const sourceQueue =
          state.activeWrongQueue.length > 0 ? state.activeWrongQueue : state.wrongQueue;
        const capped = limit && limit > 0 ? sourceQueue.slice(0, limit) : sourceQueue;
        picked = capped
          .map((w) => PRACTICE_QUESTIONS.find((q) => q.id === w.questionId))
          .filter((q): q is PracticeQuestion => Boolean(q));
        if (picked.length === 0) {
          showToast('Tuyệt vời! Bạn không còn câu sai nào cần ôn lại.');
          return;
        }
      } else if (choice === 'all') {
        picked = selectQuestionsUnseenFirst(PRACTICE_QUESTIONS, state.answerLog, 10);
      } else {
        const ownPool = PRACTICE_QUESTIONS.filter((q) => q.topicId === choice);
        picked = selectQuestionsUnseenFirst(ownPool, state.answerLog, 4);
      }

      setQuestions(randomizeOptions(picked));
      setIdx(0);
      setShowHint(false);
      setConfirmExit(false);
      setAnswered(null);
      setRecords([]);
      setPhase('exam');
      setTimeout(scrollToStageTop, 30);
    },
    [state.activeWrongQueue, state.answerLog, state.wrongQueue, showToast]
  );

  // Respect URL params (?mode=placement | ?mode=review&limit=3 | ?topic=...) after hydration
  useEffect(() => {
    if (!hydrated) return;
    const mode = searchParams.get('mode');
    const limitParam = searchParams.get('limit');
    const parsedLimit = limitParam ? Number.parseInt(limitParam, 10) : undefined;
    const validLimit = parsedLimit && Number.isFinite(parsedLimit) && parsedLimit > 0 ? parsedLimit : undefined;
    const topic = searchParams.get('topic') as TopicId | 'all' | null;
    const key = `${mode || ''}|${validLimit || ''}|${topic || ''}`;

    if (mode === 'placement' || mode === 'review') {
      setSelectedMode(mode);
      if (autoStartHandledRef.current !== key) {
        autoStartHandledRef.current = key;
        if (mode === 'placement' || (mode === 'review' && reviewPool.length > 0)) {
          startExam(mode, validLimit);
        }
      }
      return;
    }

    if (topic === 'all' || (topic && TOPICS.some((x) => x.id === topic))) {
      setSelectedMode(topic);
      autoStartHandledRef.current = key;
    }
  }, [hydrated, searchParams, startExam, reviewPool.length]);

  const currentQ = questions[idx];

  const submitOption = (optIndex: number) => {
    if (!currentQ || answered || !currentQ.options) return;
    const opt = currentQ.options[optIndex];
    setAnswered({ correct: opt.correct, explanation: opt.explanation, pickedIndex: optIndex });
    setRecords((prev) => [...prev, { question: currentQ, correct: opt.correct, explanation: opt.explanation }]);
  };

  const submitCodeLine = (lineNum: number) => {
    if (!currentQ || answered) return;
    const ok = lineNum === currentQ.bugLine;
    const explanation = ok
      ? currentQ.correctExplanation || 'Bắt lỗi chính xác!'
      : `Dòng ${lineNum}: ${currentQ.wrongExplanation || 'Chưa đúng dòng chứa lỗi.'} (Đáp án đúng: Dòng ${currentQ.bugLine} — ${currentQ.correctExplanation})`;
    setAnswered({ correct: ok, explanation, pickedLine: lineNum });
    setRecords((prev) => [...prev, { question: currentQ, correct: ok, explanation }]);
  };

  const nextOrFinish = () => {
    if (idx + 1 < questions.length) {
      setIdx((n) => n + 1);
      setShowHint(false);
      setAnswered(null);
      setTimeout(scrollToStageTop, 30);
      return;
    }

    const correctCount = records.filter((r) => r.correct).length;
    const score = Math.round((correctCount / Math.max(1, questions.length)) * 100);
    const now = Date.now();
    const entries: AnswerLogEntry[] = records.map((r, i) => ({
      questionId: r.question.id,
      topicId: r.question.topicId,
      lessonId: r.question.lessonId,
      correct: r.correct,
      timestamp: now + i,
    }));

    const quizTitle =
      selectedMode === 'placement'
        ? 'Đánh giá đầu vào (5 mảng · 10 câu)'
        : selectedMode === 'review'
          ? `Ôn tập câu từng sai (${questions.length} câu)`
          : selectedMode === 'all'
            ? 'Đề tổng hợp toàn lộ trình (10 câu)'
            : `Chuyên đề ${TOPICS.find((t) => t.id === selectedMode)?.shortName || ''} (${questions.length} câu)`;

    recordQuizResult(
      {
        title: quizTitle,
        topicId: selectedMode,
        score,
        correct: correctCount,
        total: questions.length,
      },
      entries
    );
    setPhase('result');
    setTimeout(scrollToStageTop, 30);
  };

  const handleExitExam = () => {
    if (records.length === 0 || confirmExit) {
      setConfirmExit(false);
      setPhase('lobby');
    } else {
      setConfirmExit(true);
    }
  };

  const notifyAntigravityClick = (prompt: string) => {
    copyPromptInBackground(prompt, (copied) => {
      showToast(
        copied
          ? 'Đã copy câu hỏi & gọi Antigravity (nếu đang mở trong tab nội bộ, chỉ cần Ctrl+V vào khung chat)!'
          : 'Đang gọi Antigravity...'
      );
    });
  };

  const buildResultReviewPrompt = () => {
    const missed = records.filter((r) => !r.correct);
    const body = missed.length
      ? `Các câu mình vừa làm sai:\n${missed.map((m, i) => `${i + 1}. ${m.question.title} — ${m.explanation}`).join('\n')}`
      : 'Mình vừa đạt điểm tối đa đề này! Gợi ý cho mình 1 bài tập thực hành nâng cao hơn trong study-workspace nhé.';
    return `Mình vừa hoàn thành bài luyện đề trên PREP AI-BA.\n${body}\nHãy đóng vai AI Mentor (theo AGENTS.md): giải thích dễ hiểu cho sinh viên năm 2 HTTT kèm 1 ví dụ đời thực để nhớ sâu hơn.`;
  };

  const kindLabel = (kind: PracticeQuestion['kind']) =>
    kind === 'spot-bug' ? 'Bắt bug Code / SQL' : kind === 'ba-case' ? 'Tình huống BA' : 'Kiến trúc AI & Hệ thống';

  const modeBadgeLabel =
    selectedMode === 'placement'
      ? 'Đánh giá đầu vào'
      : selectedMode === 'review'
        ? 'Ôn câu từng sai'
        : selectedMode === 'all'
          ? 'Đề tổng hợp'
          : TOPICS.find((t) => t.id === selectedMode)?.shortName || 'Chuyên đề';

  const activeWrongCount = hydrated ? state.activeWrongQueue.length : 0;
  const fallbackWrongCount = hydrated ? state.wrongQueue.length : 0;
  const reviewCountLabel = activeWrongCount > 0 ? activeWrongCount : fallbackWrongCount;

  return (
    <div ref={stageTopRef} className="pt-28 pb-24 bg-[#F8FAFC] min-h-[100dvh] scroll-mt-4">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* ==================== PHASE 1: LOBBY ==================== */}
        {phase === 'lobby' && (
          <div className="space-y-8">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-[#EBF5FF] text-[#0071F9] text-xs font-bold px-3.5 py-1.5 mb-3">
                <Target className="w-3.5 h-3.5" /> Phòng Luyện Đề Thông Minh · Thang đo thực tế 0–100
              </span>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-[#233876] tracking-tight">
                Kiểm tra năng lực & <span className="text-[#0071F9]">cập nhật Biểu đồ Radar</span>
              </h1>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
              <div className="lg:col-span-7 min-w-0 space-y-4">
                {/* Smart Top Cards: Placement Test + Review Wrong Queue */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <button
                    type="button"
                    onClick={() => setSelectedMode('placement')}
                    className={`text-left rounded-[26px] p-5 border transition-all ${
                      selectedMode === 'placement'
                        ? 'bg-gradient-to-br from-[#001B5E] to-[#0071F9] text-white border-transparent shadow-[0_16px_36px_rgba(0,113,249,0.28)]'
                        : 'bg-white text-slate-800 border-slate-200 hover:border-blue-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          selectedMode === 'placement'
                            ? 'bg-white/20 text-white'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        <Compass className="w-3.5 h-3.5" /> Đánh giá đầu vào
                      </span>
                      <span className="text-[11px] font-semibold opacity-80">10 câu · ~5p</span>
                    </div>
                    <div className="font-extrabold text-base mb-1">Đo chuẩn 5 trục Radar</div>
                    <p className={`text-xs leading-relaxed ${selectedMode === 'placement' ? 'text-blue-100' : 'text-slate-500'}`}>
                      Đúng 2 câu/mảng phủ trọn 5 kỹ năng — lý tưởng cho buổi đầu hoặc kiểm tra định kỳ.
                    </p>
                  </button>

                  <button
                    type="button"
                    disabled={reviewCountLabel === 0}
                    onClick={() => setSelectedMode('review')}
                    className={`text-left rounded-[26px] p-5 border transition-all ${
                      reviewCountLabel === 0
                        ? 'bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed'
                        : selectedMode === 'review'
                          ? 'bg-gradient-to-br from-[#001B5E] to-[#0071F9] text-white border-transparent shadow-[0_16px_36px_rgba(0,113,249,0.28)]'
                          : 'bg-white text-slate-800 border-amber-200 hover:border-amber-400'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          selectedMode === 'review'
                            ? 'bg-white/20 text-white'
                            : reviewCountLabel > 0
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-slate-200 text-slate-500'
                        }`}
                      >
                        <RefreshCw className="w-3.5 h-3.5" /> Ôn câu từng sai
                      </span>
                      <span className="text-[11px] font-bold">{reviewCountLabel} câu</span>
                    </div>
                    <div className="font-extrabold text-base mb-1">
                      {activeWrongCount > 0
                        ? 'Xóa điểm mù bài đã học'
                        : fallbackWrongCount > 0
                          ? 'Ôn tất cả câu từng sai'
                          : 'Không còn câu sai'}
                    </div>
                    <p
                      className={`text-xs leading-relaxed ${
                        selectedMode === 'review'
                          ? 'text-blue-100'
                          : reviewCountLabel === 0
                            ? 'text-slate-400'
                            : 'text-slate-500'
                      }`}
                    >
                      {activeWrongCount > 0
                        ? 'Làm đúng lại các câu vừa vấp thuộc những bài bạn đã học.'
                        : fallbackWrongCount > 0
                          ? 'Bạn chưa có câu sai ở bài đã học — bấm nếu muốn thử lại các câu sai từ Đánh giá đầu vào.'
                          : 'Tuyệt vời! Mọi câu bạn đã thử đều đang ở trạng thái chính xác.'}
                    </p>
                  </button>
                </div>

                {/* Comprehensive 10-question test */}
                <button
                  type="button"
                  onClick={() => setSelectedMode('all')}
                  className={`w-full text-left rounded-[28px] p-6 border transition-all ${
                    selectedMode === 'all'
                      ? 'bg-gradient-to-br from-[#001B5E] to-[#0071F9] text-white border-transparent shadow-[0_18px_40px_rgba(0,113,249,0.28)]'
                      : 'bg-white text-slate-800 border-slate-200 hover:border-blue-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        selectedMode === 'all' ? 'bg-white/20 text-white' : 'bg-[#EBF5FF] text-[#0071F9]'
                      }`}
                    >
                      Đề Tổng hợp · 10 câu (Ưu tiên câu chưa làm)
                    </span>
                    <span className="text-xs font-semibold opacity-80">~6 phút</span>
                  </div>
                  <h2 className="text-xl font-extrabold mb-1">Đề Tổng hợp toàn lộ trình AI Engineer + BA</h2>
                  <p className={`text-sm ${selectedMode === 'all' ? 'text-blue-100' : 'text-slate-500'}`}>
                    Trộn đủ 3 dạng tương tác (Bắt bug Code/SQL · Tình huống BA · Kiến trúc AI), tự đảo vị trí đáp án A/B/C/D.
                  </p>
                </button>

                {/* 5 Topic-specific strict 4-question drills */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {TOPICS.map((t) => {
                    const active = selectedMode === t.id;
                    const score = state.topicScores[t.id];
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setSelectedMode(t.id)}
                        className={`text-left rounded-3xl p-5 border transition-all ${
                          active
                            ? 'bg-white border-[#0071F9] ring-1 ring-[#0071F9] shadow-[0_12px_28px_rgba(0,113,249,0.12)]'
                            : 'bg-white border-slate-200 hover:border-blue-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="rounded-full bg-[#EBF5FF] text-[#0071F9] text-[11px] font-bold px-2.5 py-0.5">
                            4 câu đúng mảng
                          </span>
                          <span className="text-xs font-bold text-slate-400">
                            {hydrated && score !== null ? `Radar: ${score}%` : 'Chưa đo'}
                          </span>
                        </div>
                        <div className="font-bold text-[#233876] text-base mb-1">{t.name}</div>
                        <div className="text-xs text-slate-500 line-clamp-2">{t.description}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right Live Radar + Start CTA */}
              <aside className="lg:col-span-5 min-w-0 rounded-[32px] bg-white border border-slate-100 shadow-[0_16px_44px_rgba(0,27,94,0.08)] p-7 space-y-6">
                <div className="text-center">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#0071F9] mb-1">
                    Biểu đồ Radar thực tế ({hydrated ? state.measuredCount : 0}/5 mảng)
                  </div>
                  <RadarChart scores={state.topicScores} variant="light" size={260} />
                </div>

                <div className="rounded-2xl bg-[#F8FAFC] border border-slate-100 px-4 py-3 text-xs text-slate-600 flex items-center justify-between">
                  <span>Đang chọn:</span>
                  <strong className="text-[#233876]">{modeBadgeLabel}</strong>
                </div>

                <button
                  type="button"
                  onClick={() => startExam(selectedMode)}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#0071F9] hover:bg-[#005DD1] text-white font-extrabold text-base py-4 shadow-[0_12px_28px_rgba(0,113,249,0.34)] transition-all active:scale-[0.98]"
                >
                  <span>Bắt đầu làm bài ngay</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              </aside>
            </div>
          </div>
        )}

        {/* ==================== PHASE 2: EXAM STAGE ==================== */}
        {phase === 'exam' && currentQ && (
          <div className="max-w-3xl mx-auto space-y-6">
            {/* Progress Header */}
            <div className="rounded-full bg-white border border-slate-200 px-5 py-3 flex items-center justify-between gap-4 shadow-sm">
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <span className="text-xs font-extrabold text-[#0071F9] shrink-0">
                  {modeBadgeLabel} · Câu {idx + 1}/{questions.length}
                </span>
                <div className="h-2 rounded-full bg-slate-100 flex-1 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#0071F9] transition-all"
                    style={{ width: `${Math.round(((idx + 1) / questions.length) * 100)}%` }}
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={handleExitExam}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 shrink-0"
              >
                {confirmExit ? 'Xác nhận thoát?' : 'Thoát đề'}
              </button>
            </div>

            {confirmExit && (
              <div className="rounded-2xl bg-amber-50 border border-amber-200 px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-950">
                <span>Tiến độ của bài làm đang dở ({records.length} câu) sẽ chưa được lưu nếu bạn thoát ngay.</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmExit(false)}
                    className="rounded-full bg-white border border-amber-300 px-3.5 py-1.5 font-bold text-amber-900"
                  >
                    Làm tiếp
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmExit(false);
                      setPhase('lobby');
                    }}
                    className="rounded-full bg-amber-600 text-white px-3.5 py-1.5 font-bold"
                  >
                    Thoát về sảnh
                  </button>
                </div>
              </div>
            )}

            {/* Question Card */}
            <section className="rounded-[32px] bg-white border border-slate-100 shadow-[0_16px_44px_rgba(0,27,94,0.08)] p-6 sm:p-9 space-y-6 overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[#EBF5FF] text-[#0071F9] text-xs font-bold px-3.5 py-1">
                    {kindLabel(currentQ.kind)}
                  </span>
                  <span className="rounded-full bg-slate-100 text-slate-600 text-xs font-semibold px-3 py-1">
                    {TOPICS.find((t) => t.id === currentQ.topicId)?.shortName}
                  </span>
                </div>
                {!answered && (
                  <button
                    type="button"
                    onClick={() => setShowHint((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-600 hover:text-amber-700"
                  >
                    <Lightbulb className="w-4 h-4" />
                    <span>{showHint ? 'Ẩn gợi ý' : 'Xem gợi ý'}</span>
                  </button>
                )}
              </div>

              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-[#233876] leading-snug mb-2">
                  <FormattedText text={currentQ.title} inline />
                </h2>
                <FormattedText
                  text={currentQ.scenario}
                  className="text-slate-600 text-sm sm:text-[15px] leading-relaxed"
                />
              </div>

              {showHint && (
                <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-900">
                  <strong>Gợi ý: </strong>
                  <FormattedText text={currentQ.hint} inline />
                </div>
              )}

              {/* Context Box (for BA & Architecture) */}
              {currentQ.contextBody && (
                <div className="rounded-2xl bg-[#0F172A] text-slate-100 overflow-hidden">
                  <div className="px-4 py-2 text-xs font-mono text-slate-400 bg-white/5 border-b border-white/10">
                    {currentQ.contextTitle || 'Ngữ cảnh'}
                  </div>
                  <pre className="p-4 font-mono text-xs sm:text-[13px] leading-relaxed whitespace-pre-wrap overflow-x-auto">
                    {currentQ.contextBody}
                  </pre>
                </div>
              )}

              <div className="font-bold text-[#233876] text-base">
                <FormattedText text={currentQ.prompt} inline />
              </div>

              {/* Interactive Spot-Bug Code Block */}
              {currentQ.kind === 'spot-bug' && currentQ.lines && (
                <div className="rounded-2xl bg-[#0F172A] text-slate-100 overflow-hidden border border-slate-800">
                  <div className="flex items-center justify-between px-4 py-2.5 bg-white/5 border-b border-white/10 text-xs font-mono text-slate-400">
                    <span>{currentQ.codeTitle}</span>
                    <span>Bấm vào dòng chứa lỗi</span>
                  </div>
                  <div className="py-2 overflow-x-auto">
                    {currentQ.lines.map((line, i) => {
                      const ln = i + 1;
                      const isBug = answered && ln === currentQ.bugLine;
                      const isWrongPick = answered && answered.pickedLine === ln && !answered.correct;
                      return (
                        <button
                          key={ln}
                          type="button"
                          disabled={Boolean(answered)}
                          onClick={() => submitCodeLine(ln)}
                          className={`w-full flex items-baseline gap-4 px-4 py-2.5 text-left font-mono text-xs sm:text-sm transition-colors ${
                            isBug
                              ? 'bg-emerald-500/25 border-l-4 border-emerald-400 text-emerald-100'
                              : isWrongPick
                                ? 'bg-rose-500/25 border-l-4 border-rose-400 text-rose-100'
                                : 'hover:bg-blue-500/20 border-l-4 border-transparent'
                          }`}
                        >
                          <span className="text-slate-500 select-none w-5 shrink-0">{String(ln).padStart(2, '0')}</span>
                          <span className="whitespace-pre">{line}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Choice Options (Shuffled A/B/C/D) */}
              {currentQ.options && (
                <div className="space-y-3">
                  {currentQ.options.map((opt, i) => {
                    const letters = ['A', 'B', 'C', 'D'];
                    const isPicked = answered?.pickedIndex === i;
                    const showRight = answered && opt.correct;
                    const showWrong = answered && isPicked && !opt.correct;
                    return (
                      <button
                        key={i}
                        type="button"
                        disabled={Boolean(answered)}
                        onClick={() => submitOption(i)}
                        className={`w-full flex items-start gap-3.5 text-left rounded-2xl p-4 border transition-all text-sm sm:text-[15px] ${
                          showRight
                            ? 'bg-emerald-50 border-emerald-500 text-emerald-950'
                            : showWrong
                              ? 'bg-rose-50 border-rose-400 text-rose-950'
                              : 'bg-[#F8FAFC] border-slate-200 hover:border-[#0071F9] hover:bg-[#EBF5FF]/40 text-slate-800'
                        }`}
                      >
                        <span
                          className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 ${
                            showRight
                              ? 'bg-emerald-600 text-white'
                              : showWrong
                                ? 'bg-rose-500 text-white'
                                : 'bg-white border border-slate-300 text-[#233876]'
                          }`}
                        >
                          {letters[i]}
                        </span>
                        <FormattedText text={opt.text} inline className="leading-relaxed min-w-0 flex-1" />
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Instant Explanation Banner */}
              {answered && (
                <div
                  className={`rounded-2xl p-5 border space-y-3 ${
                    answered.correct
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                      : 'bg-rose-50 border-rose-200 text-rose-950'
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    {answered.correct ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-1 text-sm min-w-0">
                      <div className="font-extrabold">
                        {answered.correct ? 'Chính xác!' : 'Chưa chính xác — cùng xem bản chất:'}
                      </div>
                      <FormattedText text={answered.explanation} className="leading-relaxed" />
                    </div>
                  </div>

                  {!answered.correct &&
                    (() => {
                      const qPrompt = buildWrongQuestionPrompt(currentQ, answered.explanation);
                      return (
                        <div className="flex flex-wrap items-center gap-2.5 pl-8 pt-1">
                          <a
                            href={buildAntigravityUri(qPrompt)}
                            onClick={() => notifyAntigravityClick(qPrompt)}
                            className="inline-flex items-center gap-1.5 rounded-full bg-white hover:bg-rose-100/60 border border-rose-200 text-rose-800 text-xs font-bold px-3.5 py-2 transition-colors"
                          >
                            <Sparkles className="w-3.5 h-3.5 text-[#0071F9]" />
                            <span>Hỏi Mentor sâu hơn về câu này</span>
                          </a>
                          <Link
                            href={`/knowledge/${currentQ.lessonId}`}
                            className="inline-flex items-center gap-1.5 rounded-full bg-white/80 hover:bg-white border border-slate-200 text-[#233876] text-xs font-bold px-3.5 py-2"
                          >
                            <BookOpen className="w-3.5 h-3.5 text-[#0071F9]" />
                            <span>Xem bài gốc</span>
                          </Link>
                        </div>
                      );
                    })()}
                </div>
              )}

              {answered && (
                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={nextOrFinish}
                    className="inline-flex items-center gap-2 rounded-full bg-[#0071F9] hover:bg-[#005DD1] text-white font-bold text-sm px-7 py-3.5 shadow-sm transition-all"
                  >
                    <span>{idx + 1 < questions.length ? 'Câu tiếp theo' : 'Nộp bài & Xem báo cáo'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </section>
          </div>
        )}

        {/* ==================== PHASE 3: RESULT REPORT ==================== */}
        {phase === 'result' && (
          <div className="space-y-8">
            {(() => {
              const correctCount = records.filter((r) => r.correct).length;
              const score = Math.round((correctCount / Math.max(1, records.length)) * 100);
              const missedLessons = Array.from(
                new Set(records.filter((r) => !r.correct).map((r) => r.question.lessonId))
              )
                .map((lid) => KNOWLEDGE_LESSONS.find((k) => k.id === lid))
                .filter(Boolean);

              return (
                <>
                  <div className="prep-navy-section rounded-[32px] p-8 sm:p-10 text-white grid grid-cols-1 lg:grid-cols-12 gap-8 items-center shadow-xl">
                    <div className="lg:col-span-7 space-y-4">
                      <span className="inline-block rounded-full bg-white/15 px-3.5 py-1 text-xs font-bold text-blue-100">
                        {selectedMode === 'placement'
                          ? 'Hoàn thành Đánh giá đầu vào 5 mảng'
                          : 'Hoàn thành bài kiểm tra'}
                      </span>
                      <h1 className="text-4xl sm:text-5xl font-extrabold">
                        Điểm của bạn: <span className="text-amber-300">{score}/100</span>
                      </h1>
                      <p className="text-blue-100 text-sm sm:text-base">
                        Đúng {correctCount}/{records.length} câu · Biểu đồ Radar thực tế đã được cập nhật từ kết quả bài làm này.
                      </p>
                      <div className="flex flex-wrap gap-3 pt-2">
                        <Link
                          href="/"
                          className="inline-flex items-center gap-2 rounded-full bg-white text-[#0071F9] font-bold text-sm px-6 py-3"
                        >
                          <Sparkles className="w-4 h-4" /> Về Bàn học Mentor
                        </Link>
                        <button
                          type="button"
                          onClick={() => startExam(selectedMode === 'review' ? 'all' : selectedMode)}
                          className="inline-flex items-center gap-2 rounded-full bg-white/15 hover:bg-white/25 text-white font-bold text-sm px-5 py-3 border border-white/20"
                        >
                          <RotateCcw className="w-4 h-4" /> Làm lại đề mới
                        </button>
                        {(() => {
                          const reviewPrompt = buildResultReviewPrompt();
                          return (
                            <a
                              href={buildAntigravityUri(reviewPrompt)}
                              onClick={() => notifyAntigravityClick(reviewPrompt)}
                              className="inline-flex items-center gap-2 rounded-full bg-white/15 hover:bg-white/25 text-white font-bold text-sm px-5 py-3 border border-white/20"
                            >
                              <MessageSquareText className="w-4 h-4" /> Hỏi AI Mentor (Antigravity)
                            </a>
                          );
                        })()}
                      </div>
                    </div>

                    <div className="lg:col-span-5">
                      <RadarChart scores={state.topicScores} variant="dark" size={240} />
                    </div>
                  </div>

                  {/* Recommended lessons to review */}
                  {missedLessons.length > 0 && (
                    <section className="rounded-[28px] bg-white border border-slate-200 p-7 space-y-4">
                      <h2 className="text-lg font-extrabold text-[#233876]">
                        Bài học gợi ý nên đọc lại trong Kho Kiến Thức
                      </h2>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {missedLessons.map((lesson) =>
                          lesson ? (
                            <Link
                              key={lesson.id}
                              href={`/knowledge/${lesson.id}`}
                              className="flex items-center justify-between gap-3 rounded-2xl bg-[#EBF5FF] hover:bg-[#DFF1FF] px-5 py-4 transition-colors"
                            >
                              <div>
                                <div className="text-xs font-bold text-[#0071F9]">{lesson.chapter}</div>
                                <div className="text-sm font-bold text-[#233876]">{lesson.title}</div>
                              </div>
                              <BookOpen className="w-5 h-5 text-[#0071F9] shrink-0" />
                            </Link>
                          ) : null
                        )}
                      </div>
                    </section>
                  )}

                  {/* Full Question Breakdown */}
                  <section className="rounded-[28px] bg-white border border-slate-200 p-7 space-y-4">
                    <h2 className="text-lg font-extrabold text-[#233876]">Chi tiết từng câu làm bài</h2>
                    <div className="space-y-3">
                      {records.map((rec, i) => (
                        <div
                          key={i}
                          className={`rounded-2xl p-4 border ${
                            rec.correct ? 'bg-emerald-50/50 border-emerald-200' : 'bg-rose-50/50 border-rose-200'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                            <strong className="text-sm text-[#233876]">
                              Câu {i + 1}: <FormattedText text={rec.question.title} inline />
                            </strong>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                                rec.correct ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                              }`}
                            >
                              {rec.correct ? 'Đúng' : 'Cần ôn lại'}
                            </span>
                          </div>
                          <FormattedText text={rec.explanation} className="text-xs sm:text-sm text-slate-600" />
                          {!rec.correct &&
                            (() => {
                              const recPrompt = buildWrongQuestionPrompt(rec.question, rec.explanation);
                              return (
                                <a
                                  href={buildAntigravityUri(recPrompt)}
                                  onClick={() => notifyAntigravityClick(recPrompt)}
                                  className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-bold text-[#0071F9] hover:text-[#0052CC]"
                                >
                                  <Sparkles className="w-3.5 h-3.5" />
                                  <span>Hỏi AI Mentor về câu này</span>
                                </a>
                              );
                            })()}
                        </div>
                      ))}
                    </div>
                  </section>
                </>
              );
            })()}
          </div>
        )}
      </div>
    </div>
  );
}

export default function PracticePage() {
  return (
    <Suspense fallback={<div className="pt-32 text-center text-slate-500">Đang tải Phòng Luyện Đề...</div>}>
      <PracticeContent />
    </Suspense>
  );
}

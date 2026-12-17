'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowRight,
  Check,
  Clock,
  Compass,
  Copy,
  MessageSquareText,
  RefreshCw,
  Sparkles,
  Workflow,
  X,
} from 'lucide-react';
import { KNOWLEDGE_LESSONS, MENTOR_PROMPTS } from '@/data/curriculum';
import { getNextAction, getTimeGreeting } from '@/lib/analytics';
import {
  buildAntigravityUri,
  buildStatusMentorPrompt,
  copyPromptInBackground,
} from '@/lib/antigravityBridge';
import { useAppStore } from '@/lib/store';

export function AiMentorFab() {
  const pathname = usePathname();
  const { state, hydrated, showToast } = useAppStore();

  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'guide' | 'prompts'>('guide');
  const [pace, setPace] = useState<5 | 20>(5);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [greeting, setGreeting] = useState('Chào bạn');

  useEffect(() => {
    setGreeting(getTimeGreeting());
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const nextAction = getNextAction({
    answerLog: state.answerLog,
    masteredLessons: state.masteredLessons,
    topicScores: state.topicScores,
    activeWrongQueue: state.activeWrongQueue,
    portfolio: state.portfolio,
    setupCheckedCount: state.setupChecked.length,
    minutes: pace,
  });

  const pageTip = pathname.startsWith('/knowledge')
    ? 'Đọc kỹ mục "Lỗi hay gặp" và thử làm Thử thách 15 phút rồi bấm Đánh dấu đã nắm để sang bài tiếp theo.'
    : pathname.startsWith('/practice')
      ? 'Làm sai câu nào cứ bấm "Hỏi Mentor sâu hơn về câu này" để gỡ tận gốc thay vì học thuộc đáp án.'
      : pathname.startsWith('/lab')
        ? 'Thử zoom lớn sơ đồ Mermaid hoặc sửa 1–2 quan hệ rồi bấm "Nhờ Mentor review sơ đồ" để nhận góp ý chuẩn BA.'
        : pathname.startsWith('/profile')
          ? 'Nhớ xuất file Backup (.json) định kỳ nếu bạn sắp đổi máy hoặc dọn trình duyệt nhé.'
          : 'Chọn nhịp 5 phút hoặc 20 phút — chỉ cần đi 1 bước nhỏ mỗi ngày là đủ tạo đà rất tốt.';

  const handleCopy = async (id: string, prompt: string) => {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopiedId(id);
      showToast('Đã copy Prompt vào Clipboard!');
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
    } catch {
      showToast('Không thể tự copy — hãy bôi đen và nhấn Ctrl+C.');
    }
  };

  const liveStatusPrompt = buildStatusMentorPrompt({
    learnerName: hydrated ? state.learnerName : 'Sinh viên HTTT',
    masteredCount: hydrated ? state.masteredLessons.length : 0,
    totalLessons: KNOWLEDGE_LESSONS.length,
    topicScores: state.topicScores,
    wrongCount: hydrated ? state.activeWrongQueue.length : 0,
  });

  const handleOpenPromptClick = (prompt: string) => {
    copyPromptInBackground(prompt, (copied) => {
      showToast(
        copied
          ? 'Đã copy Prompt & gọi Antigravity (nếu đang mở trong tab nội bộ, chỉ cần Ctrl+V vào khung chat)!'
          : 'Đang gọi Antigravity...'
      );
    });
  };

  return (
    <div className="fixed bottom-5 right-3 sm:bottom-6 sm:right-6 z-50 flex flex-col items-end gap-3">
      {open && (
        <div
          role="dialog"
          aria-label="Trợ lý AI Mentor Đồng Hành"
          className="w-[calc(100vw-1.5rem)] max-w-[400px] max-h-[80vh] flex flex-col rounded-3xl bg-white border border-slate-200 shadow-[0_24px_60px_rgba(0,27,94,0.22)] overflow-hidden"
        >
          {/* Header */}
          <div className="p-5 pb-4 bg-gradient-to-br from-[#001B5E] to-[#0071F9] text-white">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-blue-100 bg-white/15 px-2.5 py-1 rounded-full">
                  <Sparkles className="w-3.5 h-3.5" /> Mentor Đồng Hành
                </span>
                <h3 className="font-extrabold text-base mt-2 leading-snug">
                  {greeting}, {hydrated ? state.learnerName : 'Sinh viên HTTT'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Đóng bảng AI Mentor"
                className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Panel Tabs */}
            <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-full bg-black/20 p-1">
              <button
                type="button"
                onClick={() => setTab('guide')}
                className={`rounded-full py-1.5 text-xs font-bold transition-colors ${
                  tab === 'guide' ? 'bg-white text-[#0071F9]' : 'text-blue-100 hover:text-white'
                }`}
              >
                Chẩn đoán & Gợi ý
              </button>
              <button
                type="button"
                onClick={() => setTab('prompts')}
                className={`rounded-full py-1.5 text-xs font-bold transition-colors ${
                  tab === 'prompts' ? 'bg-white text-[#0071F9]' : 'text-blue-100 hover:text-white'
                }`}
              >
                Prompt mẫu ({MENTOR_PROMPTS.length})
              </button>
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="p-5 overflow-y-auto space-y-4">
            {tab === 'guide' ? (
              <>
                {/* Live Metrics */}
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-2xl bg-[#F8FAFC] border border-slate-100 p-2.5">
                    <div className="text-[10px] font-semibold text-slate-400">Radar TB</div>
                    <div className="text-sm font-extrabold text-[#0071F9]">
                      {hydrated && state.avgScore !== null ? `${state.avgScore}%` : 'Chưa đo'}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-[#F8FAFC] border border-slate-100 p-2.5">
                    <div className="text-[10px] font-semibold text-slate-400">Kiến thức</div>
                    <div className="text-sm font-extrabold text-emerald-600">
                      {hydrated ? state.masteredLessons.length : 0}/{KNOWLEDGE_LESSONS.length}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-[#F8FAFC] border border-slate-100 p-2.5">
                    <div className="text-[10px] font-semibold text-slate-400">Cần ôn</div>
                    <div className="text-sm font-extrabold text-[#233876]">
                      {hydrated ? state.activeWrongQueue.length : 0} câu
                    </div>
                  </div>
                </div>

                {/* Pace + Recommended Step */}
                <div className="rounded-2xl bg-[#EBF5FF]/70 border border-blue-100 p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#0071F9]">{nextAction.badge}</span>
                    <div className="inline-flex rounded-full bg-white p-0.5 border border-blue-100 shrink-0">
                      <button
                        type="button"
                        onClick={() => setPace(5)}
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          pace === 5 ? 'bg-[#0071F9] text-white' : 'text-slate-500'
                        }`}
                      >
                        <Clock className="w-2.5 h-2.5" /> 5p
                      </button>
                      <button
                        type="button"
                        onClick={() => setPace(20)}
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          pace === 20 ? 'bg-[#0071F9] text-white' : 'text-slate-500'
                        }`}
                      >
                        20p
                      </button>
                    </div>
                  </div>

                  <div className="font-extrabold text-sm text-[#233876] leading-snug">
                    {nextAction.title}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{nextAction.reason}</p>

                  {nextAction.sessionSteps && nextAction.sessionSteps.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      {nextAction.sessionSteps.map((step, i) => (
                        <div
                          key={i}
                          className="rounded-xl bg-white/90 border border-blue-100 px-3 py-2 text-[11px] text-slate-700"
                        >
                          <strong className="text-[#0071F9]">{step.label}: </strong>
                          {step.href ? (
                            <Link
                              href={step.href}
                              onClick={() => setOpen(false)}
                              className="hover:underline text-[#233876] font-medium"
                            >
                              {step.detail}
                            </Link>
                          ) : (
                            <span>{step.detail}</span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  <Link
                    href={nextAction.href}
                    onClick={() => setOpen(false)}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0071F9] hover:bg-[#005DD1] text-white text-xs font-bold py-2.5 transition-colors"
                  >
                    <span>{nextAction.ctaLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                {/* Page-aware gentle tip */}
                <div className="rounded-2xl bg-[#F8FAFC] border border-slate-100 p-3.5 text-xs text-slate-600 leading-relaxed">
                  <strong className="text-[#233876]">Mẹo ở trang này: </strong>
                  {pageTip}
                </div>

                {/* 1-Click Quick Actions */}
                <div className="space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Lối tắt 1 chạm
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Link
                      href="/practice?mode=placement"
                      onClick={() => setOpen(false)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 hover:bg-[#EBF5FF] hover:text-[#0071F9] text-slate-700 text-xs font-bold px-3 py-1.5 transition-colors"
                    >
                      <Compass className="w-3.5 h-3.5" /> Đánh giá 5p
                    </Link>
                    {hydrated && state.activeWrongQueue.length > 0 && (
                      <Link
                        href="/practice?mode=review"
                        onClick={() => setOpen(false)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold px-3 py-1.5 transition-colors"
                      >
                        <RefreshCw className="w-3.5 h-3.5" /> Ôn {state.activeWrongQueue.length} câu sai
                      </Link>
                    )}
                    <Link
                      href="/lab"
                      onClick={() => setOpen(false)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 hover:bg-[#EBF5FF] hover:text-[#0071F9] text-slate-700 text-xs font-bold px-3 py-1.5 transition-colors"
                    >
                      <Workflow className="w-3.5 h-3.5" /> Vẽ sơ đồ Lab
                    </Link>
                  </div>
                </div>

                {/* Tier-2 Antigravity Launcher */}
                <a
                  href={buildAntigravityUri(liveStatusPrompt)}
                  onClick={() => handleOpenPromptClick(liveStatusPrompt)}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-2xl border border-[#0071F9]/30 bg-white hover:bg-[#EBF5FF] text-[#0071F9] text-xs font-extrabold py-3 px-4 transition-colors"
                >
                  <MessageSquareText className="w-4 h-4" />
                  <span>Trao đổi sâu với AI Mentor (Antigravity)</span>
                </a>
              </>
            ) : (
              <div className="space-y-2.5">
                {MENTOR_PROMPTS.map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-slate-100 hover:border-blue-200 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-xs font-bold text-[#233876]">{item.title}</span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#DFF1FF] text-[#0071F9] shrink-0">
                        {item.tag}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 line-clamp-2 mb-2.5">{item.prompt}</p>
                    <div className="flex items-center gap-4">
                      <a
                        href={buildAntigravityUri(item.prompt)}
                        onClick={() => handleOpenPromptClick(item.prompt)}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0071F9] hover:text-[#0052CC]"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Mở Antigravity</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => handleCopy(item.id, item.prompt)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800"
                      >
                        {copiedId === item.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            <span className="text-emerald-600">Đã copy!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Prep-Edu style floating rounded-square launcher */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Mở Trợ lý AI Mentor Đồng Hành"
        aria-expanded={open}
        className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#0071F9] to-[#002B80] text-white flex items-center justify-center shadow-[0_14px_32px_rgba(0,113,249,0.42)] hover:scale-105 active:scale-95 transition-transform"
      >
        {open ? <X className="w-6 h-6" /> : <Sparkles className="w-6 h-6" />}
      </button>
    </div>
  );
}

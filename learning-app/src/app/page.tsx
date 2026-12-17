'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Code2,
  Compass,
  FolderGit2,
  MessageSquareText,
  Rocket,
  Sparkles,
  Target,
  Terminal,
} from 'lucide-react';
import { KNOWLEDGE_LESSONS, ROADMAP_TRACKS, SETUP_CHECKLIST, TOPICS } from '@/data/curriculum';
import { getNextAction, getTimeGreeting } from '@/lib/analytics';
import {
  buildAntigravityUri,
  buildPortfolioKickoffPrompt,
  buildStatusMentorPrompt,
  copyPromptInBackground,
} from '@/lib/antigravityBridge';
import { useAppStore } from '@/lib/store';
import { RadarChart } from '@/components/RadarChart';

export default function HomePage() {
  const { state, hydrated, updatePortfolioItem, showToast } = useAppStore();
  const [paceMinutes, setPaceMinutes] = useState<5 | 20>(5);
  const [greeting, setGreeting] = useState('Chào mừng bạn quay lại');
  const [showOverview, setShowOverview] = useState(false);

  useEffect(() => {
    setGreeting(getTimeGreeting());
  }, []);

  const isBrandNew =
    !hydrated ||
    (state.masteredLessons.length === 0 &&
      state.answerLog.length === 0 &&
      state.quizHistory.length === 0);

  const masteredCount = hydrated ? state.masteredLessons.length : 0;
  const totalLessons = KNOWLEDGE_LESSONS.length;
  const progressPct = Math.round((masteredCount / Math.max(1, totalLessons)) * 100);
  const activeWrongCount = hydrated ? state.activeWrongQueue.length : 0;

  const nextAction = getNextAction({
    answerLog: state.answerLog,
    masteredLessons: state.masteredLessons,
    topicScores: state.topicScores,
    activeWrongQueue: state.activeWrongQueue,
    portfolio: state.portfolio,
    setupCheckedCount: state.setupChecked.length,
    minutes: paceMinutes,
  });

  const gateProject =
    nextAction.kind === 'portfolio-gate' && nextAction.portfolioId
      ? state.portfolio.find((p) => p.id === nextAction.portfolioId) || null
      : null;

  const mentorStatusPrompt = buildStatusMentorPrompt({
    learnerName: hydrated ? state.learnerName : 'Sinh viên HTTT',
    masteredCount,
    totalLessons,
    topicScores: state.topicScores,
    wrongCount: activeWrongCount,
  });

  const handleMentorCopyClick = (prompt: string) => {
    copyPromptInBackground(prompt, (copied) => {
      showToast(
        copied
          ? 'Đã copy bối cảnh & gọi Antigravity (nếu đang mở trong tab nội bộ, chỉ cần Ctrl+V vào khung chat)!'
          : 'Đang gọi Antigravity...'
      );
    });
  };

  const mentorCard = (
    <div className="rounded-[30px] bg-white text-slate-800 p-6 sm:p-8 shadow-[0_24px_60px_rgba(0,18,66,0.28)] border border-white/40">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <span className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#0071F9] to-[#002B80] text-white flex items-center justify-center shadow-md shrink-0">
            <Sparkles className="w-5 h-5" />
          </span>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#0071F9]">
              Mentor Đồng Hành · Hôm nay học gì?
            </div>
            <div className="text-base sm:text-lg font-extrabold text-[#233876]">
              {greeting}, {hydrated ? state.learnerName : 'Sinh viên HTTT'}!
            </div>
          </div>
        </div>

        {/* Pace Toggle: 5 min vs 20 min */}
        <div
          className="inline-flex items-center rounded-full bg-[#F1F5F9] p-1 self-start sm:self-auto"
          role="group"
          aria-label="Chọn thời lượng buổi học"
        >
          <button
            type="button"
            onClick={() => setPaceMinutes(5)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${
              paceMinutes === 5
                ? 'bg-white text-[#0071F9] shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <Clock className="w-3.5 h-3.5" /> Rảnh 5 phút
          </button>
          <button
            type="button"
            onClick={() => setPaceMinutes(20)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all ${
              paceMinutes === 20
                ? 'bg-white text-[#0071F9] shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <Clock className="w-3.5 h-3.5" /> Tập trung 20 phút
          </button>
        </div>
      </div>

      {/* Live Honest Status Strip */}
      <div className="flex flex-wrap items-center gap-2 py-4">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F8FAFC] border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700">
          <BookOpen className="w-3.5 h-3.5 text-[#0071F9]" />
          Kiến thức: <strong className="text-[#233876]">{masteredCount}/{totalLessons} bài</strong>
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F8FAFC] border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700">
          <Compass className="w-3.5 h-3.5 text-[#0071F9]" />
          Radar:{' '}
          <strong className="text-[#233876]">
            {hydrated && state.avgScore !== null
              ? `${state.avgScore}/100 (${state.measuredCount}/5 mảng)`
              : 'Chưa đo (0/5 mảng)'}
          </strong>
        </span>
        {activeWrongCount > 0 && (
          <Link
            href="/practice?mode=review"
            className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 hover:bg-amber-100 border border-amber-200 px-3 py-1 text-xs font-bold text-amber-800 transition-colors"
          >
            Cần ôn lại: {activeWrongCount} câu
          </Link>
        )}
      </div>

      {/* Main Recommendation Box */}
      <div className="rounded-2xl bg-[#F8FAFC] border border-slate-200/80 p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5 max-w-2xl">
            <span
              className={`inline-block rounded-full text-[11px] font-bold px-2.5 py-0.5 ${
                nextAction.kind === 'portfolio-gate'
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-[#DFF1FF] text-[#0071F9]'
              }`}
            >
              {nextAction.badge}
            </span>
            <h2 className="text-lg sm:text-xl font-extrabold text-[#233876] leading-snug">
              {nextAction.title}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{nextAction.reason}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {gateProject ? (
              <>
                <button
                  type="button"
                  onClick={() => updatePortfolioItem(gateProject.id, { status: 'doing' })}
                  className="inline-flex items-center gap-2 rounded-full bg-[#0071F9] hover:bg-[#005DD1] text-white font-extrabold text-sm px-6 py-3.5 shadow-[0_10px_24px_rgba(0,113,249,0.3)] transition-all active:scale-[0.98]"
                >
                  <Rocket className="w-4 h-4" />
                  <span>Bắt đầu Dự án ngay (Đang làm)</span>
                </button>
                {(() => {
                  const kickPrompt = buildPortfolioKickoffPrompt(gateProject);
                  return (
                    <a
                      href={buildAntigravityUri(kickPrompt)}
                      onClick={() => handleMentorCopyClick(kickPrompt)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-white hover:bg-blue-50 border border-[#0071F9]/30 text-[#0071F9] font-bold text-xs px-4 py-3 transition-colors"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Nhờ Antigravity Mentor dựng dự án</span>
                    </a>
                  );
                })()}
              </>
            ) : (
              <>
                <Link
                  href={nextAction.href}
                  className="inline-flex items-center gap-2 rounded-full bg-[#0071F9] hover:bg-[#005DD1] text-white font-extrabold text-sm px-6 py-3.5 shadow-[0_10px_24px_rgba(0,113,249,0.3)] transition-all active:scale-[0.98]"
                >
                  <span>{nextAction.ctaLabel}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                {nextAction.secondaryCta && (
                  <Link
                    href={nextAction.secondaryCta.href}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white hover:bg-slate-100 border border-slate-200 text-[#233876] font-bold text-xs px-4 py-3 transition-colors"
                  >
                    {nextAction.secondaryCta.label}
                  </Link>
                )}
              </>
            )}
          </div>
        </div>

        {/* Real 20-Minute Session Plan */}
        {nextAction.sessionSteps && nextAction.sessionSteps.length > 0 && (
          <div className="pt-3 border-t border-slate-200/80 grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {nextAction.sessionSteps.map((step, i) => (
              <div
                key={i}
                className="rounded-xl bg-white border border-slate-200/80 p-3.5 flex flex-col justify-between gap-2"
              >
                <div>
                  <span className="inline-block rounded-full bg-[#EBF5FF] text-[#0071F9] text-[10px] font-extrabold px-2 py-0.5 mb-1.5">
                    {step.label}
                  </span>
                  <div className="text-xs font-semibold text-[#233876] leading-relaxed">
                    {step.detail}
                  </div>
                </div>
                {step.href && (
                  <Link
                    href={step.href}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0071F9] hover:text-[#0052CC]"
                  >
                    <span>Mở ngay</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Subtle Tier-2 Antigravity Deep Mentor Link */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
        <span>Muốn hỏi đáp sâu hoặc luyện phỏng vấn BA 1-1 theo đúng tình trạng hiện tại?</span>
        <a
          href={buildAntigravityUri(mentorStatusPrompt)}
          onClick={() => handleMentorCopyClick(mentorStatusPrompt)}
          className="inline-flex items-center gap-1.5 font-bold text-[#0071F9] hover:text-[#0052CC]"
        >
          <MessageSquareText className="w-3.5 h-3.5" />
          <span>Mở AI Mentor trên Antigravity</span>
        </a>
      </div>
    </div>
  );

  const roadmapGrid = (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {ROADMAP_TRACKS.map((track) => (
        <Link
          key={track.id}
          href={`/knowledge?topic=${track.topicId}`}
          className={`group relative rounded-[28px] bg-gradient-to-br ${track.gradient} text-white p-7 flex flex-col justify-between min-h-[300px] shadow-[0_18px_40px_rgba(0,27,94,0.14)] hover:-translate-y-1.5 transition-all duration-200`}
        >
          <div>
            <div className="flex items-center justify-between gap-2 mb-5">
              <span className="inline-block rounded-full bg-white/18 backdrop-blur-sm px-3 py-1 text-[11px] font-bold tracking-wider">
                {track.tag}
              </span>
              <span className="w-9 h-9 rounded-full bg-white/16 group-hover:bg-white group-hover:text-[#001B5E] flex items-center justify-center transition-colors">
                <ArrowUpRight className="w-4 h-4" />
              </span>
            </div>
            <h3 className="text-xl font-extrabold leading-snug mb-2.5">{track.title}</h3>
            <p className="text-sm text-white/85 leading-relaxed">{track.subtitle}</p>
          </div>
          <div className="mt-6 pt-4 border-t border-white/15">
            <div className="flex flex-wrap gap-1.5">
              {track.highlights.map((item) => (
                <span
                  key={item}
                  className="rounded-full bg-black/15 px-2.5 py-1 text-[11px] font-medium text-white/95"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        </Link>
      ))}
    </div>
  );

  // ==================== CHẾ ĐỘ 2: BÀN HỌC CÁ NHÂN (ACTIVE LEARNER DASHBOARD) ====================
  if (!isBrandNew) {
    const masteredSet = new Set(state.masteredLessons);

    return (
      <div className="bg-[#F8FAFC] pb-24">
        {/* Compact Study Header + Mentor Card */}
        <section className="prep-hero-bg prep-hero-rings pt-24 pb-12 sm:pt-28 sm:pb-14 px-4 sm:px-6 text-white">
          <div className="relative z-10 max-w-6xl mx-auto space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full bg-white/14 backdrop-blur-md border border-white/20 px-3.5 py-1 text-xs font-semibold text-blue-100">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  Bàn học cá nhân · Tiến độ tổng {progressPct}%
                </span>
                <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                  Tiếp tục lộ trình AI Engineer – BA của bạn
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href="/knowledge"
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 px-4 py-2 text-xs font-bold text-white transition-colors"
                >
                  <BookOpen className="w-3.5 h-3.5" /> Kho Kiến Thức
                </Link>
                <Link
                  href="/practice"
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 px-4 py-2 text-xs font-bold text-white transition-colors"
                >
                  <Target className="w-3.5 h-3.5" /> Luyện đề
                </Link>
              </div>
            </div>

            {mentorCard}
          </div>
        </section>

        {/* Main Study Dashboard: 5 Skill Tracks + Live Radar */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
            {/* 5 Topics Progress Table */}
            <div className="lg:col-span-7 min-w-0 rounded-[32px] bg-white border border-slate-100 shadow-sm p-6 sm:p-7 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-[#0071F9]">
                    Tiến độ 5 mảng kỹ năng
                  </div>
                  <h2 className="text-xl font-extrabold text-[#233876]">
                    Học cuốn chiếu từ GĐ 1 → GĐ 4
                  </h2>
                </div>
                <span className="rounded-full bg-[#EBF5FF] text-[#0071F9] text-xs font-extrabold px-3 py-1">
                  {masteredCount}/{totalLessons} bài
                </span>
              </div>

              <div className="space-y-3">
                {TOPICS.map((topic) => {
                  const lessons = KNOWLEDGE_LESSONS.filter((l) => l.topicId === topic.id);
                  const doneCount = lessons.filter((l) => masteredSet.has(l.id)).length;
                  const nextLesson = lessons.find((l) => !masteredSet.has(l.id)) || lessons[0];
                  const score = state.topicScores[topic.id];
                  const isActiveTopic = state.activeTopicId === topic.id;
                  const topicPct = Math.round((doneCount / Math.max(1, lessons.length)) * 100);

                  return (
                    <div
                      key={topic.id}
                      className={`rounded-2xl p-4 border transition-colors ${
                        isActiveTopic
                          ? 'bg-[#EBF5FF]/50 border-[#0071F9]/40'
                          : 'bg-[#F8FAFC] border-slate-100'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-xs font-extrabold text-[#233876] truncate">
                            {topic.name}
                          </span>
                          {isActiveTopic && (
                            <span className="rounded-full bg-[#0071F9] text-white text-[10px] font-bold px-2 py-0.5 shrink-0">
                              Đang học
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-xs font-bold shrink-0">
                          <span className="text-slate-500">
                            {doneCount}/{lessons.length} bài
                          </span>
                          <span className="text-slate-300">·</span>
                          <span
                            className={
                              score === null
                                ? 'text-slate-400'
                                : score >= 75
                                  ? 'text-emerald-600'
                                  : 'text-[#0071F9]'
                            }
                          >
                            {score !== null ? `Radar ${score}%` : 'Chưa đo'}
                          </span>
                        </div>
                      </div>

                      <div className="h-1.5 rounded-full bg-slate-200/70 overflow-hidden mb-3">
                        <div
                          className="h-full rounded-full bg-[#0071F9] transition-all"
                          style={{ width: `${topicPct}%` }}
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/knowledge/${nextLesson.id}`}
                          className="inline-flex items-center gap-1 rounded-full bg-white hover:bg-[#EBF5FF] border border-slate-200 text-[#233876] hover:text-[#0071F9] text-[11px] font-bold px-3 py-1.5 transition-colors"
                        >
                          <BookOpen className="w-3 h-3" />
                          <span>{doneCount < lessons.length ? 'Học bài tiếp' : 'Xem lại bài'}</span>
                        </Link>
                        <Link
                          href={`/practice?topic=${topic.id}`}
                          className="inline-flex items-center gap-1 rounded-full bg-white hover:bg-[#EBF5FF] border border-slate-200 text-[#0071F9] text-[11px] font-bold px-3 py-1.5 transition-colors"
                        >
                          <Target className="w-3 h-3" />
                          <span>Luyện 4 câu</span>
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right Column: Live Radar + Quick Tools */}
            <aside className="lg:col-span-5 min-w-0 rounded-[32px] bg-white border border-slate-100 shadow-sm p-6 sm:p-7 space-y-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-[#0071F9]">
                    Hồ sơ năng lực thực tế
                  </div>
                  <div className="text-base font-extrabold text-[#233876]">
                    Biểu đồ Radar 5 kỹ năng
                  </div>
                </div>
                <span className="rounded-full bg-[#EBF5FF] text-[#0071F9] text-xs font-extrabold px-3 py-1">
                  {state.avgScore !== null ? `TB: ${state.avgScore}/100` : 'Chưa đo'}
                </span>
              </div>

              <RadarChart scores={state.topicScores} variant="light" size={265} />

              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  href="/practice?mode=placement"
                  className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#EBF5FF] hover:bg-[#DFF1FF] text-[#0071F9] text-xs font-bold py-2.5 px-3 transition-colors"
                >
                  <Compass className="w-3.5 h-3.5" /> Đo lại 5 trục
                </Link>
                <Link
                  href="/profile"
                  className="inline-flex items-center justify-center gap-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-[#233876] text-xs font-bold py-2.5 px-3 transition-colors"
                >
                  Hồ sơ & Backup
                </Link>
              </div>
            </aside>
          </div>

          {/* Portfolio Milestones & Machine Setup Bar */}
          <div className="rounded-[32px] bg-white border border-slate-100 shadow-sm p-6 sm:p-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <FolderGit2 className="w-5 h-5 text-[#0071F9]" />
                <h2 className="text-lg font-extrabold text-[#233876]">
                  Trạm Cột mốc 3 Dự án Portfolio & Cài đặt máy
                </h2>
              </div>
              <Link
                href="/lab?tab=setup"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#F8FAFC] hover:bg-[#EBF5FF] border border-slate-200 text-xs font-bold text-[#233876] hover:text-[#0071F9] px-3.5 py-2 transition-colors"
              >
                <Terminal className="w-3.5 h-3.5 text-[#0071F9]" />
                <span>
                  Cài đặt máy: {state.setupChecked.length}/{SETUP_CHECKLIST.length}
                </span>
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {state.portfolio.map((p) => (
                <Link
                  key={p.id}
                  href="/profile"
                  className="rounded-2xl bg-[#F8FAFC] hover:bg-[#EBF5FF]/50 border border-slate-100 hover:border-blue-200 p-4 flex flex-col justify-between gap-3 transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-[10px] font-bold text-[#0071F9]">{p.phase}</span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold shrink-0 ${
                          p.status === 'done'
                            ? 'bg-emerald-50 text-emerald-700'
                            : p.status === 'doing'
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-slate-200/70 text-slate-500'
                        }`}
                      >
                        {p.status === 'done' ? 'Hoàn thành' : p.status === 'doing' ? 'Đang làm' : 'Chưa bắt đầu'}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-[#233876] leading-snug">{p.title}</div>
                  </div>
                  <span className="text-[11px] font-semibold text-[#0071F9]">Quản lý trên Hồ sơ →</span>
                </Link>
              ))}
            </div>
          </div>

          {/* Collapsible Roadmap Overview Toggle */}
          <div className="space-y-6">
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => setShowOverview((v) => !v)}
                className="inline-flex items-center gap-2 rounded-full bg-white hover:bg-slate-50 border border-slate-200 px-5 py-2.5 text-xs font-bold text-slate-600 shadow-sm transition-colors"
              >
                <span>{showOverview ? 'Ẩn giới thiệu lộ trình tổng quan' : 'Xem lại giới thiệu lộ trình 20 tháng'}</span>
                {showOverview ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
            </div>
            {showOverview && roadmapGrid}
          </div>
        </section>
      </div>
    );
  }

  // ==================== CHẾ ĐỘ 1: LANDING GỌN ĐẸP (NGƯỜI MỚI / KHÁCH XEM PORTFOLIO) ====================
  return (
    <div className="bg-white pb-16">
      <section className="prep-hero-bg prep-hero-rings pt-28 pb-16 sm:pt-36 sm:pb-20 px-4 sm:px-6 text-white">
        <div className="relative z-10 max-w-5xl mx-auto">
          <div className="text-center">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/14 backdrop-blur-md border border-white/20 px-4 py-1.5 text-xs sm:text-sm font-semibold text-blue-100 mb-5">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              Lộ trình 20 tháng · GenAI / AI Engineer & Business Analyst
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-[54px] font-extrabold tracking-[-0.03em] leading-[1.12] text-white">
              <span className="text-blue-200/95">Nền tảng Học</span> và Luyện tập{' '}
              <span className="whitespace-nowrap">AI – BA</span>
            </h1>

            <p className="mt-4 max-w-2xl mx-auto text-sm sm:text-base text-blue-100/90 leading-relaxed">
              Học mỗi ngày 5–20 phút không áp lực deadline, đo năng lực thật bằng Biểu đồ Radar 5 kỹ năng và có Mentor Đồng Hành chỉ rõ bước tiếp theo.
            </p>
          </div>

          <div className="mt-8 sm:mt-10">{mentorCard}</div>
        </div>
      </section>

      {/* 4 Roadmap Tracks */}
      <section id="roadmap" className="max-w-7xl mx-auto px-4 sm:px-6 pt-20 pb-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <p className="text-sm font-bold uppercase tracking-wider text-[#0071F9] mb-2">
              Lộ trình 20 tháng thực chiến
            </p>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#233876] tracking-tight leading-tight">
              Tinh thông trọn bộ kỹ năng
              <br />
              <span className="text-[#0071F9]">AI Engineer kết hợp Business Analyst</span>
            </h2>
          </div>
          <Link
            href="/knowledge"
            className="inline-flex items-center gap-2 rounded-full bg-[#DFF1FF] hover:bg-[#cde7ff] text-[#0071F9] font-bold text-sm px-6 py-3 self-start md:self-auto transition-colors"
          >
            <span>Xem đủ {totalLessons} bài học</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {roadmapGrid}
      </section>

      {/* 3 Steps Preview */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="space-y-8">
          <div className="prep-step-card rounded-[32px] p-8 sm:p-11 text-white grid grid-cols-1 lg:grid-cols-12 gap-8 items-center shadow-[0_20px_50px_rgba(0,27,94,0.16)]">
            <div className="lg:col-span-6 space-y-4">
              <span className="inline-block rounded-full bg-white/15 px-4 py-1.5 text-xs font-bold tracking-wider uppercase text-blue-100">
                Bước 1 · Nắm chắc lõi kiến thức
              </span>
              <h3 className="text-2xl sm:text-3xl font-extrabold leading-tight">
                Học tập trung 5 phút mỗi bài — có ví dụ code & thử thách 15 phút
              </h3>
              <p className="text-blue-100/90 text-sm sm:text-base leading-relaxed">
                {totalLessons} bài học chuẩn thực chiến Git, Python, SQL, BA, ML/FastAPI và RAG — đọc riêng từng trang gọn thoáng, không bị rối mắt.
              </p>
              <Link
                href="/knowledge/k-git-1"
                className="inline-flex items-center gap-2 rounded-full bg-white text-[#0071F9] font-bold text-sm px-6 py-3 hover:bg-blue-50 transition-colors"
              >
                <BookOpen className="w-4 h-4" />
                <span>Đọc bài đầu tiên</span>
              </Link>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-3xl bg-white text-slate-800 p-6 shadow-2xl space-y-2.5">
                {KNOWLEDGE_LESSONS.slice(0, 3).map((lesson) => (
                  <Link
                    key={lesson.id}
                    href={`/knowledge/${lesson.id}`}
                    className="flex items-center justify-between gap-3 rounded-2xl bg-[#F8FAFC] hover:bg-[#EBF5FF]/60 border border-slate-100 px-4 py-3 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#233876] truncate">{lesson.title}</div>
                      <div className="text-[11px] text-slate-500">
                        {lesson.chapter} · {lesson.duration}
                      </div>
                    </div>
                    <CheckCircle2 className="w-5 h-5 shrink-0 text-slate-300" />
                  </Link>
                ))}
              </div>
            </div>
          </div>

          <div className="prep-step-card rounded-[32px] p-8 sm:p-11 text-white grid grid-cols-1 lg:grid-cols-12 gap-8 items-center shadow-[0_20px_50px_rgba(0,27,94,0.16)]">
            <div className="lg:col-span-6 space-y-4">
              <span className="inline-block rounded-full bg-white/15 px-4 py-1.5 text-xs font-bold tracking-wider uppercase text-blue-100">
                Bước 2 · Luyện đề & Biểu đồ Radar thực tế
              </span>
              <h3 className="text-2xl sm:text-3xl font-extrabold leading-tight">
                Bắt bug Code/SQL, xử lý Case BA & chốt 3 Dự án Portfolio
              </h3>
              <p className="text-blue-100/90 text-sm sm:text-base leading-relaxed">
                Radar chỉ ghi nhận điểm thật từ bài làm, Mentor tự khóa cột mốc Portfolio sau mỗi chặng để bạn có sản phẩm thật trên GitHub.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/practice?mode=placement"
                  className="inline-flex items-center gap-2 rounded-full bg-white text-[#0071F9] font-bold text-sm px-6 py-3 hover:bg-blue-50 transition-colors"
                >
                  <Target className="w-4 h-4" />
                  <span>Làm Đánh giá đầu vào (5p)</span>
                </Link>
                <Link
                  href="/lab"
                  className="inline-flex items-center gap-2 rounded-full bg-white/15 hover:bg-white/25 text-white font-bold text-sm px-5 py-3 border border-white/20 transition-colors"
                >
                  <Code2 className="w-4 h-4" />
                  <span>Mở Phòng Lab</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-3xl bg-white/10 backdrop-blur-md border border-white/20 p-5 sm:p-6">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-blue-100">
                    Biểu đồ Radar thực tế
                  </span>
                  <span className="rounded-full bg-emerald-400/20 text-emerald-200 text-xs font-bold px-3 py-1">
                    Chưa đo
                  </span>
                </div>
                <RadarChart scores={state.topicScores} variant="dark" size={255} />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Download,
  ExternalLink,
  FolderGit2,
  Lightbulb,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { KNOWLEDGE_LESSONS } from '@/data/curriculum';
import { isSafeHttpUrl, useAppStore } from '@/lib/store';
import { RadarChart } from '@/components/RadarChart';

export default function ProfilePage() {
  const {
    state,
    hydrated,
    setLearnerName,
    updatePortfolioItem,
    addStartupIdea,
    removeStartupIdea,
    resetProgress,
    exportBackup,
    importBackup,
    showToast,
  } = useAppStore();

  const [nameInput, setNameInput] = useState('Sinh viên HTTT');
  const [ideaTitle, setIdeaTitle] = useState('');
  const [ideaPain, setIdeaPain] = useState('');
  const [urlDrafts, setUrlDrafts] = useState<Record<string, string>>({});
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (hydrated) {
      setNameInput(state.learnerName);
    }
  }, [hydrated, state.learnerName]);

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      importBackup(String(reader.result || ''));
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="pt-28 pb-24 bg-[#F8FAFC] min-h-[100dvh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        {/* Header & Backup / Reset Actions */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-[#EBF5FF] text-[#0071F9] text-xs font-bold px-3.5 py-1.5 mb-3">
              Hồ sơ học tập cá nhân
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-[#233876] tracking-tight">
              Tiến độ, Biểu đồ Radar & <span className="text-[#0071F9]">Portfolio</span>
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={exportBackup}
              className="inline-flex items-center gap-2 rounded-full bg-[#0071F9] hover:bg-[#005DD1] text-white text-xs font-bold px-5 py-3 shadow-sm"
            >
              <Download className="w-4 h-4" /> Xuất Backup (.json)
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-full bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold px-5 py-3"
            >
              <Upload className="w-4 h-4" /> Nhập Backup (.json)
            </button>
            <input ref={fileRef} type="file" accept=".json,application/json" onChange={handleImportFile} className="hidden" />

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 rounded-full bg-white hover:bg-rose-50 border border-rose-200 text-rose-600 text-xs font-bold px-4 py-3 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Đặt lại tiến độ
              </button>
            ) : (
              <div className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 border border-rose-200 p-1 pl-3">
                <button
                  type="button"
                  onClick={() => {
                    resetProgress();
                    setConfirmReset(false);
                    setUrlDrafts({});
                  }}
                  className="rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold px-3.5 py-2"
                >
                  Xác nhận xóa hết?
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-full bg-white hover:bg-slate-100 text-slate-600 text-xs font-bold px-3.5 py-2"
                >
                  Hủy
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Top Row: Radar + Quiz History */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          <section className="lg:col-span-5 min-w-0 rounded-[32px] bg-white border border-slate-100 shadow-sm p-6 sm:p-7 space-y-6">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Tên học viên..."
                className="min-w-0 flex-1 rounded-full bg-[#F8FAFC] border border-slate-200 px-4 py-2 text-sm font-bold text-[#233876]"
              />
              <button
                type="button"
                onClick={() => setLearnerName(nameInput)}
                className="shrink-0 whitespace-nowrap rounded-full bg-[#EBF5FF] hover:bg-[#DFF1FF] text-[#0071F9] text-xs font-bold px-4 py-2.5"
              >
                Lưu tên
              </button>
            </div>

            <RadarChart scores={state.topicScores} variant="light" size={270} />

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-2xl bg-[#F8FAFC] p-3">
                <div className="text-[11px] font-semibold text-slate-400">
                  Điểm TB {hydrated && state.measuredCount > 0 ? `(${state.measuredCount}/5)` : ''}
                </div>
                <div className="text-xl font-extrabold text-[#0071F9]">
                  {hydrated && state.avgScore !== null ? `${state.avgScore}` : 'Chưa đo'}
                </div>
              </div>
              <div className="rounded-2xl bg-[#F8FAFC] p-3">
                <div className="text-[11px] font-semibold text-slate-400">Bài đã nắm</div>
                <div className="text-xl font-extrabold text-emerald-600">
                  {hydrated ? state.masteredLessons.length : 0}/{KNOWLEDGE_LESSONS.length}
                </div>
              </div>
              <div className="rounded-2xl bg-[#F8FAFC] p-3">
                <div className="text-[11px] font-semibold text-slate-400">Đề đã làm</div>
                <div className="text-xl font-extrabold text-[#233876]">
                  {hydrated ? state.quizHistory.length : 0}
                </div>
              </div>
            </div>

            {hydrated && state.measuredCount === 0 && (
              <Link
                href="/practice?mode=placement"
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#0071F9] hover:bg-[#005DD1] text-white text-xs font-bold px-5 py-3 transition-colors"
              >
                <span>Làm Đánh giá đầu vào 5 phút để vẽ Radar</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            )}
          </section>

          <section className="lg:col-span-7 min-w-0 rounded-[32px] bg-white border border-slate-100 shadow-sm p-6 sm:p-7 space-y-4">
            <h2 className="text-lg font-extrabold text-[#233876]">Lịch sử Luyện đề gần đây</h2>
            {!hydrated || state.quizHistory.length === 0 ? (
              <div className="rounded-2xl bg-[#F8FAFC] p-8 text-center text-sm text-slate-500">
                Chưa có bài luyện đề nào. Hãy vào mục <strong>Luyện đề</strong> để làm bài kiểm tra đầu tiên!
              </div>
            ) : (
              <div className="space-y-3">
                {state.quizHistory.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-4 rounded-2xl bg-[#F8FAFC] border border-slate-100 px-5 py-4"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-[#233876]">{item.title}</div>
                      <div className="text-xs text-slate-400">
                        Đúng {item.correct}/{item.total} câu · {item.date}
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-3.5 py-1.5 text-sm font-extrabold shrink-0 ${
                        item.score >= 80
                          ? 'bg-emerald-50 text-emerald-700'
                          : item.score >= 50
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {item.score}/100
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Bottom Row: 3 Portfolio Projects & Startup Idea Vault */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-7 items-start">
          <section className="min-w-0 rounded-[32px] bg-white border border-slate-100 shadow-sm p-6 sm:p-7 space-y-4">
            <div className="flex items-center gap-2 text-[#0071F9] font-bold text-xs uppercase tracking-wider">
              <FolderGit2 className="w-4 h-4" /> 3 Dự án Portfolio GitHub
            </div>
            <h2 className="text-lg font-extrabold text-[#233876]">Hồ sơ ứng tuyển thực tập</h2>

            <div className="space-y-4">
              {state.portfolio.map((proj) => {
                const draftUrl = urlDrafts[proj.id] ?? proj.repoUrl;
                return (
                  <div key={proj.id} className="rounded-2xl bg-[#F8FAFC] border border-slate-100 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-[#0071F9]">{proj.phase}</span>
                      <select
                        value={proj.status}
                        onChange={(e) =>
                          updatePortfolioItem(proj.id, { status: e.target.value as 'pending' | 'doing' | 'done' })
                        }
                        aria-label={`Trạng thái ${proj.title}`}
                        className="rounded-full bg-white border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700"
                      >
                        <option value="pending">Chưa bắt đầu</option>
                        <option value="doing">Đang thực hiện</option>
                        <option value="done">Đã hoàn thành</option>
                      </select>
                    </div>
                    <div className="font-bold text-sm text-[#233876]">{proj.title}</div>
                    <div className="flex items-center gap-2">
                      <input
                        type="url"
                        value={draftUrl}
                        onChange={(e) => setUrlDrafts((prev) => ({ ...prev, [proj.id]: e.target.value }))}
                        placeholder="https://github.com/username/repo"
                        className="min-w-0 flex-1 rounded-full bg-white border border-slate-200 px-4 py-2 text-xs text-slate-700"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const trimmed = draftUrl.trim();
                          if (trimmed && !isSafeHttpUrl(trimmed)) {
                            showToast('Link phải bắt đầu bằng https:// hoặc http://');
                            return;
                          }
                          updatePortfolioItem(proj.id, { repoUrl: trimmed });
                        }}
                        className="shrink-0 whitespace-nowrap rounded-full bg-[#0071F9] text-white text-xs font-bold px-4 py-2"
                      >
                        Lưu
                      </button>
                      {isSafeHttpUrl(proj.repoUrl) && (
                        <a
                          href={proj.repoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="Mở link GitHub"
                          className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center text-[#0071F9] shrink-0"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="min-w-0 rounded-[32px] bg-white border border-slate-100 shadow-sm p-6 sm:p-7 space-y-4">
            <div className="flex items-center gap-2 text-[#0071F9] font-bold text-xs uppercase tracking-wider">
              <Lightbulb className="w-4 h-4" /> Startup Idea Vault
            </div>
            <h2 className="text-lg font-extrabold text-[#233876]">Sổ ghi nỗi đau & ý tưởng sản phẩm</h2>

            <div className="space-y-3">
              <input
                type="text"
                value={ideaTitle}
                onChange={(e) => setIdeaTitle(e.target.value)}
                placeholder="Tên ý tưởng / Ngách hẹp..."
                className="w-full rounded-2xl bg-[#F8FAFC] border border-slate-200 px-4 py-3 text-sm"
              />
              <textarea
                rows={2}
                value={ideaPain}
                onChange={(e) => setIdeaPain(e.target.value)}
                placeholder="Nỗi đau thực tế quan sát được từ 10–15 người..."
                className="w-full rounded-2xl bg-[#F8FAFC] border border-slate-200 px-4 py-3 text-sm"
              />
              <button
                type="button"
                onClick={() => {
                  if (!ideaTitle.trim()) {
                    showToast('Hãy nhập tên ý tưởng trước nhé!');
                    return;
                  }
                  addStartupIdea(ideaTitle, ideaPain);
                  setIdeaTitle('');
                  setIdeaPain('');
                }}
                className="rounded-full bg-[#0071F9] hover:bg-[#005DD1] text-white text-xs font-bold px-6 py-3"
              >
                Lưu ý tưởng mới
              </button>
            </div>

            <div className="space-y-2.5 pt-2">
              {state.startupIdeas.map((idea) => (
                <div
                  key={idea.id}
                  className="rounded-2xl bg-[#F8FAFC] border border-slate-100 p-4 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-[#233876]">{idea.title}</div>
                    <p className="text-xs text-slate-500 mt-1">{idea.pain}</p>
                    <div className="text-[11px] text-slate-400 mt-1.5">{idea.createdAt}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeStartupIdea(idea.id)}
                    aria-label="Xóa ý tưởng"
                    className="w-8 h-8 rounded-full hover:bg-rose-50 text-slate-400 hover:text-rose-600 flex items-center justify-center shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

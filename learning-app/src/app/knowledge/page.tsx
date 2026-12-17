'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowRight, CheckCircle2, Clock, Search } from 'lucide-react';
import { KNOWLEDGE_LESSONS, TOPICS, type TopicId } from '@/data/curriculum';
import { useAppStore } from '@/lib/store';
import { FormattedText } from '@/components/FormattedText';

function KnowledgeDirectoryContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { state, hydrated } = useAppStore();

  const [topicFilter, setTopicFilter] = useState<TopicId | 'all'>('all');
  const [query, setQuery] = useState('');

  useEffect(() => {
    const paramLesson = searchParams.get('lesson');
    if (paramLesson && KNOWLEDGE_LESSONS.some((l) => l.id === paramLesson)) {
      router.replace(`/knowledge/${paramLesson}`);
      return;
    }
    const paramTopic = searchParams.get('topic') as TopicId | null;
    if (paramTopic && TOPICS.some((t) => t.id === paramTopic)) {
      setTopicFilter(paramTopic);
    }
  }, [searchParams, router]);

  const filtered = KNOWLEDGE_LESSONS.filter((lesson) => {
    const matchTopic = topicFilter === 'all' || lesson.topicId === topicFilter;
    const q = query.trim().toLowerCase();
    const matchQ =
      !q ||
      lesson.title.toLowerCase().includes(q) ||
      lesson.summary.toLowerCase().includes(q) ||
      lesson.core.toLowerCase().includes(q) ||
      lesson.chapter.toLowerCase().includes(q);
    return matchTopic && matchQ;
  });

  const masteredSet = new Set(hydrated ? state.masteredLessons : []);

  return (
    <div className="pt-28 pb-24 bg-[#F8FAFC] min-h-[100dvh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Top Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-[#EBF5FF] text-[#0071F9] text-xs font-bold px-3.5 py-1.5 mb-3">
              Đã nắm {masteredSet.size} / {KNOWLEDGE_LESSONS.length} bài cốt lõi
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-[#233876] tracking-tight">
              Kho Kiến Thức <span className="text-[#0071F9]">AI Engineer & BA</span>
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Chọn 1 bài để mở trang đọc tập trung kèm ví dụ code, lỗi hay gặp và thử thách thực hành 15 phút.
            </p>
          </div>

          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm nhanh: SQL, RAG, User Story..."
              className="w-full rounded-full bg-white border border-slate-200 pl-11 pr-4 py-3 text-sm text-slate-800 placeholder:text-slate-400 shadow-sm focus:outline-none focus:border-[#0071F9] focus:ring-2 focus:ring-blue-100"
            />
          </div>
        </div>

        {/* Topic Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 mb-8">
          <button
            type="button"
            onClick={() => setTopicFilter('all')}
            className={`rounded-full px-4 py-2 text-xs font-bold transition-colors ${
              topicFilter === 'all'
                ? 'bg-[#0071F9] text-white shadow-sm'
                : 'bg-white text-slate-600 border border-slate-200 hover:border-blue-300'
            }`}
          >
            Tất cả ({KNOWLEDGE_LESSONS.length})
          </button>
          {TOPICS.map((t) => {
            const topicLessons = KNOWLEDGE_LESSONS.filter((l) => l.topicId === t.id);
            const topicDone = topicLessons.filter((l) => masteredSet.has(l.id)).length;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTopicFilter(t.id)}
                className={`rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                  topicFilter === t.id
                    ? 'bg-[#0071F9] text-white shadow-sm'
                    : 'bg-white text-slate-600 border border-slate-200 hover:border-blue-300'
                }`}
              >
                {t.shortName} ({topicDone}/{topicLessons.length})
              </button>
            );
          })}
        </div>

        {/* Clean Responsive Card Grid */}
        {filtered.length === 0 ? (
          <div className="rounded-3xl bg-white border border-slate-200 p-10 text-center text-sm text-slate-500">
            Không tìm thấy bài học phù hợp với từ khóa này.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((lesson) => {
              const done = masteredSet.has(lesson.id);
              return (
                <Link
                  key={lesson.id}
                  href={`/knowledge/${lesson.id}`}
                  className={`group rounded-3xl bg-white p-6 border transition-all flex flex-col justify-between gap-4 hover:-translate-y-0.5 ${
                    done
                      ? 'border-emerald-200 hover:border-emerald-300 shadow-sm'
                      : 'border-slate-100 hover:border-[#0071F9] shadow-sm hover:shadow-[0_14px_32px_rgba(0,113,249,0.1)]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="rounded-full bg-[#EBF5FF] text-[#0071F9] text-[11px] font-bold px-2.5 py-0.5">
                        {lesson.chapter}
                      </span>
                      <div className="flex items-center gap-2 text-xs text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" /> {lesson.duration}
                        </span>
                        {done && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                      </div>
                    </div>

                    <h2 className="font-extrabold text-[#233876] group-hover:text-[#0071F9] text-base leading-snug mb-2 transition-colors">
                      {lesson.title}
                    </h2>
                    <FormattedText
                      text={lesson.summary}
                      inline
                      className="text-xs text-slate-500 leading-relaxed line-clamp-3 block"
                    />
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs font-bold">
                    <span className={done ? 'text-emerald-600' : 'text-slate-400'}>
                      {done ? 'Đã nắm vững' : 'Chưa đánh dấu'}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#0071F9] group-hover:translate-x-0.5 transition-transform">
                      Đọc bài <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default function KnowledgePage() {
  return (
    <Suspense fallback={<div className="pt-32 text-center text-slate-500">Đang tải Kho Kiến Thức...</div>}>
      <KnowledgeDirectoryContent />
    </Suspense>
  );
}

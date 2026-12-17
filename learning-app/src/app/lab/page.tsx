'use client';

import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Check, Copy, Download, Play, Sparkles, Terminal, Workflow, ZoomIn } from 'lucide-react';
import { MERMAID_TEMPLATES, SETUP_CHECKLIST } from '@/data/curriculum';
import {
  buildAntigravityUri,
  buildMermaidReviewPrompt,
  copyPromptInBackground,
} from '@/lib/antigravityBridge';
import { useAppStore } from '@/lib/store';

type ZoomMode = 'fit' | 75 | 100 | 150 | 200;
const ZOOM_OPTIONS: { value: ZoomMode; label: string }[] = [
  { value: 75, label: '75%' },
  { value: 100, label: '100%' },
  { value: 150, label: '150%' },
  { value: 200, label: '200%' },
  { value: 'fit', label: 'Vừa khung' },
];

function LabContent() {
  const searchParams = useSearchParams();
  const { state, hydrated, toggleSetupItem, showToast } = useAppStore();

  const [tab, setTab] = useState<'mermaid' | 'setup'>('mermaid');
  const [activeTemplateId, setActiveTemplateId] = useState<string | null>(MERMAID_TEMPLATES[0].id);
  const [code, setCode] = useState(MERMAID_TEMPLATES[0].code);
  const [zoom, setZoom] = useState<ZoomMode>('fit');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const previewRef = useRef<HTMLDivElement | null>(null);
  const skipDebounceRef = useRef(false);

  useEffect(() => {
    if (searchParams.get('tab') === 'setup') setTab('setup');
  }, [searchParams]);

  const renderDiagram = useCallback(async (source: string) => {
    const box = previewRef.current;
    if (!box) return;
    try {
      const mermaid = (await import('mermaid')).default;
      mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: 'default' });
      const { svg } = await mermaid.render(`prep_mmd_${Date.now()}`, source);
      const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
      const svgEl = doc.documentElement;
      if (svgEl && svgEl.nodeName.toLowerCase() === 'svg') {
        box.textContent = '';
        box.appendChild(document.importNode(svgEl, true));
        setErrorMsg(null);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Cú pháp Mermaid chưa hợp lệ.');
    }
  }, []);

  useEffect(() => {
    if (tab !== 'mermaid') return;
    if (skipDebounceRef.current) {
      skipDebounceRef.current = false;
      renderDiagram(code);
      return;
    }
    const timer = setTimeout(() => {
      renderDiagram(code);
    }, 400);
    return () => clearTimeout(timer);
  }, [tab, code, renderDiagram]);

  const selectTemplate = (tplId: string, tplCode: string) => {
    setActiveTemplateId(tplId);
    skipDebounceRef.current = true;
    setCode(tplCode);
  };

  const downloadSvg = () => {
    const svg = previewRef.current?.querySelector('svg');
    if (!svg) {
      showToast('Chưa có sơ đồ hợp lệ để tải.');
      return;
    }
    const blob = new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `prep-aiba-diagram-${Date.now()}.svg`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã tải sơ đồ định dạng .svg!');
  };

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      showToast('Đã copy vào Clipboard!');
      setTimeout(() => setCopiedId((c) => (c === id ? null : c)), 1800);
    } catch {
      showToast('Không thể tự copy.');
    }
  };

  const mmdPrompt = buildMermaidReviewPrompt(code);
  const setupDoneCount = hydrated ? state.setupChecked.length : 0;

  return (
    <div className="pt-28 pb-24 bg-[#F8FAFC] min-h-[100dvh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-[#EBF5FF] text-[#0071F9] text-xs font-bold px-3.5 py-1.5 mb-3">
            Phòng Lab Thực hành
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#233876] tracking-tight">
            Vẽ Sơ đồ Hệ thống & <span className="text-[#0071F9]">Thiết lập Môi trường</span>
          </h1>
        </div>

        {/* Sub-tabs */}
        <div className="inline-flex flex-wrap rounded-3xl sm:rounded-full bg-white p-1.5 border border-slate-200 shadow-sm gap-1">
          <button
            type="button"
            onClick={() => setTab('mermaid')}
            className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition-colors ${
              tab === 'mermaid' ? 'bg-[#0071F9] text-white' : 'text-slate-600 hover:text-[#0071F9]'
            }`}
          >
            <Workflow className="w-4 h-4" /> Bàn vẽ Mermaid (ERD / Sequence / BPMN)
          </button>
          <button
            type="button"
            onClick={() => setTab('setup')}
            className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition-colors ${
              tab === 'setup' ? 'bg-[#0071F9] text-white' : 'text-slate-600 hover:text-[#0071F9]'
            }`}
          >
            <Terminal className="w-4 h-4" /> Cài đặt máy từ số 0 ({setupDoneCount}/{SETUP_CHECKLIST.length})
          </button>
        </div>

        {tab === 'mermaid' ? (
          <section className="rounded-[32px] bg-white border border-slate-100 shadow-[0_16px_44px_rgba(0,27,94,0.08)] p-5 sm:p-8 space-y-6">
            <div className="flex flex-wrap gap-2">
              {MERMAID_TEMPLATES.map((tpl) => {
                const isActive = activeTemplateId === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => selectTemplate(tpl.id, tpl.code)}
                    className={`rounded-full text-xs font-bold px-4 py-2 transition-colors ${
                      isActive
                        ? 'bg-[#0071F9] text-white shadow-sm'
                        : 'bg-[#EBF5FF] hover:bg-[#DFF1FF] text-[#0071F9]'
                    }`}
                  >
                    [{tpl.tag}] {tpl.name}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 min-w-0 space-y-3">
                <textarea
                  value={code}
                  onChange={(e) => {
                    setActiveTemplateId(null);
                    setCode(e.target.value);
                  }}
                  spellCheck={false}
                  rows={14}
                  aria-label="Mã sơ đồ Mermaid"
                  className="w-full rounded-2xl bg-[#0F172A] text-slate-100 font-mono text-xs sm:text-[13px] leading-relaxed p-4 border border-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0071F9]"
                />
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => renderDiagram(code)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#0071F9] hover:bg-[#005DD1] text-white text-xs font-bold px-5 py-2.5"
                  >
                    <Play className="w-3.5 h-3.5" /> Vẽ sơ đồ
                  </button>
                  <button
                    type="button"
                    onClick={downloadSvg}
                    className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-5 py-2.5"
                  >
                    <Download className="w-3.5 h-3.5" /> Tải file .SVG
                  </button>
                  <button
                    type="button"
                    onClick={() => copyText('mmd', code)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold px-4 py-2.5"
                  >
                    {copiedId === 'mmd' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    Copy mã
                  </button>
                  <a
                    href={buildAntigravityUri(mmdPrompt)}
                    onClick={() =>
                      copyPromptInBackground(mmdPrompt, (copied) => {
                        showToast(
                          copied
                            ? 'Đã copy sơ đồ & gọi Antigravity (nếu đang mở trong tab nội bộ, chỉ cần Ctrl+V vào khung chat)!'
                            : 'Đang gọi Antigravity để review sơ đồ...'
                        );
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#EBF5FF] hover:bg-[#DFF1FF] text-[#0071F9] text-xs font-bold px-4 py-2.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Nhờ Mentor review sơ đồ
                  </a>
                </div>
              </div>

              <div className="lg:col-span-7 min-w-0 rounded-3xl bg-[#F8FAFC] border border-slate-200 flex flex-col overflow-hidden min-h-[380px]">
                {/* Zoom Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-white border-b border-slate-200">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#233876]">
                    <ZoomIn className="w-3.5 h-3.5 text-[#0071F9]" /> Xem trước sơ đồ
                  </span>
                  <div className="inline-flex items-center gap-1 flex-wrap" role="group" aria-label="Thu phóng sơ đồ">
                    {ZOOM_OPTIONS.map((opt) => (
                      <button
                        key={String(opt.value)}
                        type="button"
                        onClick={() => setZoom(opt.value)}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors ${
                          zoom === opt.value
                            ? 'bg-[#0071F9] text-white'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Scrollable Zoom Canvas */}
                <div className="flex-1 p-5 overflow-auto flex items-start justify-center">
                  {errorMsg ? (
                    <div className="text-sm text-rose-600 bg-rose-50 border border-rose-200 rounded-2xl p-4 my-auto">
                      Lỗi cú pháp Mermaid: {errorMsg}
                    </div>
                  ) : null}
                  <div
                    ref={previewRef}
                    style={
                      zoom === 'fit'
                        ? undefined
                        : {
                            width: `${zoom}%`,
                            minWidth: `${Math.round(520 * (zoom / 100))}px`,
                          }
                    }
                    className={
                      zoom === 'fit'
                        ? 'w-full flex items-center justify-center [&>svg]:max-w-full [&>svg]:h-auto'
                        : 'flex items-start justify-center [&>svg]:w-full [&>svg]:max-w-none [&>svg]:h-auto'
                    }
                  />
                </div>
              </div>
            </div>
          </section>
        ) : (
          <section className="space-y-4 max-w-4xl">
            {SETUP_CHECKLIST.map((item) => {
              const checked = hydrated && state.setupChecked.includes(item.id);
              return (
                <div
                  key={item.id}
                  className="rounded-3xl bg-white border border-slate-100 shadow-sm p-6 space-y-3"
                >
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSetupItem(item.id)}
                      className="w-5 h-5 rounded accent-[#0071F9] shrink-0"
                    />
                    <span className={`font-bold text-base ${checked ? 'text-emerald-700 line-through' : 'text-[#233876]'}`}>
                      {item.title}
                    </span>
                  </label>
                  <p className="text-sm text-slate-500 pl-8">{item.detail}</p>
                  <div className="ml-8 rounded-2xl bg-[#0F172A] text-slate-100 p-4 flex items-start justify-between gap-3">
                    <pre className="font-mono text-xs leading-relaxed whitespace-pre-wrap overflow-x-auto">
                      {item.command}
                    </pre>
                    <button
                      type="button"
                      onClick={() => copyText(item.id, item.command)}
                      className="inline-flex items-center gap-1 rounded-full bg-white/10 hover:bg-white/20 px-3 py-1.5 text-xs font-semibold text-blue-200 shrink-0"
                    >
                      {copiedId === item.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      Copy
                    </button>
                  </div>
                </div>
              );
            })}
          </section>
        )}
      </div>
    </div>
  );
}

export default function LabPage() {
  return (
    <Suspense fallback={<div className="pt-32 text-center text-slate-500">Đang tải Phòng Lab...</div>}>
      <LabContent />
    </Suspense>
  );
}

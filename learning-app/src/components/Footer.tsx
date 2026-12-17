import React from 'react';
import Link from 'next/link';

export function Footer() {
  return (
    <footer className="bg-white border-t border-slate-100 pt-16 pb-12 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-slate-100">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-[#0071F9] text-white flex items-center justify-center font-extrabold text-base">
                P
              </span>
              <span className="font-extrabold text-[#001B5E] text-lg tracking-tight">
                PREP <span className="text-[#0071F9]">AI-BA</span>
              </span>
            </div>
            <p className="text-sm text-slate-500 leading-relaxed max-w-xs">
              Nền tảng học tập và luyện đề thông minh đồng hành cùng sinh viên Hệ thống thông tin trên lộ trình 20 tháng GenAI / AI Engineer & Business Analyst.
            </p>
          </div>

          <div>
            <h4 className="font-bold text-[#233876] text-sm uppercase tracking-wider mb-4">
              Chương trình học
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-600">
              <li><Link href="/knowledge?topic=git-py" className="hover:text-[#0071F9]">Git, Python & Debug</Link></li>
              <li><Link href="/knowledge?topic=sql-erd" className="hover:text-[#0071F9]">SQL & Thiết kế ERD 3NF</Link></li>
              <li><Link href="/knowledge?topic=ba" className="hover:text-[#0071F9]">Business Analyst & Product</Link></li>
              <li><Link href="/knowledge?topic=ml-api" className="hover:text-[#0071F9]">ML, PyTorch & FastAPI</Link></li>
              <li><Link href="/knowledge?topic=genai" className="hover:text-[#0071F9]">GenAI, RAG, Agents & Startup</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-[#233876] text-sm uppercase tracking-wider mb-4">
              Không gian thực hành
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-600">
              <li><Link href="/practice" className="hover:text-[#0071F9]">Phòng Luyện Đề thông minh</Link></li>
              <li><Link href="/lab" className="hover:text-[#0071F9]">Bàn vẽ Sơ đồ Mermaid</Link></li>
              <li><Link href="/lab?tab=setup" className="hover:text-[#0071F9]">Hướng dẫn cài đặt từ số 0</Link></li>
              <li><Link href="/profile" className="hover:text-[#0071F9]">Biểu đồ Radar & Portfolio</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-[#233876] text-sm uppercase tracking-wider mb-4">
              Workspace Thực chiến
            </h4>
            <p className="text-sm text-slate-500 leading-relaxed mb-4">
              Lưu toàn bộ bài tập và 3 dự án Portfolio GitHub trong <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded text-[#002B80]">study-workspace/</code>.
            </p>
            <Link
              href="/profile"
              className="inline-flex items-center justify-center rounded-full bg-[#111827] hover:bg-slate-800 text-white text-xs font-semibold px-5 py-2.5 transition-colors"
            >
              Sao lưu tiến độ (.json)
            </Link>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>PREP AI-BA · Xây dựng bằng Next.js (App Router), TypeScript & Tailwind CSS.</p>
          <p>Lộ trình 20 tháng GenAI Engineer + Business Analyst · Học đều mỗi ngày, không áp lực.</p>
        </div>
      </div>
    </footer>
  );
}

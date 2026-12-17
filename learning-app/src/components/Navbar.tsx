'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, ArrowRight } from 'lucide-react';

const NAV_ITEMS = [
  { href: '/', label: 'Trang chủ' },
  { href: '/knowledge', label: 'Kho Kiến Thức' },
  { href: '/practice', label: 'Luyện đề' },
  { href: '/lab', label: 'Phòng Lab' },
  { href: '/profile', label: 'Hồ sơ' },
];

export function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const isHome = pathname === '/';

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all ${
        isHome ? 'py-4' : 'py-3 bg-white/90 backdrop-blur-md border-b border-slate-100'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-4">
        {/* Floating White Pill Navbar (Signature Prep Edu Style) */}
        <div className="flex items-center gap-1 sm:gap-2 bg-white rounded-full px-3 sm:px-5 py-2 shadow-[0_8px_30px_rgba(0,27,94,0.12)] border border-slate-100">
          <Link href="/" className="flex items-center gap-2 md:pr-4 md:border-r md:border-slate-100">
            <span className="w-8 h-8 rounded-xl bg-[#0071F9] text-white flex items-center justify-center font-extrabold text-sm tracking-tight">
              P
            </span>
            <span className="font-extrabold text-[#001B5E] tracking-tight text-base">
              PREP <span className="text-[#0071F9]">AI-BA</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-1 pl-1" aria-label="Điều hướng chính">
            {NAV_ITEMS.map((item) => {
              const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3.5 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#EBF5FF] text-[#0071F9]'
                      : 'text-slate-600 hover:text-[#0071F9] hover:bg-slate-50'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right Standalone Electric-Blue CTA Pill */}
        <div className="flex items-center gap-2">
          <Link
            href="/practice"
            className="hidden sm:inline-flex items-center gap-2 rounded-full bg-[#0071F9] hover:bg-[#005DD1] text-white font-bold text-sm px-6 py-3 shadow-[0_10px_24px_rgba(0,113,249,0.34)] transition-all active:scale-[0.98]"
          >
            <span>Bắt đầu</span>
            <ArrowRight className="w-4 h-4" />
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Mở menu điều hướng"
            aria-expanded={mobileOpen}
            className="md:hidden w-11 h-11 rounded-full bg-white text-[#001B5E] flex items-center justify-center shadow-md border border-slate-100"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="md:hidden max-w-7xl mx-auto px-4 mt-3">
          <div className="bg-white rounded-3xl p-4 shadow-xl border border-slate-100 flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`px-4 py-3 rounded-2xl text-sm font-semibold ${
                    active ? 'bg-[#EBF5FF] text-[#0071F9]' : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/practice"
              onClick={() => setMobileOpen(false)}
              className="mt-2 text-center rounded-full bg-[#0071F9] text-white font-bold text-sm py-3"
            >
              Bắt đầu luyện đề
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

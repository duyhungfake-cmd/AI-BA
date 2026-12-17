'use client';

import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useAppStore } from '@/lib/store';

export function Toast() {
  const { toast } = useAppStore();
  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-20 left-1/2 -translate-x-1/2 z-[70] pointer-events-none px-4 max-w-[92vw]"
    >
      <div className="inline-flex items-center gap-2.5 rounded-full bg-[#001B5E] text-white text-xs sm:text-sm font-semibold px-5 py-3 shadow-[0_16px_40px_rgba(0,27,94,0.35)]">
        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
        <span>{toast}</span>
      </div>
    </div>
  );
}

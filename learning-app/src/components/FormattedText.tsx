'use client';

import React from 'react';

interface FormattedTextProps {
  text: string;
  className?: string;
  inline?: boolean;
}

const INLINE_TOKEN_RE = /(\*\*(?:`[^`\n]+`|[^*\n])+\*\*|\*(?:`[^`\n]+`|[^*\n])+\*|`[^`\n]+`)/g;
const CODE_TOKEN_RE = /(`[^`\n]+`)/g;

const CODE_CLASS =
  'rounded bg-slate-900/[0.07] px-1.5 py-0.5 font-mono text-[0.88em] font-medium break-words';

function renderCodeInside(inner: string, keyPrefix: string): React.ReactNode[] {
  return inner.split(CODE_TOKEN_RE).map((part, idx) => {
    const key = `${keyPrefix}-c-${idx}`;
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code key={key} className={CODE_CLASS}>
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={key}>{part}</React.Fragment>;
  });
}

function renderInline(line: string, keyPrefix: string): React.ReactNode[] {
  const parts = line.split(INLINE_TOKEN_RE);
  return parts.map((part, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={key} className="font-bold">
          {renderCodeInside(part.slice(2, -2), key)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={key} className="italic">
          {renderCodeInside(part.slice(1, -1), key)}
        </em>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code key={key} className={CODE_CLASS}>
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={key}>{part}</React.Fragment>;
  });
}

/**
 * Lightweight zero-dependency formatter for \n, bullet lines (•), **bold**, and `inline code`.
 */
export function FormattedText({ text, className, inline = false }: FormattedTextProps) {
  if (!text) return null;

  if (inline || !text.includes('\n')) {
    return <span className={className}>{renderInline(text, 'inline')}</span>;
  }

  const lines = text.split('\n');
  return (
    <div className={className ? `space-y-1.5 ${className}` : 'space-y-1.5'}>
      {lines.map((rawLine, idx) => {
        const trimmed = rawLine.trim();
        if (!trimmed) return <div key={idx} className="h-1" />;

        if (trimmed.startsWith('• ')) {
          return (
            <div key={idx} className="flex items-start gap-2">
              <span className="text-[#0071F9] font-bold select-none" aria-hidden="true">
                •
              </span>
              <span className="min-w-0 flex-1">{renderInline(trimmed.slice(2), `b-${idx}`)}</span>
            </div>
          );
        }

        return (
          <p key={idx} className="m-0">
            {renderInline(rawLine, `p-${idx}`)}
          </p>
        );
      })}
    </div>
  );
}

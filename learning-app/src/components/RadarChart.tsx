'use client';

import React from 'react';
import type { TopicId } from '@/data/curriculum';
import type { TopicScoresMap } from '@/lib/analytics';

const AXES: { id: TopicId; label: string }[] = [
  { id: 'git-py', label: 'Git & Python' },
  { id: 'sql-erd', label: 'SQL & ERD' },
  { id: 'ba', label: 'Business Analyst' },
  { id: 'ml-api', label: 'ML & FastAPI' },
  { id: 'genai', label: 'GenAI & RAG' },
];

interface RadarChartProps {
  scores: TopicScoresMap;
  variant?: 'light' | 'dark';
  size?: number;
}

export function RadarChart({ scores, variant = 'light', size = 280 }: RadarChartProps) {
  const cx = 150;
  const cy = 145;
  const maxR = 92;
  const levels = [0.25, 0.5, 0.75, 1];

  const angleFor = (idx: number) => -Math.PI / 2 + (idx * 2 * Math.PI) / AXES.length;

  const pointAt = (idx: number, ratio: number) => {
    const a = angleFor(idx);
    return {
      x: cx + Math.cos(a) * maxR * ratio,
      y: cy + Math.sin(a) * maxR * ratio,
    };
  };

  const axesData = AXES.map((ax, i) => {
    const raw = scores[ax.id];
    const measured = raw !== null && typeof raw === 'number';
    // 0% stays clearly near center (0.03); unmeasured (null) returns polygon vertex to center (cx, cy)
    const dotRatio = measured ? (raw === 0 ? 0.03 : Math.max(0.06, Math.min(1, raw / 100))) : 0.12;
    const polyPoint = measured ? pointAt(i, dotRatio) : { x: cx, y: cy };
    return {
      ax,
      idx: i,
      raw,
      measured,
      dotPoint: pointAt(i, dotRatio),
      polyPoint,
    };
  });

  const measuredOnly = axesData.filter((m) => m.measured);
  // Connecting all 5 vertices with null axes anchored at (cx, cy) prevents chords from cutting across unmeasured axes
  const polygonPoints =
    measuredOnly.length >= 2
      ? axesData.map((m) => `${m.polyPoint.x.toFixed(1)},${m.polyPoint.y.toFixed(1)}`).join(' ')
      : null;

  const isDark = variant === 'dark';
  const gridStroke = isDark ? 'rgba(255,255,255,0.18)' : '#CBD5E1';
  const labelFill = isDark ? '#E2E8F0' : '#233876';
  const mutedFill = isDark ? 'rgba(226,232,240,0.6)' : '#94A3B8';
  const polyFill = isDark ? 'rgba(56, 189, 248, 0.34)' : 'rgba(0, 113, 249, 0.2)';
  const polyStroke = isDark ? '#38BDF8' : '#0071F9';

  return (
    <svg
      viewBox="0 0 300 285"
      width={size}
      height={size}
      className="mx-auto select-none overflow-visible"
      role="img"
      aria-label={`Biểu đồ Radar 5 kỹ năng AI Engineer và Business Analyst (${measuredOnly.length}/5 mảng đã đo)`}
    >
      {/* Concentric pentagon grid */}
      {levels.map((lv) => {
        const pts = AXES.map((_, i) => {
          const p = pointAt(i, lv);
          return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
        }).join(' ');
        return (
          <polygon
            key={lv}
            points={pts}
            fill="none"
            stroke={gridStroke}
            strokeWidth={lv === 1 ? 1.4 : 1}
          />
        );
      })}

      {/* Axis spokes */}
      {AXES.map((ax, i) => {
        const end = pointAt(i, 1);
        return (
          <line
            key={ax.id}
            x1={cx}
            y1={cy}
            x2={end.x}
            y2={end.y}
            stroke={gridStroke}
            strokeWidth={1}
          />
        );
      })}

      {/* Measured data polygon (2+ axes anchored at center for null axes) or single spoke */}
      {polygonPoints && (
        <polygon
          points={polygonPoints}
          fill={polyFill}
          stroke={polyStroke}
          strokeWidth={2.5}
          strokeLinejoin="round"
        />
      )}
      {measuredOnly.length === 1 && (
        <line
          x1={cx}
          y1={cy}
          x2={measuredOnly[0].dotPoint.x}
          y2={measuredOnly[0].dotPoint.y}
          stroke={polyStroke}
          strokeWidth={2.5}
          strokeLinecap="round"
        />
      )}

      {/* Data dots: solid accent for measured, hollow dashed dot for unmeasured (null) */}
      {axesData.map(({ ax, measured, dotPoint }) =>
        measured ? (
          <circle
            key={ax.id}
            cx={dotPoint.x}
            cy={dotPoint.y}
            r={4.5}
            fill={isDark ? '#FFFFFF' : '#0071F9'}
            stroke={polyStroke}
            strokeWidth={2}
          />
        ) : (
          <circle
            key={ax.id}
            cx={dotPoint.x}
            cy={dotPoint.y}
            r={3.5}
            fill={isDark ? 'rgba(15,23,42,0.75)' : '#FFFFFF'}
            stroke={mutedFill}
            strokeWidth={1.6}
            strokeDasharray="2 2"
          />
        )
      )}

      {/* Honest center badge when 0 axes have been measured */}
      {measuredOnly.length === 0 && (
        <g>
          <rect
            x={cx - 56}
            y={cy - 13}
            width={112}
            height={26}
            rx={13}
            fill={isDark ? 'rgba(15, 23, 42, 0.82)' : '#F1F5F9'}
            stroke={isDark ? 'rgba(148,163,184,0.4)' : '#CBD5E1'}
          />
          <text
            x={cx}
            y={cy + 0.5}
            textAnchor="middle"
            dominantBaseline="middle"
            fill={isDark ? '#E2E8F0' : '#475569'}
            fontSize="10"
            fontWeight="700"
          >
            Chưa đo (0/5 mảng)
          </text>
        </g>
      )}

      {/* Axis labels */}
      {axesData.map(({ ax, idx, raw, measured }) => {
        const p = pointAt(idx, 1.24);
        return (
          <g key={ax.id}>
            <text
              x={p.x}
              y={p.y}
              textAnchor="middle"
              dominantBaseline="middle"
              fill={labelFill}
              fontSize="11"
              fontWeight="700"
            >
              {ax.label}
            </text>
            <text
              x={p.x}
              y={p.y + 13}
              textAnchor="middle"
              dominantBaseline="middle"
              fill={measured ? (isDark ? '#7DD3FC' : '#0071F9') : mutedFill}
              fontSize="10"
              fontWeight="700"
            >
              {measured ? `${raw}%` : 'Chưa đo'}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import type { Consultation } from "@/types";
import { cn } from "@/lib/utils";

export const WAIT_HOURS = ["07:00", "08:00", "09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00"];

export interface WaitPoint {
  hour: number;
  expected: number;
  actual: number;
}

const HOUR_START = 7;
const HOUR_END = 15;

const W = 700;
const H = 140;
const Y_MAX = 60;
const MIN_LABELS = [60, 40, 20, 0];

export function buildWaitData(
  consultations: Consultation[],
  expectedFn: (hour: number) => number = () => 25,
): WaitPoint[] {
  const buckets = new Map<number, number[]>();
  for (const c of consultations) {
    if (!c.completedAt) continue;
    const start = new Date(c.startedAt).getTime();
    const end = new Date(c.completedAt).getTime();
    const minutes = Math.round((end - start) / 60000);
    const hour = new Date(c.startedAt).getHours();
    if (hour < HOUR_START || hour > HOUR_END || minutes < 0) continue;
    const arr = buckets.get(hour) ?? [];
    arr.push(minutes);
    buckets.set(hour, arr);
  }

  const hours = [] as number[];
  const measured = new Map<number, number>();
  for (let h = HOUR_START; h <= HOUR_END; h++) {
    const list = buckets.get(h);
    if (list && list.length > 0) {
      const avg = Math.round(list.reduce((a, b) => a + b, 0) / list.length);
      measured.set(h, avg);
      hours.push(h);
    }
  }

  const points: WaitPoint[] = [];
  for (let h = HOUR_START; h <= HOUR_END; h++) {
    points.push({
      hour: h,
      expected: Math.max(5, expectedFn(h)),
      actual: interpolate(hours, measured, h),
    });
  }
  return points;
}

function interpolate(sortedHours: number[], values: Map<number, number>, hour: number): number {
  if (sortedHours.length === 0) return 0;
  const direct = values.get(hour);
  if (direct !== undefined) return direct;

  let before = -Infinity;
  let after = Infinity;
  for (const h of sortedHours) {
    if (h <= hour && h > before) before = h;
    if (h >= hour && h < after) after = h;
  }
  if (before === -Infinity) return values.get(after) ?? 0;
  if (after === Infinity) return values.get(before) ?? 0;
  if (before === after) return values.get(before) ?? 0;

  const v0 = values.get(before) ?? 0;
  const v1 = values.get(after) ?? 0;
  const t = (hour - before) / (after - before);
  return Math.round(v0 + (v1 - v0) * t);
}

function xFor(hour: number) {
  return ((hour - HOUR_START) / (HOUR_END - HOUR_START)) * W;
}

function yFor(minutes: number) {
  const clamped = Math.min(Y_MAX, Math.max(0, minutes));
  return H - clamped * 2;
}

function smoothPath(points: { x: number; y: number }[]): string {
  if (points.length < 2) return "";
  let d = `M ${points[0].x},${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${p2.x},${p2.y}`;
  }
  return d;
}

export function PatientWaitingTime({
  data,
  consultations,
}: {
  data?: WaitPoint[];
  consultations?: Consultation[];
}) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);

  const points = useMemo(
    () => data ?? buildWaitData(consultations ?? []),
    [data, consultations],
  );

  const expectedPts = points.map((p) => ({ x: xFor(p.hour), y: yFor(p.expected) }));
  const actualPts = points.map((p) => ({ x: xFor(p.hour), y: yFor(p.actual) }));

  const expectedPath = smoothPath(expectedPts);
  const actualPath = smoothPath(actualPts);
  const areaPath = `${actualPath} L ${W},140 L 0,140 Z`;

  const liveHour = now.getHours();
  const activeHour =
    liveHour >= HOUR_START && liveHour <= HOUR_END ? liveHour : 12;
  const current = points.find((p) => p.hour === activeHour) ?? points[points.length - 1];
  const currentX = xFor(current.hour);
  const currentY = yFor(current.actual);

  const highlight = points.find((p) => p.hour === activeHour);
  const highlightX = highlight ? xFor(highlight.hour) : 0;
  const highlightWidth = ((xFor(13) - xFor(11)) / 2) * 0.9;

  const gridYs = [20, 60, 100, 140];

  return (
    <div className="flex flex-col gap-3 rounded-xl bg-surface-container-low p-4 shadow-md">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-2 font-headline-md font-semibold text-on-surface">
          Patient waiting time
          <span className="flex items-center gap-1 rounded-full bg-error-container px-2 py-0.5 font-label-sm uppercase tracking-wider text-error">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-error" />
            Live
          </span>
        </span>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-outline" />
            <span className="font-label-sm text-on-surface-variant">Expected</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-error" />
            <span className="font-label-sm text-on-surface-variant">Actual</span>
          </div>
        </div>
      </div>

      <div className="relative mt-1 h-28 w-full">
        <svg
          className="h-full w-full overflow-visible"
          preserveAspectRatio="none"
          viewBox={`0 0 ${W} ${H}`}
        >
          <defs>
            <linearGradient id="waitGlow" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#fca5a5" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#fca5a5" stopOpacity="0" />
            </linearGradient>
          </defs>
          {gridYs.map((y) => (
            <line
              key={y}
              stroke="#e5e7eb"
              strokeDasharray="3 3"
              strokeWidth="1"
              x1="0"
              x2={W}
              y1={y}
              y2={y}
            />
          ))}
          <rect
            fill="#fee2e2"
            height={H - 10}
            opacity="0.8"
            rx="6"
            width={highlightWidth}
            x={highlightX - highlightWidth / 2}
            y={10}
          />
          <path d={expectedPath} fill="none" stroke="#9ca3af" strokeDasharray="4 4" strokeWidth="2" />
          <path d={areaPath} fill="url(#waitGlow)" />
          <path
            className="drop-shadow-[0_0_6px_rgba(220,38,38,0.55)]"
            d={actualPath}
            fill="none"
            stroke="#dc2626"
            strokeWidth="2.5"
          />
          <circle cx={currentX} cy={currentY} fill="#dc2626" r="5" stroke="#ffffff" strokeWidth="2.5" />
        </svg>
        <div
          className="pointer-events-none absolute top-0 -translate-x-1/2"
          style={{ left: `${(currentX / W) * 100}%` }}
        >
          <span className="glow-red inline-block rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-on-primary">
            {current.actual} min
          </span>
        </div>
        <div className="pointer-events-none absolute -left-3 inset-y-0 flex flex-col text-[10px] font-label-sm text-outline">
          {MIN_LABELS.map((l, i) => (
            <span
              key={l}
              className="absolute -translate-y-1/2 leading-none"
              style={{ top: `${([16, 48, 80, 104] as const)[i]}px` }}
            >
              {l}
            </span>
          ))}
        </div>
      </div>
      <div className="flex items-center justify-between font-label-sm text-outline">
        {WAIT_HOURS.map((hh) => {
          const hhNum = Number(hh.slice(0, 2));
          return (
            <span
              key={hh}
              className={cn(
                hhNum === activeHour &&
                  "rounded bg-surface-container px-2 py-0.5 font-bold text-primary",
              )}
            >
              {hh}
            </span>
          );
        })}
      </div>
    </div>
  );
}

import { useId, useMemo, useState } from 'react';

import { cn, formatIsoDateFr } from '@utils';

import { formatWeightDelta, gramsToKgLabel } from './sport.utils';

export type WeightSeriesPoint = {
  date: string;
  weightGrams: number;
  bmi: number | null;
};

type WeightSpan = '90d' | 'all';

type WeightProgressChartProps = {
  points: WeightSeriesPoint[];
  targetWeightGrams: number | null;
  weightSpan?: WeightSpan;
  onWeightSpanChange?: (span: WeightSpan) => void;
  className?: string;
};

const WIDTH = 720;
const HEIGHT = 188;
const PAD = { top: 16, right: 40, bottom: 28, left: 40 };

function yFor(value: number, min: number, max: number, top: number, plotHeight: number): number {
  const span = Math.max(0.001, max - min);
  return top + (1 - (value - min) / span) * plotHeight;
}

function xFor(index: number, count: number, left: number, plotWidth: number): number {
  if (count <= 1) return left + plotWidth / 2;
  return left + (index / (count - 1)) * plotWidth;
}

/** Courbe lissée (Catmull-Rom → cubiques). */
function buildSmoothPath(
  values: number[],
  left: number,
  plotWidth: number,
  top: number,
  plotHeight: number,
  min: number,
  max: number,
): string {
  if (values.length === 0) return '';
  const pts = values.map((value, index) => ({
    x: xFor(index, values.length, left, plotWidth),
    y: yFor(value, min, max, top, plotHeight),
  }));
  if (pts.length === 1) {
    const p = pts[0]!;
    return `M${p.x.toFixed(1)},${p.y.toFixed(1)}`;
  }
  if (pts.length === 2) {
    const a = pts[0]!;
    const b = pts[1]!;
    return `M${a.x.toFixed(1)},${a.y.toFixed(1)} L${b.x.toFixed(1)},${b.y.toFixed(1)}`;
  }

  let d = `M${pts[0]!.x.toFixed(1)},${pts[0]!.y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const p0 = pts[Math.max(0, i - 1)]!;
    const p1 = pts[i]!;
    const p2 = pts[i + 1]!;
    const p3 = pts[Math.min(pts.length - 1, i + 2)]!;
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
  }
  return d;
}

function buildSmoothArea(
  values: number[],
  left: number,
  plotWidth: number,
  top: number,
  plotHeight: number,
  min: number,
  max: number,
): string {
  const line = buildSmoothPath(values, left, plotWidth, top, plotHeight, min, max);
  if (!line || values.length === 0) return '';
  const bottom = top + plotHeight;
  const lastX = xFor(values.length - 1, values.length, left, plotWidth);
  return `${line} L${lastX.toFixed(1)},${bottom.toFixed(1)} L${left.toFixed(1)},${bottom.toFixed(1)} Z`;
}

function niceTicks(min: number, max: number, count = 4): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max) || max <= min) return [min];
  const span = max - min;
  const rough = span / Math.max(1, count - 1);
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const candidates = [1, 2, 2.5, 5, 10].map((n) => n * magnitude);
  const step = candidates.find((n) => n >= rough) ?? candidates[candidates.length - 1]!;
  const start = Math.floor(min / step) * step;
  const ticks: number[] = [];
  for (let value = start; value <= max + step * 0.01; value += step) {
    if (value >= min - step * 0.01) ticks.push(Number(value.toFixed(4)));
  }
  return ticks.length > 0 ? ticks : [min, max];
}

function formatKgTick(kg: number): string {
  const digits = Math.abs(kg % 1) < 0.05 ? 0 : 1;
  return kg.toFixed(digits).replace('.', ',');
}

function formatBmiTick(bmi: number): string {
  return bmi.toFixed(1).replace('.', ',');
}

function dateTickLabel(iso: string, withYear: boolean): string {
  const [year, month, day] = iso.split('-');
  const base = `${Number(day)}/${Number(month)}`;
  return withYear ? `${base}/${year?.slice(2)}` : base;
}

function deltaTone(deltaGrams: number): string {
  if (deltaGrams < 0) return 'text-success-strong bg-success/10';
  if (deltaGrams > 0) return 'text-warning-strong bg-warning/10';
  return 'text-fg-secondary bg-subtle';
}

export function WeightProgressChart({
  points,
  targetWeightGrams,
  weightSpan = '90d',
  onWeightSpanChange,
  className,
}: WeightProgressChartProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const uid = useId().replace(/:/g, '');
  const fillId = `wfill-${uid}`;
  const glowId = `wglow-${uid}`;
  const showYears = weightSpan === 'all';

  const chart = useMemo(() => {
    const left = PAD.left;
    const top = PAD.top;
    const plotWidth = WIDTH - PAD.left - PAD.right;
    const plotHeight = HEIGHT - PAD.top - PAD.bottom;
    const targetKg = targetWeightGrams != null ? targetWeightGrams / 1000 : null;

    if (points.length === 0) {
      return {
        left,
        top,
        plotWidth,
        plotHeight,
        weightMin: 0,
        weightMax: 1,
        bmiMin: 0,
        bmiMax: 1,
        hasBmi: false,
        weightPath: '',
        weightArea: '',
        bmiPath: '',
        targetKg,
        targetInView: false,
        targetY: null as number | null,
        weightTicks: [] as number[],
        bmiTicks: [] as number[],
        xTickIndexes: [] as number[],
        dots: [] as Array<{ index: number; x: number; weightY: number; bmiY: number | null }>,
      };
    }

    const weightsKg = points.map((p) => p.weightGrams / 1000);
    let weightMin = Math.min(...weightsKg);
    let weightMax = Math.max(...weightsKg);
    // Zoom serré sur les relevés — l’objectif lointain ne doit pas aplatir la courbe.
    const dataSpan = Math.max(0.8, weightMax - weightMin);
    const weightPad = Math.max(0.4, dataSpan * 0.22);
    weightMin -= weightPad;
    weightMax += weightPad;

    const targetInView =
      targetKg != null && targetKg >= weightMin - weightPad * 0.25 && targetKg <= weightMax + weightPad * 0.25;
    if (targetInView && targetKg != null) {
      weightMin = Math.min(weightMin, targetKg - 0.3);
      weightMax = Math.max(weightMax, targetKg + 0.3);
    }

    const bmiValues = points.map((p) => p.bmi).filter((v): v is number => v != null);
    const hasBmi = bmiValues.length > 0;
    let bmiMin = hasBmi ? Math.min(...bmiValues) : 0;
    let bmiMax = hasBmi ? Math.max(...bmiValues) : 1;
    if (hasBmi) {
      const bmiPad = Math.max(0.25, (bmiMax - bmiMin) * 0.28 || 0.25);
      bmiMin -= bmiPad;
      bmiMax += bmiPad;
    }

    const weightPath = buildSmoothPath(weightsKg, left, plotWidth, top, plotHeight, weightMin, weightMax);
    const weightArea = buildSmoothArea(weightsKg, left, plotWidth, top, plotHeight, weightMin, weightMax);

    let bmiPath = '';
    if (hasBmi) {
      if (points.every((p) => p.bmi != null)) {
        bmiPath = buildSmoothPath(
          points.map((p) => p.bmi as number),
          left,
          plotWidth,
          top,
          plotHeight,
          bmiMin,
          bmiMax,
        );
      } else {
        const segments: string[] = [];
        let started = false;
        points.forEach((p, index) => {
          if (p.bmi == null) {
            started = false;
            return;
          }
          const x = xFor(index, points.length, left, plotWidth);
          const y = yFor(p.bmi, bmiMin, bmiMax, top, plotHeight);
          segments.push(`${started ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`);
          started = true;
        });
        bmiPath = segments.join(' ');
      }
    }

    const xTickIndexes =
      points.length <= 1
        ? [0]
        : Array.from(new Set([0, 0.5, 1].map((t) => Math.round(t * (points.length - 1)))));

    return {
      left,
      top,
      plotWidth,
      plotHeight,
      weightMin,
      weightMax,
      bmiMin,
      bmiMax,
      hasBmi,
      weightPath,
      weightArea,
      bmiPath,
      targetKg,
      targetInView,
      targetY:
        targetInView && targetKg != null
          ? yFor(targetKg, weightMin, weightMax, top, plotHeight)
          : null,
      weightTicks: niceTicks(weightMin, weightMax, 4),
      bmiTicks: hasBmi ? niceTicks(bmiMin, bmiMax, 4) : [],
      xTickIndexes,
      dots: points.map((point, index) => ({
        index,
        x: xFor(index, points.length, left, plotWidth),
        weightY: yFor(point.weightGrams / 1000, weightMin, weightMax, top, plotHeight),
        bmiY: point.bmi != null ? yFor(point.bmi, bmiMin, bmiMax, top, plotHeight) : null,
      })),
    };
  }, [points, targetWeightGrams]);

  const first = points[0];
  const last = points[points.length - 1];
  const windowDelta = first && last ? last.weightGrams - first.weightGrams : null;
  const targetGap =
    last && targetWeightGrams != null ? last.weightGrams - targetWeightGrams : null;
  const active = activeIndex != null ? points[activeIndex] : null;
  const activeDot = activeIndex != null ? chart.dots[activeIndex] : null;
  const targetDelta =
    active && targetWeightGrams != null ? active.weightGrams - targetWeightGrams : null;
  const progressPct =
    targetWeightGrams != null && first && last
      ? (() => {
          const startGap = Math.abs(first.weightGrams - targetWeightGrams);
          if (startGap < 1) return 100;
          const nowGap = Math.abs(last.weightGrams - targetWeightGrams);
          return Math.max(0, Math.min(100, (1 - nowGap / startGap) * 100));
        })()
      : null;

  return (
    <section
      className={cn(
        'relative overflow-hidden rounded-panel border border-border-subtle bg-card',
        className,
      )}
    >
      <div
        className="pointer-events-none absolute inset-0 bg-accent-tint/35"
        style={{
          background:
            'radial-gradient(90% 80% at 0% 0%, color-mix(in srgb, var(--accent) 16%, transparent), transparent 50%)',
        }}
        aria-hidden
      />
      <div className="relative grid gap-3 p-3 sm:p-4 lg:grid-cols-[minmax(11.5rem,16rem)_minmax(0,1fr)] lg:items-stretch lg:gap-4">
        <div className="flex min-w-0 flex-col justify-between gap-3">
          <div>
            <p className="text-control font-medium text-fg-muted">Évolution du poids</p>
            {last && windowDelta != null ? (
              <div className="mt-2 space-y-2">
                <p className="text-[1.85rem] font-bold leading-none tabular-nums tracking-tight text-brand">
                  {gramsToKgLabel(last.weightGrams)}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={cn(
                      'inline-flex items-center rounded-control px-1.5 py-0.5 text-[11px] font-semibold tabular-nums',
                      deltaTone(windowDelta),
                    )}
                  >
                    {formatWeightDelta(windowDelta)}
                  </span>
                  {last.bmi != null ? (
                    <span className="text-control tabular-nums text-fg-secondary">
                      IMC <span className="font-semibold text-fg-primary">{formatBmiTick(last.bmi)}</span>
                    </span>
                  ) : null}
                </div>
              </div>
            ) : (
              <p className="mt-2 text-body text-fg-muted">Aucun relevé</p>
            )}
            {targetGap != null && chart.targetKg != null ? (
              <div className="mt-3">
                <div className="mb-1 flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-fg-muted">
                    Objectif{' '}
                    <span className="font-medium text-fg-secondary">{formatKgTick(chart.targetKg)} kg</span>
                  </span>
                  <span className="tabular-nums font-medium text-fg-secondary">
                    {formatWeightDelta(targetGap)}
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-subtle">
                  <div
                    className="h-full rounded-full bg-accent transition-[width] duration-500"
                    style={{ width: `${progressPct ?? 0}%` }}
                  />
                </div>
              </div>
            ) : null}
          </div>

          <div className="flex flex-col gap-2">
            {onWeightSpanChange ? (
              <div
                className="inline-flex w-fit rounded-control border border-border-subtle bg-card/80 p-0.5 shadow-sm backdrop-blur-sm"
                role="group"
                aria-label="Période du graphique"
              >
                {(
                  [
                    { value: '90d', label: '90 j' },
                    { value: 'all', label: 'Tout' },
                  ] as const
                ).map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className={cn(
                      'rounded-[calc(var(--radius-control)-2px)] px-2.5 py-1 text-[11px] font-medium transition',
                      weightSpan === option.value
                        ? 'bg-accent text-white shadow-sm'
                        : 'text-fg-secondary hover:bg-subtle hover:text-fg-primary',
                    )}
                    aria-pressed={weightSpan === option.value}
                    onClick={() => onWeightSpanChange(option.value)}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            ) : null}
            <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-fg-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1 w-3 rounded-full bg-accent" />
                Poids
              </span>
              {chart.hasBmi ? (
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-px w-3 border-t-2 border-dotted border-fg-secondary/70" />
                  IMC
                </span>
              ) : null}
              {chart.targetKg != null ? (
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-px w-3 border-t border-dashed border-fg-muted" />
                  Objectif
                </span>
              ) : null}
            </div>
          </div>
        </div>

      {points.length === 0 ? (
        <p className="flex items-center justify-center px-2 py-8 text-center text-control text-fg-muted">
          Pas encore de relevés de poids.
        </p>
      ) : (
        <div className="relative min-w-0 self-center">
          <svg
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            className="h-40 w-full max-h-44 lg:h-44 lg:max-h-none"
            preserveAspectRatio="xMidYMid meet"
            role="img"
            aria-label="Évolution du poids et de l’IMC"
            onMouseLeave={() => setActiveIndex(null)}
          >
            <defs>
              <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.28" />
                <stop offset="55%" stopColor="var(--accent)" stopOpacity="0.08" />
                <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
              </linearGradient>
              <filter id={glowId} x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="2.2" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            <rect
              x={chart.left}
              y={chart.top}
              width={chart.plotWidth}
              height={chart.plotHeight}
              rx="10"
              fill="color-mix(in srgb, var(--accent) 4%, var(--bg-card))"
            />

            {chart.weightTicks.map((tick) => {
              const y = yFor(tick, chart.weightMin, chart.weightMax, chart.top, chart.plotHeight);
              return (
                <g key={`w-${tick}`}>
                  <line
                    x1={chart.left}
                    x2={chart.left + chart.plotWidth}
                    y1={y}
                    y2={y}
                    stroke="color-mix(in srgb, var(--border-subtle) 80%, transparent)"
                    strokeWidth="1"
                  />
                  <text
                    x={chart.left - 8}
                    y={y + 3}
                    textAnchor="end"
                    fill="var(--fg-muted)"
                    fontSize="10"
                    fontWeight={500}
                  >
                    {formatKgTick(tick)}
                  </text>
                </g>
              );
            })}

            {chart.hasBmi
              ? chart.bmiTicks.map((tick) => {
                  const y = yFor(tick, chart.bmiMin, chart.bmiMax, chart.top, chart.plotHeight);
                  return (
                    <text
                      key={`b-${tick}`}
                      x={chart.left + chart.plotWidth + 8}
                      y={y + 3}
                      textAnchor="start"
                      fill="color-mix(in srgb, var(--fg-muted) 85%, transparent)"
                      fontSize="10"
                    >
                      {formatBmiTick(tick)}
                    </text>
                  );
                })
              : null}

            {chart.xTickIndexes.map((index) => {
              const point = points[index];
              if (!point) return null;
              const x = xFor(index, points.length, chart.left, chart.plotWidth);
              return (
                <text
                  key={`x-${point.date}-${index}`}
                  x={x}
                  y={HEIGHT - 8}
                  textAnchor="middle"
                  fill="var(--fg-muted)"
                  fontSize="10"
                  fontWeight={500}
                >
                  {dateTickLabel(point.date, showYears)}
                </text>
              );
            })}

            {chart.targetY != null ? (
              <g>
                <line
                  x1={chart.left}
                  x2={chart.left + chart.plotWidth}
                  y1={chart.targetY}
                  y2={chart.targetY}
                  stroke="var(--fg-muted)"
                  strokeWidth="1.25"
                  strokeDasharray="5 4"
                  opacity="0.65"
                />
                <text
                  x={chart.left + chart.plotWidth - 4}
                  y={chart.targetY - 5}
                  textAnchor="end"
                  fill="var(--fg-muted)"
                  fontSize="9"
                  fontWeight={600}
                >
                  obj. {formatKgTick(chart.targetKg!)}
                </text>
              </g>
            ) : null}

            {chart.weightArea ? <path d={chart.weightArea} fill={`url(#${fillId})`} /> : null}

            {chart.bmiPath ? (
              <path
                d={chart.bmiPath}
                fill="none"
                stroke="color-mix(in srgb, var(--fg-secondary) 65%, transparent)"
                strokeWidth="1.75"
                strokeLinejoin="round"
                strokeLinecap="round"
                strokeDasharray="3.5 3.5"
              />
            ) : null}

            <path
              d={chart.weightPath}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="2.75"
              strokeLinejoin="round"
              strokeLinecap="round"
              filter={`url(#${glowId})`}
            />

            {chart.dots.map((dot) => (
              <g key={`w-dot-${dot.index}`} pointerEvents="none">
                <circle
                  cx={dot.x}
                  cy={dot.weightY}
                  r={activeIndex === dot.index ? 7 : 4.5}
                  fill="color-mix(in srgb, var(--accent) 22%, transparent)"
                  opacity={activeIndex === dot.index || points.length <= 12 ? 1 : 0}
                />
                <circle
                  cx={dot.x}
                  cy={dot.weightY}
                  r={activeIndex === dot.index ? 4 : 3}
                  fill="var(--accent)"
                  stroke="var(--bg-card)"
                  strokeWidth="2"
                  opacity={activeIndex === dot.index || points.length <= 12 ? 1 : 0}
                />
              </g>
            ))}

            {chart.dots.map((dot) => {
              const slot =
                points.length <= 1
                  ? chart.plotWidth
                  : chart.plotWidth / Math.max(1, points.length - 1);
              return (
                <rect
                  key={`hit-${dot.index}`}
                  x={dot.x - slot / 2}
                  y={chart.top}
                  width={Math.max(16, slot)}
                  height={chart.plotHeight}
                  fill="transparent"
                  onMouseEnter={() => setActiveIndex(dot.index)}
                />
              );
            })}

            {activeDot ? (
              <line
                x1={activeDot.x}
                x2={activeDot.x}
                y1={chart.top}
                y2={chart.top + chart.plotHeight}
                stroke="color-mix(in srgb, var(--accent) 45%, transparent)"
                strokeWidth="1"
                strokeDasharray="3 3"
                pointerEvents="none"
              />
            ) : null}
          </svg>

          {active && activeDot ? (
            <div
              className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[calc(100%+10px)] rounded-control border border-white/10 bg-deep px-2.5 py-1.5 text-[11px] leading-snug text-white shadow-lg"
              style={{
                left: `${(activeDot.x / WIDTH) * 100}%`,
                top: `${(Math.min(activeDot.weightY, activeDot.bmiY ?? activeDot.weightY) / HEIGHT) * 100}%`,
              }}
              role="tooltip"
            >
              <p className="font-medium text-white/80">{formatIsoDateFr(active.date)}</p>
              <p className="mt-0.5 text-[13px] font-semibold tabular-nums">
                {gramsToKgLabel(active.weightGrams)}
              </p>
              {active.bmi != null ? (
                <p className="tabular-nums text-white/75">IMC {formatBmiTick(active.bmi)}</p>
              ) : null}
              {targetDelta != null ? (
                <p className="tabular-nums text-white/65">Obj. {formatWeightDelta(targetDelta)}</p>
              ) : null}
            </div>
          ) : null}
        </div>
      )}
      </div>
    </section>
  );
}

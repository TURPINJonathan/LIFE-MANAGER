import { useState, type MouseEvent } from 'react';

import type { MuscleGroup } from '@app-types';
import { cn } from '@utils';

import { MUSCLE_GROUP_LABELS } from './sport.constants';
import { BACK_MUSCLE_MAP, FRONT_MUSCLE_MAP, type MuscleSilhouetteMap } from './muscle-silhouette.maps';

type MuscleSilhouetteProps = {
  value: MuscleGroup[];
  onChange: (groups: MuscleGroup[]) => void;
  className?: string;
};

type HoverState = {
  group: MuscleGroup;
  x: number;
  y: number;
};

function pointInBoard(event: MouseEvent<SVGPathElement>): HoverState | null {
  const group = event.currentTarget.getAttribute('data-group') as MuscleGroup | null;
  if (!group) return null;
  const board = event.currentTarget.closest('[data-muscle-board]');
  if (!(board instanceof HTMLElement)) return null;
  const rect = board.getBoundingClientRect();
  return {
    group,
    x: event.clientX - rect.left,
    y: event.clientY - rect.top,
  };
}

function toggleGroup(current: MuscleGroup[], group: MuscleGroup): MuscleGroup[] {
  return current.includes(group) ? current.filter((item) => item !== group) : [...current, group];
}

function SilhouetteFigure({
  map,
  title,
  value,
  onToggle,
  hoverGroup,
  onHover,
}: {
  map: MuscleSilhouetteMap;
  title: string;
  value: MuscleGroup[];
  onToggle: (group: MuscleGroup) => void;
  hoverGroup: MuscleGroup | null;
  onHover: (next: HoverState | null) => void;
}) {
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center gap-1">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-fg-muted">{title}</p>
      <svg
        viewBox={map.viewBox}
        className="h-auto w-full max-w-[10.25rem]"
        role="img"
        aria-label={`Silhouette ${title.toLowerCase()}`}
      >
        {map.zones.map((zone) => {
          const interactive = zone.group != null;
          const selected = interactive && value.includes(zone.group!);
          const hovered = interactive && hoverGroup === zone.group;
          const label = zone.label || (zone.group ? MUSCLE_GROUP_LABELS[zone.group] : '');

          if (!interactive) {
            return (
              <path
                key={zone.id}
                d={zone.d}
                className="pointer-events-none fill-[color-mix(in_srgb,var(--fg-primary)_32%,transparent)]"
                stroke="color-mix(in srgb, var(--bg-page) 80%, transparent)"
                strokeWidth="1"
                strokeLinejoin="round"
              />
            );
          }

          return (
            <path
              key={zone.id}
              d={zone.d}
              data-group={zone.group}
              role="button"
              tabIndex={0}
              aria-label={label}
              aria-pressed={selected}
              onClick={() => onToggle(zone.group!)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onToggle(zone.group!);
                }
              }}
              onMouseEnter={(event) => onHover(pointInBoard(event))}
              onMouseMove={(event) => onHover(pointInBoard(event))}
              onMouseLeave={() => onHover(null)}
              onFocus={() =>
                onHover({
                  group: zone.group!,
                  x: 0,
                  y: 0,
                })
              }
              onBlur={() => onHover(null)}
              className={cn(
                'cursor-pointer outline-none transition-[fill,opacity] duration-150',
                selected
                  ? 'fill-accent'
                  : hovered
                    ? 'fill-[color-mix(in_srgb,var(--accent)_65%,transparent)]'
                    : 'fill-[color-mix(in_srgb,var(--fg-primary)_38%,transparent)] hover:fill-[color-mix(in_srgb,var(--accent)_48%,transparent)]',
              )}
              stroke="color-mix(in srgb, var(--bg-page) 82%, transparent)"
              strokeWidth="1.1"
              strokeLinejoin="round"
            />
          );
        })}
      </svg>
    </div>
  );
}

export function MuscleSilhouette({ value, onChange, className }: MuscleSilhouetteProps) {
  const [hover, setHover] = useState<HoverState | null>(null);
  const showFloatingTip = hover != null && (hover.x !== 0 || hover.y !== 0);
  const selectedLabel =
    value.length === 0
      ? null
      : value.map((group) => MUSCLE_GROUP_LABELS[group]).join(' · ');

  const onToggle = (group: MuscleGroup) => {
    onChange(toggleGroup(value, group));
  };

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div
        data-muscle-board
        className="relative rounded-control border border-border-subtle bg-page/60 px-2 py-2 dark:bg-elevated/40 sm:px-3"
      >
        <div className="flex items-start justify-center gap-1 sm:gap-3">
          <SilhouetteFigure
            title="Face"
            map={FRONT_MUSCLE_MAP}
            value={value}
            onToggle={onToggle}
            hoverGroup={hover?.group ?? null}
            onHover={setHover}
          />
          <SilhouetteFigure
            title="Dos"
            map={BACK_MUSCLE_MAP}
            value={value}
            onToggle={onToggle}
            hoverGroup={hover?.group ?? null}
            onHover={setHover}
          />
        </div>

        {showFloatingTip ? (
          <div
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[calc(100%+8px)] whitespace-nowrap rounded-control bg-deep px-2.5 py-1.5 text-control font-medium text-white shadow-md"
            style={{ left: hover.x, top: hover.y }}
            role="tooltip"
          >
            {MUSCLE_GROUP_LABELS[hover.group]}
          </div>
        ) : null}

        <p
          className={cn(
            'mt-1.5 text-center text-control font-medium',
            selectedLabel || hover ? 'text-fg-primary' : 'text-fg-muted',
          )}
        >
          {hover ? MUSCLE_GROUP_LABELS[hover.group] : selectedLabel ?? 'Choisis une ou plusieurs zones'}
        </p>
      </div>

      <div className="flex flex-wrap justify-center gap-1.5">
        {(['full_body', 'cardio', 'other'] as const).map((group) => (
          <button
            key={group}
            type="button"
            onClick={() => onToggle(group)}
            className={cn(
              'rounded-control px-2.5 py-1 text-control font-medium transition-colors',
              value.includes(group)
                ? 'bg-accent text-white'
                : 'border border-border bg-elevated text-fg-secondary hover:text-fg-primary',
            )}
          >
            {MUSCLE_GROUP_LABELS[group]}
          </button>
        ))}
      </div>
    </div>
  );
}

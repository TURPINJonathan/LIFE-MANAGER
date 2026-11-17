import type { MuscleGroup } from '@app-types';
import { cn } from '@utils';

import { MUSCLE_GROUP_LABELS } from './sport.constants';
import { BACK_MUSCLE_MAP, FRONT_MUSCLE_MAP, type MuscleSilhouetteMap } from './muscle-silhouette.maps';

type MuscleSilhouetteThumbProps = {
  groups: MuscleGroup[];
  className?: string;
  /** Affiche aussi les pastilles cardio / full body / autre. */
  showExtras?: boolean;
};

const EXTRA_GROUPS: MuscleGroup[] = ['full_body', 'cardio', 'other'];

function MiniFigure({ map, groups, title }: { map: MuscleSilhouetteMap; groups: MuscleGroup[]; title: string }) {
  const selected = new Set(groups);
  return (
    <svg
      viewBox={map.viewBox}
      className="h-11 w-auto"
      role="img"
      aria-hidden
      aria-label={title}
    >
      {map.zones.map((zone) => {
        const active = zone.group != null && selected.has(zone.group);
        return (
          <path
            key={zone.id}
            d={zone.d}
            className={
              active
                ? 'fill-accent'
                : 'fill-[color-mix(in_srgb,var(--fg-primary)_28%,transparent)]'
            }
            stroke="color-mix(in srgb, var(--bg-page) 78%, transparent)"
            strokeWidth="1"
            strokeLinejoin="round"
          />
        );
      })}
    </svg>
  );
}

export function muscleGroupsLabel(groups: MuscleGroup[]): string {
  return groups.map((group) => MUSCLE_GROUP_LABELS[group]).join(' · ');
}

export function collectMuscleGroups(
  items: Array<{ muscleGroups?: MuscleGroup[] } | null | undefined>,
): MuscleGroup[] {
  const seen = new Set<MuscleGroup>();
  for (const item of items) {
    for (const group of item?.muscleGroups ?? []) {
      seen.add(group);
    }
  }
  return [...seen];
}

export function MuscleSilhouetteThumb({
  groups,
  className,
  showExtras = true,
}: MuscleSilhouetteThumbProps) {
  const bodyGroups = groups.filter((group) => !EXTRA_GROUPS.includes(group));
  const extras = groups.filter((group) => EXTRA_GROUPS.includes(group));
  const label = muscleGroupsLabel(groups);

  if (groups.length === 0) {
    return null;
  }

  return (
    <div
      className={cn('flex shrink-0 items-center gap-1.5', className)}
      title={label}
      aria-label={label}
    >
      {bodyGroups.length > 0 ? (
        <div className="flex items-end gap-0.5 rounded-control bg-page/70 px-1 py-0.5 dark:bg-elevated/50">
          <MiniFigure map={FRONT_MUSCLE_MAP} groups={bodyGroups} title="Face" />
          <MiniFigure map={BACK_MUSCLE_MAP} groups={bodyGroups} title="Dos" />
        </div>
      ) : null}
      {showExtras && extras.length > 0
        ? extras.map((group) => (
            <span
              key={group}
              className="rounded-control bg-accent/15 px-1.5 py-0.5 text-[10px] font-semibold text-accent"
            >
              {MUSCLE_GROUP_LABELS[group]}
            </span>
          ))
        : null}
    </div>
  );
}

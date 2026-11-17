import { useEffect, useState } from 'react';
import { Link } from 'react-router';

import { EmptyState, Icon, Typography } from '@components';
import {
  APP_PAGE_FILL_CLASSES,
  APP_PINNED_LIST_BODY_CLASSES,
  APP_PINNED_LIST_CHROME_CLASSES,
  APP_ROUTE,
  BUTTON_VARIANT_CLASSES,
  currentYearMonth,
  settingsPath,
} from '@constants';
import { fetchSportDashboard } from '@services';
import { useAuthStore } from '@store';
import type { SportDashboard } from '@app-types';
import { cn, toastFromError } from '@utils';

import { SportAuthImage } from './sport-auth-image.component';
import { SportMonthNav } from './sport-month-nav.component';
import { SportSubnav } from './sport-subnav.component';
import { WeightProgressChart } from './weight-progress-chart.component';
import {
  formatDuration,
  formatPace,
  gramsToKgLabel,
  metersToKmLabel,
} from './sport.utils';

export function SportPage() {
  const token = useAuthStore((state) => state.token);
  const [yearMonth, setYearMonth] = useState(currentYearMonth);
  const [weightSpan, setWeightSpan] = useState<'90d' | 'all'>('90d');
  const [dashboard, setDashboard] = useState<SportDashboard | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const data = await fetchSportDashboard(token, yearMonth, weightSpan);
        if (!cancelled) setDashboard(data);
      } catch (err) {
        if (!cancelled) toastFromError(err, 'Chargement impossible.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, yearMonth, weightSpan]);

  const empty =
    !dashboard ||
    (dashboard.body.logCount === 0 &&
      dashboard.running.sessionCount === 0 &&
      dashboard.strength.sessionCount === 0 &&
      dashboard.recentPhotos.length === 0);

  return (
    <div className={APP_PAGE_FILL_CLASSES}>
      <div className={APP_PINNED_LIST_CHROME_CLASSES}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Typography variant="title" as="h1" className="min-w-0 truncate">
            Sport
          </Typography>
          <Link
            to={settingsPath('sport')}
            className="inline-flex size-9 items-center justify-center rounded-control text-fg-secondary hover:bg-subtle"
            aria-label="Paramètres sport"
          >
            <Icon name="settings" className="text-icon-sm" />
          </Link>
        </div>
        <div className="mt-2">
          <SportMonthNav yearMonth={yearMonth} onChange={setYearMonth} />
        </div>
        <div className="mt-3">
          <SportSubnav />
        </div>
      </div>

      <div className={APP_PINNED_LIST_BODY_CLASSES}>
        {loading || !dashboard ? (
          <div className="flex flex-col gap-3" aria-hidden>
            <div className="h-44 animate-pulse rounded-panel bg-subtle" />
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="h-28 animate-pulse rounded-panel bg-subtle" />
              <div className="h-28 animate-pulse rounded-panel bg-subtle" />
            </div>
          </div>
        ) : empty ? (
          <EmptyState
            icon="exercise"
            title="Commence ton suivi sport"
            message="Poids, photos, course et musculation — tout au même endroit."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Link to={APP_ROUTE.sportBody} className={cn(BUTTON_VARIANT_CLASSES.success, 'no-underline')}>
                  Corps
                </Link>
                <Link to={APP_ROUTE.sportRun} className={cn(BUTTON_VARIANT_CLASSES.neutral, 'no-underline')}>
                  Course
                </Link>
                <Link to={APP_ROUTE.sportStrength} className={cn(BUTTON_VARIANT_CLASSES.neutral, 'no-underline')}>
                  Muscu
                </Link>
              </div>
            }
          />
        ) : (
          <div className="flex flex-col gap-4">
            <WeightProgressChart
              points={dashboard.body.weightSeries}
              targetWeightGrams={dashboard.profile.targetWeightGrams}
              weightSpan={weightSpan}
              onWeightSpanChange={setWeightSpan}
            />

            <div className="grid gap-3 sm:grid-cols-2">
              <Link
                to={APP_ROUTE.sportRun}
                className="rounded-panel border border-border-subtle bg-elevated p-3 no-underline transition hover:border-accent/40"
              >
                <p className="text-control text-fg-muted">Course</p>
                <p className="mt-1 text-[1.5rem] font-bold tabular-nums text-brand">
                  {metersToKmLabel(dashboard.running.distanceMeters)}
                </p>
                <p className="mt-1 text-control text-fg-secondary">
                  {dashboard.running.sessionCount} séance{dashboard.running.sessionCount > 1 ? 's' : ''} ·{' '}
                  {formatDuration(dashboard.running.durationSeconds)}
                </p>
              </Link>
              <Link
                to={APP_ROUTE.sportStrength}
                className="rounded-panel border border-border-subtle bg-elevated p-3 no-underline transition hover:border-accent/40"
              >
                <p className="text-control text-fg-muted">Musculation</p>
                <p className="mt-1 text-[1.5rem] font-bold tabular-nums text-brand">
                  {dashboard.strength.sessionCount}
                </p>
                <p className="mt-1 text-control text-fg-secondary">
                  séance{dashboard.strength.sessionCount > 1 ? 's' : ''} · volume{' '}
                  {gramsToKgLabel(dashboard.strength.volumeGrams, 0)}
                </p>
              </Link>
            </div>

            {dashboard.recentPhotos.length > 0 ? (
              <section className="rounded-panel border border-border-subtle bg-card p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <Typography variant="title">Photos récentes</Typography>
                  <Link to={APP_ROUTE.sportBody} className="text-control text-accent no-underline">
                    Voir →
                  </Link>
                </div>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {dashboard.recentPhotos.slice(0, 6).map((photo) => (
                    <SportAuthImage
                      key={photo.id}
                      imageUrl={photo.imageUrl}
                      alt={photo.pose}
                      className="aspect-[3/4] w-full rounded-control"
                    />
                  ))}
                </div>
              </section>
            ) : null}

            <section className="rounded-panel border border-border-subtle bg-card p-3">
              <Typography variant="title" className="mb-2">
                Activité
              </Typography>
              {dashboard.activity.length === 0 ? (
                <p className="text-control text-fg-muted">Rien ce mois-ci.</p>
              ) : (
                <ul className="divide-y divide-border-subtle">
                  {dashboard.activity.map((item) => (
                    <li key={`${item.kind}-${item.id}`} className="flex items-center gap-2 py-2 text-control">
                      <Icon
                        name={item.kind === 'run' ? 'directions_run' : item.kind === 'workout' ? 'fitness_center' : 'monitor_weight'}
                        className="text-accent"
                      />
                      <span className="min-w-0 flex-1 truncate">{item.label}</span>
                      <span className="tabular-nums text-fg-muted">{item.date}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {Object.values(dashboard.running.personalRecords).some(Boolean) ? (
              <section className="rounded-panel border border-border-subtle bg-card p-3">
                <Typography variant="title" className="mb-2">
                  Records indicatifs
                </Typography>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {(['5k', '10k', 'half', 'marathon'] as const).map((key) => {
                    const run = dashboard.running.personalRecords[key];
                    return (
                      <div key={key} className="rounded-control bg-elevated px-2 py-2">
                        <p className="text-[11px] text-fg-muted uppercase">{key}</p>
                        <p className="font-semibold tabular-nums">
                          {run ? formatDuration(run.durationSeconds) : '—'}
                        </p>
                        <p className="text-[11px] text-fg-muted">{run ? formatPace(run.paceSecondsPerKm) : ''}</p>
                      </div>
                    );
                  })}
                </div>
              </section>
            ) : null}

            <div className="flex flex-wrap gap-2">
              <Link to={APP_ROUTE.sportBody} className={cn(BUTTON_VARIANT_CLASSES.success, 'no-underline')}>
                + Poids / photos
              </Link>
              <Link to={APP_ROUTE.sportRun} className={cn(BUTTON_VARIANT_CLASSES.neutral, 'no-underline')}>
                + Course
              </Link>
              <Link to={APP_ROUTE.sportStrength} className={cn(BUTTON_VARIANT_CLASSES.neutral, 'no-underline')}>
                + Séance
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

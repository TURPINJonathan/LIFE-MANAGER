import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';

import {
  Button,
  ConfirmDialog,
  DateField,
  Dialog,
  EmptyState,
  FormField,
  Icon,
  Typography,
} from '@components';
import {
  APP_PAGE_FILL_CLASSES,
  APP_PINNED_LIST_BODY_CLASSES,
  APP_PINNED_LIST_CHROME_CLASSES,
  APP_ROUTE,
  BUTTON_VARIANT,
  DIALOG_SIZE,
  FIELD_CONTROL_CLASSES,
  currentYearMonth,
} from '@constants';
import { RUN_TYPES, type RunType, type SportRun } from '@app-types';
import { createRun, deleteRun, listRuns, updateRun } from '@services';
import { useAuthStore } from '@store';
import { cn, formatIsoDateFr, toastFromError, toastSuccess, todayIsoLocal } from '@utils';

import { RUN_TYPE_LABELS } from './sport.constants';
import { SportMonthNav } from './sport-month-nav.component';
import { SportSubnav } from './sport-subnav.component';
import {
  formatDuration,
  formatPace,
  metersToKmLabel,
  monthBounds,
  parseDurationToSeconds,
  parseKmToMeters,
} from './sport.utils';

const EMPTY = {
  ranOn: todayIsoLocal(),
  distanceKm: '',
  duration: '',
  runType: 'run' as RunType,
  elevation: '',
  rpe: '',
  notes: '',
};

export function SportRunPage() {
  const token = useAuthStore((state) => state.token);
  const [yearMonth, setYearMonth] = useState(currentYearMonth);
  const [runs, setRuns] = useState<SportRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<SportRun | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const bounds = useMemo(() => monthBounds(yearMonth), [yearMonth]);

  const totals = useMemo(() => {
    let distance = 0;
    let duration = 0;
    for (const run of runs) {
      distance += run.distanceMeters;
      duration += run.durationSeconds;
    }
    return { distance, duration, count: runs.length };
  }, [runs]);

  const livePace = useMemo(() => {
    const meters = parseKmToMeters(form.distanceKm);
    const seconds = parseDurationToSeconds(form.duration);
    if (!meters || !seconds) return null;
    return Math.round(seconds / (meters / 1000));
  }, [form.distanceKm, form.duration]);

  const reload = async () => {
    if (!token) return;
    setRuns(await listRuns(token, bounds.from, bounds.to));
  };

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        await reload();
      } catch (err) {
        if (!cancelled) toastFromError(err, 'Chargement impossible.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, yearMonth]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY, ranOn: todayIsoLocal() });
    setOpen(true);
  };

  const openEdit = (run: SportRun) => {
    setEditing(run);
    setForm({
      ranOn: run.ranOn,
      distanceKm: (run.distanceMeters / 1000).toFixed(2).replace('.', ','),
      duration: (() => {
        const m = Math.floor(run.durationSeconds / 60);
        const s = run.durationSeconds % 60;
        return `${m}:${String(s).padStart(2, '0')}`;
      })(),
      runType: run.runType,
      elevation: run.elevationGainMeters != null ? String(run.elevationGainMeters) : '',
      rpe: run.rpe != null ? String(run.rpe) : '',
      notes: run.notes ?? '',
    });
    setOpen(true);
  };

  const save = async () => {
    if (!token) return;
    const distanceMeters = parseKmToMeters(form.distanceKm);
    const durationSeconds = parseDurationToSeconds(form.duration);
    if (!distanceMeters || !durationSeconds) {
      toastFromError(new Error('Distance et durée requises.'), 'Saisie invalide.');
      return;
    }
    setBusy(true);
    try {
      const payload = {
        ranOn: form.ranOn,
        distanceMeters,
        durationSeconds,
        runType: form.runType,
        elevationGainMeters: form.elevation.trim() ? Number(form.elevation) : null,
        rpe: form.rpe.trim() ? Number(form.rpe) : null,
        notes: form.notes.trim() || null,
      };
      if (editing) await updateRun(token, editing.id, payload);
      else await createRun(token, payload);
      toastSuccess(editing ? 'Course mise à jour.' : 'Course ajoutée.');
      setOpen(false);
      await reload();
    } catch (err) {
      toastFromError(err, 'Enregistrement impossible.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={APP_PAGE_FILL_CLASSES}>
      <div className={APP_PINNED_LIST_CHROME_CLASSES}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <Link
              to={APP_ROUTE.sport}
              className="inline-flex size-9 items-center justify-center rounded-control text-fg-secondary hover:bg-subtle"
              aria-label="Retour"
            >
              <Icon name="arrow_back" className="text-icon-sm" />
            </Link>
            <Typography variant="title" as="h1" className="truncate">
              Course
            </Typography>
          </div>
          <Button
            variant={BUTTON_VARIANT.success}
            fullWidth={false}
            className="w-auto px-3"
            onClick={openCreate}
          >
            + Séance
          </Button>
        </div>
        <div className="mt-2">
          <SportMonthNav yearMonth={yearMonth} onChange={setYearMonth} />
        </div>
        <div className="mt-3">
          <SportSubnav />
        </div>
      </div>

      <div className={APP_PINNED_LIST_BODY_CLASSES}>
        <div className="mb-3 grid grid-cols-3 gap-2">
          <div className="rounded-control border border-border-subtle bg-elevated px-2.5 py-2">
            <p className="text-[11px] text-fg-muted">Séances</p>
            <p className="font-semibold tabular-nums">{totals.count}</p>
          </div>
          <div className="rounded-control border border-border-subtle bg-elevated px-2.5 py-2">
            <p className="text-[11px] text-fg-muted">Distance</p>
            <p className="font-semibold tabular-nums">{metersToKmLabel(totals.distance)}</p>
          </div>
          <div className="rounded-control border border-border-subtle bg-elevated px-2.5 py-2">
            <p className="text-[11px] text-fg-muted">Durée</p>
            <p className="font-semibold tabular-nums">{formatDuration(totals.duration)}</p>
          </div>
        </div>

        {loading ? (
          <div className="h-40 animate-pulse rounded-panel bg-subtle" />
        ) : runs.length === 0 ? (
          <EmptyState
            icon="directions_run"
            title="Aucune course ce mois-ci"
            message="Ajoute un footing ou une sortie manuellement."
            action={
              <Button
                variant={BUTTON_VARIANT.success}
                fullWidth={false}
                className="w-auto px-4"
                onClick={openCreate}
              >
                Ajouter une course
              </Button>
            }
          />
        ) : (
          <ul className="flex flex-col gap-2">
            {runs.map((run) => (
              <li key={run.id} className="rounded-panel border border-border-subtle bg-card p-3">
                <div className="flex flex-wrap items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">
                      {RUN_TYPE_LABELS[run.runType]} · {formatIsoDateFr(run.ranOn, { weekday: 'short' })}
                    </p>
                    <p className="mt-1 text-control tabular-nums">
                      {metersToKmLabel(run.distanceMeters)} · {formatDuration(run.durationSeconds)} ·{' '}
                      {formatPace(run.paceSecondsPerKm)}
                    </p>
                    {run.notes ? <p className="mt-1 text-[11px] text-fg-muted">{run.notes}</p> : null}
                  </div>
                  <Button
                    variant={BUTTON_VARIANT.warning}
                    fullWidth={false}
                    className="w-auto px-3"
                    onClick={() => openEdit(run)}
                  >
                    Modifier
                  </Button>
                  <Button
                    variant={BUTTON_VARIANT.dangerOutline}
                    fullWidth={false}
                    className="w-auto px-2"
                    onClick={() => setDeleteId(run.id)}
                    aria-label="Supprimer"
                  >
                    <Icon name="delete" className="text-icon-sm" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Dialog
        isOpen={open}
        onClose={() => setOpen(false)}
        size={DIALOG_SIZE.default}
        title={editing ? 'Modifier la course' : 'Nouvelle course'}
      >
        <div className="mt-4 flex flex-col gap-4">
          <FormField label="Date" htmlFor="run-date">
            <DateField
              id="run-date"
              value={form.ranOn}
              onChange={(next) => setForm((f) => ({ ...f, ranOn: next }))}
            />
          </FormField>
          <FormField label="Type" htmlFor="run-type">
            <select
              id="run-type"
              className={FIELD_CONTROL_CLASSES}
              value={form.runType}
              onChange={(e) => setForm((f) => ({ ...f, runType: e.target.value as RunType }))}
            >
              {RUN_TYPES.map((type) => (
                <option key={type} value={type}>
                  {RUN_TYPE_LABELS[type]}
                </option>
              ))}
            </select>
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Distance (km)" htmlFor="run-distance">
              <input
                id="run-distance"
                className={FIELD_CONTROL_CLASSES}
                value={form.distanceKm}
                onChange={(e) => setForm((f) => ({ ...f, distanceKm: e.target.value }))}
                inputMode="decimal"
                placeholder="5,00"
              />
            </FormField>
            <FormField label="Durée (mm:ss)" htmlFor="run-duration">
              <input
                id="run-duration"
                className={FIELD_CONTROL_CLASSES}
                value={form.duration}
                onChange={(e) => setForm((f) => ({ ...f, duration: e.target.value }))}
                placeholder="30:00"
              />
            </FormField>
          </div>
          <p className="text-control text-fg-secondary">Allure : {formatPace(livePace)}</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Dénivelé (m)" htmlFor="run-elev">
              <input
                id="run-elev"
                className={FIELD_CONTROL_CLASSES}
                value={form.elevation}
                onChange={(e) => setForm((f) => ({ ...f, elevation: e.target.value }))}
                inputMode="numeric"
              />
            </FormField>
            <FormField label="RPE (1–10)" htmlFor="run-rpe">
              <input
                id="run-rpe"
                className={FIELD_CONTROL_CLASSES}
                value={form.rpe}
                onChange={(e) => setForm((f) => ({ ...f, rpe: e.target.value }))}
                inputMode="numeric"
              />
            </FormField>
          </div>
          <FormField label="Notes" htmlFor="run-notes">
            <textarea
              id="run-notes"
              className={cn(FIELD_CONTROL_CLASSES, 'h-auto min-h-20 py-3')}
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            />
          </FormField>
          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant={BUTTON_VARIANT.dangerOutline}
              fullWidth={false}
              className="w-auto px-3"
              onClick={() => setOpen(false)}
              disabled={busy}
            >
              Annuler
            </Button>
            <Button
              type="button"
              variant={BUTTON_VARIANT.success}
              fullWidth={false}
              className="w-full px-4 sm:w-auto"
              loading={busy}
              onClick={() => void save()}
            >
              Enregistrer
            </Button>
          </div>
        </div>
      </Dialog>

      <ConfirmDialog
        isOpen={deleteId != null}
        onClose={() => setDeleteId(null)}
        title="Supprimer cette course ?"
        message="Cette action est définitive."
        confirmLabel="Supprimer"
        onConfirm={() => {
          void (async () => {
            if (!token || !deleteId) return;
            try {
              await deleteRun(token, deleteId);
              toastSuccess('Course supprimée.');
              setDeleteId(null);
              await reload();
            } catch (err) {
              toastFromError(err, 'Suppression impossible.');
            }
          })();
        }}
      />
    </div>
  );
}

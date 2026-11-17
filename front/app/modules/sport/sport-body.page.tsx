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
import { PROGRESS_PHOTO_POSES, type ProgressPhotoPose, type SportBodyLog, type SportProgressPhoto } from '@app-types';
import {
  createBodyLog,
  deleteBodyLog,
  deleteProgressPhoto,
  listBodyLogs,
  listProgressPhotos,
  updateBodyLog,
  uploadProgressPhoto,
} from '@services';
import { useAuthStore } from '@store';
import { cn, formatIsoDateFr, toastFromError, toastSuccess, todayIsoLocal } from '@utils';

import { PROGRESS_PHOTO_POSE_LABELS } from './sport.constants';
import { SportAuthImage } from './sport-auth-image.component';
import { SportMonthNav } from './sport-month-nav.component';
import { SportSubnav } from './sport-subnav.component';
import {
  gramsToKgLabel,
  mmToCmLabel,
  monthBounds,
  parseCmToMm,
  parseKgToGrams,
} from './sport.utils';

type Tab = 'metrics' | 'photos';
type DialogKind = 'weight' | 'measurements' | null;

const MEASUREMENT_FIELDS = [
  { key: 'waistCm', label: 'Tour de taille (cm)' },
  { key: 'chestCm', label: 'Poitrine (cm)' },
  { key: 'hipsCm', label: 'Hanches (cm)' },
  { key: 'thighLeftCm', label: 'Cuisse G (cm)' },
  { key: 'thighRightCm', label: 'Cuisse D (cm)' },
  { key: 'armLeftCm', label: 'Bras G (cm)' },
  { key: 'armRightCm', label: 'Bras D (cm)' },
  { key: 'neckCm', label: 'Cou (cm)' },
  { key: 'calfCm', label: 'Mollet (cm)' },
] as const;

type MeasurementKey = (typeof MEASUREMENT_FIELDS)[number]['key'];

type WeightForm = {
  loggedOn: string;
  weightKg: string;
  bodyFat: string;
  notes: string;
};

type MeasurementForm = {
  loggedOn: string;
  notes: string;
} & Record<MeasurementKey, string>;

function emptyWeightForm(): WeightForm {
  return { loggedOn: todayIsoLocal(), weightKg: '', bodyFat: '', notes: '' };
}

function emptyMeasurementForm(): MeasurementForm {
  return {
    loggedOn: todayIsoLocal(),
    notes: '',
    waistCm: '',
    chestCm: '',
    hipsCm: '',
    thighLeftCm: '',
    thighRightCm: '',
    armLeftCm: '',
    armRightCm: '',
    neckCm: '',
    calfCm: '',
  };
}

function mmToForm(mm: number | null): string {
  return mm != null ? (mm / 10).toFixed(1).replace('.', ',') : '';
}

function logHasWeight(log: SportBodyLog): boolean {
  return log.weightGrams != null || log.bodyFatBps != null;
}

function logHasMeasurements(log: SportBodyLog): boolean {
  return (
    log.waistMm != null ||
    log.chestMm != null ||
    log.hipsMm != null ||
    log.thighLeftMm != null ||
    log.thighRightMm != null ||
    log.armLeftMm != null ||
    log.armRightMm != null ||
    log.neckMm != null ||
    log.calfMm != null
  );
}

export function SportBodyPage() {
  const token = useAuthStore((state) => state.token);
  const [yearMonth, setYearMonth] = useState(currentYearMonth);
  const [tab, setTab] = useState<Tab>('metrics');
  const [logs, setLogs] = useState<SportBodyLog[]>([]);
  const [photos, setPhotos] = useState<SportProgressPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogKind, setDialogKind] = useState<DialogKind>(null);
  const [editingLog, setEditingLog] = useState<SportBodyLog | null>(null);
  const [weightForm, setWeightForm] = useState<WeightForm>(emptyWeightForm);
  const [measurementForm, setMeasurementForm] = useState<MeasurementForm>(emptyMeasurementForm);
  const [busy, setBusy] = useState(false);
  const [deleteLogId, setDeleteLogId] = useState<string | null>(null);
  const [photoDate, setPhotoDate] = useState(todayIsoLocal());
  const [compareA, setCompareA] = useState('');
  const [compareB, setCompareB] = useState('');
  const [comparePose, setComparePose] = useState<ProgressPhotoPose>('front');
  const [deletePhotoId, setDeletePhotoId] = useState<string | null>(null);

  const bounds = useMemo(() => monthBounds(yearMonth), [yearMonth]);

  const reload = async () => {
    if (!token) return;
    const [logRows, photoRows] = await Promise.all([
      listBodyLogs(token, bounds.from, bounds.to),
      listProgressPhotos(token, bounds.from, bounds.to),
    ]);
    setLogs(logRows);
    setPhotos(photoRows);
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

  const photoDates = useMemo(() => {
    const set = new Set(photos.map((p) => p.takenOn));
    return [...set].sort((a, b) => b.localeCompare(a));
  }, [photos]);

  const photosByDatePose = useMemo(() => {
    const map = new Map<string, SportProgressPhoto>();
    for (const photo of photos) {
      map.set(`${photo.takenOn}:${photo.pose}`, photo);
    }
    return map;
  }, [photos]);

  const findLogOnDate = (date: string) => logs.find((log) => log.loggedOn === date) ?? null;

  const openCreateWeight = () => {
    setEditingLog(null);
    setWeightForm(emptyWeightForm());
    setDialogKind('weight');
  };

  const openCreateMeasurements = () => {
    setEditingLog(null);
    setMeasurementForm(emptyMeasurementForm());
    setDialogKind('measurements');
  };

  const openEditWeight = (log: SportBodyLog) => {
    setEditingLog(log);
    setWeightForm({
      loggedOn: log.loggedOn,
      weightKg: log.weightGrams != null ? (log.weightGrams / 1000).toFixed(1).replace('.', ',') : '',
      bodyFat: log.bodyFatBps != null ? (log.bodyFatBps / 100).toFixed(1).replace('.', ',') : '',
      notes: log.notes ?? '',
    });
    setDialogKind('weight');
  };

  const openEditMeasurements = (log: SportBodyLog) => {
    setEditingLog(log);
    setMeasurementForm({
      loggedOn: log.loggedOn,
      notes: log.notes ?? '',
      waistCm: mmToForm(log.waistMm),
      chestCm: mmToForm(log.chestMm),
      hipsCm: mmToForm(log.hipsMm),
      thighLeftCm: mmToForm(log.thighLeftMm),
      thighRightCm: mmToForm(log.thighRightMm),
      armLeftCm: mmToForm(log.armLeftMm),
      armRightCm: mmToForm(log.armRightMm),
      neckCm: mmToForm(log.neckMm),
      calfCm: mmToForm(log.calfMm),
    });
    setDialogKind('measurements');
  };

  const upsertLog = async (date: string, patch: Record<string, unknown>) => {
    if (!token) return;
    const existing = editingLog ?? findLogOnDate(date);
    if (existing) {
      await updateBodyLog(token, existing.id, { loggedOn: date, ...patch });
    } else {
      await createBodyLog(token, { loggedOn: date, ...patch });
    }
  };

  const saveWeight = async () => {
    if (!token) return;
    const weightGrams = parseKgToGrams(weightForm.weightKg);
    const bodyFatRaw = weightForm.bodyFat.trim().replace(',', '.');
    const bodyFatBps = bodyFatRaw === '' ? null : Math.round(Number(bodyFatRaw) * 100);
    if (weightGrams == null && bodyFatBps == null) {
      toastFromError(new Error('Indique un poids ou un % de graisse.'), 'Saisie incomplète.');
      return;
    }
    setBusy(true);
    try {
      await upsertLog(weightForm.loggedOn, {
        weightGrams,
        bodyFatBps: bodyFatBps != null && Number.isFinite(bodyFatBps) ? bodyFatBps : null,
        notes: weightForm.notes.trim() || null,
      });
      toastSuccess(editingLog ? 'Poids mis à jour.' : 'Poids enregistré.');
      setDialogKind(null);
      await reload();
    } catch (err) {
      toastFromError(err, 'Enregistrement impossible.');
    } finally {
      setBusy(false);
    }
  };

  const saveMeasurements = async () => {
    if (!token) return;
    const payload: Record<string, unknown> = {
      waistMm: parseCmToMm(measurementForm.waistCm),
      chestMm: parseCmToMm(measurementForm.chestCm),
      hipsMm: parseCmToMm(measurementForm.hipsCm),
      thighLeftMm: parseCmToMm(measurementForm.thighLeftCm),
      thighRightMm: parseCmToMm(measurementForm.thighRightCm),
      armLeftMm: parseCmToMm(measurementForm.armLeftCm),
      armRightMm: parseCmToMm(measurementForm.armRightCm),
      neckMm: parseCmToMm(measurementForm.neckCm),
      calfMm: parseCmToMm(measurementForm.calfCm),
      notes: measurementForm.notes.trim() || null,
    };
    const hasMetric = Object.entries(payload).some(([key, value]) => key.endsWith('Mm') && value != null);
    if (!hasMetric) {
      toastFromError(new Error('Indique au moins une mensuration.'), 'Saisie incomplète.');
      return;
    }
    setBusy(true);
    try {
      await upsertLog(measurementForm.loggedOn, payload);
      toastSuccess(editingLog ? 'Mensurations mises à jour.' : 'Mensurations enregistrées.');
      setDialogKind(null);
      await reload();
    } catch (err) {
      toastFromError(err, 'Enregistrement impossible.');
    } finally {
      setBusy(false);
    }
  };

  const onUploadPose = async (pose: ProgressPhotoPose, file: File | null) => {
    if (!token || !file) return;
    setBusy(true);
    try {
      await uploadProgressPhoto(token, { takenOn: photoDate, pose, file });
      toastSuccess('Photo enregistrée.');
      await reload();
    } catch (err) {
      toastFromError(err, 'Upload impossible.');
    } finally {
      setBusy(false);
    }
  };

  const compareLeft = compareA ? photosByDatePose.get(`${compareA}:${comparePose}`) : undefined;
  const compareRight = compareB ? photosByDatePose.get(`${compareB}:${comparePose}`) : undefined;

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
              Corps
            </Typography>
          </div>
          {tab === 'metrics' ? (
            <div className="flex flex-wrap gap-2">
              <Button
                variant={BUTTON_VARIANT.success}
                fullWidth={false}
                className="w-auto px-3"
                onClick={openCreateWeight}
              >
                + Poids
              </Button>
              <Button
                variant={BUTTON_VARIANT.successOutline}
                fullWidth={false}
                className="w-auto px-3"
                onClick={openCreateMeasurements}
              >
                + Mensurations
              </Button>
            </div>
          ) : null}
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <SportMonthNav yearMonth={yearMonth} onChange={setYearMonth} />
        </div>
        <div className="mt-3">
          <SportSubnav />
        </div>
        <div className="mt-2 flex gap-1">
          {(
            [
              ['metrics', 'Poids & mensurations'],
              ['photos', 'Photos'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={cn(
                'rounded-control px-3 py-1.5 text-control font-medium transition-colors',
                tab === id ? 'bg-accent text-white' : 'bg-elevated text-fg-secondary hover:text-fg-primary',
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className={APP_PINNED_LIST_BODY_CLASSES}>
        {loading ? (
          <div className="h-40 animate-pulse rounded-panel bg-subtle" />
        ) : tab === 'metrics' ? (
          logs.length === 0 ? (
            <EmptyState
              icon="monitor_weight"
              title="Aucun relevé ce mois-ci"
              message="Enregistre ton poids et tes mensurations séparément. La taille se règle dans les paramètres."
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  <Button
                    variant={BUTTON_VARIANT.success}
                    fullWidth={false}
                    className="w-auto px-4"
                    onClick={openCreateWeight}
                  >
                    + Poids
                  </Button>
                  <Button
                    variant={BUTTON_VARIANT.successOutline}
                    fullWidth={false}
                    className="w-auto px-4"
                    onClick={openCreateMeasurements}
                  >
                    + Mensurations
                  </Button>
                </div>
              }
            />
          ) : (
            <ul className="flex flex-col gap-2">
              {logs.map((log) => (
                <li key={log.id} className="rounded-panel border border-border-subtle bg-card p-3">
                  <div className="flex flex-wrap items-start gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{formatIsoDateFr(log.loggedOn, { weekday: 'short' })}</p>
                      {logHasWeight(log) ? (
                        <p className="mt-1 text-control">
                          Poids {gramsToKgLabel(log.weightGrams)}
                          {log.bmi != null ? ` · BMI ${log.bmi.toFixed(1).replace('.', ',')}` : ''}
                          {log.bodyFatBps != null
                            ? ` · ${(log.bodyFatBps / 100).toFixed(1).replace('.', ',')} %`
                            : ''}
                        </p>
                      ) : null}
                      {logHasMeasurements(log) ? (
                        <p className="mt-1 text-[11px] text-fg-muted">
                          {[
                            log.waistMm != null && `tour ${mmToCmLabel(log.waistMm)}`,
                            log.chestMm != null && `poitrine ${mmToCmLabel(log.chestMm)}`,
                            log.hipsMm != null && `hanches ${mmToCmLabel(log.hipsMm)}`,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      ) : null}
                      {log.notes ? <p className="mt-1 text-[11px] text-fg-muted">{log.notes}</p> : null}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <Button
                        variant={BUTTON_VARIANT.warning}
                        fullWidth={false}
                        className="w-auto px-3"
                        onClick={() => openEditWeight(log)}
                      >
                        Poids
                      </Button>
                      <Button
                        variant={BUTTON_VARIANT.warning}
                        fullWidth={false}
                        className="w-auto px-3"
                        onClick={() => openEditMeasurements(log)}
                      >
                        Mensu.
                      </Button>
                      <Button
                        variant={BUTTON_VARIANT.dangerOutline}
                        fullWidth={false}
                        className="w-auto px-2"
                        onClick={() => setDeleteLogId(log.id)}
                        aria-label="Supprimer"
                      >
                        <Icon name="delete" className="text-icon-sm" />
                      </Button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )
        ) : (
          <div className="flex flex-col gap-4">
            <section className="rounded-panel border border-border-subtle bg-card p-3">
              <Typography variant="title" className="mb-3">
                Séance photo
              </Typography>
              <FormField label="Date" htmlFor="sport-photo-date">
                <DateField
                  id="sport-photo-date"
                  value={photoDate}
                  onChange={setPhotoDate}
                />
              </FormField>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {PROGRESS_PHOTO_POSES.map((pose) => {
                  const existing = photosByDatePose.get(`${photoDate}:${pose}`);
                  return (
                    <label
                      key={pose}
                      className="relative flex cursor-pointer flex-col overflow-hidden rounded-control border border-border-subtle bg-elevated"
                    >
                      {existing ? (
                        <SportAuthImage
                          imageUrl={existing.imageUrl}
                          alt={PROGRESS_PHOTO_POSE_LABELS[pose]}
                          className="aspect-[3/4] w-full"
                        />
                      ) : (
                        <div className="flex aspect-[3/4] items-center justify-center text-fg-muted">
                          <Icon name="add_a_photo" className="text-icon-lg" />
                        </div>
                      )}
                      <span className="px-2 py-1.5 text-center text-[11px] text-fg-secondary">
                        {PROGRESS_PHOTO_POSE_LABELS[pose]}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        className="sr-only"
                        disabled={busy}
                        onChange={(e) => {
                          const file = e.target.files?.[0] ?? null;
                          e.target.value = '';
                          void onUploadPose(pose, file);
                        }}
                      />
                      {existing ? (
                        <button
                          type="button"
                          className="absolute top-1 right-1 inline-flex size-8 items-center justify-center rounded-control bg-card/90 text-fg-secondary hover:bg-card"
                          onClick={(ev) => {
                            ev.preventDefault();
                            setDeletePhotoId(existing.id);
                          }}
                          aria-label="Supprimer"
                        >
                          <Icon name="close" className="text-icon-sm" />
                        </button>
                      ) : null}
                    </label>
                  );
                })}
              </div>
            </section>

            {photoDates.length >= 2 ? (
              <section className="rounded-panel border border-border-subtle bg-card p-3">
                <Typography variant="title" className="mb-3">
                  Comparer
                </Typography>
                <div className="grid gap-3 sm:grid-cols-3">
                  <FormField label="Date A" htmlFor="compare-a">
                    <select
                      id="compare-a"
                      className={FIELD_CONTROL_CLASSES}
                      value={compareA}
                      onChange={(e) => setCompareA(e.target.value)}
                    >
                      <option value="">Choisir</option>
                      {photoDates.map((d) => (
                        <option key={d} value={d}>
                          {formatIsoDateFr(d, { weekday: 'short' })}
                        </option>
                      ))}
                    </select>
                  </FormField>
                  <FormField label="Date B" htmlFor="compare-b">
                    <select
                      id="compare-b"
                      className={FIELD_CONTROL_CLASSES}
                      value={compareB}
                      onChange={(e) => setCompareB(e.target.value)}
                    >
                      <option value="">Choisir</option>
                      {photoDates.map((d) => (
                        <option key={d} value={d}>
                          {formatIsoDateFr(d, { weekday: 'short' })}
                        </option>
                      ))}
                    </select>
                  </FormField>
                  <FormField label="Pose" htmlFor="compare-pose">
                    <select
                      id="compare-pose"
                      className={FIELD_CONTROL_CLASSES}
                      value={comparePose}
                      onChange={(e) => setComparePose(e.target.value as ProgressPhotoPose)}
                    >
                      {PROGRESS_PHOTO_POSES.map((pose) => (
                        <option key={pose} value={pose}>
                          {PROGRESS_PHOTO_POSE_LABELS[pose]}
                        </option>
                      ))}
                    </select>
                  </FormField>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <div>
                    <p className="mb-1 text-center text-control text-fg-muted">
                      {compareA ? formatIsoDateFr(compareA, { weekday: 'short' }) : '—'}
                    </p>
                    {compareLeft ? (
                      <SportAuthImage
                        imageUrl={compareLeft.imageUrl}
                        alt="Comparaison A"
                        className="aspect-[3/4] w-full rounded-control"
                      />
                    ) : (
                      <div className="flex aspect-[3/4] items-center justify-center rounded-control bg-subtle text-control text-fg-muted">
                        Pas de photo
                      </div>
                    )}
                  </div>
                  <div>
                    <p className="mb-1 text-center text-control text-fg-muted">
                      {compareB ? formatIsoDateFr(compareB, { weekday: 'short' }) : '—'}
                    </p>
                    {compareRight ? (
                      <SportAuthImage
                        imageUrl={compareRight.imageUrl}
                        alt="Comparaison B"
                        className="aspect-[3/4] w-full rounded-control"
                      />
                    ) : (
                      <div className="flex aspect-[3/4] items-center justify-center rounded-control bg-subtle text-control text-fg-muted">
                        Pas de photo
                      </div>
                    )}
                  </div>
                </div>
              </section>
            ) : null}
          </div>
        )}
      </div>

      <Dialog
        isOpen={dialogKind === 'weight'}
        onClose={() => setDialogKind(null)}
        size={DIALOG_SIZE.default}
        title={editingLog ? 'Modifier le poids' : 'Nouveau poids'}
      >
        <div className="mt-4 flex flex-col gap-4">
          <FormField label="Date" htmlFor="weight-date">
            <DateField
              id="weight-date"
              value={weightForm.loggedOn}
              onChange={(next) => setWeightForm((f) => ({ ...f, loggedOn: next }))}
            />
          </FormField>
          <FormField label="Poids (kg)" htmlFor="weight-kg">
            <input
              id="weight-kg"
              className={FIELD_CONTROL_CLASSES}
              value={weightForm.weightKg}
              onChange={(e) => setWeightForm((f) => ({ ...f, weightKg: e.target.value }))}
              inputMode="decimal"
              placeholder="72,5"
            />
          </FormField>
          <FormField label="% graisse (optionnel)" htmlFor="weight-fat">
            <input
              id="weight-fat"
              className={FIELD_CONTROL_CLASSES}
              value={weightForm.bodyFat}
              onChange={(e) => setWeightForm((f) => ({ ...f, bodyFat: e.target.value }))}
              inputMode="decimal"
              placeholder="18,5"
            />
          </FormField>
          <FormField label="Notes" htmlFor="weight-notes">
            <textarea
              id="weight-notes"
              className={cn(FIELD_CONTROL_CLASSES, 'h-auto min-h-20 py-3')}
              value={weightForm.notes}
              onChange={(e) => setWeightForm((f) => ({ ...f, notes: e.target.value }))}
            />
          </FormField>
          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant={BUTTON_VARIANT.dangerOutline}
              fullWidth={false}
              className="w-auto px-3"
              onClick={() => setDialogKind(null)}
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
              onClick={() => void saveWeight()}
            >
              Enregistrer
            </Button>
          </div>
        </div>
      </Dialog>

      <Dialog
        isOpen={dialogKind === 'measurements'}
        onClose={() => setDialogKind(null)}
        size={DIALOG_SIZE.large}
        title={editingLog ? 'Modifier les mensurations' : 'Nouvelles mensurations'}
      >
        <div className="mt-4 flex flex-col gap-4">
          <FormField label="Date" htmlFor="meas-date">
            <DateField
              id="meas-date"
              value={measurementForm.loggedOn}
              onChange={(next) => setMeasurementForm((f) => ({ ...f, loggedOn: next }))}
            />
          </FormField>
          <div className="grid max-h-[50vh] gap-4 overflow-y-auto sm:grid-cols-2">
            {MEASUREMENT_FIELDS.map((field) => (
              <FormField key={field.key} label={field.label} htmlFor={`meas-${field.key}`}>
                <input
                  id={`meas-${field.key}`}
                  className={FIELD_CONTROL_CLASSES}
                  value={measurementForm[field.key]}
                  onChange={(e) =>
                    setMeasurementForm((f) => ({ ...f, [field.key]: e.target.value }))
                  }
                  inputMode="decimal"
                />
              </FormField>
            ))}
          </div>
          <FormField label="Notes" htmlFor="meas-notes">
            <textarea
              id="meas-notes"
              className={cn(FIELD_CONTROL_CLASSES, 'h-auto min-h-20 py-3')}
              value={measurementForm.notes}
              onChange={(e) => setMeasurementForm((f) => ({ ...f, notes: e.target.value }))}
            />
          </FormField>
          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant={BUTTON_VARIANT.dangerOutline}
              fullWidth={false}
              className="w-auto px-3"
              onClick={() => setDialogKind(null)}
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
              onClick={() => void saveMeasurements()}
            >
              Enregistrer
            </Button>
          </div>
        </div>
      </Dialog>

      <ConfirmDialog
        isOpen={deleteLogId != null}
        onClose={() => setDeleteLogId(null)}
        title="Supprimer ce relevé ?"
        message="Poids et mensurations de ce jour seront effacés."
        confirmLabel="Supprimer"
        onConfirm={() => {
          void (async () => {
            if (!token || !deleteLogId) return;
            try {
              await deleteBodyLog(token, deleteLogId);
              toastSuccess('Relevé supprimé.');
              setDeleteLogId(null);
              await reload();
            } catch (err) {
              toastFromError(err, 'Suppression impossible.');
            }
          })();
        }}
      />

      <ConfirmDialog
        isOpen={deletePhotoId != null}
        onClose={() => setDeletePhotoId(null)}
        title="Supprimer cette photo ?"
        message="Cette action est définitive."
        confirmLabel="Supprimer"
        onConfirm={() => {
          void (async () => {
            if (!token || !deletePhotoId) return;
            try {
              await deleteProgressPhoto(token, deletePhotoId);
              toastSuccess('Photo supprimée.');
              setDeletePhotoId(null);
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

import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';

import { Button, ConfirmDialog, DateField, Dialog, EmptyState, FormField, Icon, Typography } from '@components';
import {
  APP_PAGE_FILL_CLASSES,
  APP_PINNED_LIST_BODY_CLASSES,
  APP_PINNED_LIST_CHROME_CLASSES,
  APP_ROUTE,
  BUTTON_VARIANT,
  DIALOG_SIZE,
  FIELD_CONTROL_CLASSES,
  currentYearMonth,
  settingsPath,
} from '@constants';
import type { SportExercise, SportRoutine, SportWorkout } from '@app-types';
import {
  createWorkout,
  deleteWorkout,
  getWorkout,
  listExercises,
  listRoutines,
  listWorkouts,
  startRoutine,
  updateWorkout,
} from '@services';
import { useAuthStore } from '@store';
import { cn, formatIsoDateFr, toastFromError, toastSuccess, todayIsoLocal } from '@utils';

import { MuscleSilhouetteThumb, muscleGroupsLabel } from './muscle-silhouette-thumb.component';
import { SportMonthNav } from './sport-month-nav.component';
import { SportSubnav } from './sport-subnav.component';
import { gramsToKgLabel, isCardioExercise, monthBounds } from './sport.utils';

type DraftSet = { reps: string; weightKg: string; isWarmup: boolean };
type DraftExercise = { exerciseId: string; sets: DraftSet[]; notes: string };

function emptyDraftFor(exercise: SportExercise | undefined, fallbackId: string): DraftExercise {
  if (isCardioExercise(exercise)) {
    return { exerciseId: exercise!.id, sets: [], notes: '' };
  }
  return {
    exerciseId: exercise?.id ?? fallbackId,
    sets: [{ reps: '10', weightKg: '20', isWarmup: false }],
    notes: '',
  };
}

export function SportStrengthPage() {
  const token = useAuthStore((state) => state.token);
  const [yearMonth, setYearMonth] = useState(currentYearMonth);
  const [workouts, setWorkouts] = useState<SportWorkout[]>([]);
  const [exercises, setExercises] = useState<SportExercise[]>([]);
  const [templates, setTemplates] = useState<SportRoutine[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [performedOn, setPerformedOn] = useState(todayIsoLocal());
  const [draftExercises, setDraftExercises] = useState<DraftExercise[]>([]);
  const [busy, setBusy] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const bounds = useMemo(() => monthBounds(yearMonth), [yearMonth]);
  const strengthTemplates = useMemo(
    () => templates.filter((item) => item.kind === 'strength'),
    [templates],
  );

  const reload = async () => {
    if (!token) return;
    const [w, e, r] = await Promise.all([
      listWorkouts(token, bounds.from, bounds.to),
      listExercises(token),
      listRoutines(token),
    ]);
    setWorkouts(w);
    setExercises(e);
    setTemplates(r);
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
    if (exercises.length === 0) {
      toastFromError(
        new Error('Crée d’abord des exercices dans Paramètres → Sport.'),
        'Bibliothèque vide',
      );
      return;
    }
    setEditingId(null);
    setPerformedOn(todayIsoLocal());
    setDraftExercises([emptyDraftFor(exercises[0], exercises[0]!.id)]);
    setOpen(true);
  };

  const openEdit = async (id: string) => {
    if (!token) return;
    setBusy(true);
    try {
      const workout = await getWorkout(token, id);
      setEditingId(workout.id);
      setPerformedOn(workout.performedOn);
      setDraftExercises(
        (workout.exercises ?? []).map((we) =>
          isCardioExercise(we.exercise)
            ? {
                exerciseId: we.exercise.id,
                sets: [],
                notes: we.notes ?? '',
              }
            : {
                exerciseId: we.exercise.id,
                sets: we.sets.map((s) => ({
                  reps: String(s.reps),
                  weightKg: (s.weightGrams / 1000).toFixed(1).replace('.', ','),
                  isWarmup: s.isWarmup,
                })),
                notes: we.notes ?? '',
              },
        ),
      );
      setOpen(true);
    } catch (err) {
      toastFromError(err, 'Chargement de la séance impossible.');
    } finally {
      setBusy(false);
    }
  };

  const addExerciseRow = () => {
    const exercise = exercises[0];
    if (!exercise) return;
    setDraftExercises((rows) => [...rows, emptyDraftFor(exercise, exercise.id)]);
  };

  const saveWorkout = async () => {
    if (!token) return;
    if (draftExercises.length === 0) {
      toastFromError(new Error('Ajoute au moins un exercice.'), 'Séance incomplète.');
      return;
    }
    setBusy(true);
    try {
      const payload = {
        performedOn,
        title: null,
        exercises: draftExercises.map((row) => {
          const exercise = exercises.find((item) => item.id === row.exerciseId);
          if (isCardioExercise(exercise)) {
            return {
              exerciseId: row.exerciseId,
              notes: row.notes.trim() || null,
              sets: [],
            };
          }
          return {
            exerciseId: row.exerciseId,
            notes: row.notes.trim() || null,
            sets: row.sets.map((set, index) => ({
              position: index,
              reps: Number(set.reps) || 0,
              weightGrams: Math.round((Number(set.weightKg.replace(',', '.')) || 0) * 1000),
              isWarmup: set.isWarmup,
            })),
          };
        }),
      };
      if (editingId) await updateWorkout(token, editingId, payload);
      else await createWorkout(token, payload);
      toastSuccess(editingId ? 'Séance mise à jour.' : 'Séance enregistrée.');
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
              Musculation
            </Typography>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to={settingsPath('sport')}
              className="inline-flex h-12 items-center justify-center rounded-control border border-border px-3 text-body font-semibold text-fg-primary no-underline hover:bg-subtle"
            >
              Paramètres
            </Link>
            <Button
              variant={BUTTON_VARIANT.success}
              fullWidth={false}
              className="w-auto px-3"
              onClick={openCreate}
            >
              + Séance
            </Button>
          </div>
        </div>
        <div className="mt-2">
          <SportMonthNav yearMonth={yearMonth} onChange={setYearMonth} />
        </div>
        <div className="mt-3">
          <SportSubnav />
        </div>
      </div>

      <div className={APP_PINNED_LIST_BODY_CLASSES}>
        {strengthTemplates.length > 0 ? (
          <section className="mb-4 rounded-panel border border-border-subtle bg-card p-3">
            <Typography variant="title" className="mb-2">
              Modèles
            </Typography>
            <ul className="flex flex-col gap-2">
              {strengthTemplates.map((template) => (
                <li key={template.id} className="flex flex-wrap items-center gap-2">
                  <MuscleSilhouetteThumb groups={template.muscleGroups ?? []} />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{template.name}</p>
                    <p className="text-[11px] text-fg-muted">{template.exerciseCount} exercice(s)</p>
                  </div>
                  <Button
                    variant={BUTTON_VARIANT.successOutline}
                    fullWidth={false}
                    className="w-auto px-3"
                    onClick={() => {
                      void (async () => {
                        if (!token) return;
                        try {
                          const workout = await startRoutine(token, template.id, todayIsoLocal());
                          toastSuccess('Séance créée depuis le modèle.');
                          await openEdit(workout.id);
                          await reload();
                        } catch (err) {
                          toastFromError(err, 'Démarrage impossible.');
                        }
                      })();
                    }}
                  >
                    Démarrer
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {loading ? (
          <div className="h-40 animate-pulse rounded-panel bg-subtle" />
        ) : exercises.length === 0 ? (
          <EmptyState
            icon="fitness_center"
            title="Aucun exercice configuré"
            message="Ajoute ta bibliothèque dans les paramètres, puis enregistre tes séances ici."
            action={
              <Link
                to={settingsPath('sport')}
                className="inline-flex h-12 items-center justify-center rounded-control bg-accent px-4 text-body font-semibold text-white no-underline hover:bg-accent-press"
              >
                Paramètres sport
              </Link>
            }
          />
        ) : workouts.length === 0 ? (
          <EmptyState
            icon="fitness_center"
            title="Aucune séance ce mois-ci"
            message="Compose une séance à partir de ta bibliothèque d’exercices."
            action={
              <Button
                variant={BUTTON_VARIANT.success}
                fullWidth={false}
                className="w-auto px-4"
                onClick={openCreate}
              >
                Nouvelle séance
              </Button>
            }
          />
        ) : (
          <ul className="flex flex-col gap-2">
            {workouts.map((workout) => (
              <li key={workout.id} className="rounded-panel border border-border-subtle bg-card p-3">
                <div className="flex flex-wrap items-start gap-2">
                  <MuscleSilhouetteThumb groups={workout.muscleGroups ?? []} />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">
                      {formatIsoDateFr(workout.performedOn, { weekday: 'short' })}
                    </p>
                    <p className="mt-1 text-control text-fg-secondary">
                      {workout.exerciseCount} exercice(s) · volume {gramsToKgLabel(workout.volumeGrams, 0)}
                    </p>
                  </div>
                  <Button
                    variant={BUTTON_VARIANT.warning}
                    fullWidth={false}
                    className="w-auto px-3"
                    onClick={() => void openEdit(workout.id)}
                  >
                    Ouvrir
                  </Button>
                  <Button
                    variant={BUTTON_VARIANT.dangerOutline}
                    fullWidth={false}
                    className="w-auto px-2"
                    onClick={() => setDeleteId(workout.id)}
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
        size={DIALOG_SIZE.large}
        title={editingId ? 'Modifier la séance' : 'Nouvelle séance'}
      >
        <div className="mt-4 flex max-h-[70vh] flex-col gap-4 overflow-y-auto">
          <FormField label="Date" htmlFor="workout-date">
            <DateField id="workout-date" value={performedOn} onChange={setPerformedOn} />
          </FormField>

          {draftExercises.map((row, rowIndex) => {
            const selected = exercises.find((item) => item.id === row.exerciseId);
            const cardio = isCardioExercise(selected);
            return (
              <div key={rowIndex} className="rounded-control border border-border-subtle bg-elevated p-3">
                <div className="mb-2 flex items-center gap-2">
                  {selected ? <MuscleSilhouetteThumb groups={selected.muscleGroups} /> : null}
                  <select
                    className={cn(FIELD_CONTROL_CLASSES, 'min-w-0 flex-1')}
                    value={row.exerciseId}
                    onChange={(e) => {
                      const next = exercises.find((item) => item.id === e.target.value);
                      setDraftExercises((rows) =>
                        rows.map((r, i) => (i === rowIndex ? emptyDraftFor(next, e.target.value) : r)),
                      );
                    }}
                  >
                    {exercises.map((exercise) => (
                      <option key={exercise.id} value={exercise.id}>
                        {exercise.name} · {muscleGroupsLabel(exercise.muscleGroups)}
                      </option>
                    ))}
                  </select>
                  <Button
                    variant={BUTTON_VARIANT.dangerOutline}
                    fullWidth={false}
                    className="w-auto px-2"
                    onClick={() => setDraftExercises((rows) => rows.filter((_, i) => i !== rowIndex))}
                    aria-label="Retirer l’exercice"
                  >
                    <Icon name="close" className="text-icon-sm" />
                  </Button>
                </div>
                {cardio ? (
                  <FormField label="Détail" htmlFor={`cardio-notes-${rowIndex}`}>
                    <textarea
                      id={`cardio-notes-${rowIndex}`}
                      className={cn(FIELD_CONTROL_CLASSES, 'h-auto min-h-20 py-3')}
                      value={row.notes}
                      onChange={(e) =>
                        setDraftExercises((rows) =>
                          rows.map((r, i) => (i === rowIndex ? { ...r, notes: e.target.value } : r)),
                        )
                      }
                      placeholder="Ex. 20 min · allure confortable · 8 km/h"
                    />
                  </FormField>
                ) : (
                  <>
                    <div className="flex flex-col gap-1.5">
                      {row.sets.map((set, setIndex) => (
                        <div key={setIndex} className="grid grid-cols-[1fr_1fr_auto_auto] items-center gap-1.5">
                          <input
                            className={cn(FIELD_CONTROL_CLASSES, 'h-10 px-2')}
                            value={set.reps}
                            onChange={(e) =>
                              setDraftExercises((rows) =>
                                rows.map((r, i) =>
                                  i === rowIndex
                                    ? {
                                        ...r,
                                        sets: r.sets.map((s, si) =>
                                          si === setIndex ? { ...s, reps: e.target.value } : s,
                                        ),
                                      }
                                    : r,
                                ),
                              )
                            }
                            placeholder="Reps"
                            inputMode="numeric"
                          />
                          <input
                            className={cn(FIELD_CONTROL_CLASSES, 'h-10 px-2')}
                            value={set.weightKg}
                            onChange={(e) =>
                              setDraftExercises((rows) =>
                                rows.map((r, i) =>
                                  i === rowIndex
                                    ? {
                                        ...r,
                                        sets: r.sets.map((s, si) =>
                                          si === setIndex ? { ...s, weightKg: e.target.value } : s,
                                        ),
                                      }
                                    : r,
                                ),
                              )
                            }
                            placeholder="kg"
                            inputMode="decimal"
                          />
                          <label className="flex items-center gap-1 text-[11px] text-fg-muted">
                            <input
                              type="checkbox"
                              checked={set.isWarmup}
                              onChange={(e) =>
                                setDraftExercises((rows) =>
                                  rows.map((r, i) =>
                                    i === rowIndex
                                      ? {
                                          ...r,
                                          sets: r.sets.map((s, si) =>
                                            si === setIndex ? { ...s, isWarmup: e.target.checked } : s,
                                          ),
                                        }
                                      : r,
                                  ),
                                )
                              }
                            />
                            Éch.
                          </label>
                          <button
                            type="button"
                            className="text-fg-muted"
                            onClick={() =>
                              setDraftExercises((rows) =>
                                rows.map((r, i) =>
                                  i === rowIndex ? { ...r, sets: r.sets.filter((_, si) => si !== setIndex) } : r,
                                ),
                              )
                            }
                            aria-label="Retirer la série"
                          >
                            <Icon name="remove" className="text-icon-sm" />
                          </button>
                        </div>
                      ))}
                    </div>
                    <Button
                      variant={BUTTON_VARIANT.neutral}
                      fullWidth={false}
                      className="mt-2 w-auto px-3"
                      onClick={() =>
                        setDraftExercises((rows) =>
                          rows.map((r, i) =>
                            i === rowIndex
                              ? { ...r, sets: [...r.sets, { reps: '10', weightKg: '20', isWarmup: false }] }
                              : r,
                          ),
                        )
                      }
                    >
                      + Série
                    </Button>
                  </>
                )}
              </div>
            );
          })}

          <Button
            variant={BUTTON_VARIANT.neutral}
            fullWidth={false}
            className="w-auto px-3"
            onClick={addExerciseRow}
          >
            + Ajouter un exercice
          </Button>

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
              onClick={() => void saveWorkout()}
            >
              Enregistrer
            </Button>
          </div>
        </div>
      </Dialog>

      <ConfirmDialog
        isOpen={deleteId != null}
        onClose={() => setDeleteId(null)}
        title="Supprimer cette séance ?"
        message="Cette action est définitive."
        confirmLabel="Supprimer"
        onConfirm={() => {
          void (async () => {
            if (!token || !deleteId) return;
            try {
              await deleteWorkout(token, deleteId);
              toastSuccess('Séance supprimée.');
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

import { useEffect, useState } from 'react';

import { Button, ConfirmDialog, Dialog, FormField, Icon, SectionCard, Typography } from '@components';
import { BUTTON_VARIANT, DIALOG_SIZE, FIELD_CONTROL_CLASSES } from '@constants';
import {
  SPORT_ROUTINE_KINDS,
  type MuscleGroup,
  type SportExercise,
  type SportRoutine,
  type SportRoutineKind,
} from '@app-types';
import {
  archiveExercise,
  archiveRoutine,
  createExercise,
  createRoutine,
  fetchSportProfile,
  listExercises,
  listRoutines,
  updateExercise,
  updateRoutine,
  updateSportProfile,
} from '@services';
import { useAuthStore } from '@store';
import { cn, toastFromError, toastSuccess } from '@utils';

import { SPORT_ROUTINE_KIND_LABELS } from './sport.constants';
import { MuscleSilhouette } from './muscle-silhouette.component';
import { MuscleSilhouetteThumb, muscleGroupsLabel } from './muscle-silhouette-thumb.component';
import { gramsToKgLabel, isCardioExercise, parseCmToMm, parseKgToGrams } from './sport.utils';

type DraftTemplateExercise = {
  exerciseId: string;
  targetSets: string;
  targetReps: string;
};

export function SportSettingsPanel() {
  const token = useAuthStore((state) => state.token);
  const [heightCm, setHeightCm] = useState('');
  const [targetKg, setTargetKg] = useState('');
  const [notes, setNotes] = useState('');
  const [bmi, setBmi] = useState<number | null>(null);
  const [latestWeight, setLatestWeight] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const [exercises, setExercises] = useState<SportExercise[]>([]);
  const [exerciseOpen, setExerciseOpen] = useState(false);
  const [editingExercise, setEditingExercise] = useState<SportExercise | null>(null);
  const [exerciseName, setExerciseName] = useState('');
  const [muscleGroups, setMuscleGroups] = useState<MuscleGroup[]>([]);
  const [exerciseNotes, setExerciseNotes] = useState('');
  const [archiveExerciseId, setArchiveExerciseId] = useState<string | null>(null);

  const [templates, setTemplates] = useState<SportRoutine[]>([]);
  const [templateOpen, setTemplateOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<SportRoutine | null>(null);
  const [templateName, setTemplateName] = useState('');
  const [templateKind, setTemplateKind] = useState<SportRoutineKind>('strength');
  const [templateNotes, setTemplateNotes] = useState('');
  const [templateExercises, setTemplateExercises] = useState<DraftTemplateExercise[]>([]);
  const [archiveTemplateId, setArchiveTemplateId] = useState<string | null>(null);

  const reloadLibrary = async () => {
    if (!token) return;
    const [exerciseRows, templateRows] = await Promise.all([listExercises(token), listRoutines(token)]);
    setExercises(exerciseRows);
    setTemplates(templateRows);
  };

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const [profile, exerciseRows, templateRows] = await Promise.all([
          fetchSportProfile(token),
          listExercises(token),
          listRoutines(token),
        ]);
        if (cancelled) return;
        setHeightCm(profile.heightMm != null ? (profile.heightMm / 10).toFixed(1).replace('.', ',') : '');
        setTargetKg(
          profile.targetWeightGrams != null
            ? (profile.targetWeightGrams / 1000).toFixed(1).replace('.', ',')
            : '',
        );
        setNotes(profile.notes ?? '');
        setBmi(profile.bmi);
        setLatestWeight(profile.latestWeightGrams);
        setExercises(exerciseRows);
        setTemplates(templateRows);
      } catch (err) {
        if (!cancelled) toastFromError(err, 'Chargement du profil sport impossible.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const saveProfile = async () => {
    if (!token) return;
    setBusy(true);
    try {
      const profile = await updateSportProfile(token, {
        heightMm: parseCmToMm(heightCm),
        targetWeightGrams: parseKgToGrams(targetKg),
        notes: notes.trim() || null,
      });
      setBmi(profile.bmi);
      setLatestWeight(profile.latestWeightGrams);
      toastSuccess('Profil sport enregistré.');
    } catch (err) {
      toastFromError(err, 'Enregistrement impossible.');
    } finally {
      setBusy(false);
    }
  };

  const openCreateExercise = () => {
    setEditingExercise(null);
    setExerciseName('');
    setMuscleGroups([]);
    setExerciseNotes('');
    setExerciseOpen(true);
  };

  const openEditExercise = (exercise: SportExercise) => {
    setEditingExercise(exercise);
    setExerciseName(exercise.name);
    setMuscleGroups(exercise.muscleGroups);
    setExerciseNotes(exercise.notes ?? '');
    setExerciseOpen(true);
  };

  const saveExercise = async () => {
    if (!token || !exerciseName.trim()) {
      toastFromError(new Error('Le nom est requis.'), 'Saisie incomplète.');
      return;
    }
    if (muscleGroups.length === 0) {
      toastFromError(new Error('Choisis au moins un groupe musculaire.'), 'Saisie incomplète.');
      return;
    }
    setBusy(true);
    try {
      const body = {
        name: exerciseName.trim(),
        muscleGroups,
        notes: exerciseNotes.trim() || null,
      };
      if (editingExercise) await updateExercise(token, editingExercise.id, body);
      else await createExercise(token, body);
      toastSuccess(editingExercise ? 'Exercice mis à jour.' : 'Exercice créé.');
      setExerciseOpen(false);
      await reloadLibrary();
    } catch (err) {
      toastFromError(err, 'Enregistrement impossible.');
    } finally {
      setBusy(false);
    }
  };

  const openCreateTemplate = () => {
    setEditingTemplate(null);
    setTemplateName('');
    setTemplateKind('strength');
    setTemplateNotes('');
    setTemplateExercises(
      exercises[0]
        ? [{ exerciseId: exercises[0].id, targetSets: '3', targetReps: '10' }]
        : [],
    );
    setTemplateOpen(true);
  };

  const openEditTemplate = (template: SportRoutine) => {
    setEditingTemplate(template);
    setTemplateName(template.name);
    setTemplateKind(template.kind);
    setTemplateNotes(template.notes ?? '');
    setTemplateExercises(
      template.exercises.map((row) => ({
        exerciseId: row.exercise.id,
        targetSets: String(row.targetSets),
        targetReps: row.targetReps != null ? String(row.targetReps) : '',
      })),
    );
    setTemplateOpen(true);
  };

  const saveTemplate = async () => {
    if (!token || !templateName.trim()) {
      toastFromError(new Error('Le nom est requis.'), 'Saisie incomplète.');
      return;
    }
    if (templateKind === 'strength' && templateExercises.length === 0) {
      toastFromError(new Error('Ajoute au moins un exercice.'), 'Modèle incomplet.');
      return;
    }
    setBusy(true);
    try {
      const body = {
        name: templateName.trim(),
        kind: templateKind,
        notes: templateNotes.trim() || null,
        exercises:
          templateKind === 'strength'
            ? templateExercises.map((row) => {
                const exercise = exercises.find((item) => item.id === row.exerciseId);
                if (isCardioExercise(exercise)) {
                  return { exerciseId: row.exerciseId, targetSets: 1, targetReps: null };
                }
                return {
                  exerciseId: row.exerciseId,
                  targetSets: Number(row.targetSets) || 3,
                  targetReps: row.targetReps.trim() ? Number(row.targetReps) : null,
                };
              })
            : [],
      };
      if (editingTemplate) await updateRoutine(token, editingTemplate.id, body);
      else await createRoutine(token, body);
      toastSuccess(editingTemplate ? 'Modèle mis à jour.' : 'Modèle créé.');
      setTemplateOpen(false);
      await reloadLibrary();
    } catch (err) {
      toastFromError(err, 'Enregistrement impossible.');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return <div className="h-40 animate-pulse rounded-panel bg-subtle" aria-hidden />;
  }

  return (
    <div className="flex flex-col gap-4">
      <SectionCard title="Profil sport" icon="exercise">
        <Typography variant="body" className="text-fg-muted">
          La taille sert au BMI. Le poids du jour se saisit dans Sport → Corps.
        </Typography>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <FormField label="Taille (cm)" htmlFor="sport-height">
            <input
              id="sport-height"
              className={FIELD_CONTROL_CLASSES}
              value={heightCm}
              onChange={(e) => setHeightCm(e.target.value)}
              inputMode="decimal"
              placeholder="175"
            />
          </FormField>
          <FormField label="Poids cible (kg)" htmlFor="sport-target">
            <input
              id="sport-target"
              className={FIELD_CONTROL_CLASSES}
              value={targetKg}
              onChange={(e) => setTargetKg(e.target.value)}
              inputMode="decimal"
              placeholder="70"
            />
          </FormField>
        </div>
        <FormField label="Notes" htmlFor="sport-notes" className="mt-4">
          <textarea
            id="sport-notes"
            className={cn(FIELD_CONTROL_CLASSES, 'h-auto min-h-24 py-3')}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </FormField>
        <div className="mt-3 flex flex-wrap items-center gap-3 text-control text-fg-secondary">
          <span>Dernier poids : {gramsToKgLabel(latestWeight)}</span>
          <span>BMI : {bmi != null ? bmi.toFixed(1).replace('.', ',') : '—'}</span>
        </div>
        <div className="mt-4">
          <Button
            variant={BUTTON_VARIANT.success}
            fullWidth={false}
            className="w-auto px-4"
            onClick={() => void saveProfile()}
            loading={busy}
          >
            Enregistrer
          </Button>
        </div>
      </SectionCard>

      <SectionCard
        title="Bibliothèque d’exercices"
        icon="fitness_center"
        headerAction={
          <Button
            variant={BUTTON_VARIANT.success}
            fullWidth={false}
            className="w-auto px-3"
            onClick={openCreateExercise}
          >
            + Exercice
          </Button>
        }
      >
        <Typography variant="body" className="text-fg-muted">
          Mouvements réutilisables dans les modèles et les séances de musculation.
        </Typography>
        {exercises.length === 0 ? (
          <p className="mt-3 text-control text-fg-muted">Aucun exercice pour l’instant.</p>
        ) : (
          <ul className="mt-3 divide-y divide-border-subtle">
            {exercises.map((exercise) => (
              <li key={exercise.id} className="flex items-center gap-2 py-2.5">
                <MuscleSilhouetteThumb groups={exercise.muscleGroups} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{exercise.name}</p>
                  <p className="truncate text-[11px] text-fg-muted">
                    {muscleGroupsLabel(exercise.muscleGroups)}
                  </p>
                </div>
                <Button
                  variant={BUTTON_VARIANT.warning}
                  fullWidth={false}
                  className="w-auto px-3"
                  onClick={() => openEditExercise(exercise)}
                >
                  Modifier
                </Button>
                <Button
                  variant={BUTTON_VARIANT.dangerOutline}
                  fullWidth={false}
                  className="w-auto px-2"
                  onClick={() => setArchiveExerciseId(exercise.id)}
                  aria-label="Archiver"
                >
                  <Icon name="delete" className="text-icon-sm" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      <SectionCard
        title="Modèles de séance"
        icon="playlist_add"
        headerAction={
          <Button
            variant={BUTTON_VARIANT.success}
            fullWidth={false}
            className="w-auto px-3"
            onClick={openCreateTemplate}
          >
            + Modèle
          </Button>
        }
      >
        <Typography variant="body" className="text-fg-muted">
          Un modèle musculation liste des exercices prêts à démarrer. Les modèles « Autre » servent de
          rappel (sans exercices).
        </Typography>
        {templates.length === 0 ? (
          <p className="mt-3 text-control text-fg-muted">Aucun modèle pour l’instant.</p>
        ) : (
          <ul className="mt-3 divide-y divide-border-subtle">
            {templates.map((template) => (
              <li key={template.id} className="flex items-center gap-2 py-2.5">
                {template.kind === 'strength' ? (
                  <MuscleSilhouetteThumb groups={template.muscleGroups ?? []} />
                ) : null}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{template.name}</p>
                  <p className="text-[11px] text-fg-muted">
                    {SPORT_ROUTINE_KIND_LABELS[template.kind]}
                    {template.kind === 'strength' ? ` · ${template.exerciseCount} exercice(s)` : null}
                  </p>
                </div>
                <Button
                  variant={BUTTON_VARIANT.warning}
                  fullWidth={false}
                  className="w-auto px-3"
                  onClick={() => openEditTemplate(template)}
                >
                  Modifier
                </Button>
                <Button
                  variant={BUTTON_VARIANT.dangerOutline}
                  fullWidth={false}
                  className="w-auto px-2"
                  onClick={() => setArchiveTemplateId(template.id)}
                  aria-label="Archiver"
                >
                  <Icon name="delete" className="text-icon-sm" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      <Dialog
        isOpen={exerciseOpen}
        onClose={() => setExerciseOpen(false)}
        size={DIALOG_SIZE.wide}
        title={editingExercise ? 'Modifier l’exercice' : 'Nouvel exercice'}
      >
        <div className="mt-3 flex flex-col gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="Nom" htmlFor="ex-name">
              <input
                id="ex-name"
                className={FIELD_CONTROL_CLASSES}
                value={exerciseName}
                onChange={(e) => setExerciseName(e.target.value)}
                placeholder="Développé couché"
              />
            </FormField>
            <FormField label="Notes" htmlFor="ex-notes">
              <input
                id="ex-notes"
                className={FIELD_CONTROL_CLASSES}
                value={exerciseNotes}
                onChange={(e) => setExerciseNotes(e.target.value)}
                placeholder="Optionnel"
              />
            </FormField>
          </div>
          <FormField label="Groupe musculaire">
            <MuscleSilhouette value={muscleGroups} onChange={setMuscleGroups} />
          </FormField>
        </div>
        <div className="mt-3 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant={BUTTON_VARIANT.dangerOutline}
            fullWidth={false}
            className="w-auto px-3"
            onClick={() => setExerciseOpen(false)}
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
            onClick={() => void saveExercise()}
          >
            Enregistrer
          </Button>
        </div>
      </Dialog>

      <Dialog
        isOpen={templateOpen}
        onClose={() => setTemplateOpen(false)}
        size={DIALOG_SIZE.large}
        title={editingTemplate ? 'Modifier le modèle' : 'Nouveau modèle'}
      >
        <div className="mt-4 flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Nom" htmlFor="tpl-name">
              <input
                id="tpl-name"
                className={FIELD_CONTROL_CLASSES}
                value={templateName}
                onChange={(e) => setTemplateName(e.target.value)}
                placeholder="Push A"
              />
            </FormField>
            <FormField label="Type" htmlFor="tpl-kind">
              <select
                id="tpl-kind"
                className={FIELD_CONTROL_CLASSES}
                value={templateKind}
                onChange={(e) => setTemplateKind(e.target.value as SportRoutineKind)}
              >
                {SPORT_ROUTINE_KINDS.map((kind) => (
                  <option key={kind} value={kind}>
                    {SPORT_ROUTINE_KIND_LABELS[kind]}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
          <FormField label="Notes" htmlFor="tpl-notes">
            <textarea
              id="tpl-notes"
              className={cn(FIELD_CONTROL_CLASSES, 'h-auto min-h-20 py-3')}
              value={templateNotes}
              onChange={(e) => setTemplateNotes(e.target.value)}
            />
          </FormField>

          {templateKind === 'strength' ? (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <Typography variant="body" className="font-semibold">
                  Exercices
                </Typography>
                <Button
                  type="button"
                  variant={BUTTON_VARIANT.neutral}
                  fullWidth={false}
                  className="w-auto px-3"
                  disabled={exercises.length === 0}
                  onClick={() => {
                    const first = exercises[0];
                    if (!first) return;
                    setTemplateExercises((rows) => [
                      ...rows,
                      { exerciseId: first.id, targetSets: '3', targetReps: '10' },
                    ]);
                  }}
                >
                  + Exercice
                </Button>
              </div>
              {exercises.length === 0 ? (
                <p className="text-control text-fg-muted">
                  Crée d’abord des exercices dans la bibliothèque ci-dessus.
                </p>
              ) : templateExercises.length === 0 ? (
                <p className="text-control text-fg-muted">Ajoute au moins un exercice.</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {templateExercises.map((row, index) => {
                    const selected = exercises.find((item) => item.id === row.exerciseId);
                    const cardio = isCardioExercise(selected);
                    return (
                      <li
                        key={`${row.exerciseId}-${index}`}
                        className={cn(
                          'grid gap-2 rounded-control border border-border-subtle p-3',
                          cardio
                            ? 'sm:grid-cols-[minmax(0,1fr)_auto]'
                            : 'sm:grid-cols-[minmax(0,1fr)_5rem_5rem_auto]',
                        )}
                      >
                        <select
                          className={FIELD_CONTROL_CLASSES}
                          value={row.exerciseId}
                          onChange={(e) =>
                            setTemplateExercises((rows) =>
                              rows.map((item, i) =>
                                i === index ? { ...item, exerciseId: e.target.value } : item,
                              ),
                            )
                          }
                        >
                          {exercises.map((exercise) => (
                            <option key={exercise.id} value={exercise.id}>
                              {exercise.name}
                              {isCardioExercise(exercise) ? ' · Cardio' : ''}
                            </option>
                          ))}
                        </select>
                        {cardio ? (
                          <p className="self-center text-[11px] text-fg-muted sm:px-1">Texte libre en séance</p>
                        ) : (
                          <>
                            <FormField label="Séries" htmlFor={`tpl-sets-${index}`}>
                              <input
                                id={`tpl-sets-${index}`}
                                className={FIELD_CONTROL_CLASSES}
                                value={row.targetSets}
                                onChange={(e) =>
                                  setTemplateExercises((rows) =>
                                    rows.map((item, i) =>
                                      i === index ? { ...item, targetSets: e.target.value } : item,
                                    ),
                                  )
                                }
                                inputMode="numeric"
                              />
                            </FormField>
                            <FormField label="Reps" htmlFor={`tpl-reps-${index}`}>
                              <input
                                id={`tpl-reps-${index}`}
                                className={FIELD_CONTROL_CLASSES}
                                value={row.targetReps}
                                onChange={(e) =>
                                  setTemplateExercises((rows) =>
                                    rows.map((item, i) =>
                                      i === index ? { ...item, targetReps: e.target.value } : item,
                                    ),
                                  )
                                }
                                inputMode="numeric"
                              />
                            </FormField>
                          </>
                        )}
                        <Button
                          type="button"
                          variant={BUTTON_VARIANT.dangerOutline}
                          fullWidth={false}
                          className="w-auto self-end px-2"
                          onClick={() =>
                            setTemplateExercises((rows) => rows.filter((_, i) => i !== index))
                          }
                          aria-label="Retirer"
                        >
                          <Icon name="close" className="text-icon-sm" />
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          ) : null}
        </div>
        <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant={BUTTON_VARIANT.dangerOutline}
            fullWidth={false}
            className="w-auto px-3"
            onClick={() => setTemplateOpen(false)}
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
            onClick={() => void saveTemplate()}
          >
            Enregistrer
          </Button>
        </div>
      </Dialog>

      <ConfirmDialog
        isOpen={archiveExerciseId != null}
        onClose={() => setArchiveExerciseId(null)}
        title="Archiver cet exercice ?"
        message="Il ne sera plus proposé dans les nouvelles séances."
        confirmLabel="Archiver"
        onConfirm={() => {
          void (async () => {
            if (!token || !archiveExerciseId) return;
            try {
              await archiveExercise(token, archiveExerciseId);
              toastSuccess('Exercice archivé.');
              setArchiveExerciseId(null);
              await reloadLibrary();
            } catch (err) {
              toastFromError(err, 'Archivage impossible.');
            }
          })();
        }}
      />

      <ConfirmDialog
        isOpen={archiveTemplateId != null}
        onClose={() => setArchiveTemplateId(null)}
        title="Archiver ce modèle ?"
        message="Il ne sera plus proposé pour démarrer une séance."
        confirmLabel="Archiver"
        onConfirm={() => {
          void (async () => {
            if (!token || !archiveTemplateId) return;
            try {
              await archiveRoutine(token, archiveTemplateId);
              toastSuccess('Modèle archivé.');
              setArchiveTemplateId(null);
              await reloadLibrary();
            } catch (err) {
              toastFromError(err, 'Archivage impossible.');
            }
          })();
        }}
      />
    </div>
  );
}

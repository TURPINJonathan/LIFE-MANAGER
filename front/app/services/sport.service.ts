import type {
  MuscleGroup,
  ProgressPhotoPose,
  RunType,
  SportBodyLog,
  SportDashboard,
  SportExercise,
  SportProfile,
  SportProgressPhoto,
  SportRoutine,
  SportRun,
  SportWorkout,
  SportWorkoutExercise,
} from '@app-types';

import { ApiError, apiFetch, readJson } from './api-client';

async function parseError(response: Response, fallback: string): Promise<never> {
  try {
    const payload = await readJson<{ message?: string }>(response);
    throw new ApiError(payload.message ?? fallback, response.status);
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError(fallback, response.status);
  }
}

export async function fetchSportProfile(token: string): Promise<SportProfile> {
  const response = await apiFetch('/api/sport/profile', { method: 'GET' }, token);
  if (!response.ok) return parseError(response, 'Profil sport introuvable.');
  return readJson<SportProfile>(response);
}

export async function updateSportProfile(
  token: string,
  body: Partial<{ heightMm: number | null; targetWeightGrams: number | null; notes: string | null }>,
): Promise<SportProfile> {
  const response = await apiFetch('/api/sport/profile', { method: 'PATCH', body: JSON.stringify(body) }, token);
  if (!response.ok) return parseError(response, 'Mise à jour du profil impossible.');
  return readJson<SportProfile>(response);
}

export async function listBodyLogs(token: string, from: string, to: string): Promise<SportBodyLog[]> {
  const params = new URLSearchParams({ from, to });
  const response = await apiFetch(`/api/sport/body-logs?${params}`, { method: 'GET' }, token);
  if (!response.ok) return parseError(response, 'Impossible de charger les relevés.');
  return readJson<SportBodyLog[]>(response);
}

export async function createBodyLog(token: string, body: Record<string, unknown>): Promise<SportBodyLog> {
  const response = await apiFetch('/api/sport/body-logs', { method: 'POST', body: JSON.stringify(body) }, token);
  if (!response.ok) return parseError(response, 'Création du relevé impossible.');
  return readJson<SportBodyLog>(response);
}

export async function updateBodyLog(
  token: string,
  id: string,
  body: Record<string, unknown>,
): Promise<SportBodyLog> {
  const response = await apiFetch(`/api/sport/body-logs/${id}`, { method: 'PATCH', body: JSON.stringify(body) }, token);
  if (!response.ok) return parseError(response, 'Mise à jour du relevé impossible.');
  return readJson<SportBodyLog>(response);
}

export async function deleteBodyLog(token: string, id: string): Promise<void> {
  const response = await apiFetch(`/api/sport/body-logs/${id}`, { method: 'DELETE' }, token);
  if (!response.ok) return parseError(response, 'Suppression du relevé impossible.');
}

export async function listProgressPhotos(token: string, from: string, to: string): Promise<SportProgressPhoto[]> {
  const params = new URLSearchParams({ from, to });
  const response = await apiFetch(`/api/sport/progress-photos?${params}`, { method: 'GET' }, token);
  if (!response.ok) return parseError(response, 'Impossible de charger les photos.');
  return readJson<SportProgressPhoto[]>(response);
}

export async function uploadProgressPhoto(
  token: string,
  input: { takenOn: string; pose: ProgressPhotoPose; file: File; notes?: string },
): Promise<SportProgressPhoto> {
  const form = new FormData();
  form.append('file', input.file);
  form.append('takenOn', input.takenOn);
  form.append('pose', input.pose);
  if (input.notes) form.append('notes', input.notes);
  const response = await apiFetch('/api/sport/progress-photos', { method: 'POST', body: form }, token);
  if (!response.ok) return parseError(response, 'Upload de la photo impossible.');
  return readJson<SportProgressPhoto>(response);
}

export async function deleteProgressPhoto(token: string, id: string): Promise<void> {
  const response = await apiFetch(`/api/sport/progress-photos/${id}`, { method: 'DELETE' }, token);
  if (!response.ok) return parseError(response, 'Suppression de la photo impossible.');
}

export async function listRuns(token: string, from: string, to: string): Promise<SportRun[]> {
  const params = new URLSearchParams({ from, to });
  const response = await apiFetch(`/api/sport/runs?${params}`, { method: 'GET' }, token);
  if (!response.ok) return parseError(response, 'Impossible de charger les courses.');
  return readJson<SportRun[]>(response);
}

export async function createRun(
  token: string,
  body: {
    ranOn: string;
    distanceMeters: number;
    durationSeconds: number;
    runType?: RunType;
    elevationGainMeters?: number | null;
    rpe?: number | null;
    notes?: string | null;
  },
): Promise<SportRun> {
  const response = await apiFetch('/api/sport/runs', { method: 'POST', body: JSON.stringify(body) }, token);
  if (!response.ok) return parseError(response, 'Création de la course impossible.');
  return readJson<SportRun>(response);
}

export async function updateRun(token: string, id: string, body: Record<string, unknown>): Promise<SportRun> {
  const response = await apiFetch(`/api/sport/runs/${id}`, { method: 'PATCH', body: JSON.stringify(body) }, token);
  if (!response.ok) return parseError(response, 'Mise à jour de la course impossible.');
  return readJson<SportRun>(response);
}

export async function deleteRun(token: string, id: string): Promise<void> {
  const response = await apiFetch(`/api/sport/runs/${id}`, { method: 'DELETE' }, token);
  if (!response.ok) return parseError(response, 'Suppression de la course impossible.');
}

export async function listExercises(token: string): Promise<SportExercise[]> {
  const response = await apiFetch('/api/sport/exercises', { method: 'GET' }, token);
  if (!response.ok) return parseError(response, 'Impossible de charger les exercices.');
  return readJson<SportExercise[]>(response);
}

export async function createExercise(
  token: string,
  body: { name: string; muscleGroups: MuscleGroup[]; notes?: string | null },
): Promise<SportExercise> {
  const response = await apiFetch('/api/sport/exercises', { method: 'POST', body: JSON.stringify(body) }, token);
  if (!response.ok) return parseError(response, 'Création de l’exercice impossible.');
  return readJson<SportExercise>(response);
}

export async function updateExercise(
  token: string,
  id: string,
  body: Partial<{ name: string; muscleGroups: MuscleGroup[]; notes: string | null }>,
): Promise<SportExercise> {
  const response = await apiFetch(`/api/sport/exercises/${id}`, { method: 'PATCH', body: JSON.stringify(body) }, token);
  if (!response.ok) return parseError(response, 'Mise à jour de l’exercice impossible.');
  return readJson<SportExercise>(response);
}

export async function archiveExercise(token: string, id: string): Promise<SportExercise> {
  const response = await apiFetch(`/api/sport/exercises/${id}`, { method: 'DELETE' }, token);
  if (!response.ok) return parseError(response, 'Archivage de l’exercice impossible.');
  return readJson<SportExercise>(response);
}

export async function fetchLastPerformance(token: string, exerciseId: string): Promise<SportWorkoutExercise | null> {
  const response = await apiFetch(`/api/sport/exercises/${exerciseId}/last-performance`, { method: 'GET' }, token);
  if (!response.ok) return parseError(response, 'Chargement impossible.');
  return readJson<SportWorkoutExercise | null>(response);
}

export async function listWorkouts(token: string, from: string, to: string): Promise<SportWorkout[]> {
  const params = new URLSearchParams({ from, to });
  const response = await apiFetch(`/api/sport/workouts?${params}`, { method: 'GET' }, token);
  if (!response.ok) return parseError(response, 'Impossible de charger les séances.');
  return readJson<SportWorkout[]>(response);
}

export async function getWorkout(token: string, id: string): Promise<SportWorkout> {
  const response = await apiFetch(`/api/sport/workouts/${id}`, { method: 'GET' }, token);
  if (!response.ok) return parseError(response, 'Séance introuvable.');
  return readJson<SportWorkout>(response);
}

export async function createWorkout(token: string, body: Record<string, unknown>): Promise<SportWorkout> {
  const response = await apiFetch('/api/sport/workouts', { method: 'POST', body: JSON.stringify(body) }, token);
  if (!response.ok) return parseError(response, 'Création de la séance impossible.');
  return readJson<SportWorkout>(response);
}

export async function updateWorkout(token: string, id: string, body: Record<string, unknown>): Promise<SportWorkout> {
  const response = await apiFetch(`/api/sport/workouts/${id}`, { method: 'PATCH', body: JSON.stringify(body) }, token);
  if (!response.ok) return parseError(response, 'Mise à jour de la séance impossible.');
  return readJson<SportWorkout>(response);
}

export async function deleteWorkout(token: string, id: string): Promise<void> {
  const response = await apiFetch(`/api/sport/workouts/${id}`, { method: 'DELETE' }, token);
  if (!response.ok) return parseError(response, 'Suppression de la séance impossible.');
}

export async function saveWorkoutAsRoutine(
  token: string,
  workoutId: string,
  name?: string,
): Promise<SportRoutine> {
  const response = await apiFetch(
    `/api/sport/workouts/${workoutId}/save-as-routine`,
    { method: 'POST', body: JSON.stringify(name ? { name } : {}) },
    token,
  );
  if (!response.ok) return parseError(response, 'Enregistrement du modèle impossible.');
  return readJson<SportRoutine>(response);
}

export async function listRoutines(token: string): Promise<SportRoutine[]> {
  const response = await apiFetch('/api/sport/routines', { method: 'GET' }, token);
  if (!response.ok) return parseError(response, 'Impossible de charger les modèles.');
  return readJson<SportRoutine[]>(response);
}

export async function createRoutine(token: string, body: Record<string, unknown>): Promise<SportRoutine> {
  const response = await apiFetch('/api/sport/routines', { method: 'POST', body: JSON.stringify(body) }, token);
  if (!response.ok) return parseError(response, 'Création du modèle impossible.');
  return readJson<SportRoutine>(response);
}

export async function updateRoutine(token: string, id: string, body: Record<string, unknown>): Promise<SportRoutine> {
  const response = await apiFetch(`/api/sport/routines/${id}`, { method: 'PATCH', body: JSON.stringify(body) }, token);
  if (!response.ok) return parseError(response, 'Mise à jour du modèle impossible.');
  return readJson<SportRoutine>(response);
}

export async function archiveRoutine(token: string, id: string): Promise<SportRoutine> {
  const response = await apiFetch(`/api/sport/routines/${id}`, { method: 'DELETE' }, token);
  if (!response.ok) return parseError(response, 'Archivage du modèle impossible.');
  return readJson<SportRoutine>(response);
}

export async function startRoutine(
  token: string,
  id: string,
  performedOn?: string,
): Promise<SportWorkout> {
  const response = await apiFetch(
    `/api/sport/routines/${id}/start`,
    { method: 'POST', body: JSON.stringify(performedOn ? { performedOn } : {}) },
    token,
  );
  if (!response.ok) return parseError(response, 'Démarrage de la routine impossible.');
  return readJson<SportWorkout>(response);
}

export async function fetchSportDashboard(
  token: string,
  yearMonth: string,
  weightSpan: '90d' | 'all' = '90d',
): Promise<SportDashboard> {
  const params = new URLSearchParams({ yearMonth, weightSpan });
  const response = await apiFetch(`/api/sport-stats/dashboard?${params}`, { method: 'GET' }, token);
  if (!response.ok) return parseError(response, 'Impossible de charger le dashboard sport.');
  return readJson<SportDashboard>(response);
}

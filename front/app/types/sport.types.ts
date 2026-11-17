export const PROGRESS_PHOTO_POSES = [
  'front',
  'left_profile',
  'left_profile_arms_raised',
  'right_profile',
  'right_profile_arms_raised',
  'back',
] as const;

export type ProgressPhotoPose = (typeof PROGRESS_PHOTO_POSES)[number];

export const RUN_TYPES = ['jog', 'run', 'trail', 'race'] as const;
export type RunType = (typeof RUN_TYPES)[number];

export const MUSCLE_GROUPS = [
  'chest',
  'traps',
  'back',
  'lower_back',
  'shoulders',
  'biceps',
  'triceps',
  'forearms',
  'core',
  'obliques',
  'quads',
  'hamstrings',
  'glutes',
  'calves',
  'full_body',
  'cardio',
  'other',
] as const;
export type MuscleGroup = (typeof MUSCLE_GROUPS)[number];

export const SPORT_ROUTINE_KINDS = ['strength', 'other'] as const;
export type SportRoutineKind = (typeof SPORT_ROUTINE_KINDS)[number];

export type SportProfile = {
  id: string;
  heightMm: number | null;
  targetWeightGrams: number | null;
  notes: string | null;
  latestWeightGrams: number | null;
  bmi: number | null;
  createdAt: string;
  updatedAt: string;
};

export type SportBodyLog = {
  id: string;
  loggedOn: string;
  weightGrams: number | null;
  waistMm: number | null;
  chestMm: number | null;
  hipsMm: number | null;
  thighLeftMm: number | null;
  thighRightMm: number | null;
  armLeftMm: number | null;
  armRightMm: number | null;
  neckMm: number | null;
  calfMm: number | null;
  bodyFatBps: number | null;
  notes: string | null;
  bmi: number | null;
  createdAt: string;
};

export type SportProgressPhoto = {
  id: string;
  takenOn: string;
  pose: ProgressPhotoPose;
  imageUrl: string;
  notes: string | null;
  createdAt: string;
};

export type SportRun = {
  id: string;
  ranOn: string;
  distanceMeters: number;
  durationSeconds: number;
  paceSecondsPerKm: number | null;
  runType: RunType;
  elevationGainMeters: number | null;
  rpe: number | null;
  notes: string | null;
  createdAt: string;
};

export type SportExercise = {
  id: string;
  name: string;
  muscleGroups: MuscleGroup[];
  notes: string | null;
  archivedAt: string | null;
  createdAt: string;
};

export type SportSet = {
  id?: string;
  position: number;
  reps: number;
  weightGrams: number;
  isWarmup: boolean;
  rpe: number | null;
};

export type SportWorkoutExercise = {
  id?: string;
  position: number;
  notes: string | null;
  exercise: SportExercise;
  sets: SportSet[];
};

export type SportWorkout = {
  id: string;
  performedOn: string;
  title: string | null;
  durationSeconds: number | null;
  notes: string | null;
  exerciseCount: number;
  volumeGrams: number;
  muscleGroups: MuscleGroup[];
  createdAt: string;
  exercises?: SportWorkoutExercise[];
};

export type SportRoutineExercise = {
  id: string;
  position: number;
  targetSets: number;
  targetReps: number | null;
  targetWeightGrams: number | null;
  notes: string | null;
  exercise: SportExercise;
};

export type SportRoutine = {
  id: string;
  name: string;
  kind: SportRoutineKind;
  notes: string | null;
  exerciseCount: number;
  muscleGroups: MuscleGroup[];
  exercises: SportRoutineExercise[];
  archivedAt: string | null;
  createdAt: string;
};

export type SportDashboard = {
  yearMonth: string;
  profile: SportProfile;
  body: {
    latestWeightGrams: number | null;
    deltaGrams: number | null;
    logCount: number;
    weightSpan: '90d' | 'all';
    weightSeries: Array<{ date: string; weightGrams: number; bmi: number | null }>;
  };
  running: {
    sessionCount: number;
    distanceMeters: number;
    durationSeconds: number;
    personalRecords: Record<string, SportRun | null>;
  };
  strength: {
    sessionCount: number;
    volumeGrams: number;
  };
  recentPhotos: SportProgressPhoto[];
  activity: Array<{ kind: 'body' | 'run' | 'workout'; date: string; label: string; id: string }>;
};

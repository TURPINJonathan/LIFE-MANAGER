import type { MuscleGroup, ProgressPhotoPose, RunType, SportRoutineKind } from '@app-types';

export const PROGRESS_PHOTO_POSE_LABELS: Record<ProgressPhotoPose, string> = {
  front: 'Face',
  left_profile: 'Profil gauche',
  left_profile_arms_raised: 'Profil gauche bras levés',
  right_profile: 'Profil droit',
  right_profile_arms_raised: 'Profil droit bras levés',
  back: 'Dos',
};

export const RUN_TYPE_LABELS: Record<RunType, string> = {
  jog: 'Footing',
  run: 'Course',
  trail: 'Trail',
  race: 'Course officielle',
};

export const MUSCLE_GROUP_LABELS: Record<MuscleGroup, string> = {
  chest: 'Pectoraux',
  traps: 'Trapèzes',
  back: 'Dorsaux',
  lower_back: 'Lombaires',
  shoulders: 'Épaules',
  biceps: 'Biceps',
  triceps: 'Triceps',
  forearms: 'Avant-bras',
  core: 'Abdos',
  obliques: 'Obliques',
  quads: 'Quadriceps',
  hamstrings: 'Ischio-jambiers',
  glutes: 'Fessiers',
  calves: 'Mollets',
  full_body: 'Full body',
  cardio: 'Cardio',
  other: 'Autre',
};

export const SPORT_ROUTINE_KIND_LABELS: Record<SportRoutineKind, string> = {
  strength: 'Musculation',
  other: 'Autre',
};

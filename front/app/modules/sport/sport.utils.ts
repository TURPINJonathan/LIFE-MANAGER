import type { MuscleGroup } from '@app-types';

export function isCardioExercise(exercise: { muscleGroups: MuscleGroup[] } | null | undefined): boolean {
  return Boolean(exercise?.muscleGroups.includes('cardio'));
}

export function gramsToKgLabel(grams: number | null | undefined, digits = 1): string {
  if (grams == null) return '—';
  return `${(grams / 1000).toFixed(digits).replace('.', ',')} kg`;
}

export function mmToCmLabel(mm: number | null | undefined, digits = 1): string {
  if (mm == null) return '—';
  return `${(mm / 10).toFixed(digits).replace('.', ',')} cm`;
}

export function metersToKmLabel(meters: number | null | undefined, digits = 2): string {
  if (meters == null) return '—';
  return `${(meters / 1000).toFixed(digits).replace('.', ',')} km`;
}

export function formatDuration(totalSeconds: number | null | undefined): string {
  if (totalSeconds == null || totalSeconds < 0) return '—';
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  if (h > 0) return `${h} h ${String(m).padStart(2, '0')} min`;
  if (m > 0) return `${m} min ${String(s).padStart(2, '0')} s`;
  return `${s} s`;
}

export function formatPace(secondsPerKm: number | null | undefined): string {
  if (secondsPerKm == null || secondsPerKm <= 0) return '—';
  const m = Math.floor(secondsPerKm / 60);
  const s = Math.round(secondsPerKm % 60);
  return `${m}'${String(s).padStart(2, '0')}" / km`;
}

export function parseKgToGrams(raw: string): number | null {
  const normalized = raw.trim().replace(',', '.');
  if (!normalized) return null;
  const value = Number(normalized);
  if (!Number.isFinite(value) || value < 0) return null;
  return Math.round(value * 1000);
}

export function parseCmToMm(raw: string): number | null {
  const normalized = raw.trim().replace(',', '.');
  if (!normalized) return null;
  const value = Number(normalized);
  if (!Number.isFinite(value) || value < 0) return null;
  return Math.round(value * 10);
}

export function parseKmToMeters(raw: string): number | null {
  const normalized = raw.trim().replace(',', '.');
  if (!normalized) return null;
  const value = Number(normalized);
  if (!Number.isFinite(value) || value <= 0) return null;
  return Math.round(value * 1000);
}

/** "mm:ss" ou minutes décimales → secondes. */
export function parseDurationToSeconds(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.includes(':')) {
    const parts = trimmed.split(':').map((p) => Number(p));
    if (parts.some((n) => !Number.isFinite(n) || n < 0)) return null;
    if (parts.length === 2) return Math.round(parts[0]! * 60 + parts[1]!);
    if (parts.length === 3) return Math.round(parts[0]! * 3600 + parts[1]! * 60 + parts[2]!);
    return null;
  }
  const minutes = Number(trimmed.replace(',', '.'));
  if (!Number.isFinite(minutes) || minutes <= 0) return null;
  return Math.round(minutes * 60);
}

export function todayIsoLocal(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function monthBounds(yearMonth: string): { from: string; to: string } {
  const [y, m] = yearMonth.split('-').map(Number);
  const last = new Date(y, m, 0).getDate();
  return {
    from: `${yearMonth}-01`,
    to: `${yearMonth}-${String(last).padStart(2, '0')}`,
  };
}

export function formatMonthLabel(yearMonth: string): string {
  const [y, m] = yearMonth.split('-').map(Number);
  const label = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' }).format(new Date(y, m - 1, 1));
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/** Affiche +0,3 kg / −0,5 kg. */
export function formatWeightDelta(deltaGrams: number | null | undefined): string {
  if (deltaGrams == null) return '—';
  const kg = deltaGrams / 1000;
  const sign = kg > 0 ? '+' : '';
  return `${sign}${kg.toFixed(1).replace('.', ',')} kg`;
}

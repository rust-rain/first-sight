export const DAYS_PER_YEAR = 365.25;
export const MAX_AGE_MONTHS = 12;
export const DAYS_PER_MONTH = DAYS_PER_YEAR / MAX_AGE_MONTHS;
export const MAX_AGE_DAYS = DAYS_PER_YEAR;
export const AGE_PRESET_MONTHS = [0, 3, 6, 12] as const;
export const AGE_STEP_STORAGE_KEY = 'first-sight.ageStep';
export const DEFAULT_AGE_STEP_ID: AgeStepId = '1w';

export type AgeStepId = '1d' | '3d' | '1w' | '1m';

export type AgeStepOption = {
  id: AgeStepId;
  days: number;
  label: string;
};

export const AGE_STEP_OPTIONS: readonly AgeStepOption[] = [
  { id: '1d', days: 1, label: '1 day' },
  { id: '3d', days: 3, label: '3 days' },
  { id: '1w', days: 7, label: '1 week' },
  { id: '1m', days: DAYS_PER_MONTH, label: '1 month' },
];

export type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

const EPSILON = 1e-9;
const PRESET_TOLERANCE = 1e-6;
const THREE_MONTHS_DAYS = 3 * DAYS_PER_MONTH;

export function isAgeStepId(value: unknown): value is AgeStepId {
  return value === '1d' || value === '3d' || value === '1w' || value === '1m';
}

export function getAgeStepOption(stepId: AgeStepId): AgeStepOption {
  return AGE_STEP_OPTIONS.find((option) => option.id === stepId) ?? AGE_STEP_OPTIONS[2];
}

export function clampAgeDays(days: number): number {
  if (!Number.isFinite(days)) return 0;
  return Math.min(MAX_AGE_DAYS, Math.max(0, days));
}

export function monthsToDays(months: number): number {
  if (!Number.isFinite(months)) return 0;
  return clampAgeDays(months * DAYS_PER_MONTH);
}

export function daysToMonths(days: number): number {
  return Math.min(MAX_AGE_MONTHS, Math.max(0, clampAgeDays(days) / DAYS_PER_MONTH));
}

export function stepAgeDays(currentDays: number, direction: -1 | 1, stepId: AgeStepId): number {
  const safeCurrent = clampAgeDays(currentDays);
  const delta = direction * getAgeStepOption(stepId).days;
  return clampAgeDays(safeCurrent + delta);
}

export function normalizeSliderDays(rawDays: number): number {
  if (!Number.isFinite(rawDays) || rawDays <= 0) return 0;
  if (rawDays >= MAX_AGE_DAYS - 0.5) return MAX_AGE_DAYS;
  return Math.round(rawDays);
}

export function isPresetActive(ageDays: number, presetMonths: number): boolean {
  return Math.abs(clampAgeDays(ageDays) - monthsToDays(presetMonths)) < PRESET_TOLERANCE;
}

export function formatAgeDays(rawDays: number): string {
  const days = clampAgeDays(rawDays);
  if (days < 0.5) return 'Newborn';

  if (days < THREE_MONTHS_DAYS - EPSILON) {
    const wholeDays = Math.round(days);
    if (wholeDays < 7) {
      return wholeDays === 1 ? '1 day' : `${wholeDays} days`;
    }
    const weeks = Math.floor(wholeDays / 7);
    const remDays = wholeDays % 7;
    const weekLabel = weeks === 1 ? '1 week' : `${weeks} weeks`;
    if (remDays === 0) return weekLabel;
    return `${weekLabel}, ${remDays === 1 ? '1 day' : `${remDays} days`}`;
  }

  const months = Math.min(MAX_AGE_MONTHS, Math.floor((days + EPSILON) / DAYS_PER_MONTH));
  if (months >= MAX_AGE_MONTHS) return '12 months';

  const remDays = Math.round(Math.max(0, days - months * DAYS_PER_MONTH));
  const weeks = Math.floor(remDays / 7);
  const monthLabel = months === 1 ? '1 month' : `${months} months`;
  if (weeks === 0) return monthLabel;
  return `${monthLabel}, ${weeks === 1 ? '1 week' : `${weeks} weeks`}`;
}

export function formatAgeSlug(rawDays: number): string {
  return formatAgeDays(rawDays)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function defaultStorage(): StorageLike | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function loadAgeStepId(getStorage: () => StorageLike | null = defaultStorage): AgeStepId {
  try {
    const storage = getStorage();
    const raw = storage?.getItem(AGE_STEP_STORAGE_KEY);
    return isAgeStepId(raw) ? raw : DEFAULT_AGE_STEP_ID;
  } catch {
    return DEFAULT_AGE_STEP_ID;
  }
}

export function saveAgeStepId(
  stepId: AgeStepId,
  getStorage: () => StorageLike | null = defaultStorage,
): boolean {
  try {
    const storage = getStorage();
    if (!storage) return false;
    storage.setItem(AGE_STEP_STORAGE_KEY, stepId);
    return true;
  } catch {
    return false;
  }
}

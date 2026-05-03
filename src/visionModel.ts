export type FilterPoint = {
  month: number;
  blur: number;
  contrast: number;
  gray: number;
  saturation: number;
  alpha: number;
};

export type Stage = {
  min: number;
  max: number;
  title: string;
  fact: string;
};

export type InfantVisionFilter = Omit<FilterPoint, 'month'>;

// Heuristic anchors from the initial infant-vision research report.
// These are deliberately conservative product approximations, not clinical calibration.
export const filterPoints: FilterPoint[] = [
  { month: 0, blur: 4, contrast: 0.3, gray: 0.7, saturation: 0.2, alpha: 0.9 },
  { month: 3, blur: 2, contrast: 0.6, gray: 0.2, saturation: 0.7, alpha: 0.7 },
  { month: 6, blur: 1, contrast: 0.8, gray: 0, saturation: 0.9, alpha: 0.4 },
  { month: 12, blur: 0, contrast: 1, gray: 0, saturation: 1, alpha: 0 },
];

export const stages: Stage[] = [
  {
    min: 0,
    max: 1.5,
    title: 'Newborn vision',
    fact: 'Newborns see low detail, are sensitive to light, and are most engaged by close, high-contrast faces and shapes.',
  },
  {
    min: 1.5,
    max: 3.5,
    title: 'Learning to focus and track',
    fact: 'In the first months, focus, eye teaming, and tracking improve rapidly while contrast and color are still developing.',
  },
  {
    min: 3.5,
    max: 6.5,
    title: 'Color and depth come online',
    fact: 'Around 3–5 months, stereopsis begins to appear; by about 5–6 months, color vision is much stronger.',
  },
  {
    min: 6.5,
    max: 8.5,
    title: 'Recognizing and reaching',
    fact: 'Vision supports reaching, recognition, and visual memory more effectively as acuity and contrast sensitivity keep improving.',
  },
  {
    min: 8.5,
    max: 12.1,
    title: 'Almost toddler eyes',
    fact: 'By 9–12 months, babies judge distance and grasp objects much better, though vision is still not fully adult-like.',
  },
];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function clampAge(age: number): number {
  return Math.min(12, Math.max(0, age));
}

export function formatAge(age: number): string {
  const safeAge = clampAge(age);
  return `${safeAge.toFixed(safeAge % 1 === 0 ? 0 : 1)} months`;
}

export function filterValuesForAge(age: number): InfantVisionFilter {
  const safeAge = clampAge(age);
  let left = filterPoints[0];
  let right = filterPoints[filterPoints.length - 1];

  for (let i = 0; i < filterPoints.length - 1; i += 1) {
    const current = filterPoints[i];
    const next = filterPoints[i + 1];
    if (safeAge >= current.month && safeAge <= next.month) {
      left = current;
      right = next;
      break;
    }
  }

  const span = right.month - left.month || 1;
  const t = Math.min(1, Math.max(0, (safeAge - left.month) / span));

  return {
    blur: lerp(left.blur, right.blur, t),
    contrast: lerp(left.contrast, right.contrast, t),
    gray: lerp(left.gray, right.gray, t),
    saturation: lerp(left.saturation, right.saturation, t),
    alpha: lerp(left.alpha, right.alpha, t),
  };
}

export function cssFilterForAge(age: number): string {
  const filter = filterValuesForAge(age);
  return `blur(${filter.blur.toFixed(2)}px) contrast(${filter.contrast.toFixed(2)}) grayscale(${filter.gray.toFixed(2)}) saturate(${filter.saturation.toFixed(2)})`;
}

export function currentStage(age: number): Stage {
  const safeAge = clampAge(age);
  return stages.find((stage) => safeAge >= stage.min && safeAge < stage.max) ?? stages[stages.length - 1];
}

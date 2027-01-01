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

export type DistanceMode = 'near' | 'room' | 'far';

export type AcuityAnchor = {
  month: number;
  cyclesPerDegree: number;
  source: string;
};

export type InfantVisionFilter = Omit<FilterPoint, 'month'>;

export type InfantVisionProfile = {
  ageMonths: number;
  distanceMode: DistanceMode;
  cyclesPerDegree: number;
  effectiveCyclesPerDegree: number;
  adultCyclesPerDegree: number;
  acuity: number;
  blurPxAt720p: number;
  detailMix: number;
  lowFrequencyBoost: number;
  contrast: number;
  saturation: number;
  redGreenGain: number;
  blueYellowGain: number;
  veilingLight: number;
  peripheralFalloff: number;
  noise: number;
  modelNote: string;
  citationNote: string;
};

export const filterPoints: FilterPoint[] = [
  { month: 0, blur: 4, contrast: 0.3, gray: 0.7, saturation: 0.2, alpha: 0.9 },
  { month: 3, blur: 2, contrast: 0.6, gray: 0.2, saturation: 0.7, alpha: 0.7 },
  { month: 6, blur: 1, contrast: 0.8, gray: 0, saturation: 0.9, alpha: 0.4 },
  { month: 12, blur: 0, contrast: 1, gray: 0, saturation: 1, alpha: 0 },
];

export const acuityAnchors: AcuityAnchor[] = [
  { month: 0, cyclesPerDegree: 1.0, source: 'Leat et al. 2009 review' },
  { month: 1, cyclesPerDegree: 2.4, source: 'Banks & Salapatek 1978' },
  { month: 2, cyclesPerDegree: 2.8, source: 'Banks & Salapatek 1978' },
  { month: 3, cyclesPerDegree: 4.0, source: 'Banks & Salapatek 1978' },
  { month: 6, cyclesPerDegree: 8.0, source: 'Interpolated within Leat et al. first-year range' },
  { month: 9, cyclesPerDegree: 10.5, source: 'Interpolated within Leat et al. first-year range' },
  { month: 12, cyclesPerDegree: 12.0, source: 'Upper first-year value cited by Leat et al. 2009' },
];

export const stages: Stage[] = [
  {
    min: 0,
    max: 1.5,
    title: 'Newborn vision',
    fact: 'Newborns have very low acuity and contrast sensitivity. Close, high-contrast faces are much easier than distant detail.',
  },
  {
    min: 1.5,
    max: 3.5,
    title: 'Learning to focus and track',
    fact: 'Acuity and contrast improve quickly. Early studies measured cutoff acuity around 2.4–4 cycles/degree from 1–3 months.',
  },
  {
    min: 3.5,
    max: 6.5,
    title: 'Color and depth come online',
    fact: 'Red–green color mechanisms develop first, blue–yellow follows weeks later, and color is much more useful by around 6 months.',
  },
  {
    min: 6.5,
    max: 8.5,
    title: 'Recognizing and reaching',
    fact: 'Vision increasingly supports recognition and reaching, but fine detail and contrast sensitivity are still below adult levels.',
  },
  {
    min: 8.5,
    max: 12.1,
    title: 'Almost toddler eyes',
    fact: 'By 9–12 months babies see far more detail, though research still places first-year acuity below adult-like values.',
  },
];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function interpolateAnchorsLinear(age: number, anchors: AcuityAnchor[]): AcuityAnchor {
  let left = anchors[0];
  let right = anchors[anchors.length - 1];

  for (let i = 0; i < anchors.length - 1; i += 1) {
    const current = anchors[i];
    const next = anchors[i + 1];
    if (age >= current.month && age <= next.month) {
      left = current;
      right = next;
      break;
    }
  }

  const span = right.month - left.month || 1;
  const t = clamp01((age - left.month) / span);
  return {
    month: age,
    cyclesPerDegree: lerp(left.cyclesPerDegree, right.cyclesPerDegree, t),
    source: left.source === right.source ? left.source : `${left.source}; ${right.source}`,
  };
}

function interpolateAnchorsLog(age: number, anchors: AcuityAnchor[]): AcuityAnchor {
  let left = anchors[0];
  let right = anchors[anchors.length - 1];

  for (let i = 0; i < anchors.length - 1; i += 1) {
    const current = anchors[i];
    const next = anchors[i + 1];
    if (age >= current.month && age <= next.month) {
      left = current;
      right = next;
      break;
    }
  }

  const span = right.month - left.month || 1;
  const t = clamp01((age - left.month) / span);
  const cyclesPerDegree = Math.exp(Math.log(left.cyclesPerDegree) + t * (Math.log(right.cyclesPerDegree) - Math.log(left.cyclesPerDegree)));

  return {
    month: age,
    cyclesPerDegree,
    source: left.source === right.source ? left.source : `${left.source}; ${right.source}`,
  };
}

function distanceAcuityMultiplier(ageMonths: number, distanceMode: DistanceMode): number {
  const newbornDistanceSensitivity = 1 - smoothstep(3, 8, ageMonths);
  const multiplier = distanceMode === 'near' ? 1 : distanceMode === 'room' ? 0.68 : 0.42;
  return lerp(1, multiplier, newbornDistanceSensitivity);
}

function gaussianSigmaFromCyclesPerDegree(cyclesPerDegree: number): number {
  const assumedPixelsPerDegreeAt720p = 22;
  const cutoffCyclesPerPixel = clamp01(cyclesPerDegree / assumedPixelsPerDegreeAt720p);
  // Keep the cutoff below the pixel grid's Nyquist limit (0.5 cycles/pixel).
  const safeCutoff = Math.max(0.045, Math.min(0.45, cutoffCyclesPerPixel));
  const tau = 0.1;
  const sigma = Math.sqrt(-Math.log(tau) / (2 * Math.PI * Math.PI * safeCutoff * safeCutoff));
  return Math.min(18, Math.max(0.45, sigma));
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
  const t = clamp01((safeAge - left.month) / span);

  return {
    blur: lerp(left.blur, right.blur, t),
    contrast: lerp(left.contrast, right.contrast, t),
    gray: lerp(left.gray, right.gray, t),
    saturation: lerp(left.saturation, right.saturation, t),
    alpha: lerp(left.alpha, right.alpha, t),
  };
}

export function visionProfileForAge(age: number, distanceMode: DistanceMode = 'near'): InfantVisionProfile {
  const ageMonths = clampAge(age);
  const adultCyclesPerDegree = 30;
  const acuityAnchor = interpolateAnchorsLinear(ageMonths, acuityAnchors);
  const effectiveCyclesPerDegree = acuityAnchor.cyclesPerDegree * distanceAcuityMultiplier(ageMonths, distanceMode);
  const acuity = clamp01(effectiveCyclesPerDegree / adultCyclesPerDegree);

  const blurPxAt720p = 0.75 + 17.5 * (1 - acuity) ** 1.35;
  const detailMix = clamp01(0.02 + 0.98 * acuity ** 0.72);
  const contrast = clamp01(0.16 + 0.78 * smoothstep(0, 12, ageMonths) + 0.08 * acuity);
  const lowFrequencyBoost = 0.15 + 0.35 * (1 - smoothstep(0, 6, ageMonths));
  const redGreenGain = clamp01(0.16 + 0.84 * smoothstep(0.3, 3, ageMonths));
  const blueYellowGain = clamp01(0.04 + 0.96 * smoothstep(1.2, 4.5, ageMonths));
  const saturation = clamp01(0.1 + 0.88 * smoothstep(0.5, 6, ageMonths));
  const newbornness = 1 - smoothstep(0, 7, ageMonths);

  return {
    ageMonths,
    distanceMode,
    cyclesPerDegree: acuityAnchor.cyclesPerDegree,
    effectiveCyclesPerDegree,
    adultCyclesPerDegree,
    acuity,
    blurPxAt720p,
    detailMix,
    lowFrequencyBoost,
    contrast,
    saturation,
    redGreenGain,
    blueYellowGain,
    veilingLight: 0.28 * newbornness,
    peripheralFalloff: 0.3 * newbornness,
    noise: 6.5 * newbornness,
    modelNote: `${effectiveCyclesPerDegree.toFixed(1)} cpd effective acuity; ${distanceMode === 'near' ? 'close sweet spot' : `${distanceMode} distance penalty`} applied.`,
    citationNote: 'Acuity: Leat et al. 2009; Banks & Salapatek 1978. Color: Skelton et al. 2022. Sources saved in /papers.',
  };
}

export function scientificVisionProfileForAge(age: number, distanceMode: DistanceMode = 'near'): InfantVisionProfile {
  const ageMonths = clampAge(age);
  const adultCyclesPerDegree = 30;
  const acuityAnchor = interpolateAnchorsLog(ageMonths, acuityAnchors);
  const effectiveCyclesPerDegree = acuityAnchor.cyclesPerDegree * distanceAcuityMultiplier(ageMonths, distanceMode);
  const acuity = clamp01(effectiveCyclesPerDegree / adultCyclesPerDegree);
  const newbornness = 1 - smoothstep(0, 5.5, ageMonths);

  return {
    ageMonths,
    distanceMode,
    cyclesPerDegree: acuityAnchor.cyclesPerDegree,
    effectiveCyclesPerDegree,
    adultCyclesPerDegree,
    acuity,
    blurPxAt720p: gaussianSigmaFromCyclesPerDegree(effectiveCyclesPerDegree),
    detailMix: clamp01(0.08 + 0.9 * acuity ** 0.9),
    lowFrequencyBoost: 0.08 + 0.16 * (1 - smoothstep(0, 4, ageMonths)),
    contrast: clamp01(0.28 + 0.58 * smoothstep(0, 10, ageMonths) + 0.06 * acuity),
    saturation: clamp01(0.12 + 0.8 * smoothstep(0.5, 6, ageMonths)),
    redGreenGain: clamp01(0.18 + 0.82 * smoothstep(0.25, 3, ageMonths)),
    blueYellowGain: clamp01(0.03 + 0.9 * smoothstep(1.0, 4.5, ageMonths)),
    veilingLight: 0.12 * newbornness,
    peripheralFalloff: 0.04 * newbornness,
    noise: 0,
    modelNote: `${effectiveCyclesPerDegree.toFixed(1)} cpd effective acuity with log-space interpolation and Gaussian cutoff mapping; ${distanceMode} distance assumption active.`,
    citationNote: 'Scientific V2 uses the saved Leat/Banks/Skelton source set and labels remaining formula choices as research-informed approximation.',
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

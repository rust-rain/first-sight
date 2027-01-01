export type ScienceFormula = {
  title: string;
  formula: string;
  explanation: string;
};

export type ScienceReference = {
  title: string;
  url: string;
  usedFor: string;
};

export const scienceFormulas: ScienceFormula[] = [
  {
    title: 'Log-space acuity growth',
    formula: 'cpd(a) = exp(ln(c0) + u * (ln(c1) - ln(c0)))',
    explanation:
      'Visual acuity improves in multiplicative steps across early infancy, so the research-based model interpolates between age anchors (1.0 cpd at birth to 12.0 cpd at 12 months) in log space.',
  },
  {
    title: 'Acuity-to-blur mapping',
    formula: 'sigma = sqrt(-ln(0.1) / (2 * pi^2 * f_c^2))',
    explanation:
      'Converts effective acuity into a Gaussian blur radius using an assumed 22 px/deg at 720p (10% contrast remaining at the cutoff frequency), scaled to the preview height.',
  },
  {
    title: 'Distance weighting (simplified)',
    formula: 'cpd_eff = cpd(a) * lerp(1, m_dist, 1 - smoothstep(3, 8, a))',
    explanation:
      'Close faces take up more of a newborn\'s field of view than distant rooms. Because a phone camera does not measure true depth, the app applies a simplified multiplier (1.0 near, 0.68 room, 0.42 far) that fades out between 3 and 8 months.',
  },
  {
    title: 'Staged color channels (simplified)',
    formula: 'red-green: 0.25–3 mo · blue-yellow: 1.0–4.5 mo · saturation: 0.5–6 mo',
    explanation:
      'Smooth engineering curves anchored to research milestones (red–green matures before blue–yellow, trichromacy around 3 months), computed directly in display sRGB rather than linear or LMS color space.',
  },
];

export const scienceReferences: ScienceReference[] = [
  {
    title: 'Leat, Yadav & Irving (2009) — Development of Visual Acuity and Contrast Sensitivity in Children',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3972638/',
    usedFor: 'Newborn (~1 cpd) to 1-year (2.6–12 cpd) acuity range and ~30 cpd adult grating acuity reference (DOI: 10.3921/joptom.2009.19).',
  },
  {
    title: 'Banks & Salapatek (1978) — Acuity and contrast sensitivity in 1-, 2-, and 3-month-old human infants',
    url: 'https://pubmed.ncbi.nlm.nih.gov/640783/',
    usedFor: 'Cutoff acuity anchors at 1, 2, and 3 months (2.4, 2.8, and 4.0 cpd).',
  },
  {
    title: 'Norcia, Tyler & Hamer (1990) — Development of contrast sensitivity in the human infant',
    url: 'https://pubmed.ncbi.nlm.nih.gov/2247957/',
    usedFor: 'Rapid low-frequency contrast sensitivity gains in the first 9 weeks followed by slower high-frequency maturation.',
  },
  {
    title: 'Skelton, Maule & Franklin (2022) — Infant color perception: Insight into perceptual development',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9314692/',
    usedFor: 'Poor newborn color detection, red–green developing before blue–yellow (4–8 weeks later), trichromacy by ~3 months, and continued immaturity of saturation thresholds.',
  },
  {
    title: 'American Academy of Ophthalmology (AAO) — Vision Development: Newborn to 12 Months',
    url: 'https://www.aao.org/eye-health/tips-prevention/baby-vision-development-first-year',
    usedFor: 'Newborn bright-light sensitivity, intact peripheral awareness (why the default simulation avoids a dark vignette), and early focus on nearby objects.',
  },
  {
    title: 'American Optometric Association (AOA) — Infant Vision: Birth to 24 Months of Age',
    url: 'https://www.aoa.org/healthy-eyes/eye-health-for-life/infant-vision',
    usedFor: 'Newborn primary focus range of 8–10 inches (~20–25 cm) and first-year visual milestones.',
  },
];

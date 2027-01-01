export const scienceFormulas = [
  {
    title: 'Log-space acuity interpolation',
    formula: 'cpd(a) = exp(ln(c0) + u * (ln(c1) - ln(c0)))',
    explanation:
      'Visual acuity grows more plausibly in multiplicative steps than in a flat linear ramp, so Scientific V2 interpolates the age anchors in log space.',
  },
  {
    title: 'Display-calibrated blur approximation',
    formula: 'sigma = sqrt(-ln(tau) / (2 * pi^2 * f_c^2))',
    explanation:
      'Scientific V2 maps an age-dependent acuity cutoff to Gaussian blur strength instead of only using a hand-tuned blur curve.',
  },
  {
    title: 'Distance assumption',
    formula: 'cpd_effective = cpd(age) * (D_ref / D_scene)',
    explanation:
      'Near faces appear larger in angular terms, so early infant vision can make more sense at feeding distance than across a room.',
  },
];

export const scienceReferences = [
  {
    title: 'Leat, Yadav & Irving (2009) — Development of Visual Acuity and Contrast Sensitivity in Children',
    url: 'https://pubmed.ncbi.nlm.nih.gov/19798113/',
    usedFor: 'First-year acuity range and contrast development context.',
  },
  {
    title: 'Banks & Salapatek (1978) — Acuity and contrast sensitivity in 1-, 2-, and 3-month-old human infants',
    url: 'https://pubmed.ncbi.nlm.nih.gov/640783/',
    usedFor: '1m / 2m / 3m acuity anchors used in the simulation.',
  },
  {
    title: 'Skelton, Maule & Franklin (2022) — Infant color perception: Insight into perceptual development',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9314692/',
    usedFor: 'Red–green earlier, blue–yellow later, richer color by ~3–6 months.',
  },
  {
    title: 'American Academy of Ophthalmology — Vision Development: Newborn to 12 Months',
    url: 'https://www.aao.org/eye-health/tips-prevention/baby-vision-development-first-year',
    usedFor: 'Clinical context for near viewing and early visual development.',
  },
];

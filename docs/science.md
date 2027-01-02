# How First Sight Models Infant Vision

First Sight is a **research-informed educational approximation**, not a clinical simulator or medical tool. Nobody can render the exact subjective experience of one specific baby. This page explains what the app models, which sources support each idea, and where we use simplified engineering choices.

## At a glance

| Aspect | What First Sight does (default view) | Basis |
| --- | --- | --- |
| **Visual sharpness (acuity)** | Starts at **1.0 cpd** at birth, rises through **2.4 / 2.8 / 4.0 cpd** at 1–3 months, **8.0 cpd** at 6 months, **10.5 cpd** at 9 months, and **12.0 cpd** at 12 months (compared with an adult reference of **30 cpd**). Interpolates between anchors in log space. | Direct anchors from Leat et al. (2009) and Banks & Salapatek (1978). **Simplification:** 6m and 9m values are interpolated inside the first-year range, and log-space interpolation is our modeling choice. |
| **Blur from acuity** | Converts effective cycles per degree into a Gaussian blur radius using `sigma = sqrt(-ln(0.1) / (2 * pi^2 * f_c^2))`, assuming **10% contrast** remains at the cutoff frequency and **22 px/deg** at 720p preview height. | Optical MTF math (standard signal processing). **Simplification:** A phone camera does not measure real display size, camera FOV, or viewing distance, so `22 px/deg` is a fixed assumption. |
| **Contrast development** | Keeps low-frequency shapes stronger than fine high-frequency detail (two-band luminance blend), paired with a smooth global contrast gain from ~0.28 at birth upward. | Directionally grounded in Norcia et al. (1990) and Banks & Salapatek (1978). **Simplification:** Real infant contrast sensitivity varies continuously by spatial frequency (a full CSF), not as a two-band blend plus scalar contrast. |
| **Color maturation** | Separate smooth ramps for **red–green** (0.25–3 months), **blue–yellow** (1.0–4.5 months), and overall **saturation** (0.5–6 months). | Milestone order from Skelton et al. (2022): newborns can detect large, highly saturated colors (red better than blue), red–green develops before blue–yellow (~4–8 weeks later), and trichromacy appears around 3 months. **Simplification:** The newborn red-green gain, extra boost for highly saturated red, and all curve shapes are hand-tuned engineering choices, not measured detection thresholds. The extra boost fades into the existing color curve by three months. The base gains are multiplied by overall saturation, with the extra red boost added in display sRGB rather than modeled in linear RGB or LMS cone-opponent space; the model does not explicitly simulate stimulus size or individual variation. |
| **Viewing distance** | Three presets (`near`: 1.0, `room`: 0.68, `far`: 0.42) blended smoothly back to 1.0 between 3 and 8 months. | Grounded in AOA (primary newborn focus 8–10 in / ~20–25 cm) and AAO (early interest in very close objects). **Simplification:** Real optics scale by angular size (`D_ref / D_scene`), not a preset multiplier; we use presets because a single phone camera has no depth map. |
| **Bright-light glare** | Very mild radial and highlight glare (`veilingLight` peaking at 0.12 at birth, fading by 5.5 months). | Qualitatively motivated by AAO (newborns are sensitive to bright light). **Simplification:** Not quantitatively measured; kept subtle to avoid washing out normal scenes. |
| **Peripheral vision & noise** | **No added noise** and **no strong dark vignette** in the default research-based view (only an unused 0.04 `peripheralFalloff` field exists in the profile and is not rendered by the research-based renderer). | AAO notes newborns can detect objects to the side with peripheral vision while central vision matures. Noise is unsupported by reviewed sources. |

## About the "Simple" comparison view

The optional **Simple** view preserves our earlier prototype renderer so visitors can compare it side by side with the default **Research-based** view. It uses linear acuity interpolation, a hand-tuned blur curve, stronger haze, a darker edge vignette, and subtle animated grain. Those extra haze, vignette, and grain effects are **not** strongly supported by the reviewed literature; see the [2026-06-27 research audit](2026-06-27-infant-vision-filter-research-report.md) for details.

## What First Sight does not claim

- It is not a medical device, eye exam, or diagnostic tool.
- Every baby develops at a slightly different pace; group averages cannot describe one child.
- It does not simulate eye alignment (strabismus), focusing lag (accommodation), binocular depth perception, motion sensitivity, or brightness adaptation.
- It does not reach true adult vision at 12 months: research shows acuity and contrast sensitivity keep maturing well into childhood, and color saturation thresholds continue maturing into adolescence.

## Verified sources

All URLs below were opened and checked directly (see source notes in [`papers/`](../papers/README.md)):

1. **Leat, Yadav & Irving (2009)** — *Development of Visual Acuity and Contrast Sensitivity in Children*. *Journal of Optometry*, 2(1):19–26. DOI: `10.3921/joptom.2009.19`. Open access: [PMC3972638](https://pmc.ncbi.nlm.nih.gov/articles/PMC3972638/).
2. **Banks & Salapatek (1978)** — *Acuity and contrast sensitivity in 1-, 2-, and 3-month-old human infants*. *Investigative Ophthalmology & Visual Science*, 17(4):361–365. [PMID: 640783](https://pubmed.ncbi.nlm.nih.gov/640783/).
3. **Norcia, Tyler & Hamer (1990)** — *Development of contrast sensitivity in the human infant*. *Vision Research*, 30(10):1475–1486. DOI: `10.1016/0042-6989(90)90028-J`. [PMID: 2247957](https://pubmed.ncbi.nlm.nih.gov/2247957/).
4. **Skelton, Maule & Franklin (2022)** — *Infant color perception: Insight into perceptual development*. *Child Development Perspectives*, 16(2):90–95. DOI: `10.1111/cdep.12447`. Open access: [PMC9314692](https://pmc.ncbi.nlm.nih.gov/articles/PMC9314692/).
5. **American Academy of Ophthalmology (AAO)** — [Vision Development: Newborn to 12 Months](https://www.aao.org/eye-health/tips-prevention/baby-vision-development-first-year).
6. **American Optometric Association (AOA)** — [Infant Vision: Birth to 24 Months of Age](https://www.aoa.org/healthy-eyes/eye-health-for-life/infant-vision).

*Product benchmark only (not used for formulas):* [Boston Children's Answers — BabySee](https://answers.childrenshospital.org/babysee/) (2015).

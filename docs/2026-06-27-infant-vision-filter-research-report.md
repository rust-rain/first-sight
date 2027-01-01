# Infant Vision Filter Research Report

_Date: 2026-06-27_

> **Note:** This report audited the earlier prototype (formerly named `pro-baby-eyes`) before the current research-based view was added. For a concise summary of what **First Sight** models today and where it simplifies, see [`docs/science.md`](science.md).

## Purpose

This report does **not** implement changes. It documents the most defensible research-backed way to model the current `pro-baby-eyes` filter, separates **direct literature findings** from **derived implementation formulas**, and audits the current code against that standard.

---

## Executive summary

The current implementation is already a solid **research-informed prototype**, but it is **not yet a scientifically tight simulation**.

### What is already directionally right

- Using **age-dependent visual acuity anchors in cycles/degree** is the correct foundation.
- Preserving **coarse low-frequency structure** while removing fine detail is directionally correct.
- Modeling **color as gradually emerging**, with **red-green earlier than blue-yellow**, is well supported.
- Treating **close viewing distance** as especially important for newborns is well supported.

### What is still too heuristic to present as “fully correct”

1. **Acuity → blur mapping** is currently hand-tuned, not geometrically derived.
2. **Contrast** is currently applied as a global slider, but the literature supports an **age-dependent spatial-frequency transfer function / CSF**, not just a global contrast reduction.
3. **Peripheral falloff / vignette** is weakly supported at best and may be misleading.
4. **Added noise** is not supported by the sources reviewed.
5. **Veiling light / warm haze** is only qualitatively motivated by newborn light sensitivity; the current constant haze is not evidence-based.
6. **Linear interpolation in cpd** is acceptable for a prototype, but **log-space interpolation** is more defensible.
7. **Color processing should ideally happen in linear RGB or LMS/opponent space**, not directly on display-encoded RGB.

### Bottom line

For a credible public claim, the honest wording is still:

> **research-informed educational approximation**

not

> **scientifically exact infant vision simulation**

If we want the strongest realistic version without overbuilding, the next target should be:

- **log-space acuity interpolation**
- **display-calibrated cpd → px conversion**
- **Gaussian / low-pass MTF derived from acuity**
- **age-dependent CSF attenuation instead of mostly global contrast**
- **remove or strongly reduce unsupported vignette/noise**
- **keep color maturation, but move it into a more principled color space**

---

## Source set used

### Primary / near-primary scientific sources

1. **Leat, Yadav & Irving (2009)** — _Development of Visual Acuity and Contrast Sensitivity in Children_  
   DOI: `10.3921/joptom.2009.19`  
   Link: https://doi.org/10.3921/joptom.2009.19  
   Open access: https://pmc.ncbi.nlm.nih.gov/articles/PMC3972638/

2. **Banks & Salapatek (1978)** — _Acuity and contrast sensitivity in 1-, 2-, and 3-month-old human infants_  
   PMID: `640783`  
   Local note: `papers/banks-salapatek-1978-acuity-contrast.md`

3. **Norcia, Tyler & Hamer (1990)** — _Development of contrast sensitivity in the human infant_  
   DOI: `10.1016/0042-6989(90)90028-J`  
   PubMed: `https://pubmed.ncbi.nlm.nih.gov/2247957/`

4. **Skelton, Maule & Franklin (2022)** — _Infant color perception: Insight into perceptual development_  
   DOI: `10.1111/cdep.12447`  
   PMCID: `PMC9314692`  
   Local note: `papers/skelton-maule-franklin-2022-infant-color-perception.md`

### Secondary / clinical context sources

5. **American Academy of Ophthalmology** — _Vision Development: Newborn to 12 Months_  
   `https://www.aao.org/eye-health/tips-prevention/baby-vision-development-first-year`

6. **American Optometric Association** — _Infant Vision: Birth to 24 Months of Age_  
   `https://www.aoa.org/healthy-eyes/eye-health-for-life/infant-vision`

### Product benchmark only

7. **Boston Children’s / BabySee overview**  
   `https://answers.childrenshospital.org/babysee/`  
   Use this as a benchmark/product reference, **not** as the scientific source of formulas.

---

## What the literature directly supports

## 1) Visual acuity should be modeled in cycles per degree (cpd)

This is the most important foundation.

### Direct findings

- Newborn acuity is roughly **~1 cpd**.  
  Source: Leat et al. review.
- By **1 month**: about **2.4 cpd**.  
- By **2 months**: about **2.8 cpd**.  
- By **3 months**: about **4.0 cpd**.  
  Source: Banks & Salapatek 1978.
- First-year values remain below adult levels, with one-year values in the literature roughly spanning **~2.6–12 cpd** depending on method/study.  
  Source: Leat et al. review.
- Adult-like grating acuity is around **30 cpd**.  
  Source: Leat et al. review.

### Interpretation

For a simulation app, **cpd is the right latent variable**. The UI should not start from “blur pixels”; it should start from **age → acuity/contrast model**, then derive image filtering from that.

---

## 2) Contrast sensitivity does not just improve globally; its shape changes with age

### Direct findings

From Norcia et al. (1990):

- Contrast sensitivity at **low spatial frequencies** improved rapidly from a threshold of about **7% contrast at 2–3 weeks** to about **0.5% at 9 weeks**.
- From **4 to 9 weeks**, overall contrast sensitivity increased by about **4–5× at all spatial frequencies**.
- **Beyond 9 weeks**, low-frequency sensitivity stayed relatively stable, while sensitivity at **higher spatial frequencies** kept improving.

From Banks & Salapatek (1978):

- 1–3 month infant CSFs already showed a **low-frequency fall-off** at 2 and 3 months.

### Interpretation

This matters a lot: infant vision is **not** well represented by only a global contrast slider.

The better model is:

- newborn / very early infant: **strong low-pass behavior**
- later infant: **low frequencies preserved**, high frequencies progressively recover
- by a few months: CSF becomes less crude, but still far from adult

So the correct implementation target is an **age-dependent spatial transfer function**, not just `contrast(x)`.

---

## 3) Color development is gradual and opponent-channel specific

### Direct findings

From Skelton et al. (2022):

- Neonates are **not monochrome**, but color detection is poor.
- Newborn color stimuli must be **large**, **highly saturated**, and **hue-dependent** to be detected.
- Neonates orient more reliably to **highly saturated red** than to blue under comparable conditions.
- The **red-green** mechanism develops first.
- The **blue-yellow** mechanism develops roughly **4–8 weeks later**.
- Infants are effectively **trichromatic by ~3 months**.
- By **6 months**, color perception is much more sophisticated.
- Even then, color sensitivity is **not fully adult-like**.

### Interpretation

The current general direction — weak color at birth, red-green earlier, blue-yellow later — is scientifically sound.

What the literature **does not** provide is a ready-made continuous formula from birth to 12 months. That must be **derived**, but it should be explicitly presented as a **model choice anchored to developmental milestones**, not as a direct measured equation from the paper.

---

## 4) Close viewing distance matters, especially for newborns

### Direct findings

Clinical guidance notes:

- **AOA:** newborns focus primarily on objects roughly **8–10 inches** / **20–25 cm** away (about the distance to a parent's face)
- **AAO:** newborns are mostly interested in very close objects, can detect objects to the side with peripheral vision while central vision matures, and are very sensitive to bright light

BabySee’s public description also emphasizes that **faces stand out strongly** even when the world is blurry.

### Interpretation

A simulation should absolutely include a **distance assumption**.

But the clean scientific statement is:

- infants do **not** magically get “better optics” at close range;
- rather, **angular size** becomes larger at close range, so coarse face structure falls into a more visible range.

That means the principled formulation is **angular-resolution based**, not a purely arbitrary per-distance multiplier.

---

## 5) Newborn light sensitivity is real, but not a license for a constant haze filter

### Direct findings

AAO notes:

- newborns are **very sensitive to bright light**
- pupils are initially small and retinal/visual pathways are immature

### Interpretation

This supports some **qualitative** treatment of glare / light discomfort in bright scenes.

It does **not** directly support a constant scene-wide beige veil in every frame.

A more defensible approach would be:

- no default haze in neutral scenes
- optional or luminance-triggered mild glare/flare in very bright scenes
- modest strength only

---

## 6) Peripheral falloff is not clearly supported by the reviewed sources

One reviewed clinical source explicitly says newborns can detect objects at the side with peripheral vision while central vision is still developing.

That means a strong dark peripheral vignette is **not supported by the material reviewed here** and may even be directionally misleading.

If we keep any peripheral effect, it should be framed as a **very weak attentional / foveation approximation**, not as a claim about infant peripheral blindness.

---

## Derived formulas for a defensible implementation

This section is the key engineering bridge: the papers do **not** give a plug-and-play mobile filter. So below are the formulas that are most defensible to implement.

## A) Age → acuity anchors

Use measured anchors where available and interpolate **in log space**.

### Recommended anchor table

| Age | cpd | Basis |
|---|---:|---|
| 0 mo | 1.0 | Leat review |
| 1 mo | 2.4 | Banks & Salapatek |
| 2 mo | 2.8 | Banks & Salapatek |
| 3 mo | 4.0 | Banks & Salapatek |
| 6 mo | 8–10 | conservative midpoint within review range |
| 9 mo | 10–12 | conservative interpolation |
| 12 mo | 12–16 | depends how conservative we want to be |

### Recommended interpolation

Let `a` be age in months and `(a0, c0)`, `(a1, c1)` the surrounding anchors.

```text
u = clamp((a - a0) / (a1 - a0), 0, 1)
cpd(a) = exp(ln(c0) + u * (ln(c1) - ln(c0)))
```

Why log interpolation?

- acuity growth is approximately multiplicative / octave-like in early infancy
- it avoids visually odd linear jumps in later interpolation
- it matches how spatial-frequency performance is usually reasoned about

---

## B) Convert cpd to pixels using display geometry

This is the biggest missing scientific step in the current implementation.

### Exact screen geometry route

If screen width in pixels is `W_px`, physical display width is `W_cm`, and viewing distance is `D_cm`:

```text
horizontal_FOV_deg = 2 * atan(W_cm / (2 * D_cm)) * 180 / pi
pixels_per_degree = W_px / horizontal_FOV_deg
```

Equivalent pixel-pitch form, with pixel pitch `p_cm`:

```text
pixels_per_degree = (2 * D_cm * tan(0.5 deg)) / p_cm
```

Then:

```text
cutoff_cycles_per_pixel = cpd / pixels_per_degree
```

This is the variable that should drive the optical low-pass filter.

### Practical fallback if exact calibration is unavailable

If exact screen size and viewing distance are not available, expose a calibrated assumption like:

- phone held at **30 cm**
- landscape preview width = actual screen CSS px × DPR

This is still better than a purely arbitrary blur curve because it keeps the math in angular units.

---

## C) Convert acuity cutoff into Gaussian blur via the Gaussian MTF

If the blur kernel is Gaussian with standard deviation `sigma` in pixels, its modulation transfer function is:

```text
MTF(f) = exp(-2 * pi^2 * sigma^2 * f^2)
```

where `f` is spatial frequency in **cycles/pixel**.

If we choose that the filter should attenuate to fraction `tau` at the infant cutoff frequency `f_c`, then:

```text
tau = exp(-2 * pi^2 * sigma^2 * f_c^2)
```

Solve for `sigma`:

```text
sigma = sqrt(-ln(tau) / (2 * pi^2 * f_c^2))
```

### Recommended design choice

Use:

```text
tau = 0.1
```

meaning only 10% contrast remains at the cutoff spatial frequency.

Then:

```text
sigma_px(age) = sqrt(-ln(0.1) / (2 * pi^2 * f_c(age)^2))
```

This is much more defensible than a hand-fitted power curve like:

```ts
0.75 + 17.5 * (1 - acuity) ** 1.35
```

because the Gaussian is now tied to **actual angular acuity**.

---

## D) Model contrast sensitivity as a transfer function, not only a scalar

The best practical route is to define an infant CSF and compare it against an adult CSF.

### Recommended transfer formulation

Let:

- `S_infant(f, a)` = infant contrast sensitivity at frequency `f` and age `a`
- `S_adult(f)` = adult contrast sensitivity

Then define the retained contrast at each frequency as:

```text
A(f, a) = min(1, S_infant(f, a) / S_adult(f))
```

The rendered image is then filtered in frequency space or via a multiscale approximation using `A(f, a)`.

### Practical infant CSF approximation

A workable first-order model:

```text
S_infant(f, a) = S0(a) * exp(-(f / fc(a))^beta(a))
```

where:

- `S0(a)` controls low-frequency sensitivity
- `fc(a)` is the frequency cutoff related to acuity
- `beta(a)` controls how sharp the roll-off is

### Suggested developmental constraints from the literature

- At **2–3 weeks**, low-frequency threshold ≈ `7%` → sensitivity ≈ `1 / 0.07 = 14.3`
- At **9 weeks**, low-frequency threshold ≈ `0.5%` → sensitivity ≈ `1 / 0.005 = 200`
- After ~9 weeks, keep low-frequency sensitivity near asymptote and continue increasing `fc(a)`

### If full frequency-domain filtering is too heavy

Use a multiscale image pyramid:

1. decompose image into low / mid / high frequency bands
2. apply age-dependent gains to each band
3. reconstruct

This is still much closer to the science than a single contrast knob.

---

## E) Color maturation formula

The science supports milestone anchors, not a unique closed-form equation. So the correct approach is to use a **derived smooth function** clearly labeled as such.

### Recommended implementation space

Prefer:

- **linear RGB + opponent transforms**, or
- **LMS / cone-opponent approximation**, or
- at minimum **linear RGB before channel operations**

Avoid doing all perceptual color maturation directly in gamma-encoded sRGB if scientific credibility matters.

### Recommended milestone-anchored gains

Let `a` be age in months.

Red-green gain:

```text
g_RG(a) = mix(g_RG_birth, 1.0, smoothstep(0.25, 3.0, a))
```

Blue-yellow gain:

```text
g_BY(a) = mix(g_BY_birth, 1.0, smoothstep(1.0, 4.5, a))
```

Global chromatic usefulness / saturation:

```text
g_sat(a) = mix(g_sat_birth, g_sat_6m, smoothstep(0.5, 6.0, a))
```

Reasonable starting values:

```text
g_RG_birth ≈ 0.10–0.20
g_BY_birth ≈ 0.00–0.08
g_sat_birth ≈ 0.10–0.20
g_sat_6m ≈ 0.85–0.95
```

These are **derived engineering parameters**, not direct measured constants from Skelton et al.

---

## F) Distance modeling

If manual distance mode remains in v1, it should represent **assumed scene distance**, not a mysterious penalty.

### Better conceptual model

For an assumed object distance `D_scene` and a reference distance `D_ref`:

```text
angular_scale_factor = D_ref / D_scene
```

Then the effective visible frequency limit for that scene becomes:

```text
cpd_effective = cpd(age) * angular_scale_factor
```

This is not perfect scene geometry, but it is physically interpretable.

### Recommended category definitions

- `near`: 20–30 cm
- `room`: ~1 m
- `far`: ~3 m+

And the UI text should say that the app is assuming those approximate distances.

---

## Audit of the current implementation

Code reviewed:

- `src/visionModel.ts`
- `src/main.ts`

## What is good and should largely stay

### 1) Research-backed cpd anchors exist

`src/visionModel.ts:56-69`

Good:

- newborn anchor at 1.0 cpd
- 1/2/3 month anchors from Banks & Salapatek
- adult reference at 30 cpd

This is the correct backbone.

### 2) Distance mode exists

`src/visionModel.ts:140-146`

Good direction:

- explicitly models the newborn close-range advantage
- keeps the feature user-understandable

### 3) Low-frequency structure is intentionally preserved

`src/main.ts:164-168`

Good direction:

- the `broadShapeSignal` term tries to keep coarse structure/faces visible
- that aligns with the general perceptual story and with BabySee’s public behavior

### 4) Color channels mature in the right order

`src/visionModel.ts:199-203` and `src/main.ts:170-180`

Good direction:

- red-green earlier
- blue-yellow later
- saturation increases gradually

That is aligned with the literature.

---

## What should be changed before claiming high scientific fidelity

### 1) Replace linear acuity interpolation with log interpolation

Current:

- `src/visionModel.ts:135`

Problem:

- linear interpolation in cpd is serviceable, but not the most defensible representation of early multiplicative growth.

Recommendation:

- interpolate `ln(cpd)` instead of `cpd`

Priority: **medium**

---

### 2) Replace heuristic blur curve with geometry-derived Gaussian sigma

Current:

- `src/visionModel.ts:191-194`

Problem:

- `blurPxAt720p = 0.75 + 17.5 * (1 - acuity)^1.35` is heuristic
- it is not traceable to angular display geometry or an optical transfer function

Recommendation:

- derive `pixels_per_degree`
- convert `cpd -> cycles/pixel`
- compute `sigma` from the Gaussian MTF equation above

Priority: **high**

---

### 3) Replace mostly global contrast reduction with age-dependent CSF attenuation

Current:

- `src/visionModel.ts:196-197`
- `src/main.ts:182-184`

Problem:

- current `contrast` is mainly a global scalar
- literature says infant contrast development is frequency-dependent

Recommendation:

- implement frequency-shaped attenuation (ideal)
- or at least a multiscale low/mid/high-band gain model (practical)

Priority: **very high**

---

### 4) Remove or heavily weaken peripheral vignette

Current:

- `src/visionModel.ts:221-222`
- `src/main.ts:156-158`
- `src/main.ts:223-235`

Problem:

- not well supported by reviewed sources
- could imply that peripheral vision is much darker/weaker than supported
- may actually conflict with the clinical statement that newborns can notice side/peripheral stimuli while central detail is immature

Recommendation:

- default: remove it
- if kept, reduce it drastically and label it as a stylized attentional approximation, not a vision fact

Priority: **high**

---

### 5) Remove added image noise

Current:

- `src/visionModel.ts:223`
- `src/main.ts:190-195`

Problem:

- the reviewed sources do not justify random sensor-like noise as a property of infant vision
- it makes the image look “damaged” rather than simply low-acuity / low-CSF

Recommendation:

- remove it unless a specific scientific justification is found

Priority: **high**

---

### 6) Make veiling light conditional, not constant

Current:

- `src/visionModel.ts:221`
- `src/main.ts:186-188`
- `src/main.ts:208-220`

Problem:

- newborn bright-light sensitivity is real
- but a constant warm veil in all scenes is not directly supported

Recommendation:

- either set this to near-zero by default
- or trigger it only in bright/high-luminance scenes as a mild glare term

Priority: **medium-high**

---

### 7) Perform color attenuation in a more principled color space

Current:

- `src/main.ts:170-180`

Problem:

- computations are performed directly on image RGB/luma in display space
- scientifically, this is a rough approximation

Recommendation:

- move to linear RGB first
- ideally apply an opponent transform before age-dependent gains

Priority: **medium**

---

### 8) Distance mode should map to assumed physical distances

Current:

- `src/visionModel.ts:140-145`

Problem:

- multipliers `1 / 0.68 / 0.42` are intuitive, but not directly interpretable as scene geometry

Recommendation:

- redefine modes as assumed physical distances
- derive the multiplier from angular size scaling

Priority: **medium**

---

## Recommended target wording for public release

Safe wording:

> This app is a **research-informed educational approximation** of how infant vision changes across the first year. It models age-related differences in visual acuity, contrast sensitivity, color perception, and the importance of close-range viewing. It is not a medical or diagnostic tool.

Avoid wording like:

- “exactly how your baby sees”
- “scientifically exact infant vision”
- “clinically accurate simulation”

unless the implementation is upgraded to calibrated geometry + CSF + stronger expert review.

---

## Recommended next change set (without overbuilding)

If the goal is the **best realistic version before publication**, this is the order I would recommend:

1. **Switch acuity interpolation to log-space**
2. **Derive blur from cpd via pixels-per-degree + Gaussian MTF**
3. **Replace global contrast with multiscale CSF-style attenuation**
4. **Remove noise**
5. **Remove or nearly remove vignette**
6. **Reduce veiling light unless scene brightness actually warrants it**
7. **Keep color maturation, but move it into linear/opponent space**
8. **Document all derived formulas directly in code comments and docs**

That would give a much stronger “scientifically serious but still practical” version.

---

## Final assessment of the current app

Right now the app is:

- **good enough to demo the concept**
- **better than a naive blur/grayscale toy**
- **already meaningfully research-informed**
- but **not yet rigorous enough to present as fully validated science**

My honest judgment:

> the current implementation is a **strong prototype / sweet-spot approximation**, but it still needs a more principled acuity-to-filter derivation and a frequency-shaped contrast model before we should feel fully comfortable presenting it as “really right.”

---

## References

- Leat SJ, Yadav NK, Irving EL. Development of visual acuity and contrast sensitivity in children. _J Optom._ 2009;2(1):19-26. doi:10.3921/joptom.2009.19.
- Banks MS, Salapatek P. Acuity and contrast sensitivity in 1-, 2-, and 3-month-old human infants. _Invest Ophthalmol Vis Sci._ 1978;17(4):361-365. PMID:640783.
- Norcia AM, Tyler CW, Hamer RD. Development of contrast sensitivity in the human infant. _Vision Res._ 1990;30(10):1475-1486. doi:10.1016/0042-6989(90)90028-J.
- Skelton AE, Maule J, Franklin A. Infant color perception: Insight into perceptual development. _Child Dev Perspect._ 2022;16(2):90-95. doi:10.1111/cdep.12447.
- American Academy of Ophthalmology. Vision Development: Newborn to 12 Months.
- American Optometric Association. Infant Vision: Birth to 24 Months of Age.
- Boston Children’s Answers. BabySee: Mobile app lets you see through an infant’s eyes.

# First Sight

**[Open First Sight on your phone →](https://rust-rain.github.io/first-sight/)**

**What does a baby actually see?** When our daughter was born, we really wanted to know. So I asked AI agents to search the research papers on infant vision and turn what they found into a small web app.

Point your phone camera at the world (or try the built-in example without a camera), slide from 0 to 12 months, and see roughly how it may look to a baby: soft and low in color at birth, clearer and richer month by month.

It is an educational approximation, not a medical or diagnostic tool. Nobody can show exactly what a particular baby sees.

| Newborn (0 mo) | 3 months | 6 months | 12 months |
| :---: | :---: | :---: | :---: |
| ![First Sight simulation at newborn (0 months)](docs/images/demo-0m.png) | ![First Sight simulation at 3 months](docs/images/demo-3m.png) | ![First Sight simulation at 6 months](docs/images/demo-6m.png) | ![First Sight simulation at 12 months](docs/images/demo-12m.png) |

*Example nursery-toys illustration made with AI for First Sight (no real photographs), rendered directly through the app's research-based simulation at close viewing distance.*

## What it does

- Live camera view (back camera by default, with a button to switch cameras), a 0–12 month age slider, quick month presets, and minus/plus step buttons (1 week per tap by default, with an option for 1 day, 3 days, 1 week, or 1 month — saved on your device)
- No camera needed: try the built-in example scene or pick any photo from your phone
- Research-based simulation by default, plus an optional side-by-side comparison with an earlier simple version
- Distance setting, because close faces fill more of a newborn's view than the far side of a room
- Capture and share or download a labeled snapshot
- Plain-language explanation of the model and sources right inside the app

Everything runs locally in your browser. There is no server, no tracking, and no uploads.

## What the research says

- **Sharpness:** very low at birth (~1 cycle per degree). It improves quickly during the first year, though it does not reach adult level (~30 cpd) by 12 months.
- **Contrast:** young babies need much stronger contrast, especially for fine detail; low-frequency shapes become visible earlier.
- **Color:** weak at birth, not pure black and white. Red and green develop first, blue and yellow 4–8 weeks later, and babies are trichromatic by around 3 months — though saturation sensitivity keeps maturing into adolescence.
- **Distance:** nearby faces (roughly 8–10 in / 20–25 cm) are easiest for a newborn to engage with.

Main sources:

- Leat, Yadav & Irving (2009), [Development of Visual Acuity and Contrast Sensitivity in Children](https://pmc.ncbi.nlm.nih.gov/articles/PMC3972638/) (DOI: `10.3921/joptom.2009.19`)
- Banks & Salapatek (1978), [Acuity and contrast sensitivity in 1-, 2-, and 3-month-old human infants](https://pubmed.ncbi.nlm.nih.gov/640783/)
- Norcia, Tyler & Hamer (1990), [Development of contrast sensitivity in the human infant](https://pubmed.ncbi.nlm.nih.gov/2247957/) (DOI: `10.1016/0042-6989(90)90028-J`)
- Skelton, Maule & Franklin (2022), [Infant color perception: Insight into perceptual development](https://pmc.ncbi.nlm.nih.gov/articles/PMC9314692/)

Read [docs/science.md](docs/science.md) for a one-page breakdown of what is grounded in papers and what is simplified, or browse [papers/](papers/README.md) and the earlier [research audit](docs/2026-06-27-infant-vision-filter-research-report.md).

## Run locally

You need [Node.js](https://nodejs.org).

```bash
npm install
npm run dev
```

Open the address it prints. To test on a phone over the same Wi-Fi, open the "Network" HTTPS address and accept the local certificate warning (mobile browsers require HTTPS for camera access).

## How it was made & contributing

I had the idea and tested the app. AI agents helped with the literature search, writing, and code. If you know the field and spot a mistake or have a better source, see [CONTRIBUTING.md](CONTRIBUTING.md) and open an issue.

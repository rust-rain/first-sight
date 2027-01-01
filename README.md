# Pro Baby Eyes

**What does a baby actually see?** When our daughter was born, we really wanted to know. So I asked AI agents to search the research papers on infant vision and turn what they found into a small web app.

Point your phone camera at the world, choose an age from 0 to 12 months, and see roughly how it may look to a baby: blurry and pale at birth, sharper and more colorful month by month.

It was a fun project, and the app works quite well. It is a prototype and an approximation. Nobody can show exactly what a particular baby sees, and this is not a medical or diagnostic tool.

## What it does

- Live camera view with an age slider from 0 to 12 months
- Two simulations: a first, simple one and "Scientific V2", which follows the research more closely
- Both next to each other for comparison
- Distance setting, because newborns see a face at feeding distance much better than the far side of a room
- Take a picture and share or save it
- A section in the app that explains the formulas and sources

The camera picture is processed in your browser. The app has no server and uploads nothing.

## What the research says

- **Sharpness:** very low at birth. It improves quickly during the first year but does not reach adult level by then.
- **Contrast:** young babies need much stronger contrast than adults.
- **Color:** weak at birth. Red and green develop first, blue and yellow a few weeks later. At around three months babies see all three basic colors, though not yet as finely as adults.
- **Distance:** close faces are the sweet spot for a newborn.

Main sources:

- Banks & Salapatek (1978), [Acuity and contrast sensitivity in 1-, 2-, and 3-month-old human infants](https://pubmed.ncbi.nlm.nih.gov/640783/)
- Norcia, Tyler & Hamer (1990), [Development of contrast sensitivity in the human infant](https://doi.org/10.1016/0042-6989(90)90028-J)
- Leat, Yadav & Irving (2009), [Development of Visual Acuity and Contrast Sensitivity in Children](https://doi.org/10.3921/joptom.2009.19)
- Skelton, Maule & Franklin (2022), [Infant color perception: Insight into perceptual development](https://pmc.ncbi.nlm.nih.gov/articles/PMC9314692/)

The full [research report](docs/2026-06-27-infant-vision-filter-research-report.md) also says which effects in the first simulation are poorly supported, such as the added noise and the darker edges.

## Try it

You need [Node.js](https://nodejs.org).

```bash
npm install
npm run dev
```

Open the address it prints. To use your phone, connect it to the same Wi-Fi and open the "Network" address. The browser warns about the certificate, because the app creates its own for local use; phones only allow camera access over HTTPS.

## How it was made

I had the idea and tested the app. AI agents did the literature search, the writing and the code. The notes and plans in [docs](docs) are their working papers, left as they were, partly in German. If you know the field and spot a mistake, please open an issue.

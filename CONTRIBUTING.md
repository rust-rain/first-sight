# Contributing to First Sight

Thanks for helping make **First Sight** clearer, more accurate, and easier for parents to use.

## Report a mistake or suggest a source

If you spot an inaccurate scientific claim, a broken link, or a better peer-reviewed study, please open a GitHub issue with:

1. **The claim or file** you are referring to (for example, a line in `docs/science.md` or text in the app).
2. **The source** — paper title, authors, year, and a working DOI, PubMed, or PMC link.
3. **Suggested wording** (a sentence or two is plenty).

## Code and copy guidelines

- Keep language plain and calm — no jargon or medical/diagnostic claims.
- Do not add tracking, analytics, external fonts, external scripts, or image uploads.
- Do not add real baby photos or personal data to the repository.
- Keep dependencies minimal; prefer simple browser APIs.

## Run locally

```bash
npm install
npm run dev
npm run build
```

Before opening a pull request, make sure `npm run build` passes and describe what you tested.

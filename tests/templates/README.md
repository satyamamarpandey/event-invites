# Template quality audit

Checks every template found in `src/templates/*/*.tsx`. A new template file is picked up automatically.

## Setup (once)

```
npm install
npx playwright install chromium firefox webkit
```

## Run

| Command | What it checks |
|---|---|
| `npm run audit:templates` / `test:templates` | everything below |
| `npm run test:template-responsive` | 6 container widths × 5 content scenarios per template, name typing, size restore, 9 app viewports |
| `npm run test:template-content` | editor labels per occasion, live preview, save, reload, published page (mocked API) |
| `npm run test:template-visual` | hero card against approved baselines |

Options: `--templates=balloon-pop,rajwada`, `--browser=firefox|webkit`, `--out=dir`. Opening animations: `node tests/templates/audit.mjs openers`.

Report: `test-results/template-audit/report.html`, with `results.json` and `results.csv`. The command exits 1 if any case fails.

## Visual baselines

Never written automatically. After reviewing a change: `node tests/templates/audit.mjs visual --update-baseline`, look at the PNGs in `tests/templates/baseline/`, then commit them. Baselines are per browser and depend on the operating system's font rendering, so create them on the machine (or CI image) that compares them.

## Safety and determinism

The harness (`tests/templates/harness.html`) is served by the Vite dev server only and is not part of the production build. No real records are touched: editor and published-page checks use a mocked API. Date and random numbers are fixed. Fonts come from Google Fonts, so the run needs network access.

## CI

```
npm ci
npx playwright install --with-deps chromium
npm run audit:templates
# upload test-results/ as an artifact
```

## Rules for templates

- Put name text in `.names .name`, headings in `.h-section` / `.h-item`: `src/invite/autofit.ts` fits them. Do not set `overflow-wrap: anywhere` or `word-break: break-all` on names.
- Occasion wording lives in `shared/fields.ts`, not in components.

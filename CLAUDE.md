# present — project guide

The Institute's presentation layer: chart recipes, the chart frame, text slides. Svelte 5 components, TypeScript, imported by apps as source. `README.md` says what is here and how apps use it; read it first.

Two guides apply:

- **This file**: the rules of this repository.
- **The design kit guide**, `node_modules/@artificiality/design-kit/CLAUDE.md`, and its chart style guide, `node_modules/@artificiality/design-kit/docs/charts.md`. The kit decides how a chart looks; this package draws it. Read the chart style guide before changing any recipe.

## The people you're working with

Dave and Helen, co-directors of the Institute. Dave is relatively new to coding. Explain what you're doing and why in plain language, prefer one clear way over a menu, keep structures simple, and run the checks yourself after changes.

## Rules

- **What belongs here: anything that turns prepared content into something a person sees. It never reads files, fetches data, or knows where the content came from.** No file formats, no parsers, no pipelines, no editing screens, no export. Those stay in the app. If a change needs an import from an app, the change belongs in the app.
- **Several apps install this at pinned versions.** The Oregon AI Index publishes from it. A change here changes nothing anywhere until an app bumps its pin, and then it changes every chart in that app. So: never change what a recipe draws as a side effect of another change; say every visible change in `CHANGELOG.md`; raise the version.
- **Recipes name chart roles, never hexes and never palette slots.** Every colour and font comes from `src/palette.ts`, whose values are the kit's `--chart-*` roles. A new colour need is a new role in the kit (`css/charts.css`), then a line in `palette.ts`.
- **No Tailwind classes in components.** An app's Tailwind does not scan installed packages, so a utility class used only here silently does nothing there. Write the kit's variables inline (`style="color:var(--ink-500); font-family:var(--font-ui);"`). The `chart-frame-*` classes are the exception: the kit's stylesheet defines them.
- **An SVG carries its own styling**, as attributes on its shapes (`fill`, `stroke`, `font-family`), not as classes. Apps export frames as standalone SVG, PNG and PDF, and rasterize slides; a class-styled shape exports as solid black. Never name a class `label`: the kit's global `.label` will apply to it.
- **Hedvig Letters Serif is never bold or italic.** Headlines are Hedvig at weight 400; emphasis is Literata italic.
- **Nothing here is about one publication.** A name, a subject, a licence come from `setPublication`. The Index-isms that remain are listed in the README; do not add to them.
- **The preview page is the test.** `preview/` draws every recipe and slide from illustrative data. A new recipe, a new prop or a new slide gets a place on it in the same change. Look at it, at the page frame and the share frames, before saying a change works.

## Commands

```bash
npm install
npm run preview   # the preview page
npm run check     # after changes
npm run build     # before pushing
```

## Releasing

Raise `version` in `package.json`, add the entry to `CHANGELOG.md`, merge to `main`, tag `vX.Y.Z`. Then bump the pin in each app that should take it and run that app's own checks: for the Index, `npm run check`, `npm run build` and a re-render of its frames, which must change only where the changelog says they will.

# Changelog

## 0.1.1 — 2026-11-12

- **Fixed: a text slide's list had no bullets.** An app's CSS reset removes list markers, and the slide did not ask for them back. Bulleted lists now show a bullet in the emphasis colour, and numbered lists their numbers. **This is a visible change:** every text slide with a list in every deck will be redrawn with markers when an app takes this version. Charts are not affected.
- `ChartFrame` no longer requires a `chartId`. A chart on a slide or a post has none, and the source line then carries the sources and the publication alone. Found when the studio first drew a chart with the package.

## 0.1.0 — 2026-11-11

The package leaves the Oregon AI Index (`packages/present/`, with its history) and becomes a repository of its own, so the Index and the studio draw from one chart system. What the Index's charts and deck look like does not change.

- Renamed `@oregon-ai-index/present` to `@artificiality/present`.
- The chart roles (`--chart-*`) and the chart style guide moved to the design kit, version 1.1.0, which this package now expects.
- `Chart`: draws a definition at a frame (the recipe and that frame's geometry). It was `ChartView` in the Index's site.
- `setPublication({ name, license, subject })`: the credit on the source line and the subject of a rank strip are declared by the app. The source line no longer says "Oregon AI Index" by itself.
- `rowsFromTable`: a plain table to rows, for charts on slides and posts.
- Components no longer use Tailwind classes; colours and type are the kit's variables, inline. An app's Tailwind does not scan installed packages.
- A preview page (`npm run preview`) that draws every recipe and the text slides.

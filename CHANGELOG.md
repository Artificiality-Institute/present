# Changelog

## 0.2.2 — 2026-11-14

A ranked bar with a handful of bars is a comparison of groups, not a ranking of peers, and was drawn as if it were one. **Visible changes, ranked bars only:**

- **With four bars or fewer, the emphasised bar no longer says its rank** ("2nd of 2"). With more it does, as before. A definition can decide either way with `emphasis.rank: true | false`.
- **With eight bars or fewer, every bar prints its value**, not only the first, the last and the emphasised one.
- **Percentages that are all whole numbers are printed as the source printed them**: "63%", not "63.0". A chart with any fractional value is drawn exactly as before.
- A ranked bar with more than eight bars and fractional values, which is every ranking of states or countries, does not change.

## 0.2.1 — 2026-11-14

- **Fixed: a big number with a long unit ran into the next number.** A unit the package has no sign for is written out after the numeral ("42 percent of respondents"), and the numeral's size allowed room for a short one only. The size now allows for the unit's real length. **Visible change:** only big numbers whose unit is longer than about a dozen characters are redrawn, smaller; a big number with "%", "jobs" or no unit is drawn exactly as before.
- The preview page gains that case.
- **A rank strip names its own place.** A chart definition may carry `emphasis.geo` (for example `US-OR`), the place whose rank the strip draws. Until now that came only from the publication's `subject`, so the same chart would have ranked a different place in a different publication. `emphasis.geo` wins when present; a definition without it is drawn exactly as before (the publication's `subject`, then the old default). Nothing an app already draws changes.

## 0.2.0 — 2026-11-13

Two new recipes, made for the certification workbook and the workshop workbooks that follow it. Nothing an app already draws changes: no existing recipe, role or prop was touched.

- **`DivergingRange`**: for each row, how far something falls and how far it rises, from a shared zero line. Each side is a range, `[firm, furthest]`: the solid bar is the change the evidence is firm about, the pale bar how far it may go, and the value reads "up to −10%", "−10%" or "−15 to −25%". A fall is drawn in `--chart-negative`, a rise in `--chart-positive` (the sign is the message), a change that happens either way in context gray. The two sides are named above the zero line and each side's sentence sits under the chart in its colour, so there is no legend. Pass one `domain` to every panel of a set so their bars compare.
- **`Radar`**: scores on three to eight spokes that share one scale. Without `values` it is a blank to mark by hand: every ring numbered on every spoke and a dot at every crossing. With `values` the shape is drawn in the emphasis colour.
- `palette.ts` gains `POS` and `NEG`, the kit's `--chart-positive` and `--chart-negative` roles (design kit 1.1.0 already defines them).
- `RangeRow`, the row type of `DivergingRange`, is exported from the package.
- Both recipes are on the preview page, at the page width and the 170 mm print width.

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

# present

The Institute's presentation layer: the code that turns prepared content into something a person sees, at a given size, in the house style. Today that is charts and the first deck slides. Every Institute project that shows a chart installs this package beside the design kit, so a chart in a report, a talk, a social post and a workbook is the same chart.

It began as `packages/present/` in the Oregon AI Index and moved here on 2026-11-11, with its history, when the studio became its second user.

## What belongs here, and what does not

**The rule: `present` holds anything that turns prepared content into something a person sees. It never reads files, fetches data, or knows where the content came from.**

| Layer | Repository | Holds | Changes |
|---|---|---|---|
| The look | `design-kit` (public) | Palette, type, logos, the chart roles (`css/charts.css`) and the chart style guide (`docs/charts.md`) | Rarely |
| The drawing | `present` (this one, private) | Chart recipes, the chart frame, chart state, text slides, deck steps | Often |
| The content | each app | Its data, its file formats and their readers, its screens | Daily |

Each layer installs the one above it at a pinned version. An app's data, lineage, file formats, editing screens, export and printing stay in the app.

## What is in it

| Path | What |
|---|---|
| `src/recipes/` | The chart recipes. Twelve are drawn from indicator rows: `RankedBar`, `Line`, `SmallMultiples`, `RankStrip`, `BigNumber`, `StackedBar`, `Slope`, `Waves`, `BarTable` (a table with a thin bar in every cell: the form for more numbers than three big numbers can hold), `PairedDots` (two readings for each of several things: a before and after, or two groups), `Scatter` (two measures set against each other, a dot for each thing) and `TileMap` (the states as a grid of equal squares, shaded by value). A line and a ranked bar can also draw a range around a value (a margin, an interval). Five take their own data and are used directly, like a plain-table chart: `DivergingRange` (a fall and a rise from one zero line, each a firm part and a possible part), `Radar` (scores on a few spokes, a blank to mark by hand as a workbook needs, or several outlines to compare) `ShiftStack` (where each row stands, and what each of a few causes adds in one future and takes away in another), `Timeline` (dated events on a time axis, a row for each kind) and `Flow` (money moving from those who pay to those who are paid). Each is an SVG; each answers the pointer the same way |
| `src/Chart.svelte` | Draws a chart definition at a frame: picks the recipe and gives it that frame's geometry |
| `src/frames/` | `ChartFrame` (headline, subtitle, chart, source line, at each frame's size; a frame of a fixed size measures the room its words leave and the chart is drawn in it, `room.ts`; the `tile` frame is the chart alone, for a card in a list whose page prints the headline), `SourceLine`, `Tooltip` |
| `src/state.ts` | The explore state of a chart (period, range, entities), its URL form, and which rows it selects |
| `src/table.ts` | `rowsFromTable`: a plain table to rows, for a chart on a slide or a post |
| `src/publication.ts` | `setPublication`: an app declares its name, licence and subject once |
| `src/slides/`, `src/deck.ts` | Text slides (title, section, quote, number, text) and the steps of a deck |
| `src/types.ts` | The vocabulary: `ChartDefinition`, `Row`, `Lineage`, `Frame`, `Recipe` |
| `src/palette.ts` | The colours and fonts recipes may use, each one a chart role from the kit |
| `preview/` | A page that draws every recipe and slide. The living reference, and the check before a release |

## Using it

Install it beside the design kit (version 1.1.0 or later, which carries the chart roles):

```bash
npm install git+https://github.com/Artificiality-Institute/present.git#v0.1.1
```

Declare the publication once, in the app's root layout:

```svelte
<script lang="ts">
	import { setPublication } from '@artificiality/present';
	setPublication({ name: 'Oregon AI Index', subject: 'US-OR' });
</script>
```

Draw a chart from a definition and its rows, as the Index does:

```svelte
<script lang="ts">
	import { Chart, ChartFrame, defaultState, selectRows } from '@artificiality/present';
	let { def, rows, lineage } = $props();
	const shown = $derived(selectRows(def, rows, defaultState(def)));
</script>

<ChartFrame frame="slide" headline={def.claim} subtitle={def.subtitle} {lineage} chartId={def.id} mark="/assets/logo-wordmark-black.png">
	<Chart {def} rows={shown} frame="slide" />
</ChartFrame>
```

Or from a plain table, for a slide or a post:

```svelte
<script lang="ts">
	import { RankedBar, rowsFromTable } from '@artificiality/present';
	const rows = rowsFromTable([{ entity: 'Washington', value: 31 }, { entity: 'Oregon', value: 23 }], 'percent');
</script>

<RankedBar {rows} emphasis="Oregon" unit="percent" width={720} />
```

The package is Svelte source, not a build: the app's own Vite compiles it. It needs nothing from the app except the design kit's stylesheet. It does **not** use Tailwind classes, because an app's Tailwind does not look inside installed packages; colours and type are the kit's variables, written inline.

## Changing it

```bash
npm install
npm run preview     # the preview page, http://localhost:5173
npm run check       # types
npm run build       # builds the preview, as a smoke test
```

1. Make the change and look at it on the preview page, at the page frame and the share frames.
2. Run `npm run check` and `npm run build`.
3. Say what changed in `CHANGELOG.md` and raise the version in `package.json`. A change to what a chart looks like is worth its own line: every app will redraw.
4. Merge, tag the version (`v0.1.1`), and bump the pin in each app that should have it. An app that is not bumped keeps drawing what it drew.

A change to the chart *grammar* (a colour role, a line weight, a rule of the style guide) is a change to the design kit, not to this package.

## Access: the repository is private

The design kit is public, so it installs anywhere. This repository is private, so anything that installs it without a person signed in needs a token: Vercel builds, and GitHub Actions in the apps.

1. In GitHub, create a fine-grained personal access token: repository access to `present` only, permission **Contents: Read-only**, one-year expiry.
2. Add it as `PRESENT_TOKEN` to each Vercel project that installs the package (Production and Preview), and as an Actions secret named `PRESENT_TOKEN` in each app's repository.
3. Each app runs `node scripts/present-access.mjs` before `npm install` or `npm ci`. The script tells Git to use the token for this one repository; with no token set (a person's own machine, signed in to GitHub) it does nothing.

Not yet tested on Vercel or in Actions: the first deploy after the token is added is the test. Making this repository public would remove the need for all of it; that is the open-source decision recorded in the Index's architecture draft.

## Known Index-isms, to lift when a second app needs them lifted

- `geoName` knows the US states and nothing else.
- `RankStrip` takes its place from the chart's `emphasis.geo`; a definition without one falls back to the publication's `subject`, then to `US-OR`.
- `ChartDefinition` carries the Index's status ladder and review fields; an app without them fills in placeholders, or uses the recipes directly with `rowsFromTable`.
- `SourceLine` needs a `Lineage` even when there is one source.

## Where this is going

Things move here when a second project needs them, not before:

1. Charts (done, with this move).
2. Frames: one list of sizes for social, slides, screen and paper. The Index and the studio each keep their own today.
3. Slides and the player: the studio and the Index each have a set of text slides and a deck player that behave alike. One set, here.
4. Workbook blocks and carousel slides, from the studio, if another project wants them.

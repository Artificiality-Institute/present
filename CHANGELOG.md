# Changelog

## 2.0.0 — 2026-12-28

**Public MIT release + responsive mobile geometry, zero-baseline accuracy for low shares, keyboard/table accessibility, newsletter email frame, cited-vs-latest vintage switcher, and reusable 16:9 deck player.**

- **Container-responsive `page` geometry (`Chart.svelte`, `RankedBar.svelte`)**: `Chart` measures the container width (`300px–720px`) via `bind:clientWidth` on `page` frames so phones get true `11px` SVG type instead of a shrunk `720px` picture, `SmallMultiples` adapts to `1` / `2` / `3` columns, and `RankedBar` stacks labels above bars (`labelAbove`) on narrow screens (`< 440px`).
- **Low-magnitude zero-baseline accuracy & bottom label clamping (`axis.ts`, `Line.svelte`, `Waves.svelte`, `SmallMultiples.svelte`)**: Non-negative shares, counts, and rates at or below `25` (`LOW_MAGNITUDE_ZERO_CEILING`) now always start at zero so a small move like `18% → 21%` never fills the whole height; `nudgeLabels()` clamps nudged right-end labels within the plot floor so bottom labels never clip; `palette.ts` exports `SERIES` (`1..8`) and `DIV` (`1..7`).
- **Accessibility & contrast (`TileMap.svelte`, `DataTable.svelte`, `ExplorerControls.svelte`)**: Fixes `TileMap` text contrast on `shade === 3` (`--seq-4`) so all 5 shades achieve `>= 4.75:1` WCAG AA contrast; adds rich `<desc>` summaries and keyboard arrow/focus inspection across `Line`, `RankedBar`, and `TileMap`; exports `<DataTable>` (`collapsible` or `srOnly`) and `<ExplorerControls>`.
- **Email static frame, permalink/vintage source line, snapshot switcher, SVG serializer, and `<DeckPlayer>`**: Adds `frame="email"` (`600 × 420`, rendered `@2x` for newsletters) with `vintage` (`data_as_of`) and `permalink` support in `SourceLine`; adds the `As cited (@vintage) ↔ Latest data` segmented switcher on `ChartFrame`; exports `serializeChartSvg()` for standalone `.svg` export and `<DeckPlayer>` for 16:9 presentations; generalizes `Publication` (`comparator`, `permalinkBase`).

## 0.8.0 — 2026-12-25

**A frame for a card in a list: the chart alone** (Dave, 2026-12-25, shown a list of chart cards on a phone, each a share picture with its headline in small type and the same headline printed large underneath: "This draws the eye below the chart as if the title is related to the chart below it").

- **`tile`, a new frame, 560 × 320.** `ChartFrame` at `frame="tile"` draws no headline, subtitle, mark or source line: only the chart, with 16px around it. It is for a card whose page prints the headline itself, above the picture, and whose link leads to the chart's own page, where the source is. `Chart` at `frame="tile"` draws every recipe at the page's type size in that room, so a label in a card shown about 380px wide is read at roughly two thirds of its size on the chart's page; in the share picture a card used before, it was a third. A chart shorter than the tile (a big number, a rank strip) sits in the middle of it.
- **A tile is not a share frame.** It carries no source and no credit, so it is never offered as a download or posted by itself: an app shows it only beside the chart's headline and a link to the chart.
- **What changes in an app's charts**: nothing. No existing frame draws differently; the tile is drawn only where an app asks for it.
- The preview page gains a section, "tile", with every chart on the page at the tile frame, at the width of a card, under the headline a card would print.

## 0.7.0 — 2026-12-25

**A line's picture no longer makes a change look larger than it is** (Dave, 2026-12-24, shown a fall from 2.7% to 1.8% drawn from the top of the chart to the bottom: "the y axis min/max is creating more dramatic charts than we should be creating ... I worry that true information designers will find fault in some of our charts"). Three changes to `Line`, all of which change what some charts draw.

- **The value axis starts at zero unless that would press the data into a sliver.** `Line` cut its axis to the data whenever the highest value was less than three times the lowest, so a fall of a third filled the whole height. Now a measure whose values are all zero or more starts at zero whenever the data would still fill at least a quarter of the chart's height (the highest value at least a third more than the lowest); only values closer together than that get an axis cut to the data, as before. The rule is `valueDomain` in the new `src/axis.ts`, exported with its threshold `LEAST_SHARE`. `SmallMultiples` and `Waves` already started at zero and are unchanged; `Slope` is unchanged.
- **A score names its whole scale** (`data.scale`, lowest then highest, such as `[1, 5]`; `Line`, `SmallMultiples` and `Waves` take `scale`). A score has no meaningful zero, so its axis runs from one end of its scale to the other: a move from 4.1 to 4.2 out of 5 is drawn as the small move it is. Without `scale` a score is drawn by the rule above.
- **A series of exactly two readings is two dots joined by a dashed line**, the earlier dot hollow and the later filled, as in `PairedDots`. A solid line across the gap said that something was measured between them. When every series on the chart has two readings, the earlier value is printed beside its dot, as the later one is at the line's end, and the dots stand a little in from the axis to make room. A series of three readings or more is drawn as before. In a panel of small multiples the dashed line is drawn and no value is added.
- **No year is printed twice under a line or waves.** Dates spanning more than about two and a half years are labelled by year alone, and between that and about four years the labels fell every few months, so the axis read "2022 2022 2022 2023". Where two labels would print the same year, the axis now has one label a year, at the year's first day (`yearTicks`); a chart that opens within a few weeks of a new year keeps that year at its left edge. An axis whose labels were already all different is unchanged.
- **What changes in an app's charts**: a line whose lowest value is between a third and three quarters of its highest now starts at zero; a line or panel set whose definition names a `scale`; a line with a two-reading series; a line or waves that printed a year twice. Every other chart is drawn exactly as before.
- The preview page gains five line charts: a fall of a third from zero with a year printed once, values too close for zero, a score on its whole scale, two readings, and three series of two readings.

## 0.6.0 — 2026-12-09

**A chart in a share frame is never cut off.** A share frame has a fixed size, and its headline, subtitle and source line take as many lines as their words need. The chart was given a fixed height all the same (370px in the social frame), so under a long subtitle its foot fell outside the frame: the last bar of a ranked bar, the dates under a line, the lower rows of small multiples. Found on the Commons' `work-values-profiles`, whose social picture showed three of its four bars; a count there found about a quarter of all share frames cut by some amount.

- **`ChartFrame` measures the room its words leave, and `Chart` draws in it.** In a frame of a fixed height (social, card, portrait, square, slide) the frame measures the height left between its header and its source line once the words are laid out, and tells whatever is drawn inside it (`frames/room.ts`; `getRoom()` is exported for a recipe an app places in a frame itself). `Chart` gives the recipe that height when it is less than the frame's usual height for a chart, and the usual height otherwise. Ranked bar, line, stacked bar, slope, waves, bar table, paired dots, scatter and tile map are drawn to the height they are given, as they always were, so their bars, rows and axes close up to fit and the type stays the size it was.
- **Small multiples fit every panel in the frame** (`SmallMultiples` takes `height`). When the grid as given is too tall for the room, the panels get shorter; if that would make them too short to read, the grid takes more columns; if there are more panels than the frame can hold at full size, the type gets smaller, only as far as needed. Nine panels under a long headline are drawn as two rows of five where they were three rows of four with the third cut off; fifty-one panels are all drawn, in small type, where eight were shown and forty-three were not. A panel's title that is too long for a narrowed panel ends in an ellipsis.
- **Anything still taller than the room is shrunk to fit**, from the top left corner, by the frame: a recipe that has one height only (big number, rank strip), a recipe an app drew at a height of its own, or a chart under words that leave almost no room at all (less than 60px at the page's type scale). This is the last resort, and it makes type smaller; it does not happen to any chart on the preview page.
- `Line`, for the small panels this makes possible: a panel too short to keep the numbers on its gridlines apart has about two gridlines where it had about four (the scale does not change), and a panel too narrow for its dates leaves out a date that would be printed over the next one, working back from the latest, which always stays. No panel or line chart at a size this package gave before is short enough for the first to apply; the second applies only where two dates were already printed over one another.
- **What changes in an app's charts**: only pictures in a frame of a fixed size whose chart needed more room than the words left. Those are now whole, and a little shorter. A chart that already fitted is drawn exactly as before, at the same height, and nothing at all changes at the page frame, in print, or for a recipe used on its own. Because the room is measured in the browser, a picture taken of a frame must be taken after the page has settled (fonts loaded, one frame drawn); a page rendered on a server alone, with no browser, draws the frame's usual height as before.
- Not done, on purpose: the subtitle is not cut to a number of lines. It carries what the chart measures and its caveats, and those are not this package's to drop. Words that leave a chart very little room are a matter for whoever writes them; the frame now shows them the result whole.
- The preview page gains a section, "words too long for a share frame": a ranked bar, a line and small multiples of nine and of fifty-one under long words, each at all five share frames.

## 0.5.1 — 2026-11-27

- **`BigNumber`: numbers set side by side are printed with the same digits after the point** (Dave, 2026-11-27: "number comparisons (i.e. the 12% vs 6.7% in the data center briefing) should use the same number of digits after the decimal"). Each number in a unit takes the most digits any of them takes on its own, so 6.7% beside 12 prints 12.0%, not 12%. A number of 100 or more is still printed whole, and ranks and indexes are as before. **What changes in an app's charts**: a big-number chart whose values in one unit need different digits on their own (one whole, one not, under 100); every other chart is drawn as before. The other recipes already print the shares of one chart alike (all whole, or all to one decimal).
- `format.ts`: `bigPartsAlike`, exported, the rule above for any set of big numbers.
- The preview page gains a big number of 6.7% and 12.0%.

## 0.5.0 — 2026-11-25

Six forms the chart style guide had no recipe for (Dave, 2026-11-25): paired dots, a range around a value, a scatter, a map, a timeline of events and a flow of money. **Nothing an existing chart draws has changed**: a line or a ranked bar given no ranges is drawn exactly as before.

- **`PairedDots`** (recipe `paired_dots`): two readings for each of several things, as two dots on one line. The earlier period or the first group is a hollow dot, the later or the second a filled one, and the line between them is the gap. It is the form for a before and after across several things, or two groups asked the same questions. Rows that share a label are one row, so it can be built from single readings (`data.columns` gives each reading's group, as for a table). The row the chart is about carries the emphasis colour; when no row is named, every filled dot does. Each dot prints its value on its outer side; the two groups are named once, above the first row. Rows are in the order the definition names them, or the widest gap first.
- **A range around a value** (a margin of error, an interval, a low and a high estimate), on two existing recipes. `Line` takes `ranges` and draws each series' range as a pale band in the series' own colour, behind every line; `RankedBar` takes `ranges` and draws each as a thin line with end marks across its bar's end, and prints the value clear of it. A definition names the dim that marks the ends (`data.range`): a row whose value of that dim is `low` or `high` is an end of the range for its entity and period, every other row is a value. The readout gives the range.
- **`Scatter`** (recipe `scatter`): two measures set against each other, a dot for each thing. The subject is the emphasis colour and named, the nation a stronger gray and named, the field context gray; a dashed hairline marks each measure's median. A sentence about a dot sits by it, on whichever side is clear. Each axis says what it measures in a few words (`data.axes`). The two measures are the first two values of the `parts` dim (the first along the bottom), or two indicators: the app loads the second (`data.against`) and marks its rows `dims.axis: 'x'`. No trend line is drawn.
- **`TileMap`** (recipe `tile_map`): the states of the United States and the District of Columbia as a grid of equal squares, each roughly where the state is, in five shades that split the range from the lowest value to the highest into equal steps. Every square prints its value when it fits; a small key in the empty top row gives the ends; the subject is outlined in the emphasis colour; a state with no value is an empty outline. It needs no shape files. It draws states only: counties and countries are not built.
- **`Timeline`** (used directly, with its own rows, `TimelineEvent`): dated events on a time axis, a row for each kind of event, a short mark for every event, so a crowd of events reads as a darker stretch. The few events the chart is about are named above their marks in the emphasis colour, on as many levels as it takes to keep the words apart; any other mark gives its event to the pointer.
- **`Flow`** (used directly, with its own rows, `FlowRow`): money moving between named parties. Those who pay stand on the left, those who are paid on the right, a band as thick as the amount between them; a party that does both stands on both sides. The party the chart is about carries the colour: what it pays out in the emphasis colour, what it is paid in the secondary.
- `types.ts`: `Recipe` gains `paired_dots`, `scatter` and `tile_map`; `DataQuery` gains `range`, `against` and `axes`; `RangeMark`, `TimelineEvent` and `FlowRow` are new.
- `state.ts`: a scatter and a tile map show one period at a time, like a ranked bar.
- `palette.ts`: `SEQ`, five shades light to dark for a map's classes. They are the kit's `--chart-seq-*` roles where the kit has them, and its palette's `--seq-*` ramp until then.
- The preview page gains each of these: paired dots from single readings and for two groups with a subject, a line and a ranked bar with ranges, a scatter of the states, a tile map, a timeline of three kinds of event, and a flow, at the page frame and the share frames.
- Known and left: on a narrow timeline, where two named events are closer together than one label is wide and one of them is near the right edge, a leader can cross the other's words.

## 0.4.0 — 2026-11-24

A new recipe and a wider radar, both for the certification course's "push out" tool, which had drawn its own. Nothing an existing chart draws has changed.

- **`ShiftStack`** (recipe `shift_stack`): one row for each thing, a line from 0 to `max` with a tick where it stands today. Above the line, what each of a few causes adds in one version of the future, stacked outward from the tick; below, what each takes away in the other. Blocks carry their cause's letter; the upper track is the positive role and the lower the negative, as in `DivergingRange`. A thin line gives the range for the upper track's end; each end is numbered clear of everything drawn on its track. `focus` brings one cause forward and fades the rest. `labelAbove` puts each row's name on its own line, for a narrow screen. Pointing at a block, or tapping it, gives the shared readout: the cause, the row and the size.
- **`Radar` takes several outlines**: `outlines` draws any number of shapes on the same spokes, each in a chart role (`context`, `positive`, `negative`, `emphasis`, `secondary`), solid or dashed, tinted or not, and names each once under the chart. `rings` chooses which scores get a ring (every whole number still, when left out) and `numbered={false}` leaves off the ring numbers and pen dots, for a long scale such as 0 to 100. A radar drawn without these props is exactly as before.
- **`Tooltip` can sit above or below a mark**: `place="above" | "below"` centres the readout on a small mark and slides it inward near either edge so it stays in the chart's box; `wrap` lets long lines wrap. The default, beside the pointer on one line, is unchanged, so no existing recipe's readout moves.
- `types.ts`: `ShiftRow`, `ShiftCause`, `RadarOutline`, all new.
- The preview page gains a radar with three outlines on 0 to 100, and the new recipe at page width, with one cause brought forward, and narrow.

## 0.3.0 — 2026-11-24

A new recipe, the table with in-cell bars that the chart style guide names as the form beyond three big numbers and that had not been built.

- **`BarTable`** (recipe `bar_table`): one row for each thing, one column for each period, group or measure; each cell prints its number and draws it as a thin bar from zero. The row the chart is about is the emphasis colour, the rest context gray; hairlines between rows, no box, no legend. When every cell is in one unit the bars share one scale and compare across the whole table; when columns differ in unit each column has its own scale and names its unit on a second line of its heading. A cell with no value is a dash. In a frame of fixed height the type grows with the room each row has, and a short table sits at the top of a tall frame.
- **Which column a row of data sits in**: the periods by default, with a period written as a heading ("Mar 2026"); the values of the `parts` dim when the definition names one; or, for a table built from single readings, the definition's new `data.columns`, which gives each entity's column while `entity_labels` gives its row. Rows that share a label are one row of the table.
- `types.ts`: `Recipe` gains `bar_table`; `DataQuery` gains `columns`.
- `format.ts`: `cellValue` (a value as a cell prints it) and `periodLabel` (a period as a heading), both new and used only by the new recipe.
- **One visible change to an existing recipe, big numbers only:** money is recognised in more of the forms the unit list writes. A big number whose unit is `USD trillion`, or `EUR` or `GBP` with or without a scale, now reads "$3 trillion", "€2 billion", "£40 million" where it read "3 USD trillion", "2 EUR billion". A big number in `USD`, `USD thousand`, `USD million` or `USD billion`, or in any other unit, is drawn exactly as before.
- The preview page gains two tables: groups by three waves in one unit, built from single readings; and six places on three measures in three units, with an empty cell.
- No other recipe, role or prop was touched.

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

<script lang="ts">
	// The preview: every recipe drawn at the page frame and two share frames, a chart from a plain
	// table, and the text slides. Look at this page before tagging a version: what you see here is
	// what every app that installs the package will draw.
	import { Chart, ChartFrame, DivergingRange, Flow, Radar, RankedBar, ShiftStack, Timeline, TextSlideView, defaultState, rowsFromTable, selectRows, setPublication, type DeckSlide, type Frame, type RangeRow, type ShiftRow } from '../src/index';
	import { fixtures, longWords, lineage, events, flows } from './fixtures';

	setPublication({ name: 'present preview', subject: 'US-OR' });

	const SHARE: { frame: Frame; w: number; h: number }[] = [
		{ frame: 'slide', w: 1920, h: 1080 },
		{ frame: 'portrait', w: 1080, h: 1350 },
		{ frame: 'card', w: 1200, h: 627 }
	];
	// every share frame, for the charts whose words are too long for one
	const EVERY: { frame: Frame; w: number; h: number }[] = [
		{ frame: 'social', w: 1200, h: 675 },
		{ frame: 'card', w: 1200, h: 627 },
		{ frame: 'square', w: 1080, h: 1080 },
		{ frame: 'portrait', w: 1080, h: 1350 },
		{ frame: 'slide', w: 1920, h: 1080 }
	];
	const shown = (f: (typeof fixtures)[number]) => selectRows(f.def, f.rows, defaultState(f.def));
	const table = rowsFromTable(
		[
			{ entity: 'Washington', value: 31 },
			{ entity: 'California', value: 29 },
			{ entity: 'Oregon', value: 23 },
			{ entity: 'Idaho', value: 19 }
		],
		'percent'
	);
	const slides: Exclude<DeckSlide, { type: 'chart' }>[] = [
		{ type: 'title', title: 'A title slide', subtitle: 'The subtitle, in Literata', date: 'November 2026' },
		{ type: 'section', kicker: 'Part 1', title: 'A section slide', subtitle: 'What this part is about' },
		{ type: 'number', value: '23%', label: 'of firms report using AI in the past two weeks', detail: 'Next door it is 31%.', source: 'Illustrative values' },
		{ type: 'quote', text: 'The question is not whether the trajectory changes but who changes it.', attribution: 'Artificiality Institute' },
		{ type: 'text', kicker: 'Method', title: 'A text slide', bodyHtml: '<ul><li><strong>Change over time first.</strong> The default form of any measure is its trend.</li><li>The subject is always marked.</li><li>Every value has a source.</li></ul>' }
	];
	const MARK = '/assets/logo-wordmark-black.png';

	// Drawn directly, like a plain-table chart: these two recipes take their own data, not indicator rows.
	const ranges: RangeRow[] = [
		{ label: 'Ask questions of it', down: [0, -10], up: [0, 10] },
		{ label: 'Let it draft the routine', down: [-15, -25], up: [10, 30] },
		{ label: 'Hand it whole tasks', down: [-20, -35], up: [10, 40] },
		{ label: 'Build outside your field', up: [30, 60] },
		{ label: 'Let it watch, you decide', shared: [-5, -20] },
		{ label: 'Receive others’ AI work', down: [-10, -10] }
	];
	const RANGE_DOMAIN: [number, number] = [-35, 60];
	const spokes = ['Across fields', 'Being there', 'No right answer', 'Genuinely new', 'Good from bad'];
	// A job's five parts today, and what four ways of using AI add or take away in two futures.
	const causes = [
		{ key: 'A', name: 'Let it draft the routine work' },
		{ key: 'B', name: 'Direct agents to do whole tasks' },
		{ key: 'C', name: 'Let it watch, you decide' },
		{ key: 'D', name: 'Build something outside your field' }
	];
	const shifts: ShiftRow[] = [
		{ label: 'Working across fields', base: 68, up: { B: 11, D: 2 }, down: {}, range: [74, 87] },
		{ label: 'Being physically there', base: 45, up: { A: 3, C: -4 }, down: { C: -6 }, range: [44, 48] },
		{ label: 'Choices with no right answer', base: 72, up: { B: 6 }, down: { B: -10, C: -8 }, range: [75, 80] },
		{ label: 'Genuinely new', base: 50, up: { A: 3, B: 10, C: 3, D: 2 }, down: { B: -5, C: -5 }, range: [55, 80] },
		{ label: 'Discerning good from bad', base: 50, up: { B: 10, C: 13 }, down: { B: -14, C: -5, D: -5 }, range: [62, 82] },
		{ label: 'Nothing left to lose', base: 12, up: { A: 60, B: 40 }, down: { A: -9, B: -9 } }
	];
	const today = shifts.slice(0, 5).map((r) => r.base);
	// the print frame: 170 mm at 96 px per inch
	const PRINT_W = Math.round((170 / 25.4) * 96);
</script>

<main class="mx-auto max-w-[76rem] px-8 py-10">
	<div class="label">@artificiality/present</div>
	<h1 class="mt-2 text-[40px]">Preview</h1>
	<p class="mt-2 max-w-[44rem] text-fg-2">Every recipe, at the page frame and three share frames, under the design kit. Values are illustrative.</p>

	{#each fixtures as f (f.def.id)}
		<section class="mt-14 border-t border-border pt-6" id={f.def.id}>
			<div class="label mb-4">{f.def.recipe}</div>
			<div style="max-width: 760px;">
				<ChartFrame frame="page" headline={f.def.claim} subtitle={f.def.subtitle} {lineage} chartId={f.def.id}>
					<Chart def={f.def} rows={shown(f)} frame="page" />
				</ChartFrame>
			</div>
			<div class="mt-8 flex flex-wrap items-start gap-6">
				{#each SHARE as s (s.frame)}
					{@const k = 300 / s.h}
					<div>
						<div class="label mb-2">{s.frame} · {s.w} × {s.h}</div>
						<div data-frame="{f.def.id}-{s.frame}" style="width:{s.w * k}px; height:{s.h * k}px; overflow:hidden; box-shadow: var(--shadow-md);">
							<div style="width:{s.w}px; height:{s.h}px; transform-origin: top left; transform: scale({k});">
								<ChartFrame frame={s.frame} headline={f.def.claim} subtitle={f.def.subtitle} {lineage} chartId={f.def.id} mark={MARK}>
									<Chart def={f.def} rows={shown(f)} frame={s.frame} />
								</ChartFrame>
							</div>
						</div>
					</div>
				{/each}
			</div>
		</section>
	{/each}

	<section class="mt-14 border-t border-border pt-6" id="tile">
		<div class="label mb-4">tile · 560 × 320 · the chart alone</div>
		<p class="mb-4 max-w-[44rem] text-fg-2">For a card in a list: the page prints the headline above the picture, so the picture carries no headline, subtitle, mark or source line. Shown at the width of a card (380px) under the headline a card would print. Every label must be readable at this size and nothing may be cut off.</p>
		<div class="flex flex-wrap items-start gap-6">
			{#each [...fixtures, ...longWords] as f (f.def.id)}
				{@const k = 380 / 560}
				<div style="width:380px;">
					<div style="font-family:var(--font-display); font-size:19px; line-height:1.22; margin-bottom:10px;">{f.def.claim}</div>
					<div data-frame="{f.def.id}-tile" style="width:380px; height:{320 * k}px; overflow:hidden; box-shadow: var(--shadow-md);">
						<div style="width:560px; height:320px; transform: scale({k}); transform-origin: top left;">
							<ChartFrame frame="tile" headline={f.def.claim} subtitle={f.def.subtitle} {lineage} chartId={f.def.id}>
								<Chart def={f.def} rows={shown(f)} frame="tile" />
							</ChartFrame>
						</div>
					</div>
				</div>
			{/each}
		</div>
	</section>

	<section class="mt-14 border-t border-border pt-6" id="long-words">
		<div class="label mb-4">words too long for a share frame</div>
		<p class="mb-4 max-w-[44rem] text-fg-2">A frame of a fixed size measures the room its headline, subtitle and source line leave, and the chart is drawn in that room. Look at the foot of each picture: the last bar, the bottom axis and every panel must be there, above the source line.</p>
		{#each longWords as f (f.def.id)}
			<div class="label mt-8 mb-2">{f.def.recipe} · {f.def.id}</div>
			<div class="flex flex-wrap items-start gap-6">
				{#each EVERY as s (s.frame)}
					{@const k = 300 / s.h}
					<div>
						<div class="label mb-2">{s.frame} · {s.w} × {s.h}</div>
						<div data-frame="{f.def.id}-{s.frame}" style="width:{s.w * k}px; height:{s.h * k}px; overflow:hidden; box-shadow: var(--shadow-md);">
							<div style="width:{s.w}px; height:{s.h}px; transform-origin: top left; transform: scale({k});">
								<ChartFrame frame={s.frame} headline={f.def.claim} subtitle={f.def.subtitle} {lineage} chartId={f.def.id} mark={MARK}>
									<Chart def={f.def} rows={shown(f)} frame={s.frame} />
								</ChartFrame>
							</div>
						</div>
					</div>
				{/each}
			</div>
		{/each}
	</section>

	<section class="mt-14 border-t border-border pt-6" id="plain-table">
		<div class="label mb-4">a recipe from a plain table (rowsFromTable)</div>
		<p class="mb-4 max-w-[44rem] text-fg-2">No definition, no indicator: four rows and a recipe. This is the way in for a slide or a post.</p>
		<div style="max-width: 760px;">
			<RankedBar rows={table} emphasis="Oregon" unit="percent" width={720} />
		</div>
	</section>

	<section class="mt-14 border-t border-border pt-6" id="diverging-range">
		<div class="label mb-4">diverging_range · page and print</div>
		<p class="mb-4 max-w-[44rem] text-fg-2">A fall and a rise from one zero line. Solid is the firm part of each range, pale how far it may go; gray happens on both sides. Panels of a set share a domain.</p>
		<div style="max-width: 760px;">
			<DivergingRange rows={ranges} downName="Drifted" upName="Authored" downNote="Shrinks when the draft becomes the decision" upNote="Grows when the choice is yours and you answer for it" sharedLabel="both versions" domain={RANGE_DOMAIN} width={720} labelWidth={200} />
		</div>
		<div class="label mb-2 mt-8">print · 170 mm</div>
		<div data-frame="diverging-range-print" style="width:{PRINT_W}px; background: var(--paper-pure); box-shadow: var(--shadow-md); padding: 0;">
			<DivergingRange rows={ranges} downName="Drifted" upName="Authored" downNote="Shrinks when the draft becomes the decision" upNote="Grows when the choice is yours and you answer for it" sharedLabel="both versions" domain={RANGE_DOMAIN} width={PRINT_W} labelWidth={190} fontScale={0.85} />
		</div>
	</section>

	<section class="mt-14 border-t border-border pt-6" id="radar">
		<div class="label mb-4">radar · blank for marking, and with values</div>
		<p class="mb-4 max-w-[44rem] text-fg-2">Every ring numbered on every spoke, a dot at every crossing to aim a pen at. With values, the shape in the emphasis colour.</p>
		<div class="flex flex-wrap items-start gap-6">
			<div data-frame="radar-blank" style="background: var(--paper-pure); box-shadow: var(--shadow-md);"><Radar {spokes} max={4} width={480} height={360} /></div>
			<div data-frame="radar-values" style="background: var(--paper-pure); box-shadow: var(--shadow-md);"><Radar {spokes} max={4} values={[3, 1, 2, 4, 3]} width={480} height={360} /></div>
		</div>
	</section>

	<section class="mt-14 border-t border-border pt-6" id="radar-outlines">
		<div class="label mb-4">radar · several outlines on a long scale</div>
		<p class="mb-4 max-w-[44rem] text-fg-2">Where something stands and where it could go, on 0 to 100: rings at every 25, not numbered, each outline in its role and named once underneath.</p>
		<div data-frame="radar-outlines" style="display:inline-block; background: var(--paper-pure); box-shadow: var(--shadow-md);">
			<Radar spokes={shifts.slice(0, 5).map((r) => r.label)} max={100} rings={[25, 50, 75, 100]} numbered={false} width={520} height={400} outlines={[
				{ values: today, role: 'context', name: 'Today' },
				{ values: [68, 39, 54, 40, 26], role: 'negative', dashed: true, name: 'If it drifts' },
				{ values: [81, 44, 78, 68, 73], role: 'positive', fill: true, name: 'If I stay the author' }
			]} />
		</div>
	</section>

	<section class="mt-14 border-t border-border pt-6" id="shift-stack">
		<div class="label mb-4">shift_stack · page, one cause brought forward, and narrow</div>
		<p class="mb-4 max-w-[44rem] text-fg-2">Each row from 0 to 100 with a tick at today. Above the line, what each cause adds in one future; below, what each takes away in the other. Point at a block, or tap it, for its name and size. The last row runs into both ends.</p>
		<div style="max-width: 700px;"><ShiftStack rows={shifts} {causes} upName="if I stay the author" downName="if it drifts" /></div>
		<div class="mt-8 flex flex-wrap items-start gap-10">
			<div style="max-width: 620px;"><ShiftStack rows={shifts} {causes} upName="if I stay the author" downName="if it drifts" focus="B" width={620} labelWidth={210} /></div>
			<div data-frame="shift-stack-narrow" style="width: 350px;"><ShiftStack rows={shifts} {causes} upName="if I stay the author" downName="if it drifts" width={350} labelAbove /></div>
		</div>
	</section>

	<section class="mt-14 border-t border-border pt-6" id="timeline">
		<div class="label mb-4">timeline · page and narrow</div>
		<p class="mb-4 max-w-[44rem] text-fg-2">A mark for every dated event, a row for each kind. The few the chart is about are named; point at any other mark for its event.</p>
		<div data-frame="timeline-page" style="max-width: 760px;">
			<ChartFrame frame="page" headline="State law arrived after the products did, and has not slowed" subtitle="Dated events in three kinds, 2019 to 2026 · illustrative" {lineage} chartId="timeline">
				<Timeline {events} lanes={['Products', 'Federal', 'State law']} width={720} />
			</ChartFrame>
		</div>
		<div class="mt-8" data-frame="timeline-narrow" style="width: 380px;"><Timeline {events} lanes={['Products', 'Federal', 'State law']} width={380} labelWidth={74} /></div>
	</section>

	<section class="mt-14 border-t border-border pt-6" id="flow">
		<div class="label mb-4">flow · page and slide</div>
		<p class="mb-4 max-w-[44rem] text-fg-2">Who pays on the left, who is paid on the right, a band as thick as the amount. A party that does both stands on both sides. The one the chart is about carries the colour: what it pays out in the emphasis colour, what it is paid in the secondary.</p>
		<div data-frame="flow-page" style="max-width: 760px;">
			<ChartFrame frame="page" headline="The model lab pays out more than twice what it takes in" subtitle="Committed payments between five kinds of party, USD billion · illustrative values" {lineage} chartId="flow">
				<Flow rows={flows} emphasis="Model lab" unit="USD billion" width={720} height={380} />
			</ChartFrame>
		</div>
		<div class="mt-8">
			<div class="label mb-2">slide · 1920 × 1080</div>
			<div data-frame="flow-slide" style="width:{1920 * 0.3}px; height:{1080 * 0.3}px; overflow:hidden; box-shadow: var(--shadow-md);">
				<div style="width:1920px; height:1080px; transform-origin: top left; transform: scale(0.3);">
					<ChartFrame frame="slide" headline="The model lab pays out more than twice what it takes in" subtitle="Committed payments between five kinds of party, USD billion · illustrative values" {lineage} chartId="flow" mark={MARK}>
						<Flow rows={flows} emphasis="Model lab" unit="USD billion" width={1760} height={640} labelWidth={420} fontScale={1.9} />
					</ChartFrame>
				</div>
			</div>
		</div>
	</section>

	<section class="mt-14 border-t border-border pt-6" id="slides">
		<div class="label mb-4">text slides · 1920 × 1080</div>
		<div class="flex flex-wrap gap-6">
			{#each slides as slide (slide.type)}
				<div data-slide={slide.type} style="width:{1920 * 0.28}px; height:{1080 * 0.28}px; overflow:hidden; box-shadow: var(--shadow-md);">
					<div style="width:1920px; height:1080px; transform-origin: top left; transform: scale(0.28);">
						<TextSlideView {slide} kicker="present preview" mark={MARK} />
					</div>
				</div>
			{/each}
		</div>
	</section>
</main>

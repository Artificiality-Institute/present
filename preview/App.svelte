<script lang="ts">
	// The preview: every recipe drawn at the page frame and two share frames, a chart from a plain
	// table, and the text slides. Look at this page before tagging a version: what you see here is
	// what every app that installs the package will draw.
	import { Chart, ChartFrame, DivergingRange, Radar, RankedBar, TextSlideView, defaultState, rowsFromTable, selectRows, setPublication, type DeckSlide, type Frame, type RangeRow } from '../src/index';
	import { fixtures, lineage } from './fixtures';

	setPublication({ name: 'present preview', subject: 'US-OR' });

	const SHARE: { frame: Frame; w: number; h: number }[] = [
		{ frame: 'slide', w: 1920, h: 1080 },
		{ frame: 'portrait', w: 1080, h: 1350 },
		{ frame: 'card', w: 1200, h: 627 }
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

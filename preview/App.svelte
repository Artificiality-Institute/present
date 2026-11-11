<script lang="ts">
	// The preview: every recipe drawn at the page frame and two share frames, a chart from a plain
	// table, and the text slides. Look at this page before tagging a version: what you see here is
	// what every app that installs the package will draw.
	import { Chart, ChartFrame, RankedBar, TextSlideView, defaultState, rowsFromTable, selectRows, setPublication, type DeckSlide, type Frame } from '../src/index';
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

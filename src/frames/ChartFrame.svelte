<script lang="ts">
	/**
	 * The lockup every chart sits in: headline (the claim, Hedvig), subtitle (the measure, Literata),
	 * the chart, the source line. Frames differ in size and type scale only (style/charts.md).
	 */
	import type { Frame, Lineage } from '../types';
	import SourceLine from './SourceLine.svelte';
	import type { Snippet } from 'svelte';

	let {
		frame = 'page',
		headline,
		subtitle,
		lineage,
		chartId,
		mark = '',
		children
	}: { frame?: Frame; headline: string; subtitle: string; lineage: Lineage; chartId: string; mark?: string; children: Snippet } = $props();

	const SIZES: Record<Frame, { w: number | null; h: number | null; scale: number; pad: number }> = {
		page: { w: null, h: null, scale: 1, pad: 0 },
		social: { w: 1200, h: 675, scale: 1.4, pad: 48 },
		card: { w: 1200, h: 627, scale: 1.4, pad: 48 },
		portrait: { w: 1080, h: 1350, scale: 1.5, pad: 56 },
		square: { w: 1080, h: 1080, scale: 1.45, pad: 56 },
		slide: { w: 1920, h: 1080, scale: 2.1, pad: 80 },
		print: { w: 680, h: null, scale: 0.9, pad: 0 }
	};
	const s = $derived(SIZES[frame]);
</script>

<figure
	class="chart-frame chart-frame-{frame} bg-paper text-ink-1000"
	style="margin:0; box-sizing:border-box; {s.w ? `width:${s.w}px;` : ''} {s.h ? `height:${s.h}px; overflow:hidden;` : ''} padding:{s.pad}px; display:flex; flex-direction:column;"
>
	<header style="display:flex; align-items:flex-start; gap:24px; margin-bottom:{10 * s.scale}px;">
		<div style="flex:1; min-width:0;">
			<h2 class="font-display text-ink-1000" style="font-size: var(--chart-headline); line-height:1.15; letter-spacing:-0.01em; margin:0; font-weight:400; font-feature-settings: 'kern', 'onum';">
				{headline}
			</h2>
			<p class="font-serif text-ink-500" style="font-size: var(--chart-subtitle); line-height:1.35; margin:{4 * s.scale}px 0 0;">{subtitle}</p>
		</div>
		{#if mark && frame !== 'page'}
			<img src={mark} alt="Artificiality Institute" style="height:{22 * s.scale}px; flex:none;" />
		{/if}
	</header>
	<div style="flex:1; min-height:0; overflow:hidden;">
		{@render children()}
	</div>
	<footer style="margin-top:{10 * s.scale}px;">
		<SourceLine {lineage} {chartId} fontScale={s.scale} showLicense={frame !== 'page'} />
	</footer>
</figure>

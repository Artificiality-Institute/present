<script lang="ts">
	/**
	 * The lockup every chart sits in: headline (the claim, Hedvig), subtitle (the measure, Literata),
	 * the chart, the source line. Frames differ in size and type scale only (the kit's docs/charts.md).
	 * A frame of a fixed height measures the room its words leave and tells the chart (room.ts), so a long
	 * subtitle makes the chart shorter instead of pushing its foot out of the frame. Whatever is still taller
	 * than the room (a recipe that cannot be drawn shorter) is shrunk to fit: nothing is ever cut off.
	 * The tile frame is the chart alone: no headline, subtitle, mark or source line. It is for a card in a
	 * list, where the page prints the headline itself and the chart's own page carries the source. A chart shorter
	 * than the tile (a big number, a rank strip) sits in the middle of it.
	 * Colours and type are the kit's variables, written inline: the package never relies on the host
	 * app's Tailwind, which does not look inside installed packages.
	 */
	import type { Frame, Lineage } from '../types';
	import SourceLine from './SourceLine.svelte';
	import { setRoom } from './room';
	import type { Snippet } from 'svelte';

	let {
		frame = 'page',
		headline,
		subtitle,
		lineage,
		chartId = '',
		mark = '',
		children
	}: { frame?: Frame; headline: string; subtitle: string; lineage: Lineage; /** the chart's id on the source line; leave out where charts have none (a slide, a post) */ chartId?: string; mark?: string; children: Snippet } = $props();

	const SIZES: Record<Frame, { w: number | null; h: number | null; scale: number; pad: number }> = {
		page: { w: null, h: null, scale: 1, pad: 0 },
		social: { w: 1200, h: 675, scale: 1.4, pad: 48 },
		card: { w: 1200, h: 627, scale: 1.4, pad: 48 },
		portrait: { w: 1080, h: 1350, scale: 1.5, pad: 56 },
		square: { w: 1080, h: 1080, scale: 1.45, pad: 56 },
		slide: { w: 1920, h: 1080, scale: 2.1, pad: 80 },
		print: { w: 680, h: null, scale: 0.9, pad: 0 },
		tile: { w: 560, h: 320, scale: 1, pad: 16 }
	};
	const s = $derived(SIZES[frame]);
	const words = $derived(frame !== 'tile');

	// the height left for the chart once the words are laid out, and the height of what is drawn in it
	let area = $state<HTMLDivElement | null>(null);
	let inner = $state<HTMLDivElement | null>(null);
	let room = $state<number | null>(null);
	let drawn = $state<number | null>(null);
	setRoom({ get height() { return s.h ? room : null; } });
	$effect(() => {
		if (!s.h || !area || !inner || typeof ResizeObserver === 'undefined') { room = null; drawn = null; return; }
		// the sizes as laid out, before any scaling an app or this frame applies; a frame that is not shown measures 0
		const ro = new ResizeObserver((entries) => {
			for (const e of entries) {
				if (e.target === area) { const h = Math.floor(e.contentRect.height); room = h > 0 ? h : null; }
				else drawn = Math.round(e.contentRect.height);
			}
		});
		ro.observe(area);
		ro.observe(inner);
		return () => ro.disconnect();
	});
	const shrink = $derived(room && drawn && drawn > room + 0.5 ? room / drawn : 1);
</script>

<figure
	class="chart-frame chart-frame-{frame}"
	style="background:var(--paper);color:var(--ink-1000); margin:0; box-sizing:border-box; {s.w ? `width:${s.w}px;` : ''} {s.h ? `height:${s.h}px; overflow:hidden;` : ''} padding:{s.pad}px; display:flex; flex-direction:column;"
>
	{#if words}
	<header style="display:flex; align-items:flex-start; gap:24px; margin-bottom:{10 * s.scale}px;">
		<div style="flex:1; min-width:0;">
			<h2 style="font-family:var(--font-display);color:var(--ink-1000); font-size: var(--chart-headline); line-height:1.15; letter-spacing:-0.01em; margin:0; font-weight:400; font-feature-settings: 'kern', 'onum';">
				{headline}
			</h2>
			<p style="font-family:var(--font-serif);color:var(--ink-500); font-size: var(--chart-subtitle); line-height:1.35; margin:{4 * s.scale}px 0 0;">{subtitle}</p>
		</div>
		{#if mark && frame !== 'page'}
			<img src={mark} alt="Artificiality Institute" style="height:{22 * s.scale}px; flex:none;" />
		{/if}
	</header>
	{/if}
	<div bind:this={area} style="flex:1; min-height:0; overflow:hidden; {words ? '' : 'display:flex; flex-direction:column; justify-content:center;'}">
		<div bind:this={inner} style={shrink < 1 ? `transform:scale(${shrink}); transform-origin:top left;` : undefined}>
			{@render children()}
		</div>
	</div>
	{#if words}
	<footer style="margin-top:{10 * s.scale}px;">
		<SourceLine {lineage} {chartId} fontScale={s.scale} showLicense={frame !== 'page'} />
	</footer>
	{/if}
</figure>

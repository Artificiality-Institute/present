<script lang="ts">
	/**
	 * The lockup every chart sits in: headline (the claim, Hedvig), subtitle (the measure, Literata),
	 * optional `As cited (@vintage) <-> Latest data` switcher on interactive page frames, the chart,
	 * and the source line (with vintage + permalink on email/share frames).
	 */
	import type { Frame, Lineage } from '../types';
	import SourceLine from './SourceLine.svelte';
	import { setRoom } from './room';
	import type { Snippet } from 'svelte';

	let {
		frame = 'page',
		headline,
		subtitle,
		footnote = '',
		lineage,
		chartId = '',
		mark = '',
		vintage = '',
		permalink = '',
		citedVintage = '',
		latestVintage = '',
		vintageMode = $bindable<'cited' | 'latest'>('cited'),
		onVintageChange,
		children
	}: {
		frame?: Frame;
		headline: string;
		subtitle: string;
		/** Optional methodological caveat or denominator note rendered quietly above the Source: credit line. */
		footnote?: string;
		lineage: Lineage;
		chartId?: string;
		mark?: string;
		vintage?: string;
		permalink?: string;
		/** When a Journal piece pins `data_as_of` and a newer Commons vintage exists, pass both to show the snapshot switcher. */
		citedVintage?: string;
		latestVintage?: string;
		vintageMode?: 'cited' | 'latest';
		onVintageChange?: (mode: 'cited' | 'latest') => void;
		children: Snippet;
	} = $props();

	const SIZES: Record<Frame, { w: number | null; h: number | null; scale: number; pad: number }> = {
		page: { w: null, h: null, scale: 1, pad: 0 },
		email: { w: 600, h: 420, scale: 1, pad: 28 },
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
	const showVintageSwitch = $derived(
		frame === 'page' && Boolean(citedVintage && latestVintage && citedVintage !== latestVintage)
	);
	const effectiveVintage = $derived(
		vintage || (showVintageSwitch ? (vintageMode === 'cited' ? citedVintage : latestVintage) : citedVintage)
	);

	function selectVintage(mode: 'cited' | 'latest') {
		if (vintageMode === mode) return;
		vintageMode = mode;
		onVintageChange?.(mode);
	}

	let area = $state<HTMLDivElement | null>(null);
	let inner = $state<HTMLDivElement | null>(null);
	let room = $state<number | null>(null);
	let drawn = $state<number | null>(null);
	setRoom({
		get height() {
			return s.h ? room : null;
		}
	});
	$effect(() => {
		if (!s.h || !area || !inner || typeof ResizeObserver === 'undefined') {
			room = null;
			drawn = null;
			return;
		}
		const ro = new ResizeObserver((entries) => {
			for (const e of entries) {
				if (e.target === area) {
					const h = Math.floor(e.contentRect.height);
					room = h > 0 ? h : null;
				} else drawn = Math.round(e.contentRect.height);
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
		<header style="display:flex; flex-wrap:wrap; align-items:flex-start; gap:12px 24px; margin-bottom:{10 * s.scale}px;">
			<div style="flex:1; min-width:14rem;">
				<h2
					style="font-family:var(--font-display);color:var(--ink-1000); font-size: var(--chart-headline); line-height:1.15; letter-spacing:-0.01em; margin:0; font-weight:400; font-synthesis:none; font-feature-settings: 'kern', 'liga' 0, 'onum';"
				>
					{headline}
				</h2>
				<p
					style="font-family:var(--font-serif);color:var(--ink-500); font-size: var(--chart-subtitle); line-height:1.35; margin:{4 * s.scale}px 0 0;"
				>
					{subtitle}
				</p>
			</div>

			{#if showVintageSwitch}
				<div
					role="group"
					aria-label="Chart data snapshot"
					style="display:inline-flex; align-items:center; padding:2px; border:1px solid var(--border-strong, #B8B6AE); border-radius:999px; background:var(--paper-soft, #F4F1E8); font-family:var(--font-ui); font-size:11.5px; flex:none;"
				>
					<button
						type="button"
						aria-pressed={vintageMode === 'cited'}
						onclick={() => selectVintage('cited')}
						style="padding:3px 10px; border:0; border-radius:999px; cursor:pointer; font:inherit; background:{vintageMode === 'cited' ? 'var(--ink-1000, #1A1A18)' : 'transparent'}; color:{vintageMode === 'cited' ? 'var(--paper, #FAF8F2)' : 'var(--ink-700, #3D3D3A)'};"
					>
						As cited ({citedVintage})
					</button>
					<button
						type="button"
						aria-pressed={vintageMode === 'latest'}
						onclick={() => selectVintage('latest')}
						style="padding:3px 10px; border:0; border-radius:999px; cursor:pointer; font:inherit; background:{vintageMode === 'latest' ? 'var(--ink-1000, #1A1A18)' : 'transparent'}; color:{vintageMode === 'latest' ? 'var(--paper, #FAF8F2)' : 'var(--ink-700, #3D3D3A)'};"
					>
						Latest data ({latestVintage})
					</button>
				</div>
			{:else if mark && frame !== 'page'}
				<img src={mark} alt="Artificiality Institute" style="height:{22 * s.scale}px; flex:none;" />
			{/if}
		</header>
	{/if}
	<div
		bind:this={area}
		style="flex:1; min-height:0; overflow:hidden; {words ? '' : 'display:flex; flex-direction:column; justify-content:center;'}"
	>
		<div
			bind:this={inner}
			style={shrink < 1 ? `transform:scale(${shrink}); transform-origin:top left;` : undefined}
		>
			{@render children()}
		</div>
	</div>
	{#if words}
		<footer style="margin-top:{10 * s.scale}px;">
			{#if footnote.trim()}
				<p
					class="chart-footnote"
					style="font-family:var(--font-serif);color:var(--ink-500); font-size:{11 * s.scale}px; line-height:1.38; margin:0 0 {4 * s.scale}px;"
				>
					Note: {footnote.trim().replace(/^note:\s*/i, '')}
				</p>
			{/if}
			<SourceLine
				{lineage}
				{chartId}
				vintage={effectiveVintage}
				{permalink}
				fontScale={s.scale}
				showLicense={frame !== 'page'}
			/>
		</footer>
	{/if}
</figure>

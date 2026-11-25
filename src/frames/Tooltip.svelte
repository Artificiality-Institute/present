<script lang="ts">
	/**
	 * The hover readout every recipe shares: a title (the entity or the period) and rows of label and value,
	 * in the house type, beside the pointer. A recipe whose marks are small and may be tapped can ask for it
	 * `above` or `below` the mark instead, centred and kept inside the chart's box, and to `wrap` its lines. Positioned by fractions of the chart's box so it sits right under
	 * any CSS scaling. It never appears in a static frame: nothing is hovered in a headless render.
	 */
	let { x, y, title = '', rows = [] as { label: string; value: string; strong?: boolean; color?: string }[], place = 'beside', wrap = false }: { x: number; y: number; title?: string; rows?: { label: string; value: string; strong?: boolean; color?: string }[]; place?: 'beside' | 'above' | 'below'; wrap?: boolean } = $props();
	const flip = $derived(x > 0.62);
	// above or below a mark: centred on it, but sliding toward the middle near either edge so it stays in the box
	const edge = $derived(`${(-Math.max(0, Math.min(1, x)) * 100).toFixed(1)}%`);
</script>

<div
	class="chart-tooltip"
	style="left:{(x * 100).toFixed(2)}%; top:{(y * 100).toFixed(2)}%; transform: {place === 'beside'
		? `translate(${flip ? 'calc(-100% - 14px)' : '14px'}, -50%)`
		: `translate(${edge}, ${place === 'above' ? 'calc(-100% - 8px)' : '8px'})`};{wrap ? ' white-space: normal; width: max-content; max-width: min(18rem, 92%);' : ''}"
	aria-hidden="true"
>
	{#if title}<div class="chart-tooltip-title">{title}</div>{/if}
	{#each rows as r, i (i)}
		<div class="chart-tooltip-row" style:font-weight={r.strong ? 600 : 400}>
			{#if r.color}<span class="chart-tooltip-swatch" style:background={r.color}></span>{/if}
			<span class="chart-tooltip-label">{r.label}</span><span class="chart-tooltip-value">{r.value}</span>
		</div>
	{/each}
</div>

<style>
	.chart-tooltip {
		position: absolute; z-index: 5; pointer-events: none; max-width: 18rem;
		background: var(--paper); color: var(--chart-text); border: 1px solid var(--chart-grid); border-radius: 3px;
		box-shadow: var(--shadow-sm, 0 1px 3px rgba(0, 0, 0, 0.08)); padding: 6px 9px; font-family: var(--chart-font-label); font-size: 11.5px; line-height: 1.35; white-space: nowrap;
	}
	.chart-tooltip-title { color: var(--chart-text-muted); font-size: 10.5px; letter-spacing: 0.04em; margin-bottom: 3px; }
	.chart-tooltip-row { display: flex; align-items: baseline; gap: 10px; }
	.chart-tooltip-label { flex: 1; }
	.chart-tooltip-value { font-family: var(--chart-font-number); font-size: 11px; }
	.chart-tooltip-swatch { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 2px; flex: none; align-self: center; }
</style>

<script lang="ts">
	/**
	 * The hover readout every recipe shares: a title (the entity or the period) and rows of label and value,
	 * in the house type, beside the pointer. Positioned by fractions of the chart's box so it sits right under
	 * any CSS scaling. It never appears in a static frame: nothing is hovered in a headless render.
	 */
	let { x, y, title = '', rows = [] as { label: string; value: string; strong?: boolean; color?: string }[] }: { x: number; y: number; title?: string; rows?: { label: string; value: string; strong?: boolean; color?: string }[] } = $props();
	const flip = $derived(x > 0.62);
</script>

<div class="chart-tooltip" style="left:{(x * 100).toFixed(2)}%; top:{(y * 100).toFixed(2)}%; transform: translate({flip ? 'calc(-100% - 14px)' : '14px'}, -50%);" aria-hidden="true">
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

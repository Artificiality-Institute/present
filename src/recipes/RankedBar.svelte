<script lang="ts">
	/**
	 * Recipe ranked_bar: entities ranked by value, highest first. The field is context gray, the
	 * emphasised entity (Oregon) is the emphasis colour with its rank written beside its name, the
	 * median is a dashed hairline, and numbers appear where a reader looks for them: the emphasised
	 * row, the first and the last, and any row the pointer is on, which also gets a readout with its
	 * rank. Bars start at zero. No axis lines, no legend, no box (style/charts.md).
	 */
	import { scaleLinear } from 'd3-scale';
	import { median } from 'd3-array';
	import type { Row, Annotation } from '../types';
	import { fmt, ordinal, wrapText } from '../format';
	import { svgPoint } from '../pointer';
	import { EMPH, CONTEXT, CONTEXT_STRONG, TEXT, MUTED, LABEL, NUM, SERIF } from '../palette';
	import Tooltip from '../frames/Tooltip.svelte';

	let {
		rows,
		emphasis,
		unit,
		name = (id: string) => id,
		width = 720,
		height = null,
		labelWidth = 150,
		fontScale = 1,
		rank = undefined,
		annotations = [] as Annotation[]
	}: { rows: Row[]; emphasis: string; unit: string; rank?: boolean; name?: (id: string) => string; width?: number; height?: number | null; labelWidth?: number; fontScale?: number; annotations?: Annotation[] } = $props();

	let svgEl = $state<SVGSVGElement | null>(null);
	let hovered = $state<string | null>(null);
	let pointer = $state<{ x: number; y: number } | null>(null);

	const ranked = $derived([...rows].sort((a, b) => b.value - a.value));
	const n = $derived(ranked.length);
	const med = $derived(median(ranked, (r) => r.value) ?? 0);
	const top = $derived(6 * fontScale);
	const bottom = $derived(16 * fontScale);
	// row height follows the frame when a height is given; otherwise the chart grows with the data
	const rowHeight = $derived(height ? Math.max(3, (height - top - bottom) / Math.max(n, 1)) : 15 * fontScale);
	const svgHeight = $derived(height ?? top + n * rowHeight + bottom);
	// when rows are tighter than the type, name only every k-th row (plus Oregon, first and last)
	const labelEvery = $derived(Math.max(1, Math.ceil((11 * fontScale * 1.15) / rowHeight)));
	const valueRight = $derived(64 * fontScale);
	const x = $derived(
		scaleLinear()
			.domain([Math.min(0, ...ranked.map((r) => r.value)), Math.max(0, ...ranked.map((r) => r.value))])
			.range([labelWidth, width - valueRight])
	);
	const fs = $derived(11 * fontScale);
	const fsNum = $derived(10 * fontScale);

	// a handful of bars is a comparison of groups, not a ranking of peers: every bar gets its value, and the
	// emphasised one is not told it is "2nd of 2". A definition can say either way with emphasis.rank.
	const FEW = 4;
	const showRank = $derived(rank ?? n > FEW);
	// shares printed as whole numbers in the source are drawn as they were printed: 63%, not 63.0
	const whole = $derived(unit === 'percent' && ranked.every((r) => Number.isInteger(r.value)));
	const val = (v: number) => (whole ? `${v}%` : fmt(v, unit));
	function show(r: Row, i: number) {
		return n <= 8 || r.entity === emphasis || i === 0 || i === n - 1 || hovered === r.entity;
	}
	const emIndex = $derived(ranked.findIndex((r) => r.entity === emphasis));
	function named(r: Row, i: number) {
		if (r.entity === emphasis || i === 0 || i === n - 1) return true;
		// every k-th row, but never within k rows of a row that is always named
		const clear = (j: number) => j < 0 || Math.abs(i - j) >= labelEvery;
		return i % labelEvery === 0 && clear(emIndex) && clear(n - 1);
	}
	// annotations sit to the right of the named bar (the emphasised one by default), after its value
	const notes = $derived.by(() => annotations.map((a) => {
		const i = ranked.findIndex((r) => r.entity === (a.entity ?? emphasis));
		if (i < 0) return null;
		const r = ranked[i];
		const tx = Math.max(x(0), x(r.value)) + 10 * fontScale + fmt(r.value, unit).length * 0.62 * fsNum + 8 * fontScale;
		const lines = wrapText(a.text, Math.max(16, Math.floor((width - tx) / (fs * 0.5))));
		const cy = top + i * rowHeight + rowHeight / 2;
		return { tx, ty: cy + fs * 0.35 - ((lines.length - 1) * fs * 1.3) / 2, lines };
	}).filter((n): n is NonNullable<typeof n> => n !== null));
	const hi = $derived(hovered ? ranked.findIndex((r) => r.entity === hovered) : -1);
</script>

<div style="position:relative; width:{width}px; max-width:100%;">
<svg
	bind:this={svgEl}
	viewBox="0 0 {width} {svgHeight}"
	width={width}
	height={svgHeight}
	role="img"
	aria-label="Ranked bar chart of {n} entities"
	font-family={LABEL}
	font-size={fs}
	style="display:block; max-width:100%; height:auto;"
	onpointermove={(e) => svgEl && (pointer = svgPoint(e, svgEl))}
	onpointerleave={() => { hovered = null; pointer = null; }}
>
	{#each ranked as r, i (r.entity)}
		{@const em = r.entity === emphasis}
		{@const y = top + i * rowHeight}
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<g onpointerenter={() => (hovered = r.entity)} onpointerleave={() => (hovered = null)}>
			<rect x="0" y={y} width={width} height={rowHeight} fill="transparent" />
			{#if named(r, i)}
				<text x={labelWidth - 8} y={y + rowHeight / 2 + fs * 0.35} text-anchor="end" fill={em || hovered === r.entity ? TEXT : MUTED} font-weight={em ? 600 : 400}>
					{name(r.entity)}{em && showRank ? ` · ${ordinal(i + 1)} of ${n}` : ''}
				</text>
			{/if}
			<rect
				x={Math.min(x(0), x(r.value))}
				y={y + rowHeight * 0.15}
				width={Math.abs(x(r.value) - x(0))}
				height={rowHeight * 0.7}
				fill={em ? EMPH : hovered === r.entity ? CONTEXT_STRONG : CONTEXT}
			/>
			{#if show(r, i)}
				<text x={Math.max(x(0), x(r.value)) + 5} y={y + rowHeight / 2 + fsNum * 0.35} fill={em ? TEXT : MUTED} font-family={NUM} font-size={fsNum}>
					{val(r.value)}
				</text>
			{/if}
		</g>
	{/each}
	{#each notes as nt, i (i)}
		{#each nt.lines as l, k (k)}
			<text x={nt.tx} y={nt.ty + k * fs * 1.3} fill={TEXT} font-family={SERIF} font-size={fs}>{l}</text>
		{/each}
	{/each}
	{#if n > 2}
		<line x1={x(med)} x2={x(med)} y1={top - 2} y2={top + n * rowHeight + 2} stroke={CONTEXT_STRONG} stroke-width="0.75" stroke-dasharray="2 3" />
		<text x={x(med) + 4} y={svgHeight - 3 * fontScale} fill={MUTED} font-size={fsNum}>median {fmt(med, unit)}</text>
	{/if}
</svg>
{#if hovered && hi >= 0 && pointer}
	<Tooltip x={pointer.x / width} y={(top + hi * rowHeight + rowHeight / 2) / svgHeight} title={ranked[hi].period} rows={[{ label: name(hovered), value: val(ranked[hi].value), strong: true }, ...(showRank ? [{ label: 'rank', value: `${ordinal(hi + 1)} of ${n}` }, { label: 'median', value: fmt(med, unit) }] : [])]} />
{/if}
</div>

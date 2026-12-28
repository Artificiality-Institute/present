<script lang="ts">
	/**
	 * Recipe ranked_bar: entities ranked by value, highest first. Supports `labelAbove` on narrow
	 * mobile viewports (`< 440px`), rich `<desc>` summary, and keyboard `tabindex="0"` navigation.
	 */
	import { scaleLinear } from 'd3-scale';
	import { median } from 'd3-array';
	import type { Row, Annotation, RangeMark } from '../types';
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
		labelAbove = false,
		fontScale = 1,
		rank = undefined,
		ranges = [] as RangeMark[],
		annotations = [] as Annotation[]
	}: {
		ranges?: RangeMark[];
		rows: Row[];
		emphasis: string;
		unit: string;
		rank?: boolean;
		name?: (id: string) => string;
		width?: number;
		height?: number | null;
		labelWidth?: number;
		labelAbove?: boolean;
		fontScale?: number;
		annotations?: Annotation[];
	} = $props();

	let svgEl = $state<SVGSVGElement | null>(null);
	let hovered = $state<string | null>(null);
	let pointer = $state<{ x: number; y: number } | null>(null);

	const ranked = $derived([...rows].sort((a, b) => b.value - a.value));
	const n = $derived(ranked.length);
	const med = $derived(median(ranked, (r) => r.value) ?? 0);
	const top = $derived(6 * fontScale);
	const bottom = $derived(16 * fontScale);
	const useAbove = $derived(labelAbove && !height && n <= 20);
	const rowHeight = $derived(
		height
			? Math.max(3, (height - top - bottom) / Math.max(n, 1))
			: (useAbove ? 29 : 15) * fontScale
	);
	const svgHeight = $derived(height ?? top + n * rowHeight + bottom);
	const labelEvery = $derived(Math.max(1, Math.ceil((11 * fontScale * 1.15) / rowHeight)));
	const valueRight = $derived(64 * fontScale);
	const leftStart = $derived(useAbove ? 0 : labelWidth);
	const x = $derived(
		scaleLinear()
			.domain([
				Math.min(0, ...ranked.map((r) => r.value), ...ranges.map((g) => g.low)),
				Math.max(0, ...ranked.map((r) => r.value), ...ranges.map((g) => g.high))
			])
			.range([leftStart, width - valueRight])
	);
	const fs = $derived(11 * fontScale);
	const fsNum = $derived(10 * fontScale);
	const rangeOf = (r: Row) => ranges.find((g) => g.entity === r.entity && g.period === r.period);
	const inkEnd = (r: Row) =>
		Math.max(x(0), x(r.value), rangeOf(r) ? x(rangeOf(r)!.high) : -Infinity);

	const FEW = 4;
	const showRank = $derived(rank ?? n > FEW);
	const whole = $derived(unit === 'percent' && ranked.every((r) => Number.isInteger(r.value)));
	const val = (v: number) => (whole ? `${v}%` : fmt(v, unit));
	function show(r: Row, i: number) {
		return n <= 8 || r.entity === emphasis || i === 0 || i === n - 1 || hovered === r.entity;
	}
	const emIndex = $derived(ranked.findIndex((r) => r.entity === emphasis));
	function named(r: Row, i: number) {
		if (useAbove) return true;
		if (r.entity === emphasis || i === 0 || i === n - 1) return true;
		const clear = (j: number) => j < 0 || Math.abs(i - j) >= labelEvery;
		return i % labelEvery === 0 && clear(emIndex) && clear(n - 1);
	}
	const notes = $derived.by(() =>
		annotations
			.map((a) => {
				const i = ranked.findIndex((r) => r.entity === (a.entity ?? emphasis));
				if (i < 0) return null;
				const r = ranked[i];
				const tx =
					inkEnd(r) + 10 * fontScale + fmt(r.value, unit).length * 0.62 * fsNum + 8 * fontScale;
				const lines = wrapText(a.text, Math.max(16, Math.floor((width - tx) / (fs * 0.5))));
				const cy = top + i * rowHeight + rowHeight / 2;
				return { tx, ty: cy + fs * 0.35 - ((lines.length - 1) * fs * 1.3) / 2, lines };
			})
			.filter((nt): nt is NonNullable<typeof nt> => nt !== null)
	);
	const hi = $derived(hovered ? ranked.findIndex((r) => r.entity === hovered) : -1);

	const descText = $derived.by(() => {
		if (!ranked.length) return 'Empty ranked bar chart.';
		const first = ranked[0];
		const last = ranked[ranked.length - 1];
		const emRow = emIndex >= 0 ? ranked[emIndex] : null;
		const emSummary = emRow
			? ` ${name(emRow.entity)} is ${val(emRow.value)} (${ordinal(emIndex + 1)} of ${n}).`
			: '';
		return `Ranked bar chart of ${n} entities, highest ${name(first.entity)} at ${val(first.value)}, lowest ${name(last.entity)} at ${val(last.value)}, median ${fmt(med, unit)}.${emSummary}`;
	});

	function handleKeydown(e: KeyboardEvent) {
		if (!ranked.length) return;
		if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
			e.preventDefault();
			const nextIdx = hi < 0 ? 0 : Math.min(n - 1, hi + 1);
			hovered = ranked[nextIdx].entity;
			pointer = { x: width * 0.5, y: top + nextIdx * rowHeight + rowHeight / 2 };
		} else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
			e.preventDefault();
			const prevIdx = hi <= 0 ? 0 : hi - 1;
			hovered = ranked[prevIdx].entity;
			pointer = { x: width * 0.5, y: top + prevIdx * rowHeight + rowHeight / 2 };
		} else if (e.key === 'Escape') {
			hovered = null;
			pointer = null;
		}
	}
</script>

<div style="position:relative; width:{width}px; max-width:100%;">
	<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
	<svg
		bind:this={svgEl}
		viewBox="0 0 {width} {svgHeight}"
		{width}
		height={svgHeight}
		role="img"
		tabindex="0"
		aria-label="Ranked bar chart of {n} entities"
		font-family={LABEL}
		font-size={fs}
		style="display:block; max-width:100%; height:auto;"
		onpointermove={(e) => svgEl && (pointer = svgPoint(e, svgEl))}
		onpointerleave={() => {
			hovered = null;
			pointer = null;
		}}
		onkeydown={handleKeydown}
		onblur={() => {
			hovered = null;
			pointer = null;
		}}
	>
		<desc>{descText}</desc>
		{#each ranked as r, i (r.entity)}
			{@const em = r.entity === emphasis}
			{@const y = top + i * rowHeight}
			{@const barY = useAbove ? y + rowHeight * 0.52 : y + rowHeight * 0.15}
			{@const barH = useAbove ? rowHeight * 0.36 : rowHeight * 0.7}
			{@const barMid = barY + barH / 2}
			<!-- svelte-ignore a11y_no_static_element_interactions -->
			<g onpointerenter={() => (hovered = r.entity)} onpointerleave={() => (hovered = null)}>
				<rect x="0" {y} {width} height={rowHeight} fill="transparent" />
				{#if named(r, i)}
					{#if useAbove}
						<text
							x="0"
							y={y + fs * 1.02}
							text-anchor="start"
							fill={em || hovered === r.entity ? TEXT : MUTED}
							font-weight={em ? 600 : 400}
						>
							{name(r.entity)}{em && showRank ? ` · ${ordinal(i + 1)} of ${n}` : ''}
						</text>
					{:else}
						<text
							x={labelWidth - 8}
							y={y + rowHeight / 2 + fs * 0.35}
							text-anchor="end"
							fill={em || hovered === r.entity ? TEXT : MUTED}
							font-weight={em ? 600 : 400}
						>
							{name(r.entity)}{em && showRank ? ` · ${ordinal(i + 1)} of ${n}` : ''}
						</text>
					{/if}
				{/if}
				<rect
					x={Math.min(x(0), x(r.value))}
					y={barY}
					width={Math.abs(x(r.value) - x(0))}
					height={barH}
					fill={em ? EMPH : hovered === r.entity ? CONTEXT_STRONG : CONTEXT}
				/>
				{#if rangeOf(r)}
					{@const g = rangeOf(r)!}
					<line x1={x(g.low)} x2={x(g.high)} y1={barMid} y2={barMid} stroke={TEXT} stroke-width={1.25 * fontScale} />
					<line x1={x(g.low)} x2={x(g.low)} y1={barMid - barH * 0.35} y2={barMid + barH * 0.35} stroke={TEXT} stroke-width={1.25 * fontScale} />
					<line x1={x(g.high)} x2={x(g.high)} y1={barMid - barH * 0.35} y2={barMid + barH * 0.35} stroke={TEXT} stroke-width={1.25 * fontScale} />
				{/if}
				{#if show(r, i)}
					<text
						x={inkEnd(r) + 5}
						y={barMid + fsNum * 0.35}
						fill={em ? TEXT : MUTED}
						font-family={NUM}
						font-size={fsNum}
					>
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
			<line
				x1={x(med)}
				x2={x(med)}
				y1={top - 2}
				y2={top + n * rowHeight + 2}
				stroke={CONTEXT_STRONG}
				stroke-width="0.75"
				stroke-dasharray="2 3"
			/>
			<text x={x(med) + 4} y={svgHeight - 3 * fontScale} fill={MUTED} font-size={fsNum}>
				median {fmt(med, unit)}
			</text>
		{/if}
	</svg>
	{#if hovered && hi >= 0 && pointer}
		<Tooltip
			x={pointer.x / width}
			y={(top + hi * rowHeight + rowHeight / 2) / svgHeight}
			title={ranked[hi].period}
			rows={[
				{ label: name(hovered), value: val(ranked[hi].value), strong: true },
				...(rangeOf(ranked[hi])
					? [{ label: 'range', value: `${val(rangeOf(ranked[hi])!.low)} to ${val(rangeOf(ranked[hi])!.high)}` }]
					: []),
				...(showRank
					? [
							{ label: 'rank', value: `${ordinal(hi + 1)} of ${n}` },
							{ label: 'median', value: fmt(med, unit) }
						]
					: [])
			]}
		/>
	{/if}
</div>

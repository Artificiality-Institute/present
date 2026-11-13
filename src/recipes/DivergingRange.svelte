<script lang="ts">
	/**
	 * Recipe diverging_range: for each row, how far something falls and how far it rises, from a shared
	 * zero line. Each side is a range: the solid part is the change the evidence is firm about, the pale
	 * part how far it may go. A fall is drawn left in the negative role, a rise right in the positive
	 * role, because the sign is the message (style/charts.md, colour). A change that happens on both
	 * sides of the comparison is drawn in context gray. The two sides are named once, above the zero
	 * line, and each side's sentence sits under the chart in its colour, so there is no legend.
	 * Every value is labelled at its bar's end. Pass the same `domain` to every panel of a set so their
	 * bars compare.
	 */
	import { scaleLinear } from 'd3-scale';
	import type { RangeRow } from '../types';
	import { wrapText } from '../format';
	import { svgPoint } from '../pointer';
	import { POS, NEG, CONTEXT_STRONG, ZERO, TEXT, MUTED, LABEL, NUM, SERIF } from '../palette';
	import Tooltip from '../frames/Tooltip.svelte';

	let {
		rows,
		downName,
		upName,
		downNote = '',
		upNote = '',
		sharedLabel = 'both',
		unit = '%',
		domain = null,
		width = 720,
		height = null,
		labelWidth = 260,
		fontScale = 1
	}: {
		rows: RangeRow[];
		/** what a fall stands for, named above the left of the zero line ("Drifted") */
		downName: string;
		/** what a rise stands for, named above the right ("Authored") */
		upName: string;
		/** a sentence under the chart, in the negative colour */
		downNote?: string;
		/** a sentence under the chart, in the positive colour */
		upNote?: string;
		/** added to a shared range's value label ("−5 to −20%, both versions") */
		sharedLabel?: string;
		/** written after every number */
		unit?: string;
		/** [lowest, highest]; pass one domain to every panel of a set */
		domain?: [number, number] | null;
		width?: number;
		height?: number | null;
		labelWidth?: number;
		fontScale?: number;
	} = $props();

	let svgEl = $state<SVGSVGElement | null>(null);
	let hovered = $state<number | null>(null);
	let pointer = $state<{ x: number; y: number } | null>(null);

	const fs = $derived(11 * fontScale);
	const fsNum = $derived(10 * fontScale);
	const n = $derived(rows.length);
	const head = $derived(fs * 2.2);
	const noteLines = $derived.by(() => {
		const max = Math.max(24, Math.floor(width / (fs * 0.52)));
		return [
			...wrapText(downNote, max).map((t) => ({ t, c: NEG })),
			...wrapText(upNote, max).map((t) => ({ t, c: POS }))
		].filter((l) => l.t);
	});
	const foot = $derived(noteLines.length ? fs * 0.9 + noteLines.length * fs * 1.45 : fs * 0.4);
	const rowHeight = $derived(height ? Math.max(8, (height - head - foot) / Math.max(n, 1)) : fs * 2);
	const svgHeight = $derived(height ?? head + n * rowHeight + foot);
	const bottomOfRows = $derived(head + n * rowHeight);

	const ends = $derived(rows.flatMap((r) => [r.down, r.up, r.shared].filter((v): v is [number, number] => !!v).flat()));
	const dom = $derived<[number, number]>(domain ?? [Math.min(0, ...ends), Math.max(0, ...ends)]);
	// room for the longest value label on each side of the bars
	const room = $derived(fsNum * 0.6 * 11 + 6 * fontScale);
	const x = $derived(scaleLinear().domain(dom).range([labelWidth + room, width - room]));
	const x0 = $derived(x(0));

	const sign = (v: number) => (v < 0 ? '−' : v > 0 ? '+' : '') + Math.abs(v);
	/** [firm, furthest]: "up to −10%", "−10%", "−15 to −25%"; the unit is written once, at the end */
	function range([firm, far]: [number, number]) {
		if (firm === 0) return `up to ${sign(far)}${unit}`;
		if (firm === far) return sign(far) + unit;
		return `${sign(firm)} to ${sign(far)}${unit}`;
	}
	function segs(r: [number, number]) {
		const [firm, far] = r;
		return {
			firm: firm === 0 ? null : { x: Math.min(x0, x(firm)), w: Math.abs(x(firm) - x0) },
			pale: firm === far ? null : { x: Math.min(x(firm), x(far)), w: Math.abs(x(far) - x(firm)) },
			end: x(far)
		};
	}
	const PALE = 0.4;
</script>

<div style="position:relative; width:{width}px; max-width:100%;">
<svg
	bind:this={svgEl}
	viewBox="0 0 {width} {svgHeight}"
	width={width}
	height={svgHeight}
	role="img"
	aria-label="{downName} and {upName}, {n} rows"
	font-family={LABEL}
	font-size={fs}
	style="display:block; max-width:100%; height:auto;"
	onpointermove={(e) => svgEl && (pointer = svgPoint(e, svgEl))}
	onpointerleave={() => { hovered = null; pointer = null; }}
>
	<text x={x0 - 6 * fontScale} y={head - fs * 0.95} text-anchor="end" fill={NEG} font-size={fsNum} font-weight="600" letter-spacing="0.08em">← {downName.toUpperCase()}</text>
	<text x={x0 + 6 * fontScale} y={head - fs * 0.95} fill={POS} font-size={fsNum} font-weight="600" letter-spacing="0.08em">{upName.toUpperCase()} →</text>

	{#each rows as r, i (i)}
		{@const y = head + i * rowHeight}
		{@const cy = y + rowHeight / 2}
		{@const bh = Math.min(rowHeight * 0.62, fs * 1.5)}
		{@const by = cy - bh / 2}
		{@const ty = cy + fsNum * 0.35}
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<g onpointerenter={() => (hovered = i)} onpointerleave={() => (hovered = null)}>
			<rect x="0" y={y} width={width} height={rowHeight} fill="transparent" />
			<text x={labelWidth - 8 * fontScale} y={cy + fs * 0.35} text-anchor="end" fill={TEXT} font-weight={hovered === i ? 600 : 400}>{r.label}</text>
			{#each [{ v: r.down, c: NEG }, { v: r.up, c: POS }] as side, k (k)}
				{#if side.v}
					{@const s = segs(side.v)}
					{#if s.firm}<rect x={s.firm.x} y={by} width={s.firm.w} height={bh} fill={side.c} />{/if}
					{#if s.pale}<rect x={s.pale.x} y={by} width={s.pale.w} height={bh} fill={side.c} fill-opacity={PALE} />{/if}
					<text x={s.end + (s.end < x0 ? -5 : 5) * fontScale} y={ty} text-anchor={s.end < x0 ? 'end' : 'start'} fill={side.c} font-family={NUM} font-size={fsNum}>{range(side.v)}</text>
				{/if}
			{/each}
			{#if r.shared}
				{@const s = segs(r.shared)}
				{@const left = s.end < x0}
				{#if s.firm}<rect x={s.firm.x} y={by} width={s.firm.w} height={bh} fill={CONTEXT_STRONG} />{/if}
				{#if s.pale}<rect x={s.pale.x} y={by} width={s.pale.w} height={bh} fill={CONTEXT_STRONG} fill-opacity={PALE} />{/if}
				<!-- a shared range's label is long; it reads on the empty side of the zero line when that side is free -->
				{@const across = left ? !r.up : !r.down}
				<text x={across ? x0 + (left ? 5 : -5) * fontScale : s.end + (left ? -5 : 5) * fontScale} y={ty} text-anchor={across === left ? 'start' : 'end'} fill={MUTED} font-family={NUM} font-size={fsNum}>{range(r.shared)}{sharedLabel ? `, ${sharedLabel}` : ''}</text>
			{/if}
		</g>
	{/each}

	<line x1={x0} x2={x0} y1={head - fs * 0.4} y2={bottomOfRows} stroke={ZERO} stroke-width="1" />

	{#each noteLines as l, i (i)}
		<text x="0" y={bottomOfRows + fs * 0.9 + (i + 0.8) * fs * 1.45} fill={l.c} font-family={SERIF} font-style="italic" font-size={fs}>{l.t}</text>
	{/each}
</svg>
{#if hovered !== null && pointer}
	{@const r = rows[hovered]}
	<Tooltip x={pointer.x / width} y={(head + hovered * rowHeight + rowHeight / 2) / svgHeight} title={r.label} rows={[
		...(r.down ? [{ label: downName, value: range(r.down), color: NEG }] : []),
		...(r.up ? [{ label: upName, value: range(r.up), color: POS }] : []),
		...(r.shared ? [{ label: sharedLabel || 'both', value: range(r.shared), color: CONTEXT_STRONG }] : []),
		...(!r.down && !r.up && !r.shared ? [{ label: 'no change shown', value: '' }] : [])
	]} />
{/if}
</div>

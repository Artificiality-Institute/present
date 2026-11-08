<script lang="ts">
	/**
	 * Recipe stacked_bar: a share of a whole, one horizontal bar per entity made of at most four parts in the
	 * order the author gives them (the story's order), the first part strongest. Part names are written once,
	 * above the first bar; values are printed inside the emphasised entity's segments. With `share` every bar
	 * is normalised to 100. Bars start at zero; no axis lines, no legend box (style/charts.md).
	 */
	import { scaleLinear } from 'd3-scale';
	import type { Row, Annotation } from '../types';
	import { fmt, wrapText } from '../format';
	import { svgPoint } from '../pointer';
	import { PARTS, TEXT, MUTED, ON_EMPH, LABEL, NUM, SERIF } from '../palette';
	import Tooltip from '../frames/Tooltip.svelte';

	let {
		rows,
		emphasis,
		parts,
		order = [] as string[],
		share = false,
		unit,
		name = (id: string) => id,
		partName = (id: string) => id,
		width = 720,
		height = null,
		labelWidth = 150,
		fontScale = 1,
		annotations = [] as Annotation[]
	}: {
		rows: Row[]; emphasis: string; parts: string; order?: string[]; share?: boolean; unit: string; name?: (id: string) => string; partName?: (id: string) => string;
		width?: number; height?: number | null; labelWidth?: number; fontScale?: number; annotations?: Annotation[];
	} = $props();

	const COLORS = PARTS;
	const fs = $derived(11 * fontScale), fsNum = $derived(10 * fontScale);
	let svgEl = $state<SVGSVGElement | null>(null);
	let hovered = $state<{ id: string; k: number } | null>(null);
	let pointer = $state<{ x: number; y: number } | null>(null);

	const partIds = $derived.by(() => {
		const seen = [...new Set(rows.map((r) => r.dims[parts]).filter((v): v is string => v !== undefined))];
		const ordered = order.filter((o) => seen.includes(o));
		return [...ordered, ...seen.filter((v) => !ordered.includes(v))].slice(0, 4);
	});
	// one bar per entity: segment values in part order, scaled to 100 when share
	const bars = $derived.by(() => {
		const by = new Map<string, Map<string, number>>();
		for (const r of rows) if (partIds.includes(r.dims[parts])) (by.get(r.entity) ?? by.set(r.entity, new Map()).get(r.entity)!).set(r.dims[parts], r.value);
		const list = [...by.entries()].map(([id, m]) => {
			const vals = partIds.map((p) => m.get(p) ?? 0);
			const total = vals.reduce((a, b) => a + b, 0) || 1;
			const segs = vals.map((v) => (share ? (v / total) * 100 : v));
			return { id, segs, total: share ? 100 : total, first: segs[0] };
		});
		// highest first part on top, the emphasised entity kept in its place
		return list.sort((a, b) => b.first - a.first);
	});
	const n = $derived(bars.length);
	const top = $derived(fs * 2.4), bottom = $derived(8 * fontScale);
	const rowHeight = $derived(height ? Math.max(4, (height - top - bottom) / Math.max(n, 1)) : 22 * fontScale);
	const svgHeight = $derived(height ?? top + n * rowHeight + bottom);
	const maxTotal = $derived(Math.max(1, ...bars.map((b) => b.total)));
	const x = $derived(scaleLinear().domain([0, maxTotal]).range([labelWidth, width - 10 * fontScale]));
	const labelEvery = $derived(Math.max(1, Math.ceil((fs * 1.15) / rowHeight)));
	const emIndex = $derived(bars.findIndex((b) => b.id === emphasis));
	function named(i: number) { return i === emIndex || i === 0 || i === n - 1 || (i % labelEvery === 0 && Math.abs(i - emIndex) >= labelEvery && n - 1 - i >= labelEvery); }
	// part names above the first bar, at each segment's start
	const heads = $derived.by(() => {
		if (!bars.length) return [];
		let acc = 0;
		return bars[0].segs.map((s, k) => { const x0 = x(acc); acc += s; return { x0, k, name: partName(partIds[k]) }; });
	});
	const notes = $derived(annotations.flatMap((a) => {
		const i = bars.findIndex((b) => b.id === (a.entity ?? emphasis));
		if (i < 0) return [];
		const lines = wrapText(a.text, Math.max(16, Math.floor((width - x(bars[i].total) - 12 * fontScale) / (fs * 0.5))));
		return [{ tx: x(bars[i].total) + 8 * fontScale, ty: top + i * rowHeight + rowHeight / 2 + fs * 0.35 - ((lines.length - 1) * fs * 1.3) / 2, lines }];
	}));
</script>

<div style="position:relative; width:{width}px; max-width:100%;">
<svg bind:this={svgEl} viewBox="0 0 {width} {svgHeight}" {width} height={svgHeight} role="img" aria-label="Stacked bar chart of {n} entities" font-family={LABEL} font-size={fs} style="display:block; max-width:100%; height:auto;" onpointermove={(e) => svgEl && (pointer = svgPoint(e, svgEl))} onpointerleave={() => { hovered = null; pointer = null; }}>
	{#each heads as h (h.k)}
		<circle cx={h.x0 + 4 * fontScale} cy={fs * 0.9} r={3.5 * fontScale} fill={COLORS[h.k]} />
		<text x={h.x0 + 11 * fontScale} y={fs * 1.25} fill={TEXT} font-size={fs * 0.95}>{h.name}</text>
	{/each}
	{#each bars as b, i (b.id)}
		{@const em = b.id === emphasis}
		{@const y = top + i * rowHeight}
		{#if named(i)}
			<text x={labelWidth - 8} y={y + rowHeight / 2 + fs * 0.35} text-anchor="end" fill={em || hovered?.id === b.id ? TEXT : MUTED} font-weight={em ? 600 : 400}>{name(b.id)}</text>
		{/if}
		{#each b.segs as s, k (k)}
			{@const start = b.segs.slice(0, k).reduce((a, v) => a + v, 0)}
			{@const w = x(start + s) - x(start)}
			<!-- svelte-ignore a11y_no_static_element_interactions -->
			<rect x={x(start)} y={y + rowHeight * 0.15} width={Math.max(0, w - 1)} height={rowHeight * 0.7} fill={COLORS[k]} opacity={em || n === 1 || hovered?.id === b.id ? 1 : 0.78} onpointerenter={() => (hovered = { id: b.id, k })} onpointerleave={() => (hovered = null)} />
			{#if em && w > fsNum * 3 && rowHeight >= fsNum * 1.4}
				<text x={x(start) + w / 2} y={y + rowHeight / 2 + fsNum * 0.35} text-anchor="middle" fill={k < 2 ? ON_EMPH : TEXT} font-family={NUM} font-size={fsNum}>{fmt(s, share ? 'percent' : unit)}</text>
			{/if}
		{/each}
	{/each}
	{#each notes as nt, i (i)}
		{#each nt.lines as l, k (k)}<text x={nt.tx} y={nt.ty + k * fs * 1.3} fill={TEXT} font-family={SERIF} font-size={fs}>{l}</text>{/each}
	{/each}
</svg>
{#if hovered && pointer}
	{@const b = bars.find((bb) => bb.id === hovered!.id)}
	{#if b}
		<Tooltip x={pointer.x / width} y={pointer.y / svgHeight} title={name(b.id)} rows={b.segs.map((s, k) => ({ label: partName(partIds[k]), value: fmt(s, share ? 'percent' : unit) + (share ? '%' : ''), strong: k === hovered!.k, color: COLORS[k] }))} />
	{/if}
{/if}
</div>

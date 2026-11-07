<script lang="ts">
	/**
	 * Recipe rank_strip: one row per entity (a measure, or later an adoption wave), the emphasised
	 * geography's rank among all geographies drawn as a dot on a 1-to-N strip, with the value printed
	 * beside it. Every geography's position is a faint tick so the field is visible. This is the chart
	 * for 'three measures put Oregon in three places' (style/charts.md: dot per wave).
	 */
	import { scaleLinear } from 'd3-scale';
	import type { Row, Annotation } from '../types';
	import { fmt, ordinal, wrapText } from '../format';
	const SERIF = 'Literata, Georgia, serif';

	let {
		rows,
		emphasis,
		geo = 'US-OR',
		name = (id: string) => id,
		width = 720,
		rowHeight = 46,
		labelWidth = 230,
		fontScale = 1,
		annotations = [] as Annotation[]
	}: { rows: Row[]; emphasis: string; geo?: string; name?: (id: string) => string; width?: number; rowHeight?: number; labelWidth?: number; fontScale?: number; annotations?: Annotation[] } = $props();

	const EMPH = '#C8643C', CONTEXT = '#B8B6AE', CONTEXT_STRONG = '#6B6B66', GRID = '#D9D6CC', TEXT = '#232323', MUTED = '#6B6B66';
	const LABEL = 'Inter, system-ui, sans-serif', NUM = '"JetBrains Mono", ui-monospace, monospace';
	const fs = $derived(11 * fontScale);
	const rh = $derived(rowHeight * fontScale);
	const right = $derived(56 * fontScale);
	const longest = $derived(Math.max(0, ...[...new Set(rows.map((r) => r.entity))].map((e) => name(e).length)));
	const lw = $derived(Math.min(Math.max(labelWidth * fontScale, longest * 0.56 * fs + 16 * fontScale), width * 0.45));

	const items = $derived.by(() => {
		const by = new Map<string, Row[]>();
		for (const r of rows) (by.get(r.entity) ?? by.set(r.entity, []).get(r.entity)!).push(r);
		return [...by.entries()].map(([id, rs]) => {
			const ranked = [...rs].sort((a, b) => b.value - a.value);
			const i = ranked.findIndex((r) => r.geo_id === geo);
			return { id, n: ranked.length, rank: i + 1, value: ranked[i]?.value ?? NaN, unit: ranked[i]?.unit ?? '', period: ranked[i]?.period ?? '', ranks: ranked.map((_, j) => j + 1) };
		});
	});
	const n = $derived(Math.max(1, ...items.map((i) => i.n)));
	const x = $derived(scaleLinear().domain([1, n]).range([lw, width - right]));
	const caption = $derived(annotations.flatMap((a) => wrapText(a.text, Math.floor(width / (fs * 0.5)))));
	const height = $derived(items.length * rh + 26 * fontScale + (caption.length ? caption.length * fs * 1.35 + 8 * fontScale : 0));
</script>

<svg viewBox="0 0 {width} {height}" {width} {height} role="img" aria-label="Rank strip" font-family={LABEL} font-size={fs} style="display:block; max-width:100%; height:auto;">
	<text x={x(1)} y={fs} text-anchor="start" fill={MUTED} font-size={fs * 0.9}>1st</text>
	<text x={x(n)} y={fs} text-anchor="end" fill={MUTED} font-size={fs * 0.9}>{ordinal(n)}</text>
	{#each items as it, k (it.id)}
		{@const cy = 22 * fontScale + k * rh + rh / 2}
		<text x={lw - 10 * fontScale} y={cy - fs * 0.2} text-anchor="end" fill={TEXT}>{name(it.id)}</text>
		<text x={lw - 10 * fontScale} y={cy + fs * 1.0} text-anchor="end" fill={MUTED} font-size={fs * 0.85}>{it.period}</text>
		<line x1={x(1)} x2={x(it.n)} y1={cy} y2={cy} stroke={GRID} stroke-width="0.75" />
		{#each it.ranks as r (r)}
			<line x1={x(r)} x2={x(r)} y1={cy - 3 * fontScale} y2={cy + 3 * fontScale} stroke={CONTEXT} stroke-width="0.75" />
		{/each}
		{#if it.rank > 0}
			<circle cx={x(it.rank)} cy={cy} r={6 * fontScale} fill={EMPH} />
			<text x={x(it.rank)} y={cy - 9 * fontScale} text-anchor="middle" fill={TEXT} font-weight="600">{ordinal(it.rank)} of {it.n}</text>
			<text x={x(it.rank)} y={cy + 16 * fontScale} text-anchor="middle" fill={MUTED} font-family={NUM} font-size={fs * 0.9}>{fmt(it.value, it.unit)}{it.unit === 'percent' ? '%' : ''}</text>
		{/if}
	{/each}
	{#each caption as l, k (k)}
		<text x={0} y={items.length * rh + 26 * fontScale + 6 * fontScale + (k + 1) * fs * 1.35} fill={TEXT} font-family={SERIF} font-size={fs}>{l}</text>
	{/each}
</svg>

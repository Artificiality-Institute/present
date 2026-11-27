<script lang="ts">
	/**
	 * Recipe big_number: one to three numbers, each the latest row of an entity (a reading), set in Hedvig at
	 * display size with its measure beneath in Literata and its period in mono. The entity the claim is about
	 * is the emphasis colour; the others are text colour. No chart, no gridlines: the number is the chart
	 * (style/charts.md, "when a number is the chart"). The SVG carries its styling so it exports as it is.
	 */
	import type { Row, Annotation } from '../types';
	import { bigPartsAlike, wrapText } from '../format';
	import { EMPH, TEXT, MUTED, DISPLAY, SERIF, NUM } from '../palette';

	let {
		rows,
		emphasis,
		name = (id: string) => id,
		width = 720,
		fontScale = 1,
		annotations = [] as Annotation[]
	}: { rows: Row[]; emphasis: string; name?: (id: string) => string; width?: number; fontScale?: number; annotations?: Annotation[] } = $props();


	// one item per entity, the emphasised one first; at most three
	const items = $derived.by(() => {
		const by = new Map<string, Row>();
		for (const r of rows) if (!by.has(r.entity) || r.period > by.get(r.entity)!.period) by.set(r.entity, r);
		const ids = [...by.keys()];
		const shown = [emphasis, ...ids.filter((e) => e !== emphasis)].filter((e) => by.has(e)).slice(0, 3);
		// numbers set side by side are printed alike: 6.7% beside 12.0%, not beside 12%
		const parts = bigPartsAlike(shown.map((e) => by.get(e)!));
		return shown.map((e, i) => ({ id: e, row: by.get(e)!, ...parts[i] }));
	});
	const n = $derived(Math.max(1, items.length));
	const col = $derived(width / n);
	// the numeral shrinks as columns narrow and as the string lengthens; a long unit after it ("percent of
	// respondents") is set at 0.38 of the numeral and takes its real room, so it cannot run into the next column
	const longest = $derived(Math.max(1, ...items.map((it) => (it.prefix + it.number).length)));
	const after = $derived(items.some((it) => it.suffix) ? Math.max(3, ...items.map((it) => 0.08 + it.suffix.trim().length * 0.38 * 0.56)) : 0.4);
	const big = $derived(Math.min(72 * fontScale, (col - 24 * fontScale) / (longest * 0.58 + after)));
	const fs = $derived(13 * fontScale);
	const mono = $derived(10.5 * fontScale);
	const lineH = $derived(fs * 1.3);
	// the measure wraps to the column width
	const wrap = (t: string, m: number) => wrapText(t, m, 3);
	const maxChars = $derived(Math.max(12, Math.floor((col - 24 * fontScale) / (fs * 0.5))));
	const lines = $derived(items.map((it) => wrap(name(it.id), maxChars)));
	const body = $derived(big * 1.15 + 8 * fontScale + Math.max(1, ...lines.map((l) => l.length)) * lineH + mono * 2.2 + 12 * fontScale);
	const caption = $derived(annotations.flatMap((a) => wrapText(a.text, Math.floor(width / (fs * 0.5)))));
	const height = $derived(body + (caption.length ? caption.length * lineH + 10 * fontScale : 0));
</script>

<svg viewBox="0 0 {width} {height}" {width} {height} role="img" aria-label="Big number" style="display:block; max-width:100%; height:auto;">
	{#each items as it, i (it.id)}
		{@const x0 = i * col}
		{@const em = it.id === emphasis}
		{@const yNum = big * 0.95}
		<text x={x0} y={yNum} fill={em ? EMPH : TEXT} font-family={DISPLAY} font-size={big} font-weight="400" style="font-feature-settings: 'kern', 'lnum';">{it.prefix}{it.number}<tspan font-size={big * 0.38} fill={em ? EMPH : MUTED} dx={it.suffix.startsWith(' ') ? big * 0.08 : 0}>{it.suffix.trim()}</tspan></text>
		{#each lines[i] as l, k (k)}
			<text x={x0} y={yNum + 10 * fontScale + (k + 1) * lineH} fill={TEXT} font-family={SERIF} font-size={fs}>{l}</text>
		{/each}
		<text x={x0} y={yNum + 10 * fontScale + (lines[i].length + 1) * lineH + mono * 0.6} fill={MUTED} font-family={NUM} font-size={mono}>{it.row.period}{it.row.flags.includes('verified_by=none') ? ' · unverified' : ''}</text>
	{/each}
	{#each caption as l, k (k)}
		<text x={0} y={body + 6 * fontScale + (k + 1) * lineH} fill={TEXT} font-family={SERIF} font-size={fs}>{l}</text>
	{/each}
</svg>

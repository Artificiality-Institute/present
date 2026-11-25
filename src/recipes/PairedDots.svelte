<script lang="ts">
	/**
	 * Recipe paired_dots: two readings for each of several things, as two dots on one line. One row for each
	 * thing; the earlier period or the first group is a hollow dot, the later or the second a filled one, and
	 * the line between them is the gap, which is what the chart is about. It is the form for a before and
	 * after across several things, or two groups asked the same questions.
	 *
	 * Rows that share a label are one row of the chart, so it can be built from single readings. The row the
	 * chart is about carries the emphasis colour; when no row is named, every filled dot does, and the chart
	 * is about the second group. Each dot prints its value on its outer side, so two numbers never meet. The
	 * two groups are named once, above the first row's dots. No axis, no legend, no box.
	 */
	import { scaleLinear } from 'd3-scale';
	import type { Row, Annotation } from '../types';
	import { cellValue, wrapText } from '../format';
	import { svgPoint } from '../pointer';
	import { EMPH, CONTEXT, CONTEXT_STRONG, GRID, TEXT, MUTED, PAPER, LABEL, NUM, SERIF } from '../palette';
	import Tooltip from '../frames/Tooltip.svelte';

	let {
		rows,
		emphasis = '',
		name = (id: string) => id,
		column = (r: Row) => r.period,
		columnName = (c: string) => c,
		columns = null,
		order = null,
		zero = false,
		width = 720,
		height = null,
		labelWidth = 150,
		fontScale = 1,
		annotations = [] as Annotation[]
	}: {
		rows: Row[]; emphasis?: string; name?: (id: string) => string;
		/** which of the two groups a row of data belongs to */
		column?: (r: Row) => string;
		/** a group's name, from its key */
		columnName?: (c: string) => string;
		/** the two groups, first then second; by default the first and the last as they appear */
		columns?: string[] | null;
		/** the row labels in order; by default the widest gap first */
		order?: string[] | null;
		/** start the scale at zero; by default it fits the values, since position, not length, carries them */
		zero?: boolean;
		width?: number; height?: number | null; labelWidth?: number; fontScale?: number; annotations?: Annotation[];
	} = $props();

	let svgEl = $state<SVGSVGElement | null>(null);
	let hovered = $state<string | null>(null);
	let pointer = $state<{ x: number; y: number } | null>(null);

	const pair = $derived.by(() => {
		const seen = columns?.length ? columns.filter((c) => rows.some((r) => column(r) === c)) : [...new Set(rows.map(column))];
		return [seen[0] ?? '', seen[seen.length - 1] ?? ''] as [string, string];
	});
	const lines = $derived.by(() => {
		const by = new Map<string, { label: string; em: boolean; a?: Row; b?: Row }>();
		for (const r of rows) {
			const label = name(r.entity);
			const line = by.get(label) ?? by.set(label, { label, em: false }).get(label)!;
			if (r.entity === emphasis) line.em = true;
			if (column(r) === pair[0] && !line.a) line.a = r;
			else if (column(r) === pair[1] && !line.b) line.b = r;
		}
		const all = [...by.values()].filter((l) => l.a || l.b);
		const gap = (l: (typeof all)[number]) => (l.a && l.b ? Math.abs(l.b.value - l.a.value) : -1);
		return order?.length ? all.sort((p, q) => (order.indexOf(p.label) + 1 || 1e9) - (order.indexOf(q.label) + 1 || 1e9)) : all.sort((p, q) => gap(q) - gap(p));
	});
	const n = $derived(Math.max(1, lines.length));
	const anyEm = $derived(lines.some((l) => l.em));
	const used = $derived(lines.flatMap((l) => [l.a, l.b]).filter((r): r is Row => !!r));
	const whole = $derived(used.every((r) => Number.isInteger(r.value)));
	const text = (r: Row) => cellValue(r.value, r.unit, whole);

	// in a frame of a fixed height the type grows with the room each row has, as the table's does
	const grow = $derived(height ? Math.min(1.9, Math.max(1, (height - 40 * fontScale) / n / (26 * fontScale))) : 1);
	const fs = $derived(11 * fontScale * grow);
	const fsNum = $derived(10.5 * fontScale * grow);
	const fsHead = $derived(9 * fontScale * grow);
	const labelW = $derived(Math.min(labelWidth * grow, width * 0.34));
	const top = $derived(fsHead * 2.6);
	const caption = $derived(annotations.flatMap((a) => wrapText(a.text, Math.floor(width / (fs * 0.5)))));
	const captionH = $derived(caption.length ? caption.length * fs * 1.3 + 0.7 * fs : 0);
	const rowHeight = $derived(height ? Math.min(fs * 5, Math.max(fs * 1.25, (height - top - captionH - 4 * fontScale) / n)) : 26 * fontScale);
	const svgHeight = $derived(height ?? top + n * rowHeight + captionH + 4 * fontScale);
	const r0 = $derived(Math.min(rowHeight * 0.22, 4.2 * fontScale * grow));
	// room on each side of the dots for a printed value
	const numW = $derived(Math.max(3, ...used.map((r) => text(r).length)) * 0.62 * fsNum + r0 + 0.7 * fs);
	const x = $derived.by(() => {
		const vs = used.map((r) => r.value);
		let lo = Math.min(...vs), hi = Math.max(...vs);
		if (!vs.length) { lo = 0; hi = 1; }
		if (zero) { lo = Math.min(0, lo); hi = Math.max(0, hi); }
		if (lo === hi) hi = lo + 1;
		return scaleLinear().domain([lo, hi]).range([labelW + numW, width - numW]);
	});
	const maxLabel = $derived(Math.max(6, Math.floor((labelW - 0.9 * fs) / (fs * 0.52))));
	const short = (s: string) => (s.length > maxLabel ? s.slice(0, maxLabel - 1).trimEnd() + '…' : s);
	// the two groups are named once, over the first row that has both dots, each on its dot's outer side
	const head = $derived.by(() => {
		const l = lines.find((q) => q.a && q.b);
		if (!l?.a || !l.b) return null;
		const wa = columnName(pair[0]).length * fsHead * 0.7, wb = columnName(pair[1]).length * fsHead * 0.7;
		const clamp = (c: number, w: number) => Math.min(width - w / 2, Math.max(labelW + w / 2, c));
		let ax = clamp(x(l.a.value), wa), bx = clamp(x(l.b.value), wb);
		const need = (wa + wb) / 2 + fsHead, dir = l.a.value <= l.b.value ? 1 : -1;
		if (Math.abs(bx - ax) < need) { const mid = (ax + bx) / 2; ax = clamp(mid - (dir * need) / 2, wa); bx = clamp(ax + dir * need, wb); ax = clamp(bx - dir * need, wa); }
		return { ax, bx };
	});
	const hi = $derived(hovered ? lines.findIndex((l) => l.label === hovered) : -1);
</script>

<div style="position:relative; width:{width}px; max-width:100%;">
<svg bind:this={svgEl} viewBox="0 0 {width} {svgHeight}" {width} height={svgHeight} role="img" aria-label="Paired dots: {n} rows, two readings each" font-family={LABEL} font-size={fs} style="display:block; max-width:100%; height:auto;"
	onpointermove={(e) => svgEl && (pointer = svgPoint(e, svgEl))} onpointerleave={() => { hovered = null; pointer = null; }}>
	{#if head}
		<text x={head.ax} y={fsHead * 1.2} text-anchor="middle" fill={MUTED} font-family={NUM} font-size={fsHead} letter-spacing="0.08em">{columnName(pair[0]).toUpperCase()}</text>
		<text x={head.bx} y={fsHead * 1.2} text-anchor="middle" fill={anyEm ? MUTED : TEXT} font-family={NUM} font-size={fsHead} letter-spacing="0.08em">{columnName(pair[1]).toUpperCase()}</text>
	{/if}
	{#each lines as line, i (line.label)}
		{@const y = top + i * rowHeight}
		{@const mid = y + rowHeight / 2}
		{@const on = line.em || !anyEm}
		{@const strong = line.em || hovered === line.label}
		{@const aLeft = !line.a || !line.b || line.a.value <= line.b.value}
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<g onpointerenter={() => (hovered = line.label)} onpointerleave={() => (hovered = null)}>
			<rect x="0" y={y} width={width} height={rowHeight} fill="transparent" />
			<text x="0" y={mid + fs * 0.35} fill={strong ? TEXT : MUTED} font-weight={line.em ? 600 : 400}>{short(line.label)}</text>
			{#if line.a && line.b}
				<line x1={x(line.a.value)} x2={x(line.b.value)} y1={mid} y2={mid} stroke={strong ? CONTEXT_STRONG : CONTEXT} stroke-width={2 * fontScale} />
			{/if}
			{#if line.a}
				<circle cx={x(line.a.value)} cy={mid} r={r0} fill={PAPER} stroke={CONTEXT_STRONG} stroke-width={1.5 * fontScale} />
				<text x={x(line.a.value) + (aLeft ? -1 : 1) * (r0 + 0.45 * fs)} y={mid + fsNum * 0.35} text-anchor={aLeft ? 'end' : 'start'} fill={MUTED} font-family={NUM} font-size={fsNum}>{text(line.a)}</text>
			{/if}
			{#if line.b}
				<circle cx={x(line.b.value)} cy={mid} r={r0} fill={on ? EMPH : CONTEXT_STRONG} stroke={on ? EMPH : CONTEXT_STRONG} stroke-width={1.5 * fontScale} />
				<text x={x(line.b.value) + (aLeft ? 1 : -1) * (r0 + 0.45 * fs)} y={mid + fsNum * 0.35} text-anchor={aLeft ? 'start' : 'end'} fill={strong || !anyEm ? TEXT : MUTED} font-family={NUM} font-size={fsNum}>{text(line.b)}</text>
			{/if}
			{#if i < n - 1}<line x1="0" x2={width} y1={y + rowHeight} y2={y + rowHeight} stroke={GRID} stroke-width="0.5" />{/if}
		</g>
	{/each}
	{#each caption as l, m (m)}
		<text x="0" y={top + n * rowHeight + 0.7 * fs + (m + 1) * fs * 1.3 - fs * 0.3} fill={TEXT} font-family={SERIF} font-size={fs}>{l}</text>
	{/each}
</svg>
{#if hovered && hi >= 0 && pointer}
	{@const l = lines[hi]}
	<Tooltip x={pointer.x / width} y={(top + hi * rowHeight + rowHeight / 2) / svgHeight} title={l.label} rows={[
		...(l.a ? [{ label: columnName(pair[0]), value: text(l.a) }] : []),
		...(l.b ? [{ label: columnName(pair[1]), value: text(l.b), strong: true }] : []),
		...(l.a && l.b ? [{ label: 'change', value: (l.b.value - l.a.value >= 0 ? '+' : '−') + cellValue(Math.abs(Math.round((l.b.value - l.a.value) * 100) / 100), l.a.unit === 'percent' && l.b.unit === 'percent' ? '' : l.b.unit, whole) + (l.a.unit === 'percent' && l.b.unit === 'percent' ? ' points' : '') }] : [])
	]} />
{/if}
</div>

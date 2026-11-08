<script lang="ts">
	/**
	 * Recipe slope: a before and after. Each entity is one line from its value at the first period to its
	 * value at the last, named at the left with its value and given its value again at the right; the
	 * emphasised entity in the emphasis colour and set bold, everything else context gray. The two period
	 * labels sit above the columns. Values that rose or fell are not coloured by direction: the claim says
	 * which way, the chart shows it (style/charts.md).
	 */
	import { scaleLinear } from 'd3-scale';
	import type { Row, Annotation } from '../types';
	import { fmt, wrapText } from '../format';
	import { svgPoint } from '../pointer';
	import { EMPH, CONTEXT, CONTEXT_STRONG, TEXT, MUTED, GRID, LABEL, NUM, SERIF } from '../palette';
	import Tooltip from '../frames/Tooltip.svelte';

	let {
		rows,
		emphasis,
		unit,
		name = (id: string) => id,
		width = 720,
		height = 300,
		fontScale = 1,
		annotations = [] as Annotation[]
	}: { rows: Row[]; emphasis: string; unit: string; name?: (id: string) => string; width?: number; height?: number; fontScale?: number; annotations?: Annotation[] } = $props();

	const fs = $derived(11 * fontScale), fsNum = $derived(10 * fontScale);
	let hovered = $state<string | null>(null);
	let svgEl = $state<SVGSVGElement | null>(null);
	let pointer = $state<{ x: number; y: number } | null>(null);

	const periods = $derived([...new Set(rows.map((r) => r.period))].sort());
	const p0 = $derived(periods[0]), p1 = $derived(periods[periods.length - 1]);
	const items = $derived.by(() => {
		const by = new Map<string, { a?: number; b?: number }>();
		for (const r of rows) { const o = by.get(r.entity) ?? by.set(r.entity, {}).get(r.entity)!; if (r.period === p0) o.a = r.value; if (r.period === p1) o.b = r.value; }
		return [...by.entries()].filter(([, o]) => o.a !== undefined && o.b !== undefined).map(([id, o]) => ({ id, a: o.a!, b: o.b! }))
			.sort((x, y) => (x.id === emphasis ? 1 : 0) - (y.id === emphasis ? 1 : 0));
	});
	const hov = $derived(hovered ? items.find((i) => i.id === hovered) : undefined);
	const longest = $derived(Math.max(4, ...items.map((it) => name(it.id).length)));
	const ml = $derived(Math.min(width * 0.4, longest * 0.56 * fs + fsNum * 4 + 20 * fontScale));
	const mr = $derived(fsNum * 4 + 12 * fontScale);
	const mt = $derived(fs * 2.2), mb = $derived(10 * fontScale);
	const all = $derived(items.flatMap((it) => [it.a, it.b]));
	const y = $derived.by(() => { const lo = Math.min(...all), hi = Math.max(...all); const pad = Math.max((hi - lo) * 0.12, 0.5); return scaleLinear().domain([lo - pad, hi + pad]).range([height - mb, mt]); });
	const xa = $derived(ml), xb = $derived(width - mr);
	// labels on each side, nudged apart
	function spread(list: { id: string; y: number; v: number }[]) {
		list.sort((p, q) => p.y - q.y);
		let last = -Infinity;
		for (const it of list) { it.y = Math.max(it.y, last + fs * 1.15); last = it.y; }
		return list;
	}
	const left = $derived(spread(items.map((it) => ({ id: it.id, y: y(it.a), v: it.a }))));
	const right = $derived(spread(items.map((it) => ({ id: it.id, y: y(it.b), v: it.b }))));
	const notes = $derived(annotations.flatMap((a) => {
		const it = items.find((i) => i.id === (a.entity ?? emphasis));
		if (!it) return [];
		const mid = (xa + xb) / 2, ymid = (y(it.a) + y(it.b)) / 2;
		const lines = wrapText(a.text, Math.max(14, Math.floor(((xb - xa) * 0.5) / (fs * 0.5))));
		const above = ymid > (mt + height - mb) / 2;
		return [{ tx: mid, ty: above ? ymid - 12 * fontScale - (lines.length - 1) * fs * 1.3 : ymid + 16 * fontScale, lines }];
	}));
</script>

<div style="position:relative; width:{width}px; max-width:100%;">
<svg bind:this={svgEl} viewBox="0 0 {width} {height}" {width} {height} role="img" aria-label="Slope chart" font-family={LABEL} font-size={fs} style="display:block; max-width:100%; height:auto;" onpointermove={(e) => svgEl && (pointer = svgPoint(e, svgEl))} onpointerleave={() => { hovered = null; pointer = null; }}>
	<text x={xa} y={fs} text-anchor="middle" fill={MUTED}>{p0}</text>
	<text x={xb} y={fs} text-anchor="middle" fill={MUTED}>{p1}</text>
	<line x1={xa} x2={xa} y1={mt} y2={height - mb} stroke={GRID} stroke-width="0.5" />
	<line x1={xb} x2={xb} y1={mt} y2={height - mb} stroke={GRID} stroke-width="0.5" />
	{#each items as it (it.id)}
		{@const em = it.id === emphasis}
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<g onmouseenter={() => (hovered = it.id)} onmouseleave={() => (hovered = null)}>
			<line x1={xa} y1={y(it.a)} x2={xb} y2={y(it.b)} stroke="transparent" stroke-width={10 * fontScale} />
			<line x1={xa} y1={y(it.a)} x2={xb} y2={y(it.b)} stroke={em ? EMPH : hovered === it.id ? CONTEXT_STRONG : CONTEXT} stroke-width={(em ? 2 : hovered === it.id ? 1.8 : 1.1) * fontScale} stroke-linecap="round" />
		</g>
		<circle cx={xa} cy={y(it.a)} r={(em ? 3 : 2) * fontScale} fill={em ? EMPH : CONTEXT_STRONG} />
		<circle cx={xb} cy={y(it.b)} r={(em ? 3 : 2) * fontScale} fill={em ? EMPH : CONTEXT_STRONG} />
	{/each}
	{#each left as l (l.id)}
		{@const em = l.id === emphasis}
		<text x={xa - 8 * fontScale} y={l.y + fs * 0.35} text-anchor="end" fill={em || hovered === l.id ? TEXT : MUTED} font-weight={em ? 600 : 400}>{name(l.id)} <tspan font-family={NUM} font-weight="400" font-size={fsNum} fill={MUTED}>{fmt(l.v, unit)}</tspan></text>
	{/each}
	{#each right as r (r.id)}
		{@const em = r.id === emphasis}
		<text x={xb + 8 * fontScale} y={r.y + fs * 0.35} fill={em ? TEXT : MUTED} font-family={NUM} font-size={fsNum} font-weight={em ? 600 : 400}>{fmt(r.v, unit)}</text>
	{/each}
	{#each notes as nt, i (i)}
		{#each nt.lines as l, k (k)}<text x={nt.tx} y={nt.ty + k * fs * 1.3} text-anchor="middle" fill={TEXT} font-family={SERIF} font-size={fs}>{l}</text>{/each}
	{/each}
</svg>
{#if hov && pointer}
	<Tooltip x={pointer.x / width} y={pointer.y / height} title={name(hov.id)} rows={[{ label: p0, value: fmt(hov.a, unit) }, { label: p1, value: fmt(hov.b, unit), strong: true }, { label: 'change', value: (hov.b - hov.a >= 0 ? '+' : '') + fmt(hov.b - hov.a, unit) }]} />
{/if}
</div>

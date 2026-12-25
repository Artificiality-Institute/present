<script lang="ts">
	/**
	 * Recipe waves: one dot per wave (a survey round, a release, a reading) on a time axis, each entity its
	 * own run of dots joined by a hairline so the eye follows the sequence, the emphasised entity in the
	 * emphasis colour with its values printed, the others context gray and named at their last dot. Built for
	 * sparse, irregular observations where a line would claim more continuity than the data has
	 * (style/charts.md: adoption waves).
	 */
	import { scaleLinear, scaleTime } from 'd3-scale';
	import { extent } from 'd3-array';
	import type { Row, Annotation } from '../types';
	import { fmt, fmtTick, wrapText } from '../format';
	import { periodDate } from '../state';
	import { valueDomain, yearTicks } from '../axis';
	import { svgPoint } from '../pointer';
	import { EMPH, CONTEXT, CONTEXT_STRONG, GRID, TEXT, MUTED, PAPER, LABEL, NUM, SERIF } from '../palette';
	import Tooltip from '../frames/Tooltip.svelte';

	let {
		rows,
		emphasis,
		unit,
		name = (id: string) => id,
		width = 720,
		height = 300,
		fontScale = 1,
		scale = null as [number, number] | null,
		annotations = [] as Annotation[]
	}: { rows: Row[]; emphasis: string; unit: string; name?: (id: string) => string; width?: number; height?: number; fontScale?: number; /** the whole scale of a score, such as [1, 5] */ scale?: [number, number] | null; annotations?: Annotation[] } = $props();

	const fs = $derived(11 * fontScale), fsNum = $derived(10 * fontScale);
	let svgEl = $state<SVGSVGElement | null>(null);
	let hoverP = $state<string | null>(null);
	let hovered = $state<string | null>(null);
	let pointer = $state<{ x: number; y: number } | null>(null);
	const mt = $derived(fs * 1.6), mb = $derived(22 * fontScale);
	const longest = $derived(Math.max(0, ...[...new Set(rows.map((r) => r.entity))].map((e) => name(e).length)));
	const mr = $derived(Math.min(width * 0.4, longest * 0.56 * fs + 16 * fontScale));

	const series = $derived.by(() => {
		const m = new Map<string, { t: Date; v: number; p: string }[]>();
		for (const r of rows) (m.get(r.entity) ?? m.set(r.entity, []).get(r.entity)!).push({ t: periodDate(r.period), v: r.value, p: r.period });
		for (const pts of m.values()) pts.sort((a, b) => +a.t - +b.t);
		return [...m.entries()].sort(([a], [b]) => (a === emphasis ? 1 : 0) - (b === emphasis ? 1 : 0));
	});
	const yd = $derived.by((): [number, number] => { const [lo, hi] = extent(rows, (r) => r.value) as [number, number]; return scale && scale[1] > scale[0] ? valueDomain(lo, hi, { scale }) : [Math.min(0, lo ?? 0), (hi ?? 1) * 1.08]; });
	const y = $derived(scaleLinear().domain(yd).range([height - mb, mt]).nice(4));
	const ticks = $derived(y.ticks(4));
	const ml = $derived(10 * fontScale + Math.max(0, ...ticks.map((t) => fmtTick(t, unit, ticks).length)) * 0.62 * fs);
	const xd = $derived.by((): [Date, Date] => { const [a, b] = extent(rows, (r) => periodDate(r.period)) as [Date, Date]; const pad = Math.max((+b - +a) * 0.04, 15 * 86400000); return [new Date(+a - pad), new Date(+b + pad)]; });
	const x = $derived(scaleTime().domain(xd).range([ml, width - mr]));
	const span = $derived((+xd[1] - +xd[0]) / 86400000);
	const tickLabel = (d: Date) => (span > 900 ? String(d.getUTCFullYear()) : d.toLocaleDateString('en-US', { month: 'short', year: '2-digit', timeZone: 'UTC' }));
	// dates labelled by year alone: where two of them would print the same year, one label a year instead
	const xticks = $derived.by(() => { const n = Math.max(2, Math.min(7, Math.floor((width - ml - mr) / (70 * fontScale)))); const t = x.ticks(n); return new Set(t.map(tickLabel)).size < t.length ? yearTicks(xd, n) : t; });
	const labels = $derived.by(() => {
		const items = series.map(([id, pts]) => ({ id, y: y(pts[pts.length - 1].v), x: x(pts[pts.length - 1].t) })).sort((a, b) => a.y - b.y);
		let last = -Infinity;
		for (const it of items) { it.y = Math.max(it.y, last + fs * 1.15); last = it.y; }
		return items;
	});
	const periods = $derived([...new Set(rows.map((r) => r.period))].sort((a, b) => +periodDate(a) - +periodDate(b)));
	function onMove(e: PointerEvent) {
		if (!svgEl || !periods.length) return;
		const pt = svgPoint(e, svgEl); pointer = pt;
		let best = periods[0], bd = Infinity;
		for (const p of periods) { const d = Math.abs(x(periodDate(p)) - pt.x); if (d < bd) { bd = d; best = p; } }
		hoverP = bd < 40 * fontScale ? best : null;
	}
	const readout = $derived.by(() => {
		if (!hoverP) return null;
		const at = series.map(([id, pts]) => ({ id, pt: pts.find((p) => p.p === hoverP) })).filter((s): s is { id: string; pt: { t: Date; v: number; p: string } } => !!s.pt)
			.sort((a, b) => (a.id === emphasis ? -1 : b.id === emphasis ? 1 : b.pt.v - a.pt.v));
		return at.length ? { px: x(periodDate(hoverP)), at } : null;
	});
	const notes = $derived(annotations.flatMap((a) => {
		const pts = series.find(([s]) => s === (a.entity ?? emphasis))?.[1] ?? [];
		const pt = (a.period && pts.find((p) => p.p === a.period)) || pts[pts.length - 1];
		if (!pt) return [];
		const px = x(pt.t), py = y(pt.v), right = px < (ml + width - mr) / 2;
		const lines = wrapText(a.text, Math.max(14, Math.min(34, Math.floor((right ? width - mr - px : px - ml) / (fs * 0.5)) - 3)));
		return [{ px, py, tx: right ? px + 12 * fontScale : px - 12 * fontScale, ty: py + 18 * fontScale, anchor: right ? 'start' : 'end', lines }];
	}));
</script>

<div style="position:relative; width:{width}px; max-width:100%;">
<svg bind:this={svgEl} viewBox="0 0 {width} {height}" {width} {height} role="img" aria-label="Waves" font-family={LABEL} font-size={fs} style="display:block; max-width:100%; height:auto;" onpointermove={onMove} onpointerleave={() => { hoverP = null; hovered = null; pointer = null; }}>
	{#if readout}<line x1={readout.px} x2={readout.px} y1={mt} y2={height - mb} stroke={CONTEXT_STRONG} stroke-width="0.6" stroke-dasharray="2 3" />{/if}
	{#each ticks as t (t)}
		<line x1={ml} x2={width - mr} y1={y(t)} y2={y(t)} stroke={t === 0 ? CONTEXT_STRONG : GRID} stroke-width={t === 0 ? 0.75 : 0.5} />
		<text x={ml - 6 * fontScale} y={y(t) + fs * 0.35} text-anchor="end" fill={MUTED} font-family={NUM} font-size={fs * 0.9}>{fmtTick(t, unit, ticks)}</text>
	{/each}
	{#each xticks as d (+d)}
		<text x={x(d)} y={height - mb + fs * 1.3} text-anchor="middle" fill={MUTED} font-size={fs * 0.9}>{tickLabel(d)}</text>
	{/each}
	{#each series as [id, pts] (id)}
		{@const em = id === emphasis}
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<g onpointerenter={() => (hovered = id)} onpointerleave={() => (hovered = null)}>
		<path d={pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ')} fill="none" stroke="transparent" stroke-width={9 * fontScale} />
		<path d={pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ')} fill="none" stroke={em ? EMPH : hovered === id ? CONTEXT_STRONG : CONTEXT} stroke-width={0.75 * fontScale} stroke-dasharray={em ? '' : '2 3'} />
		{#each pts as p (p.p)}
			<circle cx={x(p.t)} cy={y(p.v)} r={(em ? 5 : hoverP === p.p ? 4.5 : 3.5) * fontScale} fill={em ? EMPH : PAPER} stroke={em ? EMPH : CONTEXT_STRONG} stroke-width={1 * fontScale} />
			{#if em}<text x={x(p.t)} y={y(p.v) - 9 * fontScale} text-anchor="middle" fill={TEXT} font-family={NUM} font-size={fsNum}>{fmt(p.v, unit)}</text>{/if}
		{/each}
		</g>
	{/each}
	{#each labels as l (l.id)}
		<text x={width - mr + 8 * fontScale} y={l.y + fs * 0.35} fill={l.id === emphasis || l.id === hovered ? TEXT : MUTED} font-weight={l.id === emphasis ? 600 : 400}>{name(l.id)}</text>
	{/each}
	{#each notes as n, i (i)}
		{#each n.lines as l, k (k)}<text x={n.tx} y={n.ty + k * fs * 1.3} text-anchor={n.anchor} fill={TEXT} font-family={SERIF} font-size={fs}>{l}</text>{/each}
	{/each}
</svg>
{#if readout && pointer}
	<Tooltip x={readout.px / width} y={pointer.y / height} title={hoverP ?? ''} rows={readout.at.map((s) => ({ label: name(s.id), value: fmt(s.pt.v, unit), strong: s.id === emphasis || s.id === hovered, color: s.id === emphasis ? EMPH : CONTEXT_STRONG }))} />
{/if}
</div>

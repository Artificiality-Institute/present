<script lang="ts">
	/**
	 * Recipe scatter: two measures set against each other, one dot for each thing. The measure the chart is
	 * about runs up the side and the one it is set against along the bottom. The field is context gray, the
	 * subject is the emphasis colour and named, the nation is a stronger gray and named; anything else is
	 * named when the pointer is on it. A dashed hairline marks each measure's median, so a reader sees at once
	 * which side of both the subject sits on. Horizontal gridlines only; each axis says what it measures in a
	 * few words at its end. No trend line: the chart shows the dots and claims nothing they do not.
	 */
	import { scaleLinear } from 'd3-scale';
	import { extent, median } from 'd3-array';
	import type { Row, Annotation } from '../types';
	import { cellValue, fmt, fmtTick, unitLabel, wrapText } from '../format';
	import { svgPoint } from '../pointer';
	import { EMPH, CONTEXT, CONTEXT_STRONG, GRID, TEXT, MUTED, LABEL, NUM, SERIF } from '../palette';
	import Tooltip from '../frames/Tooltip.svelte';

	let {
		rows,
		emphasis,
		name = (id: string) => id,
		axis = (r: Row) => (r.dims.axis === 'x' ? 'x' : 'y') as 'x' | 'y',
		xName = '',
		yName = '',
		named = ['US'] as string[],
		width = 720,
		height = 300,
		fontScale = 1,
		annotations = [] as Annotation[]
	}: {
		rows: Row[]; emphasis: string; name?: (id: string) => string;
		/** which measure a row of data is: along the bottom ('x') or up the side ('y') */
		axis?: (r: Row) => 'x' | 'y';
		xName?: string; yName?: string;
		/** entities named on the chart besides the emphasised one */
		named?: string[];
		width?: number; height?: number; fontScale?: number; annotations?: Annotation[];
	} = $props();

	let svgEl = $state<SVGSVGElement | null>(null);
	let hovered = $state<string | null>(null);
	let pointer = $state<{ x: number; y: number } | null>(null);

	const fs = $derived(11 * fontScale);
	const points = $derived.by(() => {
		const m = new Map<string, { id: string; x?: Row; y?: Row }>();
		for (const r of rows) {
			const p = m.get(r.entity) ?? m.set(r.entity, { id: r.entity }).get(r.entity)!;
			const k = axis(r);
			if (!p[k]) p[k] = r;
		}
		return [...m.values()].filter((p): p is { id: string; x: Row; y: Row } => !!p.x && !!p.y);
	});
	const n = $derived(points.length);
	const xUnit = $derived(points[0]?.x.unit ?? ''), yUnit = $derived(points[0]?.y.unit ?? '');
	const caption = $derived(annotations.filter((a) => !a.entity).flatMap((a) => wrapText(a.text, Math.floor(width / (fs * 0.5)))));
	const captionH = $derived(caption.length ? caption.length * fs * 1.3 + 0.5 * fs : 0);
	const mt = $derived(22 * fontScale), mb = $derived(36 * fontScale + captionH), mr = $derived(34 * fontScale);
	// money keeps its sign on the axis; anything else is the plain number, its unit named at the axis's end
	const tick = (t: number, unit: string, ticks: number[]) => (/^(USD|EUR|GBP)/.test(unit) ? cellValue(t, unit, true, true) : fmtTick(t, unit, ticks));
	function padded(vs: number[]): [number, number] {
		let [lo, hi] = extent(vs) as [number, number];
		if (lo === undefined) return [0, 1];
		if (lo === hi) hi = lo + 1;
		const pad = (hi - lo) * 0.08;
		return [lo - pad, hi + pad];
	}
	const y = $derived(scaleLinear().domain(padded(points.map((p) => p.y.value))).range([height - mb, mt]).nice(4));
	const yticks = $derived(y.ticks(4));
	const ml = $derived(Math.max(36 * fontScale, 10 * fontScale + Math.max(0, ...yticks.map((t) => tick(t, yUnit, yticks).length)) * 0.62 * fs));
	const x = $derived(scaleLinear().domain(padded(points.map((p) => p.x.value))).range([ml, width - mr]).nice(5));
	const xticks = $derived(x.ticks(Math.max(3, Math.min(7, Math.floor((width - ml - mr) / (90 * fontScale))))));
	const medX = $derived(median(points, (p) => p.x.value) ?? 0), medY = $derived(median(points, (p) => p.y.value) ?? 0);
	const withUnit = (v: number, unit: string) => fmt(v, unit) + unitLabel(unit);
	const axisWords = (nm: string, unit: string) => [nm, unit === 'percent' ? 'percent' : unitLabel(unit).trim()].filter(Boolean).join(', ');

	const rank = (id: string) => (id === emphasis ? 3 : hovered === id ? 2 : named.includes(id) ? 1 : 0);
	const ordered = $derived([...points].sort((a, b) => rank(a.id) - rank(b.id)));
	const color = (id: string) => (id === emphasis ? EMPH : named.includes(id) || hovered === id ? CONTEXT_STRONG : CONTEXT);
	// A named dot's label, with any sentence about it beneath, goes on whichever side of the dot (right or left, level,
	// above or below) is inside the chart, clear of the labels already placed, and covers the fewest dots. The
	// emphasised dot chooses first.
	const labels = $derived.by(() => {
		const dots = points.map((p) => [x(p.x.value), y(p.y.value)] as [number, number]);
		const placed: { x0: number; y0: number; w: number; h: number }[] = [];
		const lh = fs * 1.3, gap = 8 * fontScale;
		return ordered.filter((p) => rank(p.id) > 0).reverse().map((p) => {
			const px = x(p.x.value), py = y(p.y.value);
			const note = annotations.find((a) => a.entity === p.id);
			const lines = note ? wrapText(note.text, 26) : [];
			const w = Math.max(name(p.id).length * fs * 0.6, ...lines.map((l) => l.length * fs * 0.5)), h = (1 + lines.length) * lh;
			const options = (['right', 'left'] as const).flatMap((side) => ([0, -1, 1] as const).map((v, k) => {
				const x0 = side === 'right' ? px + gap : px - gap - w;
				const y0 = v === 0 ? py - lh * 0.65 : v < 0 ? py - gap - h : py + gap;
				const inside = x0 >= ml && x0 + w <= width && y0 >= 0 && y0 + h <= height - mb + fs;
				const clash = placed.some((b) => x0 < b.x0 + b.w + 4 && b.x0 < x0 + w + 4 && y0 < b.y0 + b.h + 2 && b.y0 < y0 + h + 2);
				const hits = dots.filter(([qx, qy]) => !(qx === px && qy === py) && qx >= x0 - 3 && qx <= x0 + w + 3 && qy >= y0 - 3 && qy <= y0 + h + 3).length;
				return { side, x0, y0, cost: (inside ? 0 : 1000) + (clash ? 100 : 0) + hits * 4 + k + (side === 'left' ? 0.5 : 0) };
			})).sort((a, b) => a.cost - b.cost);
			const o = options[0];
			placed.push({ x0: o.x0, y0: o.y0, w, h });
			return { id: p.id, tx: o.side === 'right' ? o.x0 : o.x0 + w, ty: o.y0 + fs, anchor: o.side === 'right' ? 'start' : 'end', lines };
		});
	});
	const hp = $derived(hovered ? points.find((p) => p.id === hovered) : undefined);
</script>

<div style="position:relative; width:{width}px; max-width:100%;">
<svg bind:this={svgEl} viewBox="0 0 {width} {height}" {width} {height} role="img" aria-label="Scatter of {n} points" font-family={LABEL} font-size={fs} style="display:block; max-width:100%; height:auto;"
	onpointermove={(e) => svgEl && (pointer = svgPoint(e, svgEl))} onpointerleave={() => { hovered = null; pointer = null; }}>
	{#each yticks as t (t)}
		<line x1={ml} x2={width - mr} y1={y(t)} y2={y(t)} stroke={t === 0 ? CONTEXT_STRONG : GRID} stroke-width={t === 0 ? 0.75 : 0.5} />
		<text x={ml - 6 * fontScale} y={y(t) + fs * 0.35} text-anchor="end" fill={MUTED} font-family={NUM} font-size={fs * 0.9}>{tick(t, yUnit, yticks)}</text>
	{/each}
	{#each xticks as t (t)}
		<text x={x(t)} y={height - mb + fs * 1.3} text-anchor="middle" fill={MUTED} font-family={NUM} font-size={fs * 0.9}>{tick(t, xUnit, xticks)}</text>
	{/each}
	<text x={0} y={fs * 0.95} fill={MUTED} font-size={fs * 0.9}>{axisWords(yName, yUnit)}</text>
	<text x={width - mr} y={height - mb + fs * 2.75} text-anchor="end" fill={MUTED} font-size={fs * 0.9}>{axisWords(xName, xUnit)}</text>
	{#if n > 4}
		<line x1={x(medX)} x2={x(medX)} y1={mt} y2={height - mb} stroke={CONTEXT_STRONG} stroke-width="0.75" stroke-dasharray="2 3" />
		<line x1={ml} x2={width - mr} y1={y(medY)} y2={y(medY)} stroke={CONTEXT_STRONG} stroke-width="0.75" stroke-dasharray="2 3" />
		<text x={x(medX) + 4 * fontScale} y={mt + fs * 0.8} fill={MUTED} font-size={fs * 0.9}>median {fmt(medX, xUnit)}</text>
		<text x={width - mr} y={y(medY) - 4 * fontScale} text-anchor="end" fill={MUTED} font-size={fs * 0.9}>median {fmt(medY, yUnit)}</text>
	{/if}
	{#each ordered as p (p.id)}
		{@const em = p.id === emphasis}
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<g onpointerenter={() => (hovered = p.id)} onpointerleave={() => (hovered = null)}>
			<circle cx={x(p.x.value)} cy={y(p.y.value)} r={9 * fontScale} fill="transparent" />
			<circle cx={x(p.x.value)} cy={y(p.y.value)} r={(em ? 4.6 : 3.4) * fontScale} fill={color(p.id)} fill-opacity={em || rank(p.id) > 0 ? 1 : 0.8} />
		</g>
	{/each}
	{#each labels as l (l.id)}
		<text x={l.tx} y={l.ty} text-anchor={l.anchor} fill={l.id === emphasis || hovered === l.id ? TEXT : MUTED} font-weight={l.id === emphasis ? 600 : 400} style="pointer-events:none;">{name(l.id)}</text>
		{#each l.lines as line, k (k)}
			<text x={l.tx} y={l.ty + (k + 1) * fs * 1.3} text-anchor={l.anchor} fill={TEXT} font-family={SERIF} font-size={fs} style="pointer-events:none;">{line}</text>
		{/each}
	{/each}
	{#each caption as l, m (m)}
		<text x="0" y={height - captionH + (m + 1) * fs * 1.3} fill={TEXT} font-family={SERIF} font-size={fs}>{l}</text>
	{/each}
</svg>
{#if hp && pointer}
	<Tooltip x={x(hp.x.value) / width} y={y(hp.y.value) / height} title={name(hp.id)} rows={[{ label: yName || 'up the side', value: withUnit(hp.y.value, yUnit), strong: true }, { label: xName || 'along the bottom', value: withUnit(hp.x.value, xUnit) }]} />
{/if}
</div>

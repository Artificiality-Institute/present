<script lang="ts">
	/**
	 * Recipe line: entities over time, each named at its right end (no legend). The emphasised entity is
	 * the emphasis colour, a second entity named in `secondary` is the secondary colour, 'US' is a stronger
	 * gray, everything else context gray. Horizontal hairline gridlines only; the latest value is printed
	 * beside each end label (style/charts.md). The same component draws a panel of small multiples.
	 * Hover: the nearest period gets a hairline, a dot on every series and a readout of each value; a
	 * hovered series is brought forward with its label. `ranges` gives a low and a high around some of the values
	 * (a margin, an interval): they are drawn as a pale band in the series' own colour, behind every line.
 * The value axis starts at zero unless that would press the data into less than a quarter of the height, and
 * a score's chart gives its whole scale in `scale` (axis.ts). A series of exactly two readings is two dots,
 * the earlier hollow and the later filled, joined by a dashed line: nothing was measured between them. When
 * every series is two readings the earlier value is printed beside its dot, as the later is at the line's end.
	 */
	import { scaleLinear, scaleTime } from 'd3-scale';
	import { extent } from 'd3-array';
	import type { Row, Annotation, RangeMark } from '../types';
	import { fmt, fmtTick, wrapText } from '../format';
	import { periodDate } from '../state';
	import { nudgeLabels, valueDomain, yearTicks } from '../axis';
	import { svgPoint } from '../pointer';
	import { getPublication } from '../publication';
	import { EMPH, SECOND, CONTEXT, CONTEXT_STRONG, FAINT, GRID, TEXT, MUTED, PAPER, LABEL, NUM, SERIF } from '../palette';
	import Tooltip from '../frames/Tooltip.svelte';

	const publication = getPublication();

	let {
		rows,
		emphasis,
		unit,
		name = (id: string) => id,
		secondary = '',
		width = 720,
		height = 300,
		fontScale = 1,
		labelRight = 170,
		zero = false,
		faint = [] as string[],
		domain = null as [number, number] | null,
		scale = null as [number, number] | null,
		endLabels = 'name' as 'name' | 'value' | 'none',
		showAxis = true,
		ranges = [] as RangeMark[],
		annotations = [] as Annotation[]
	}: {
		rows: Row[]; emphasis: string; unit: string; name?: (id: string) => string; secondary?: string; width?: number; height?: number;
		fontScale?: number; labelRight?: number; zero?: boolean; faint?: string[]; domain?: [number, number] | null; /** the whole scale of a score, such as [1, 5]: the axis runs from one end to the other */ scale?: [number, number] | null; endLabels?: 'name' | 'value' | 'none'; showAxis?: boolean; ranges?: RangeMark[]; annotations?: Annotation[];
	} = $props();

	let svgEl = $state<SVGSVGElement | null>(null);
	let hovered = $state<string | null>(null);
	let hoverP = $state<string | null>(null);
	let pointer = $state<{ x: number; y: number } | null>(null);

	const fs = $derived(11 * fontScale);
	const mt = $derived(8 * fontScale), mb = $derived(22 * fontScale);
	// room for the end labels: the longest name plus a value, or just a value
	const longest = $derived(Math.max(0, ...[...new Set(rows.map((r) => r.entity))].filter((e) => !faint.includes(e)).map((e) => name(e).length)));
	const mr = $derived(endLabels === 'none' ? 10 * fontScale : endLabels === 'value' ? 46 * fontScale : Math.min(Math.max(labelRight, longest * 0.56 * fs + 56 * fontScale), width * 0.42));

	const comparator = $derived(publication.comparator ?? 'US');
	const series = $derived.by(() => {
		const m = new Map<string, { t: Date; v: number; p: string }[]>();
		for (const r of rows) (m.get(r.entity) ?? m.set(r.entity, []).get(r.entity)!).push({ t: periodDate(r.period), v: r.value, p: r.period });
		for (const pts of m.values()) pts.sort((a, b) => +a.t - +b.t);
		// draw order: faint, context, comparator, secondary, emphasis last so it sits on top
		const rank = (id: string) => (id === emphasis ? 4 : id === secondary ? 3 : comparator && id === comparator ? 2 : faint.includes(id) ? 0 : 1);
		return [...m.entries()].sort((a, b) => rank(a[0]) - rank(b[0]));
	});
	const all = $derived([...rows.map((r) => r.value), ...ranges.flatMap((g) => [g.low, g.high])]);
	const yDomain = $derived.by((): [number, number] => {
		if (domain) return domain;
		const [lo, hi] = extent(all) as [number | undefined, number | undefined];
		return valueDomain(lo, hi, { scale, zero, unit });
	});
	// a score's scale is drawn end to end, not rounded outward
	const y = $derived(scale && !domain ? scaleLinear().domain(yDomain).range([height - mb, mt]) : scaleLinear().domain(yDomain).range([height - mb, mt]).nice(4));
	// about four gridlines; in a panel too short to keep their numbers apart, about two (the scale itself does not change)
	const ticks = $derived(y.ticks(height - mb - mt >= 8 * fs ? 4 : 2));
	// left gutter follows the widest tick label
	const ml = $derived(Math.max(36 * fontScale, 10 * fontScale + Math.max(0, ...ticks.map((t) => fmtTick(t, unit, ticks).length)) * 0.62 * fs));
	// two readings a series: when that is every series on the chart, the earlier value is printed left of its dot
	const pairs = $derived(endLabels === 'name' && series.length > 0 && series.every(([, pts]) => pts.length === 2));
	const inset = $derived(pairs ? Math.max(0, ...series.filter(([id]) => !faint.includes(id)).map(([, pts]) => fmt(pts[0].v, unit).length)) * 0.62 * fs * 0.9 + 12 * fontScale : 0);
	const x = $derived(scaleTime().domain(extent(rows, (r) => periodDate(r.period)) as [Date, Date]).range([ml + inset, width - mr]));
	// annual data gets one tick per year it holds (thinned to fit); everything else uses the time scale's ticks
	const annual = $derived(rows.length > 0 && rows.every((r) => /^\d{4}$/.test(r.period)));
	const maxTicks = $derived(Math.max(2, Math.min(8, Math.floor((width - ml - mr) / (70 * fontScale)))));
	const xticks = $derived.by(() => {
		const ys = [...new Set(rows.map((r) => r.period))].sort();
		const step = Math.ceil(ys.length / maxTicks);
		let picked = annual ? ys.filter((_, i) => i % step === 0 || i === ys.length - 1).map(periodDate) : x.ticks(Math.min(7, maxTicks));
		// dates labelled by year alone: where two of them would print the same year, one label a year instead
		if (!annual && new Set(picked.map(tickLabel)).size < picked.length) picked = yearTicks(x.domain() as [Date, Date], maxTicks);
		// In a panel too narrow for them, two dates would be printed over one another: working back from the latest,
		// a date is left out when it would touch the one kept after it. Where the dates have room, none is left out.
		const wide = (d: Date) => tickLabel(d).length * 0.55 * fs * 0.9 + 2 * fontScale;
		const kept: Date[] = [];
		for (const d of [...picked].reverse()) if (!kept.length || x(kept[0]) - x(d) >= (wide(kept[0]) + wide(d)) / 2) kept.unshift(d);
		return kept;
	});
	const periods = $derived([...new Set(rows.map((r) => r.period))].sort((a, b) => +periodDate(a) - +periodDate(b)));

	function color(id: string) {
		return id === emphasis ? EMPH : id === secondary ? SECOND : hovered === id ? CONTEXT_STRONG : comparator && id === comparator ? CONTEXT_STRONG : faint.includes(id) ? FAINT : CONTEXT;
	}
	function path(pts: { t: Date; v: number }[]) {
		return pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ');
	}
	// end labels, nudged apart and clamped within the plot height so bottom labels never clip
	const labels = $derived.by(() => {
		const items = series
			.filter(([id]) => !faint.includes(id))
			.map(([id, pts]) => ({ id, y: y(pts[pts.length - 1].v), v: pts[pts.length - 1].v }));
		return nudgeLabels(items, fs * 1.15, mt + fs * 0.4, height - mb + fs * 0.2);
	});
	// the earlier value of each two-reading series, left of its dot, nudged apart like the end labels
	const starts = $derived.by(() => {
		if (!pairs) return [];
		const items = series.filter(([id]) => !faint.includes(id)).map(([id, pts]) => ({ id, x: x(pts[0].t), y: y(pts[0].v), v: pts[0].v }));
		return nudgeLabels(items, fs * 1.15, mt + fs * 0.4, height - mb + fs * 0.2);
	});
	// a range around a value: for each series that has any, the band from its lows to its highs, in time order
	const bands = $derived.by(() => {
		const m = new Map<string, { t: Date; lo: number; hi: number; p: string }[]>();
		for (const g of ranges) if (series.some(([id, pts]) => id === g.entity && pts.some((p) => p.p === g.period))) (m.get(g.entity) ?? m.set(g.entity, []).get(g.entity)!).push({ t: periodDate(g.period), lo: g.low, hi: g.high, p: g.period });
		for (const pts of m.values()) pts.sort((a, b) => +a.t - +b.t);
		return [...m.entries()];
	});
	function area(pts: { t: Date; lo: number; hi: number }[]) {
		const up = pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(p.hi).toFixed(1)}`).join(' ');
		const down = [...pts].reverse().map((p) => `L${x(p.t).toFixed(1)},${y(p.lo).toFixed(1)}`).join(' ');
		return `${up} ${down} Z`;
	}
	const rangeAt = (id: string, p: string) => ranges.find((g) => g.entity === id && g.period === p);
	function tickLabel(d: Date) {
		const span = (+x.domain()[1] - +x.domain()[0]) / 86400000;
		return annual || span > 900 ? String(d.getUTCFullYear()) : d.toLocaleDateString('en-US', { month: 'short', year: '2-digit', timeZone: 'UTC' });
	}
	// annotations: at the named entity's point for the period (or its last point). The text goes to whichever
	// side of the point (right or left, above or below) covers the fewest data points, so it sits in clear space.
	const notes = $derived.by(() => {
		const pts_all = series.flatMap(([, pts]) => pts.map((p) => [x(p.t), y(p.v)] as [number, number]));
		const lh = fs * 1.3;
		return annotations.map((a) => {
			const id = a.entity && series.some(([s]) => s === a.entity) ? a.entity : emphasis;
			const pts = series.find(([s]) => s === id)?.[1] ?? [];
			const pt = (a.period && pts.find((p) => p.p === a.period)) || pts[pts.length - 1];
			if (!pt) return null;
			const px = x(pt.t), py = y(pt.v);
			const gap = 14 * fontScale;
			const candidates = (['right', 'left'] as const).flatMap((side) => (['above', 'below'] as const).map((vert) => {
				const room = side === 'right' ? width - mr - px - gap : px - ml - gap;
				if (room < fs * 7) return null;
				const lines = wrapText(a.text, Math.min(34, Math.max(14, Math.floor(room / (fs * 0.5)))));
				const w = Math.max(...lines.map((l) => l.length)) * fs * 0.5, h = lines.length * lh;
				const x0 = side === 'right' ? px + gap : px - gap - w;
				const y0 = vert === 'above' ? py - 10 * fontScale - h : py + 10 * fontScale;
				if (y0 < mt - fs || y0 + h > height - mb + fs) return null;
				const pad = 4 * fontScale;
				const hits = pts_all.filter(([qx, qy]) => qx >= x0 - pad && qx <= x0 + w + pad && qy >= y0 - pad && qy <= y0 + h + pad).length;
				return { side, vert, lines, x0, y0, w, h, hits, order: (side === 'right' ? 0 : 2) + (vert === 'above' ? 0 : 1) };
			})).filter((c): c is NonNullable<typeof c> => c !== null).sort((a, b) => a.hits - b.hits || a.order - b.order);
			const c = candidates[0];
			if (!c) return null;
			const tx = c.side === 'right' ? c.x0 : c.x0 + c.w;
			return { px, py, tx, ty: c.y0 + fs, lines: c.lines, anchor: c.side === 'right' ? 'start' : 'end', lx: c.side === 'right' ? c.x0 - 3 * fontScale : c.x0 + c.w + 3 * fontScale, ly: c.vert === 'above' ? c.y0 + c.h - fs * 0.3 : c.y0 + fs * 0.7 };
		}).filter((n): n is NonNullable<typeof n> => n !== null);
	});

	// hover: the nearest period to the pointer, every series' value there
	function onMove(e: PointerEvent) {
		if (!svgEl || !periods.length) return;
		const pt = svgPoint(e, svgEl);
		pointer = pt;
		if (pt.x < ml - 6 || pt.x > width - mr + 6) { hoverP = null; return; }
		let best = periods[0], bd = Infinity;
		for (const p of periods) { const d = Math.abs(x(periodDate(p)) - pt.x); if (d < bd) { bd = d; best = p; } }
		hoverP = best;
	}
	function onLeave() { hoverP = null; hovered = null; pointer = null; }
	const readout = $derived.by(() => {
		if (!hoverP) return null;
		const at = series
			.filter(([id]) => !faint.includes(id))
			.map(([id, pts]) => ({ id, pt: pts.find((p) => p.p === hoverP) }))
			.filter((s): s is { id: string; pt: { t: Date; v: number; p: string } } => !!s.pt)
			.sort((a, b) => (a.id === emphasis ? -1 : b.id === emphasis ? 1 : b.pt.v - a.pt.v));
		if (!at.length) return null;
		return { px: x(periodDate(hoverP)), at };
	});
	function onKeydown(e: KeyboardEvent) {
		if (!periods.length) return;
		const cur = hoverP ? periods.indexOf(hoverP) : -1;
		if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
			e.preventDefault();
			const next = cur < 0 ? periods.length - 1 : Math.min(periods.length - 1, cur + 1);
			hoverP = periods[next];
			pointer = { x: x(periodDate(hoverP)), y: height * 0.35 };
		} else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
			e.preventDefault();
			const prev = cur <= 0 ? 0 : cur - 1;
			hoverP = periods[prev];
			pointer = { x: x(periodDate(hoverP)), y: height * 0.35 };
		} else if (e.key === 'Escape') {
			onLeave();
		}
	}
	const descText = $derived.by(() => {
		const visible = series.filter(([id]) => !faint.includes(id));
		if (!visible.length || !periods.length) return 'Line chart over time.';
		const emPts = visible.find(([id]) => id === emphasis)?.[1] ?? visible[0][1];
		const emId = visible.find(([id]) => id === emphasis)?.[0] ?? visible[0][0];
		const first = emPts[0];
		const last = emPts[emPts.length - 1];
		return `Line chart from ${periods[0]} to ${periods[periods.length - 1]} (${visible.length} series). ${name(emId)} moves from ${fmt(first.v, unit)} (${first.p}) to ${fmt(last.v, unit)} (${last.p}).`;
	});
</script>

<div style="position:relative; width:{width}px; max-width:100%;">
<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
<svg bind:this={svgEl} viewBox="0 0 {width} {height}" {width} {height} role="img" tabindex={showAxis ? 0 : undefined} aria-label="Line chart" font-family={LABEL} font-size={fs} style="display:block; max-width:100%; height:auto;" onpointermove={onMove} onpointerleave={onLeave} onkeydown={showAxis ? onKeydown : undefined} onblur={onLeave}>
	<desc>{descText}</desc>
	{#each ticks as t (t)}
		<line x1={ml} x2={width - mr} y1={y(t)} y2={y(t)} stroke={t === 0 ? CONTEXT_STRONG : GRID} stroke-width={t === 0 ? 0.75 : 0.5} />
		{#if showAxis}<text x={ml - 6 * fontScale} y={y(t) + fs * 0.35} text-anchor="end" fill={MUTED} font-family={NUM} font-size={fs * 0.9}>{fmtTick(t, unit, ticks)}</text>{/if}
	{/each}
	{#if showAxis}
		{#each xticks as d (+d)}
			<text x={x(d)} y={height - mb + fs * 1.3} text-anchor="middle" fill={MUTED} font-size={fs * 0.9}>{tickLabel(d)}</text>
		{/each}
	{/if}
	{#if readout}
		<line x1={readout.px} x2={readout.px} y1={mt} y2={height - mb} stroke={CONTEXT_STRONG} stroke-width="0.6" stroke-dasharray="2 3" />
	{/if}
	{#each bands as [id, pts] (id)}
		{#if pts.length > 1}
			<path d={area(pts)} fill={color(id)} fill-opacity="0.16" stroke="none" />
		{:else}
			<line x1={x(pts[0].t)} x2={x(pts[0].t)} y1={y(pts[0].lo)} y2={y(pts[0].hi)} stroke={color(id)} stroke-opacity="0.5" stroke-width={3 * fontScale} />
		{/if}
	{/each}
	{#each series as [id, pts] (id)}
		{@const c = color(id)}
		{@const em = id === emphasis || id === secondary}
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<g onpointerenter={() => (hovered = id)} onpointerleave={() => (hovered = null)}>
			<path d={path(pts)} fill="none" stroke="transparent" stroke-width={9 * fontScale} />
			{#if pts.length === 2}
				<path d={path(pts)} fill="none" stroke={c} stroke-width={em || hovered === id ? 1.25 * fontScale : 1 * fontScale} stroke-dasharray="{1 * fontScale} {3.5 * fontScale}" stroke-linecap="round" />
			{:else}
				<path d={path(pts)} fill="none" stroke={c} stroke-width={em || hovered === id ? 1.75 * fontScale : 1.25 * fontScale} stroke-linejoin="round" stroke-linecap="round" />
			{/if}
		</g>
		{#if !faint.includes(id)}
			{#if pts.length === 2}
				<circle cx={x(pts[0].t)} cy={y(pts[0].v)} r={3.2 * fontScale} fill={PAPER} stroke={c} stroke-width={1.5 * fontScale} />
				<circle cx={x(pts[1].t)} cy={y(pts[1].v)} r={3.6 * fontScale} fill={c} />
			{:else}
				<circle cx={x(pts[pts.length - 1].t)} cy={y(pts[pts.length - 1].v)} r={2.2 * fontScale} fill={c} />
			{/if}
		{/if}
	{/each}
	{#if readout}
		{#each readout.at as s (s.id)}
			<circle cx={readout.px} cy={y(s.pt.v)} r={3.2 * fontScale} fill={PAPER} stroke={color(s.id)} stroke-width={1.5 * fontScale} />
		{/each}
	{/if}
	{#each notes as n, i (i)}
		<circle cx={n.px} cy={n.py} r={3.2 * fontScale} fill={PAPER} stroke={TEXT} stroke-width={1 * fontScale} />
		<line x1={n.px} y1={n.py} x2={n.lx} y2={n.ly} stroke={CONTEXT_STRONG} stroke-width="0.6" />
		{#each n.lines as l, k (k)}
			<text x={n.tx} y={n.ty + k * fs * 1.3} text-anchor={n.anchor} fill={TEXT} font-family={SERIF} font-size={fs}>{l}</text>
		{/each}
	{/each}
	{#each starts as l (l.id)}
		<text x={l.x - 8 * fontScale} y={l.y + fs * 0.35} text-anchor="end" fill={MUTED} font-family={NUM} font-size={fs * 0.9}>{fmt(l.v, unit)}</text>
	{/each}
	{#if endLabels !== 'none'}
		{#each labels as l (l.id)}
			{@const em = l.id === emphasis || l.id === secondary}
			<text x={width - mr + 7 * fontScale} y={l.y + fs * 0.35} fill={em || hovered === l.id ? TEXT : MUTED} font-weight={em ? 600 : 400} >{#if endLabels === 'name'}{name(l.id)}{/if}<tspan font-family={NUM} font-weight="400" font-size={fs * 0.9} fill={MUTED}>{endLabels === 'name' ? ' ' : ''}{fmt(l.v, unit)}</tspan></text>
		{/each}
	{/if}
</svg>
{#if readout && pointer}
	<Tooltip x={readout.px / width} y={pointer.y / height} title={hoverP ?? ''} rows={readout.at.map((s) => ({ label: name(s.id), value: fmt(s.pt.v, unit) + (rangeAt(s.id, s.pt.p) ? ` (${fmt(rangeAt(s.id, s.pt.p)!.low, unit)} to ${fmt(rangeAt(s.id, s.pt.p)!.high, unit)})` : ''), strong: s.id === emphasis || s.id === hovered, color: color(s.id) }))} />
{/if}
</div>

<script lang="ts">
	/**
	 * Recipe line: entities over time, each named at its right end (no legend). The emphasised entity is
	 * the emphasis colour, a second entity named in `secondary` is brand blue, 'US' is a stronger gray,
	 * everything else context gray. Horizontal hairline gridlines only; the latest value is printed
	 * beside each end label (style/charts.md). The same component draws a panel of small multiples.
	 */
	import { scaleLinear, scaleTime } from 'd3-scale';
	import { extent } from 'd3-array';
	import type { Row } from '../types';
	import { fmt, fmtTick } from '../format';
	import { periodDate } from '../state';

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
		endLabels = 'name' as 'name' | 'value' | 'none',
		showAxis = true
	}: {
		rows: Row[]; emphasis: string; unit: string; name?: (id: string) => string; secondary?: string; width?: number; height?: number;
		fontScale?: number; labelRight?: number; zero?: boolean; faint?: string[]; domain?: [number, number] | null; endLabels?: 'name' | 'value' | 'none'; showAxis?: boolean;
	} = $props();

	const EMPH = '#C8643C', SECOND = '#054364', CONTEXT = '#B8B6AE', CONTEXT_STRONG = '#6B6B66', GRID = '#D9D6CC', TEXT = '#232323', MUTED = '#6B6B66', FAINT = '#E3E0D6';
	const LABEL = 'Inter, system-ui, sans-serif', NUM = '"JetBrains Mono", ui-monospace, monospace';

	const fs = $derived(11 * fontScale);
	const mt = $derived(8 * fontScale), mb = $derived(22 * fontScale);
	// room for the end labels: the longest name plus a value, or just a value
	const longest = $derived(Math.max(0, ...[...new Set(rows.map((r) => r.entity))].filter((e) => !faint.includes(e)).map((e) => name(e).length)));
	const mr = $derived(endLabels === 'none' ? 10 * fontScale : endLabels === 'value' ? 46 * fontScale : Math.min(Math.max(labelRight, longest * 0.56 * fs + 56 * fontScale), width * 0.42));

	const series = $derived.by(() => {
		const m = new Map<string, { t: Date; v: number; p: string }[]>();
		for (const r of rows) (m.get(r.entity) ?? m.set(r.entity, []).get(r.entity)!).push({ t: periodDate(r.period), v: r.value, p: r.period });
		for (const pts of m.values()) pts.sort((a, b) => +a.t - +b.t);
		// draw order: faint, context, US, secondary, emphasis last so it sits on top
		const rank = (id: string) => (id === emphasis ? 4 : id === secondary ? 3 : id === 'US' ? 2 : faint.includes(id) ? 0 : 1);
		return [...m.entries()].sort((a, b) => rank(a[0]) - rank(b[0]));
	});
	const all = $derived(rows.map((r) => r.value));
	const yDomain = $derived.by((): [number, number] => {
		if (domain) return domain;
		let [lo, hi] = extent(all) as [number, number];
		if (lo === undefined) return [0, 1];
		if (zero || (lo > 0 && hi / Math.max(lo, 1e-9) > 3)) lo = Math.min(0, lo);
		if (lo === hi) hi = lo + 1;
		const pad = (hi - lo) * 0.06;
		return [lo < 0 || lo > 0 ? lo - pad : 0, hi + pad];
	});
	const y0 = $derived(scaleLinear().domain(yDomain).range([height - mb, mt]).nice(4));
	const y = $derived(y0);
	// left gutter follows the widest tick label
	const ml = $derived(Math.max(36 * fontScale, 10 * fontScale + Math.max(0, ...y0.ticks(4).map((t) => fmtTick(t, unit, y0.ticks(4)).length)) * 0.62 * fs));
	const x = $derived(scaleTime().domain(extent(rows, (r) => periodDate(r.period)) as [Date, Date]).range([ml, width - mr]));
	const ticks = $derived(y.ticks(4));
	// annual data gets one tick per year it holds (thinned to fit); everything else uses the time scale's ticks
	const annual = $derived(rows.length > 0 && rows.every((r) => /^\d{4}$/.test(r.period)));
	const maxTicks = $derived(Math.max(2, Math.min(8, Math.floor((width - ml - mr) / (70 * fontScale)))));
	const xticks = $derived.by(() => {
		if (!annual) return x.ticks(Math.min(7, maxTicks));
		const ys = [...new Set(rows.map((r) => r.period))].sort();
		const step = Math.ceil(ys.length / maxTicks);
		return ys.filter((_, i) => i % step === 0 || i === ys.length - 1).map(periodDate);
	});

	function color(id: string) {
		return id === emphasis ? EMPH : id === secondary ? SECOND : id === 'US' ? CONTEXT_STRONG : faint.includes(id) ? FAINT : CONTEXT;
	}
	function path(pts: { t: Date; v: number }[]) {
		return pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ');
	}
	// end labels, nudged apart so they never overlap
	const labels = $derived.by(() => {
		const items = series
			.filter(([id]) => !faint.includes(id))
			.map(([id, pts]) => ({ id, y: y(pts[pts.length - 1].v), v: pts[pts.length - 1].v }))
			.sort((a, b) => a.y - b.y);
		let last = -Infinity;
		for (const it of items) { it.y = Math.max(it.y, last + fs * 1.15); last = it.y; }
		return items;
	});
	function tickLabel(d: Date) {
		const span = (+x.domain()[1] - +x.domain()[0]) / 86400000;
		return annual || span > 900 ? String(d.getUTCFullYear()) : d.toLocaleDateString('en-US', { month: 'short', year: '2-digit', timeZone: 'UTC' });
	}
</script>

<svg viewBox="0 0 {width} {height}" {width} {height} role="img" aria-label="Line chart" font-family={LABEL} font-size={fs} style="display:block; max-width:100%; height:auto;">
	{#each ticks as t (t)}
		<line x1={ml} x2={width - mr} y1={y(t)} y2={y(t)} stroke={t === 0 ? CONTEXT_STRONG : GRID} stroke-width={t === 0 ? 0.75 : 0.5} />
		{#if showAxis}<text x={ml - 6 * fontScale} y={y(t) + fs * 0.35} text-anchor="end" fill={MUTED} font-family={NUM} font-size={fs * 0.9}>{fmtTick(t, unit, ticks)}</text>{/if}
	{/each}
	{#if showAxis}
		{#each xticks as d (+d)}
			<text x={x(d)} y={height - mb + fs * 1.3} text-anchor="middle" fill={MUTED} font-size={fs * 0.9}>{tickLabel(d)}</text>
		{/each}
	{/if}
	{#each series as [id, pts] (id)}
		{@const c = color(id)}
		{@const em = id === emphasis || id === secondary}
		<path d={path(pts)} fill="none" stroke={c} stroke-width={em ? 1.75 * fontScale : 1.25 * fontScale} stroke-linejoin="round" stroke-linecap="round">
			<title>{name(id)}</title>
		</path>
		{#if !faint.includes(id)}
			<circle cx={x(pts[pts.length - 1].t)} cy={y(pts[pts.length - 1].v)} r={2.2 * fontScale} fill={c} />
		{/if}
	{/each}
	{#if endLabels !== 'none'}
		{#each labels as l (l.id)}
			{@const em = l.id === emphasis || l.id === secondary}
			<text x={width - mr + 7 * fontScale} y={l.y + fs * 0.35} fill={em ? TEXT : MUTED} font-weight={em ? 600 : 400} >{#if endLabels === 'name'}{name(l.id)}{/if}<tspan font-family={NUM} font-weight="400" font-size={fs * 0.9} fill={MUTED}>{endLabels === 'name' ? '\u00a0' : ''}{fmt(l.v, unit)}</tspan></text>
		{/each}
	{/if}
</svg>

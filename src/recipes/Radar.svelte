<script lang="ts">
	/**
	 * Recipe radar: a score on each of a few named spokes, from 0 at the centre to `max` at the rim. With
	 * no `values` it is a blank to mark by hand: every ring is numbered on every spoke and every crossing
	 * has a dot to aim a pen at, as a workbook needs. With `values` the shape is drawn in the emphasis
	 * colour. With `outlines`, several shapes share the spokes (where something stands and where it could
	 * go): each names its role, and is named once under the chart. On a long scale, pass `rings` to
	 * draw only some and turn `numbered` off. Rings and spokes are context gray, the rim the zero-line weight. Use it for three to eight
	 * spokes that share one scale; for anything read as a comparison of sizes, a bar is clearer
	 * (style/charts.md).
	 */
	import { wrapText } from '../format';
	import type { RadarOutline } from '../types';
	import { EMPH, SECOND, POS, NEG, CONTEXT, CONTEXT_STRONG, ZERO, TEXT, MUTED, PAPER, LABEL, NUM } from '../palette';

	let {
		spokes,
		max,
		values = null,
		outlines = [],
		rings: ringsAt = null,
		numbered = true,
		width = 560,
		height = 420,
		fontScale = 1
	}: {
		/** spoke names, clockwise from the top */
		spokes: string[];
		/** the score at the rim; rings are drawn at every whole number up to it */
		max: number;
		/** one score per spoke; leave out for a blank to mark by hand */
		values?: number[] | null;
		/** several shapes on the same spokes, drawn in order, each in its role's colour */
		outlines?: RadarOutline[];
		/** the scores to draw rings at; every whole number up to `max` when left out */
		rings?: number[] | null;
		/** number every ring on every spoke and dot every crossing, as a blank for marking needs */
		numbered?: boolean;
		width?: number;
		height?: number;
		fontScale?: number;
	} = $props();

	const fs = $derived(11 * fontScale);
	const fsNum = $derived(9 * fontScale);
	const k = $derived(spokes.length);
	const wrapped = $derived(spokes.map((s) => wrapText(s, 16, 3)));
	// leave room for the labels: two lines above and below, about 14 characters at the sides
	// outlines are named once, in a line under the chart, which takes its room from the shape
	const named = $derived(outlines.filter((o) => o.name));
	const keyH = $derived(named.length ? fs * 2.2 : 0);
	const r = $derived(Math.max(10, Math.min((height - keyH) / 2 - fs * 3.2, width / 2 - fs * 8.4)));
	const cx = $derived(width / 2);
	const cy = $derived((height - keyH) / 2 + fs * 0.2);
	const ROLE = { emphasis: EMPH, secondary: SECOND, positive: POS, negative: NEG, context: CONTEXT_STRONG };
	const pts = (vals: number[]) => vals.map((v, i) => at(i, Math.max(0, Math.min(max, v)))).map((p) => `${p.x},${p.y}`).join(' ');
	// the key's entries, centred as a row: a line sample, then the name
	const key = $derived.by(() => {
		const widths = named.map((o) => 30 * fontScale + (o.name ?? '').length * fs * 0.56 + 18 * fontScale);
		let x0 = (width - widths.reduce((a, b) => a + b, 0) + 18 * fontScale) / 2;
		return named.map((o, i) => { const x = x0; x0 += widths[i]; return { o, x }; });
	});
	const angle = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / k;
	const at = (i: number, v: number) => ({ x: cx + (r * v * Math.cos(angle(i))) / max, y: cy + (r * v * Math.sin(angle(i))) / max });
	const ring = (v: number) => spokes.map((_, i) => at(i, v)).map((p) => `${p.x},${p.y}`).join(' ');
	const rings = $derived(ringsAt ?? Array.from({ length: max }, (_, j) => j + 1));
	const shape = $derived(values && values.length === k ? values.map((v, i) => at(i, Math.max(0, Math.min(max, v)))) : null);

	function label(i: number) {
		const c = Math.cos(angle(i)), s = Math.sin(angle(i));
		const gap = fs * 0.9;
		const p = { x: cx + (r + gap) * c, y: cy + (r + gap) * s };
		const anchor = Math.abs(c) < 0.2 ? 'middle' : c > 0 ? 'start' : 'end';
		const lines = wrapped[i];
		const lh = fs * 1.2;
		// above the top, below the bottom, centred beside the sides
		const y0 = s < -0.5 ? p.y - (lines.length - 1) * lh - fs * 0.2 : s > 0.5 ? p.y + fs * 0.8 : p.y - ((lines.length - 1) * lh) / 2 + fs * 0.35;
		return { x: p.x, y0, lh, anchor, lines };
	}
</script>

<svg viewBox="0 0 {width} {height}" width={width} height={height} role="img" aria-label="Radar of {k} spokes, 0 to {max}{values ? '' : ', blank for marking'}" font-family={LABEL} font-size={fs} style="display:block; max-width:100%; height:auto;">
	{#each rings as v (v)}
		<polygon points={ring(v)} fill="none" stroke={v === max ? ZERO : CONTEXT} stroke-width={v === max ? 1.25 : 0.75} />
	{/each}
	{#each spokes as _, i (i)}
		{@const e = at(i, max)}
		<line x1={cx} y1={cy} x2={e.x} y2={e.y} stroke={CONTEXT} stroke-width="0.75" />
		{#each numbered ? rings : [] as v (v)}
			{@const p = at(i, v)}
			<circle cx={p.x} cy={p.y} r={1.6 * fontScale} fill={CONTEXT_STRONG} />
			<!-- the ring's number sits just clockwise of the spoke, clear of the line -->
			{@const a = angle(i) + Math.PI / 2}
			<text x={p.x + Math.cos(a) * fsNum * 1.05} y={p.y + Math.sin(a) * fsNum * 1.05 + fsNum * 0.35} text-anchor="middle" fill={MUTED} font-family={NUM} font-size={fsNum}>{v}</text>
		{/each}
	{/each}
	{#if numbered}
		<circle cx={cx} cy={cy} r={1.6 * fontScale} fill={CONTEXT_STRONG} />
		<text x={cx + fsNum * 0.9} y={cy + fsNum * 1.1} fill={MUTED} font-family={NUM} font-size={fsNum}>0</text>
	{/if}

	{#each outlines as o, n (n)}
		{#if o.values.length === k}
			<polygon points={pts(o.values)} fill={o.fill ? ROLE[o.role] : 'none'} fill-opacity="0.12" stroke={ROLE[o.role]} stroke-width={(o.role === 'context' ? 1.25 : 1.75) * fontScale} stroke-dasharray={o.dashed ? `${5 * fontScale} ${4 * fontScale}` : undefined} stroke-linejoin="round" />
		{/if}
	{/each}
	{#each key as e (e.o.name)}
		<line x1={e.x} x2={e.x + 24 * fontScale} y1={height - fs * 0.9} y2={height - fs * 0.9} stroke={ROLE[e.o.role]} stroke-width={(e.o.role === 'context' ? 1.25 : 1.75) * fontScale} stroke-dasharray={e.o.dashed ? `${5 * fontScale} ${4 * fontScale}` : undefined} />
		<text x={e.x + 30 * fontScale} y={height - fs * 0.55} fill={TEXT}>{e.o.name}</text>
	{/each}

	{#if shape}
		<polygon points={shape.map((p) => `${p.x},${p.y}`).join(' ')} fill={EMPH} fill-opacity="0.12" stroke={EMPH} stroke-width="1.75" stroke-linejoin="round" />
		{#each shape as p, i (i)}<circle cx={p.x} cy={p.y} r={2.5 * fontScale} fill={PAPER} stroke={EMPH} stroke-width="1.5" />{/each}
	{/if}

	{#each spokes as _, i (i)}
		{@const l = label(i)}
		{#each l.lines as t, j (j)}
			<text x={l.x} y={l.y0 + j * l.lh} text-anchor={l.anchor} fill={TEXT} font-weight="600">{t}</text>
		{/each}
	{/each}
</svg>

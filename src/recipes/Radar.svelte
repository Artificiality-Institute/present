<script lang="ts">
	/**
	 * Recipe radar: a score on each of a few named spokes, from 0 at the centre to `max` at the rim. With
	 * no `values` it is a blank to mark by hand: every ring is numbered on every spoke and every crossing
	 * has a dot to aim a pen at, as a workbook needs. With `values` the shape is drawn in the emphasis
	 * colour. Rings and spokes are context gray, the rim the zero-line weight. Use it for three to eight
	 * spokes that share one scale; for anything read as a comparison of sizes, a bar is clearer
	 * (style/charts.md).
	 */
	import { wrapText } from '../format';
	import { EMPH, CONTEXT, CONTEXT_STRONG, ZERO, TEXT, MUTED, PAPER, LABEL, NUM } from '../palette';

	let {
		spokes,
		max,
		values = null,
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
		width?: number;
		height?: number;
		fontScale?: number;
	} = $props();

	const fs = $derived(11 * fontScale);
	const fsNum = $derived(9 * fontScale);
	const k = $derived(spokes.length);
	const wrapped = $derived(spokes.map((s) => wrapText(s, 16, 3)));
	// leave room for the labels: two lines above and below, about 14 characters at the sides
	const r = $derived(Math.max(10, Math.min(height / 2 - fs * 3.2, width / 2 - fs * 8.4)));
	const cx = $derived(width / 2);
	const cy = $derived(height / 2 + fs * 0.2);
	const angle = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / k;
	const at = (i: number, v: number) => ({ x: cx + (r * v * Math.cos(angle(i))) / max, y: cy + (r * v * Math.sin(angle(i))) / max });
	const ring = (v: number) => spokes.map((_, i) => at(i, v)).map((p) => `${p.x},${p.y}`).join(' ');
	const rings = $derived(Array.from({ length: max }, (_, j) => j + 1));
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
		{#each rings as v (v)}
			{@const p = at(i, v)}
			<circle cx={p.x} cy={p.y} r={1.6 * fontScale} fill={CONTEXT_STRONG} />
			<!-- the ring's number sits just clockwise of the spoke, clear of the line -->
			{@const a = angle(i) + Math.PI / 2}
			<text x={p.x + Math.cos(a) * fsNum * 1.05} y={p.y + Math.sin(a) * fsNum * 1.05 + fsNum * 0.35} text-anchor="middle" fill={MUTED} font-family={NUM} font-size={fsNum}>{v}</text>
		{/each}
	{/each}
	<circle cx={cx} cy={cy} r={1.6 * fontScale} fill={CONTEXT_STRONG} />
	<text x={cx + fsNum * 0.9} y={cy + fsNum * 1.1} fill={MUTED} font-family={NUM} font-size={fsNum}>0</text>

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

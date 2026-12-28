<script lang="ts">
	/**
	 * Recipe tile_map: the states of the United States as a grid of equal squares, each roughly where the state
	 * is, shaded by its value. It is the form when where a thing is matters to the message: a pattern across
	 * regions that a ranking, which sorts places apart from their neighbours, cannot show. Every state is the
	 * same size, so a small state reads as easily as a large one, and each square prints its own value, so the
	 * shading never has to be decoded from a key.
	 *
	 * Five shades, light to dark, split the range from the lowest value to the highest into equal steps; the
	 * small key in the empty top row gives the ends. The subject is outlined in the emphasis colour. A state
	 * with no value is an empty outline. Rows for places that are not states are left out.
	 */
	import type { Row, Annotation } from '../types';
	import { cellValue, fmt, ordinal, wrapText } from '../format';
	import { svgPoint } from '../pointer';
	import { EMPH, GRID, TEXT, MUTED, PAPER, LABEL, NUM, SERIF, SEQ } from '../palette';
	import Tooltip from '../frames/Tooltip.svelte';

	// column and row of each state's square: twelve columns, eight rows
	const GRID_AT: Record<string, [number, number]> = {
		ME: [11, 0],
		AK: [0, 1], WI: [6, 1], VT: [10, 1], NH: [11, 1],
		WA: [1, 2], ID: [2, 2], MT: [3, 2], ND: [4, 2], MN: [5, 2], IL: [6, 2], MI: [7, 2], NY: [9, 2], MA: [10, 2],
		OR: [1, 3], NV: [2, 3], WY: [3, 3], SD: [4, 3], IA: [5, 3], IN: [6, 3], OH: [7, 3], PA: [8, 3], NJ: [9, 3], CT: [10, 3], RI: [11, 3],
		CA: [1, 4], UT: [2, 4], CO: [3, 4], NE: [4, 4], MO: [5, 4], KY: [6, 4], WV: [7, 4], VA: [8, 4], MD: [9, 4], DE: [10, 4],
		AZ: [2, 5], NM: [3, 5], KS: [4, 5], AR: [5, 5], TN: [6, 5], NC: [7, 5], SC: [8, 5], DC: [9, 5],
		OK: [4, 6], LA: [5, 6], MS: [6, 6], AL: [7, 6], GA: [8, 6],
		HI: [0, 7], TX: [4, 7], FL: [9, 7]
	};
	const COLS = 12, ROWS = 8;

	let {
		rows,
		emphasis,
		unit,
		name = (id: string) => id,
		width = 720,
		height = null,
		fontScale = 1,
		annotations = [] as Annotation[]
	}: { rows: Row[]; emphasis: string; unit: string; name?: (id: string) => string; width?: number; height?: number | null; fontScale?: number; annotations?: Annotation[] } = $props();

	let svgEl = $state<SVGSVGElement | null>(null);
	let hovered = $state<string | null>(null);
	let pointer = $state<{ x: number; y: number } | null>(null);

	const code = (id: string) => (id.startsWith('US-') ? id.slice(3) : id);
	const byState = $derived(new Map(rows.filter((r) => GRID_AT[code(r.entity)]).map((r) => [code(r.entity), r])));
	const values = $derived([...byState.values()].map((r) => r.value));
	const lo = $derived(Math.min(...values)), hi = $derived(Math.max(...values));
	const whole = $derived(values.every((v) => Number.isInteger(v)));
	const shade = (v: number) => (hi === lo ? 2 : Math.min(4, Math.floor(((v - lo) / (hi - lo)) * 5)));
	const ranked = $derived([...byState.values()].sort((a, b) => b.value - a.value).map((r) => code(r.entity)));

	const fsBase = $derived(11 * fontScale);
	const caption = $derived(annotations.flatMap((a) => wrapText(a.text, Math.floor(width / (fsBase * 0.5)))));
	const captionH = $derived(caption.length ? caption.length * fsBase * 1.3 + 0.7 * fsBase : 0);
	// the largest square that fits the width, and the height when the frame gives one
	const tile = $derived(Math.min(width / COLS, height ? (height - captionH) / ROWS : Infinity));
	const gap = $derived(Math.max(1.5, tile * 0.05));
	const x0 = $derived((width - tile * COLS) / 2);
	const svgHeight = $derived(height ?? tile * ROWS + captionH);
	const fs = $derived(Math.max(8 * fontScale, Math.min(tile * 0.26, 15 * fontScale)));
	const fsNum = $derived(fs * 0.88);
	const text = (r: Row) => (unit === 'percent' ? cellValue(r.value, unit, whole) : fmt(r.value, unit));
	// a square prints its value when the longest one fits inside it
	const printed = $derived(Math.max(0, ...[...byState.values()].map((r) => text(r).length)) * fsNum * 0.62 < tile - gap - 4);
	const hr = $derived(hovered ? byState.get(hovered) : undefined);
</script>

<div style="position:relative; width:{width}px; max-width:100%;">
<svg bind:this={svgEl} viewBox="0 0 {width} {svgHeight}" {width} height={svgHeight} role="img" aria-label="Map of {byState.size} states as a grid of squares" font-family={LABEL} font-size={fs} style="display:block; max-width:100%; height:auto;"
	onpointermove={(e) => svgEl && (pointer = svgPoint(e, svgEl))} onpointerleave={() => { hovered = null; pointer = null; }}>
	{#if values.length}
		<!-- the key, in the empty top row: the lowest value, the five shades, the highest -->
		{@const kx = x0 + tile * 2}
		{@const ky = tile * 0.5}
		{@const sw = Math.min(tile * 0.5, 22 * fontScale)}
		{@const lowText = cellValue(lo, unit, whole)}
		<text x={kx} y={ky + fsNum * 0.35} fill={MUTED} font-family={NUM} font-size={fsNum}>{lowText}</text>
		{#each SEQ as c, i (i)}
			<rect x={kx + lowText.length * fsNum * 0.62 + 0.5 * fs + i * sw} y={ky - sw * 0.3} width={sw} height={sw * 0.6} fill={c} />
		{/each}
		<text x={kx + lowText.length * fsNum * 0.62 + fs + 5 * sw} y={ky + fsNum * 0.35} fill={MUTED} font-family={NUM} font-size={fsNum}>{cellValue(hi, unit, whole)}</text>
	{/if}
	{#each Object.entries(GRID_AT) as [st, [c, r]] (st)}
		{@const row = byState.get(st)}
		{@const em = row?.entity === emphasis}
		{@const dark = row ? shade(row.value) >= 4 : false}
		{@const x = x0 + c * tile + gap / 2}
		{@const y = r * tile + gap / 2}
		{@const s = tile - gap}
		<!-- svelte-ignore a11y_no_static_element_interactions, a11y_no_noninteractive_tabindex -->
		<g
			tabindex={row ? 0 : undefined}
			role={row ? 'button' : undefined}
			aria-label={row ? `${name(row.entity)}: ${cellValue(row.value, unit, whole)} (${ordinal(ranked.indexOf(st) + 1)} of ${ranked.length})` : undefined}
			onpointerenter={() => (hovered = row ? st : null)}
			onpointerleave={() => (hovered = null)}
			onfocus={() => {
				if (row) {
					hovered = st;
					pointer = { x: x + s / 2, y };
				}
			}}
			onblur={() => {
				hovered = null;
				pointer = null;
			}}
		>
			<rect {x} {y} width={s} height={s} fill={row ? SEQ[shade(row.value)] : 'none'} stroke={row ? 'none' : GRID} stroke-width="0.75" />
			{#if em || hovered === st}<rect x={x + 1.25 * fontScale} y={y + 1.25 * fontScale} width={s - 2.5 * fontScale} height={s - 2.5 * fontScale} fill="none" stroke={em ? EMPH : TEXT} stroke-width={(em ? 2.5 : 1.25) * fontScale} />{/if}
			<text x={x + s / 2} y={y + s / 2 + (printed && row ? -fs * 0.12 : fs * 0.35)} text-anchor="middle" fill={!row ? MUTED : dark ? PAPER : TEXT} font-weight={em ? 600 : 400}>{st}</text>
			{#if printed && row}<text x={x + s / 2} y={y + s / 2 + fsNum * 1.05} text-anchor="middle" fill={dark ? PAPER : TEXT} font-family={NUM} font-size={fsNum}>{text(row)}</text>{/if}
		</g>
	{/each}
	{#each caption as l, m (m)}
		<text x="0" y={tile * ROWS + 0.7 * fsBase + (m + 1) * fsBase * 1.3 - fsBase * 0.3} fill={TEXT} font-family={SERIF} font-size={fsBase}>{l}</text>
	{/each}
</svg>
{#if hr && hovered && pointer}
	<Tooltip x={pointer.x / width} y={pointer.y / svgHeight} title={hr.period} rows={[{ label: name(hr.entity), value: cellValue(hr.value, unit, whole), strong: true }, { label: 'rank', value: `${ordinal(ranked.indexOf(hovered) + 1)} of ${ranked.length}` }]} />
{/if}
</div>

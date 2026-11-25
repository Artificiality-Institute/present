<script lang="ts">
	/**
	 * Recipe shift_stack: for each row, a line from 0 to `max` with a tick where the row stands today.
	 * On the upper track, what each of a few causes adds in one version of the future, stacked outward
	 * from the tick; on the lower track, what each takes away in the other. Each block carries its
	 * cause's letter, so one row answers "which causes move this, by how much, and what is at risk".
	 * The upper track is the positive role and the lower the negative, because the sign is the message
	 * (style/charts.md, colour); causes are told apart by letter, not colour. A thin line on the upper
	 * track is the range the evidence gives for its end. Each track's end is numbered beside it. The two
	 * versions are named once, above the rows. `focus` brings one cause forward and fades the rest.
	 * With `labelAbove`, each row's name sits on its own line above its track: the narrow-screen form.
	 */
	import type { ShiftCause, ShiftRow } from '../types';
	import { POS, NEG, GRID, ZERO, TEXT, MUTED, LABEL, NUM } from '../palette';
	import Tooltip from '../frames/Tooltip.svelte';

	let {
		rows,
		causes,
		upName,
		downName,
		baseName = 'today',
		max = 100,
		focus = null,
		width = 660,
		labelWidth = 226,
		labelAbove = false,
		fontScale = 1
	}: {
		rows: ShiftRow[];
		/** the causes, in stacking order; `key` is the letter drawn on its blocks */
		causes: ShiftCause[];
		/** what the upper track stands for ("if I stay the author") */
		upName: string;
		/** what the lower track stands for ("if it drifts") */
		downName: string;
		/** what the tick stands for */
		baseName?: string;
		/** the far end of every row's line */
		max?: number;
		/** a cause's key to bring forward; the others fade */
		focus?: string | null;
		width?: number;
		/** room for the row names at the left; ignored with `labelAbove` */
		labelWidth?: number;
		/** each row's name on its own line above its track, for a narrow frame */
		labelAbove?: boolean;
		fontScale?: number;
	} = $props();

	let tip = $state<{ id: string; x: number; y: number; below: boolean; title: string; label: string; value: string; color: string } | null>(null);

	const fs = $derived(13 * fontScale);
	const fsNum = $derived(12.5 * fontScale);
	const fsKey = $derived(10 * fontScale);
	const k = $derived(fontScale);
	const head = $derived(fs * 2.6);
	const drop = $derived(labelAbove ? fs * 1.55 : 0);
	const rowH = $derived(62 * k + drop);
	const foot = $derived(fsKey * 1.6);
	const left = $derived(labelAbove ? 6 * k : labelWidth);
	const right = $derived(width - fsNum * 3.2);
	const svgHeight = $derived(head + rows.length * rowH + foot);
	// where the second and third names of the key start: after the one before, by its length
	const keyDown = $derived(left + (42 + upName.length * 6.2) * k);
	const keyBase = $derived(keyDown + (44 + downName.length * 6.2) * k);
	const x = (v: number) => left + ((right - left) * Math.max(0, Math.min(max, v))) / max;
	const r = (v: number) => Math.round(v);
	const signed = (v: number) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(r(v));
	const fade = (key: string) => (focus && focus !== key ? 0.18 : 1);
	const name = (key: string) => causes.find((c) => c.key === key)?.name ?? '';

	/** One track of one row: each cause's block, from where the last one in its direction ended. */
	function blocks(row: ShiftRow, side: 'up' | 'down') {
		let pos = row.base, neg = row.base;
		const out: { key: string; from: number; to: number; d: number; n: number }[] = [];
		causes.forEach((c, n) => {
			const d = row[side][c.key] ?? 0;
			if (!d) return;
			if (d > 0) { out.push({ key: c.key, from: pos, to: Math.min(max, pos + d), d, n }); pos = Math.min(max, pos + d); }
			else { out.push({ key: c.key, from: Math.max(0, neg + d), to: neg, d, n }); neg = Math.max(0, neg + d); }
		});
		return out;
	}
	const sum = (row: ShiftRow, side: 'up' | 'down') => Math.max(0, Math.min(max, row.base + causes.reduce((s, c) => s + (row[side][c.key] ?? 0), 0)));
	const laid = $derived(rows.map((row) => {
		const up = blocks(row, 'up'), down = blocks(row, 'down');
		const upEnd = row.upEnd ?? sum(row, 'up'), downEnd = row.downEnd ?? sum(row, 'down');
		const reach = [row.base, ...(row.range ?? []), ...up.flatMap((b) => [b.from, b.to])];
		return { row, up, down, upEnd, downEnd, lo: Math.min(...reach), hi: Math.max(...reach), dlo: Math.min(row.base, ...down.map((b) => b.from)) };
	}));

	function show(i: number, side: 'up' | 'down', b: { key: string; from: number; to: number; d: number }, y: number, tap = false) {
		const id = `${i}${side}${b.key}`;
		// a second tap on the same block puts the readout away: a finger has no "leave"
		if (tap && tip?.id === id) { tip = null; return; }
		tip = {
			id,
			x: (x(b.from) + x(b.to)) / 2 / width,
			y: (side === 'up' && !labelAbove ? y + 12 * k : y + 41 * k) / svgHeight,
			below: side === 'down' || labelAbove,
			title: `${b.key} · ${name(b.key)}`,
			label: `${rows[i].label}, ${side === 'up' ? upName : downName}`,
			value: signed(b.d),
			color: side === 'up' ? POS : NEG
		};
	}
</script>

<div style="position:relative; width:{width}px; max-width:100%;">
<svg
	viewBox="0 0 {width} {svgHeight}"
	width={width}
	height={svgHeight}
	role="img"
	aria-label="{rows.length} rows from 0 to {max}: {baseName}, {upName}, {downName}, by {causes.length} causes"
	font-family={LABEL}
	font-size={fs}
	style="display:block; max-width:100%; height:auto;"
>
	<!-- the two versions and the tick, named once -->
	<g font-size={fs * 0.88} fill={MUTED}>
		<rect x={left} y={fs * 0.45} width={20 * k} height={8 * k} fill={POS} />
		<text x={left + 26 * k} y={fs * 0.45 + 8 * k}>{upName}</text>
		<rect x={keyDown} y={fs * 0.45} width={20 * k} height={8 * k} fill={NEG} />
		<text x={keyDown + 26 * k} y={fs * 0.45 + 8 * k}>{downName}</text>
		<line x1={keyBase} x2={keyBase} y1={fs * 0.2} y2={fs * 0.45 + 11 * k} stroke={ZERO} stroke-width={1.5 * k} />
		<text x={keyBase + 7 * k} y={fs * 0.45 + 8 * k}>{baseName}</text>
	</g>

	{#each laid as l, i (i)}
		{@const y0 = head + i * rowH}
		{@const y = y0 + drop}
		{@const b = l.row.base}
		<text x="0" y={labelAbove ? y0 + fs * 1.15 : y + 22 * k} fill={TEXT} font-size={labelAbove ? fs * 1.05 : fs}>{l.row.label}{#if labelAbove}<tspan dx={8 * k} font-family={NUM} font-size={fsNum * 0.95} fill={MUTED}>{r(b)}</tspan>{/if}</text>
		{#if !labelAbove}<text x={left - 8 * k} y={y + 22 * k} text-anchor="end" fill={TEXT} font-family={NUM} font-size={fsNum * 0.95}>{r(b)}</text>{/if}

		<!-- the row's line, 0 to max -->
		<line x1={x(0)} x2={x(max)} y1={y + 26 * k} y2={y + 26 * k} stroke={GRID} stroke-width="1" />
		{#each [0, max / 2, max] as t (t)}<line x1={x(t)} x2={x(t)} y1={y + 23 * k} y2={y + 29 * k} stroke={GRID} stroke-width="1" />{/each}

		{#each [{ side: 'up' as const, list: l.up, c: POS, by: 13, ty: 10 }, { side: 'down' as const, list: l.down, c: NEG, by: 28, ty: 50 }] as track (track.side)}
			{#each track.list as s (s.key)}
				{@const w = Math.max(1, x(s.to) - x(s.from) - 1)}
				<rect x={x(s.from) + 0.5} y={y + track.by * k} width={w} height={11 * k} fill={track.c} fill-opacity={(s.n % 2 ? 0.55 : 0.95) * fade(s.key)} />
				{#if w >= 9 * k}<text x={x(s.from) + w / 2 + 0.5} y={y + track.ty * k} text-anchor="middle" fill={track.c} fill-opacity={fade(s.key)} font-family={NUM} font-size={fsKey}>{s.key}</text>{/if}
			{/each}
		{/each}

		<!-- the range the evidence gives for the upper track's end -->
		{#if l.row.range && r(l.row.range[0]) !== r(l.row.range[1])}
			<line x1={x(Math.min(...l.row.range))} x2={x(Math.max(...l.row.range))} y1={y + 18.5 * k} y2={y + 18.5 * k} stroke={TEXT} stroke-width="1" stroke-opacity="0.55" />
		{/if}

		<line x1={x(b)} x2={x(b)} y1={y + 8 * k} y2={y + 44 * k} stroke={ZERO} stroke-width={1.5 * k} />

		<!-- each track's end, numbered clear of everything drawn on it -->
		{#if r(l.upEnd) > r(b)}
			<text x={x(l.hi) + 6 * k} y={y + 23 * k} fill={POS} font-family={NUM} font-size={fsNum} font-weight="600">{r(l.upEnd)}</text>
		{:else if r(l.upEnd) < r(b)}
			<text x={x(l.lo) - 6 * k} y={y + 23 * k} text-anchor="end" fill={POS} font-family={NUM} font-size={fsNum} font-weight="600">{r(l.upEnd)}</text>
		{/if}
		{#if r(l.downEnd) !== r(b)}
			{@const tight = x(l.dlo) - left < fsNum * 2}
			<text x={tight ? x(b) + 6 * k : x(l.dlo) - 6 * k} y={y + 38 * k} text-anchor={tight ? 'start' : 'end'} fill={NEG} font-family={NUM} font-size={fsNum} font-weight="600">{r(l.downEnd)}</text>
		{/if}

		<!-- what the pointer or a finger lands on: the whole height of a track over each block -->
		{#each [{ side: 'up' as const, list: l.up, hy: 0 }, { side: 'down' as const, list: l.down, hy: 27 }] as track (track.side)}
			{#each track.list as s (s.key)}
				<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
				<rect
					x={x(s.from)} y={y + track.hy * k} width={Math.max(6, x(s.to) - x(s.from))} height={25 * k} fill="transparent" style="cursor:pointer;"
					onpointerenter={(e) => e.pointerType === 'mouse' && show(i, track.side, s, y)}
					onpointerleave={(e) => { if (e.pointerType === 'mouse') tip = null; }}
					onclick={(e) => (e as unknown as PointerEvent).pointerType !== 'mouse' && show(i, track.side, s, y, true)}
				/>
			{/each}
		{/each}
	{/each}

	<g font-family={NUM} font-size={fsKey} fill={MUTED}>
		{#each [0, max / 2, max] as t (t)}<text x={x(t)} y={svgHeight - 2} text-anchor="middle">{t}</text>{/each}
	</g>
</svg>
{#if tip}
	<Tooltip x={tip.x} y={tip.y} place={tip.below ? 'below' : 'above'} wrap title={tip.title} rows={[{ label: tip.label, value: tip.value, color: tip.color, strong: true }]} />
{/if}
</div>

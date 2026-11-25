<script lang="ts">
	/**
	 * Timeline: dated events on a time axis. One row (a lane) for each kind of event, and on it a short mark
	 * for every event, so a crowd of events reads as a darker stretch of the line. The few events the chart is
	 * about are named above their marks in the emphasis colour; every other mark gives its event when the
	 * pointer is on it. Years along the foot. It takes its own rows (`TimelineEvent`), not indicator rows: an
	 * event is a date and a few words, not a value.
	 */
	import { scaleTime } from 'd3-scale';
	import type { TimelineEvent } from '../types';
	import { periodDate } from '../state';
	import { periodLabel, wrapText } from '../format';
	import { svgPoint } from '../pointer';
	import { EMPH, CONTEXT_STRONG, GRID, TEXT, MUTED, LABEL, NUM } from '../palette';
	import Tooltip from '../frames/Tooltip.svelte';

	let {
		events,
		lanes = null,
		range = null,
		width = 720,
		labelWidth = 120,
		fontScale = 1
	}: {
		events: TimelineEvent[];
		/** the lanes in order; by default, as they first appear */
		lanes?: string[] | null;
		/** the first and last period on the axis; by default, the events' own */
		range?: [string, string] | null;
		width?: number; labelWidth?: number; fontScale?: number;
	} = $props();

	let svgEl = $state<SVGSVGElement | null>(null);
	let hovered = $state<number | null>(null);
	let pointer = $state<{ x: number; y: number } | null>(null);

	const fs = $derived(11 * fontScale);
	const lh = $derived(fs * 1.25);
	const laneNames = $derived(lanes?.length ? lanes : [...new Set(events.map((e) => e.lane ?? ''))]);
	const labelW = $derived(laneNames.some((l) => l) ? Math.min(labelWidth, width * 0.3) : 0);
	const mr = $derived(10 * fontScale);
	const x = $derived.by(() => {
		const ts = events.map((e) => +periodDate(e.date));
		const lo = range ? +periodDate(range[0]) : Math.min(...ts), hi = range ? +periodDate(range[1]) : Math.max(...ts);
		const pad = (hi - lo || 86400000 * 365) * 0.03;
		return scaleTime().domain([new Date(lo - pad), new Date(hi + pad)]).range([labelW + 6 * fontScale, width - mr]);
	});
	const MAX_CHARS = 20;
	// each lane: its marks, and its named events with their words set on the lowest level where they are clear of the others
	const laid = $derived.by(() => {
		let y = 4 * fontScale;
		return laneNames.map((lane) => {
			const mine = events.map((e, i) => ({ e, i, px: x(periodDate(e.date)) })).filter((m) => (m.e.lane ?? '') === lane).sort((a, b) => a.px - b.px);
			// Named events are placed from the right, so the words below a label belong to later events and start to the
			// right of its leader. Each takes the lowest level where its words are clear of the words already there and
			// no leader from a label above comes down through them.
			const done: { px: number; left: number; w: number; level: number }[] = [];
			const named = mine.filter((m) => m.e.emphasis).reverse().map((m) => {
				const lines = wrapText(m.e.label, MAX_CHARS, 2);
				const w = Math.max(...lines.map((l) => l.length)) * fs * 0.56;
				// the words start at the mark, or end at it when the right edge is near
				const left = m.px + w > width - mr ? m.px - w : m.px;
				const pad = 0.6 * fs;
				const over = (a0: number, a1: number, b0: number, b1: number) => a0 < b1 + pad && b0 < a1 + pad;
				const blocked = (level: number) => done.some((d) => (d.level === level && over(left, left + w, d.left, d.left + d.w)) || (d.level > level && d.px > left && d.px < left + w));
				let level = 0;
				// never more levels than there are labels: a level above every label placed so far is always free
				while (level < done.length && blocked(level)) level++;
				done.push({ px: m.px, left, w, level });
				return { ...m, lines, left, w, level };
			});
			const levels = { length: Math.max(0, ...done.map((d) => d.level + 1)) };
			const labelH = levels.length * (2 * lh + 0.3 * fs);
			const top = y, base = y + labelH + 14 * fontScale;
			y = base + 16 * fontScale;
			return { lane, mine, named, top, base, labelH };
		});
	});
	const axisY = $derived((laid[laid.length - 1]?.base ?? 0) + 14 * fontScale);
	const svgHeight = $derived(axisY + fs * 1.6);
	const ticks = $derived(x.ticks(Math.max(2, Math.min(8, Math.floor((width - labelW) / (80 * fontScale))))));
	const spanDays = $derived((+x.domain()[1] - +x.domain()[0]) / 86400000);
	const tickLabel = (d: Date) => (spanDays > 900 ? String(d.getUTCFullYear()) : d.toLocaleDateString('en-US', { month: 'short', year: '2-digit', timeZone: 'UTC' }));
	const hov = $derived(hovered === null ? null : laid.flatMap((l) => l.mine.map((m) => ({ ...m, base: l.base }))).find((m) => m.i === hovered) ?? null);
</script>

<div style="position:relative; width:{width}px; max-width:100%;">
<svg bind:this={svgEl} viewBox="0 0 {width} {svgHeight}" {width} height={svgHeight} role="img" aria-label="Timeline of {events.length} events" font-family={LABEL} font-size={fs} style="display:block; max-width:100%; height:auto;"
	onpointermove={(e) => svgEl && (pointer = svgPoint(e, svgEl))} onpointerleave={() => { hovered = null; pointer = null; }}>
	{#each ticks as d (+d)}
		<line x1={x(d)} x2={x(d)} y1={laid[0]?.top ?? 0} y2={axisY} stroke={GRID} stroke-width="0.5" />
		<text x={x(d)} y={axisY + fs * 1.2} text-anchor="middle" fill={MUTED} font-family={NUM} font-size={fs * 0.9}>{tickLabel(d)}</text>
	{/each}
	{#each laid as l (l.lane)}
		{#if l.lane}<text x="0" y={l.base + fs * 0.35} fill={MUTED}>{l.lane}</text>{/if}
		<line x1={labelW} x2={width - mr} y1={l.base} y2={l.base} stroke={CONTEXT_STRONG} stroke-width="0.75" />
		{#each l.mine as m (m.i)}
			{@const em = !!m.e.emphasis}
			<!-- svelte-ignore a11y_no_static_element_interactions -->
			<g onpointerenter={() => (hovered = m.i)} onpointerleave={() => (hovered = null)}>
				<rect x={m.px - 4 * fontScale} y={l.base - 12 * fontScale} width={8 * fontScale} height={24 * fontScale} fill="transparent" />
				<line x1={m.px} x2={m.px} y1={l.base - (em ? 9 : 6) * fontScale} y2={l.base + (em ? 9 : 6) * fontScale} stroke={em ? EMPH : hovered === m.i ? TEXT : CONTEXT_STRONG} stroke-opacity={em || hovered === m.i ? 1 : 0.55} stroke-width={(em ? 2.25 : 1.5) * fontScale} />
			</g>
		{/each}
		{#each l.named as m (m.i)}
			{@const yTop = l.top + l.labelH - (m.level + 1) * (2 * lh + 0.3 * fs)}
			{@const yText = yTop + (2 - m.lines.length) * lh}
			<line x1={m.px} x2={m.px} y1={yText + m.lines.length * lh + 0.1 * fs} y2={l.base - 9 * fontScale} stroke={EMPH} stroke-width="0.75" />
			{#each m.lines as line, k (k)}
				<text x={m.left === m.px ? m.px : m.px} y={yText + (k + 1) * lh - fs * 0.3} text-anchor={m.left === m.px ? 'start' : 'end'} fill={TEXT} style="pointer-events:none;">{line}</text>
			{/each}
		{/each}
	{/each}
</svg>
{#if hov && pointer}
	<Tooltip x={hov.px / width} y={(hov.base + 9 * fontScale) / svgHeight} place="below" wrap title={periodLabel(hov.e.date)} rows={[{ label: hov.e.label, value: '', strong: !!hov.e.emphasis }]} />
{/if}
</div>

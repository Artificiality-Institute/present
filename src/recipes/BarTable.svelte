<script lang="ts">
	/**
	 * Recipe bar_table: a table with a thin bar in every cell. One row for each thing, one column for each
	 * period, group or measure; each cell prints its number and draws it as a bar from zero. It is the form
	 * for more numbers than three big numbers can hold (the chart style guide: "beyond that, a table with
	 * in-cell bars"): a grid of groups by periods, or a list of things on two or three measures.
	 *
	 * Rows that share a label are one row of the table, so a table can be built from single readings, each
	 * its own entity. The row the chart is about is the emphasis colour and the rest are context gray. When
	 * every cell is in one unit the bars share one scale and compare across the whole table; when columns
	 * differ in unit each column has its own scale and names its unit in its header. Hairlines between rows,
	 * no box, no legend. The SVG carries its styling so it exports as it is.
	 *
	 * Two things a table may be given, and is drawn exactly as before without. `group` puts the rows under
	 * headings: rows that follow one another and share a group sit under its name, a rule above it. `tones`
	 * is for a table that is about its columns and not about one row (what people have, hope for and fear):
	 * each column's bars take a chart role, every row's name and number is in the text colour, and no row is
	 * marked. The ceiling of three colours still holds: context, and at most emphasis and secondary.
	 */
	import { scaleLinear } from 'd3-scale';
	import type { Row, Annotation } from '../types';
	import { cellValue, unitLabel, wrapText } from '../format';
	import { EMPH, SECOND, CONTEXT, GRID, ZERO, TEXT, MUTED, LABEL, NUM, SERIF } from '../palette';

	let {
		rows,
		emphasis,
		name = (id: string) => id,
		column = (r: Row) => r.period,
		columnName = (c: string) => c,
		columns = null,
		order = null,
		group = null,
		tones = null,
		width = 720,
		height = null,
		labelWidth = 150,
		fontScale = 1,
		annotations = [] as Annotation[]
	}: {
		rows: Row[]; emphasis: string; name?: (id: string) => string;
		/** which column a row of data belongs to */
		column?: (r: Row) => string;
		/** a column's heading, from its key */
		columnName?: (c: string) => string;
		/** the columns in order; by default, as they first appear */
		columns?: string[] | null;
		/** the row labels in order; by default, as they first appear */
		order?: string[] | null;
		/** the heading a row sits under, from its label; rows that follow one another and share one are a group */
		group?: ((label: string) => string) | null;
		/** a chart role for each column's bars, by column key (a column left out is context); given, no row is marked */
		tones?: Record<string, 'emphasis' | 'secondary' | 'context'> | null;
		width?: number; height?: number | null; labelWidth?: number; fontScale?: number; annotations?: Annotation[];
	} = $props();

	// On a page the table grows with its rows. In a frame of a fixed height a short table would leave its type
	// small in a large space, so the type grows with the room each row has, up to nearly twice its size.
	const rowCount = $derived(Math.max(1, new Set(rows.map((r) => name(r.entity))).size));
	const grow = $derived(height ? Math.min(1.9, Math.max(1, (height - 60 * fontScale) / rowCount / (26 * fontScale))) : 1);
	const fs = $derived(11 * fontScale * grow);
	const fsNum = $derived(10.5 * fontScale * grow);
	const fsHead = $derived(9 * fontScale * grow);
	const labelW = $derived(Math.min(labelWidth * grow, width * 0.34));

	const cols = $derived(columns?.length ? columns.filter((c) => rows.some((r) => column(r) === c)) : [...new Set(rows.map(column))]);
	// one table row for each label; a cell is the row of data for that label and column
	const lines = $derived.by(() => {
		const by = new Map<string, { label: string; em: boolean; cells: Map<string, Row> }>();
		for (const r of rows) {
			const label = name(r.entity);
			const line = by.get(label) ?? by.set(label, { label, em: false, cells: new Map() }).get(label)!;
			if (r.entity === emphasis) line.em = true;
			if (!line.cells.has(column(r))) line.cells.set(column(r), r);
		}
		const all = [...by.values()];
		return order?.length ? [...all].sort((a, b) => (order.indexOf(a.label) + 1 || 1e9) - (order.indexOf(b.label) + 1 || 1e9)) : all;
	});
	const n = $derived(Math.max(1, lines.length));
	// the heading above a row: its group's name where the group differs from the row before
	const heads = $derived(lines.map((l, i) => { const g = group?.(l.label) ?? ''; return g && (i === 0 || g !== (group?.(lines[i - 1].label) ?? '')) ? g : ''; }));
	const headCount = $derived(heads.filter(Boolean).length);
	const ROLE = { emphasis: EMPH, secondary: SECOND, context: CONTEXT };
	const barFill = (em: boolean, c: string) => (tones ? ROLE[tones[c] ?? 'context'] : em ? EMPH : CONTEXT);
	const ink = (em: boolean) => (tones || em ? TEXT : MUTED);
	const k = $derived(Math.max(1, cols.length));

	const units = $derived(new Set(rows.map((r) => r.unit)));
	const oneUnit = $derived(units.size <= 1);
	const unitOf = (c: string) => rows.find((r) => column(r) === c)?.unit ?? '';
	// one scale for the whole table when every cell is in one unit; otherwise a scale for each column
	const extent = (rs: Row[]): [number, number] => [Math.min(0, ...rs.map((r) => r.value)), Math.max(0, ...rs.map((r) => r.value))];
	const whole = $derived(rows.every((r) => Number.isInteger(r.value)));
	// when columns differ in unit each heading names its unit, so a cell of money does not repeat the scale
	const text = (r: Row) => cellValue(r.value, r.unit, whole, !oneUnit);

	// a heading is the column's name; when columns differ in unit, the unit sits on a second line beneath it
	const top = $derived(fsHead * (oneUnit ? 2.6 : 3.9));
	const caption = $derived(annotations.flatMap((a) => wrapText(a.text, Math.floor(width / (fs * 0.5)))));
	const captionH = $derived(caption.length ? caption.length * fs * 1.3 + 0.7 * fs : 0);
	// a row is never taller than five lines of its own type: a short table sits at the top of a tall frame
	const groupHeight = $derived(fsHead * 2.7);
	const rowHeight = $derived(height ? Math.min(fs * 5, Math.max(fs * 1.25, (height - top - captionH - 4 * fontScale - headCount * groupHeight) / n)) : 26 * fontScale);
	const bodyHeight = $derived(n * rowHeight + headCount * groupHeight);
	const svgHeight = $derived(height ?? top + bodyHeight + captionH + 4 * fontScale);
	// where each row starts, below any heading of its own and the headings above it
	const rowTop = $derived(lines.map((_, i) => top + i * rowHeight + heads.slice(0, i + 1).filter(Boolean).length * groupHeight));
	const colWidth = $derived((width - labelW) / k);
	const barHeight = $derived(Math.min(rowHeight * 0.38, fs * 1.1));
	// room for the longest number in a column, then the bar
	const numWidth = $derived(Math.min(colWidth * 0.5, Math.max(3, ...rows.map((r) => text(r).length)) * 0.62 * fsNum + 0.4 * fs));
	const gap = $derived(0.65 * fs);
	const barRoom = $derived(Math.max(8, colWidth - numWidth - gap - 1.3 * fs));
	const scales = $derived(Object.fromEntries(cols.map((c) => {
		const [lo, hi] = extent(oneUnit ? rows : rows.filter((r) => column(r) === c));
		return [c, scaleLinear().domain([lo, hi === lo ? lo + 1 : hi]).range([0, barRoom])];
	})));
	const maxLabel = $derived(Math.max(6, Math.floor((labelW - 0.9 * fs) / (fs * 0.52))));
	const short = (s: string) => (s.length > maxLabel ? s.slice(0, maxLabel - 1).trimEnd() + '…' : s);
	const maxHead = $derived(Math.max(6, Math.floor((colWidth - 0.9 * fs) / (fsHead * 0.68))));
	const fit = (t: string) => (t.length > maxHead ? t.slice(0, maxHead - 1).trimEnd() + '…' : t);
	const head = (c: string) => fit(columnName(c).toUpperCase());
	const headUnit = (c: string) => (oneUnit ? '' : fit((unitOf(c) === 'percent' ? 'percent' : unitLabel(unitOf(c)).trim() || unitOf(c)).toUpperCase()));
</script>

<svg viewBox="0 0 {width} {svgHeight}" {width} height={svgHeight} role="img" aria-label="Table of {n} rows and {k} columns, with a bar in each cell" font-family={LABEL} font-size={fs} style="display:block; max-width:100%; height:auto;">
	{#each cols as c, j (c)}
		<text x={labelW + j * colWidth} y={fsHead * 1.2} fill={MUTED} font-family={NUM} font-size={fsHead} letter-spacing="0.08em">{head(c)}</text>
		{#if headUnit(c)}<text x={labelW + j * colWidth} y={fsHead * 2.5} fill={MUTED} font-family={NUM} font-size={fsHead} letter-spacing="0.08em">{headUnit(c)}</text>{/if}
	{/each}
	<line x1="0" x2={width} y1={top - fsHead * 0.6} y2={top - fsHead * 0.6} stroke={ZERO} stroke-width="0.75" />
	{#each lines as line, i (line.label)}
		{@const y = rowTop[i]}
		{@const mid = y + rowHeight / 2}
		{#if heads[i]}
			{#if i > 0}<line x1="0" x2={width} y1={y - groupHeight} y2={y - groupHeight} stroke={ZERO} stroke-width="0.75" />{/if}
			<text x="0" y={y - groupHeight * 0.22} fill={MUTED} font-family={NUM} font-size={fsHead} letter-spacing="0.08em">{heads[i].toUpperCase()}</text>
		{/if}
		<text x="0" y={mid + fs * 0.35} fill={ink(line.em)} font-weight={line.em ? 600 : 400}>{short(line.label)}</text>
		{#each cols as c, j (c)}
			{@const cell = line.cells.get(c)}
			{@const x0 = labelW + j * colWidth}
			{#if cell}
				{@const s = scales[c]}
				<text x={x0 + numWidth} y={mid + fsNum * 0.35} text-anchor="end" fill={ink(line.em)} font-family={NUM} font-size={fsNum}>{text(cell)}</text>
				<rect x={x0 + numWidth + gap + Math.min(s(0), s(cell.value))} y={mid - barHeight / 2} width={Math.max(0.5, Math.abs(s(cell.value) - s(0)))} height={barHeight} fill={barFill(line.em, c)} />
			{:else}
				<text x={x0 + numWidth} y={mid + fsNum * 0.35} text-anchor="end" fill={MUTED} font-family={NUM} font-size={fsNum}>–</text>
			{/if}
		{/each}
		{#if i < n - 1 && !heads[i + 1]}<line x1="0" x2={width} y1={y + rowHeight} y2={y + rowHeight} stroke={GRID} stroke-width="0.5" />{/if}
	{/each}
	{#each caption as l, m (m)}
		<text x="0" y={top + bodyHeight + 0.7 * fs + (m + 1) * fs * 1.3 - fs * 0.3} fill={TEXT} font-family={SERIF} font-size={fs}>{l}</text>
	{/each}
</svg>

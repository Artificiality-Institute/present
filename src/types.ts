/** The Index's chart vocabulary (architecture draft §5.1). A chart definition lives in charts/<id>/chart.yaml. */

/** page: the web; email 600x420 (@2x 1200x840 for newsletters); social 1200x675 (16:9, X and general); card 1200x627 (1.91:1, LinkedIn link card); portrait 1080x1350 (4:5, Instagram and LinkedIn feed); square 1080x1080; slide 1920x1080; print 170 mm wide; tile 560x320: the chart alone, for a card in a list whose headline the page prints itself. */
export type Frame = 'page' | 'email' | 'social' | 'card' | 'portrait' | 'square' | 'slide' | 'print' | 'tile';
export type Recipe = 'ranked_bar' | 'line' | 'small_multiples' | 'rank_strip' | 'big_number' | 'stacked_bar' | 'slope' | 'waves' | 'bar_table' | 'paired_dots' | 'scatter' | 'tile_map';

export interface DataQuery {
	indicator: string;
	/** one geo level or several (a line can carry US-OR and US on one chart) */
	geo_level: string | string[];
	/** authored period for one-period recipes (ranked_bar) */
	period?: string;
	/** dims every row must match; a list means any of these values */
	dims?: Record<string, string | string[]>;
	/** what a chart's entities are: 'geo' (default) or the name of a dim, e.g. 'series' */
	entity?: string;
	/** names for dim-valued entities (geo entities are named from geo ids) */
	entity_labels?: Record<string, string>;
	/** stacked_bar: the dim whose values are the parts of each bar, in the order dims[parts] lists them. bar_table: the dim whose values are the columns */
	parts?: string;
	/** bar_table: the column each entity's cell sits in, by entity id, for a table built from single readings (each cell its own entity, its row given by entity_labels). Without it the columns are `parts`, or the periods */
	columns?: Record<string, string>;
	/** stacked_bar: normalise every bar to 100 */
	share?: boolean;
	/** line, ranked_bar: the dim that marks the ends of a range around a value (a margin, an interval). A row whose value of that dim is `low` or `high` is an end of the range for its entity and period; every other row is a value */
	range?: string;
	/** scatter: a second indicator, set along the bottom against this one. The app loads its rows beside the chart's own and marks each with `dims.axis: 'x'`. Without it the two measures are the first two values of the `parts` dim (the first along the bottom) */
	against?: string;
	/** scatter: the few words written on each axis */
	axes?: { x: string; y: string };
	/** line, small_multiples, waves: the whole scale a score is measured on, lowest then highest, such as [1, 5]. The value axis runs from one end to the other. Leave it out for a share, a count, a rate or money, whose axis starts at zero by the recipe's own rule */
	scale?: [number, number];
}

export interface ChartDefinition {
	id: string;
	recipe: Recipe;
	status: 'test' | 'draft' | 'data-checked' | 'design-approved' | 'published';
	version: number;
	data: DataQuery;
	/** the headline: a finding, written by hand */
	claim: string;
	/** the measure: what is counted, unit, population, period */
	subtitle: string;
	/** quiet methodological caveat, sample denominator, or series note printed at the foot of the frame above Source: */
	footnote?: string;
	notes?: string;
	/** entity: the series the chart is about. geo: for a rank strip, the place whose rank is drawn (e.g. "US-OR"); a chart names its own place, so the same chart reads the same in every publication. rank: for a ranked bar, whether the emphasised bar says its rank ("24th of 51"); by default it does when there are more than four bars */
	emphasis: { entity: string; geo?: string; rank?: boolean };
	/** headline template used when the reader explores away from the authored view: {measure} {period} {range} */
	template: string;
	explore: {
		/** default selection: 'all' or a list of entity ids */
		entities: 'all' | string[];
		/** periods the one-period control offers (ranked_bar); omit to offer every period the data holds */
		periods?: string[];
		/** authored period range for time recipes; omit for everything */
		range?: [string, string];
	};
	frames: Frame[];
	/** sentences placed on the chart near what they explain (style/charts.md rule 9); at most a few */
	annotations?: Annotation[];
	/** who moved the chart along the status ladder, and when (written by the studio; see docs/studio-plan.md) */
	review?: Review;
}

/** An annotation sits by an entity (a bar, a line end, a panel, a number), at a period on a time axis, or both. Without either it is a caption beneath the chart. */
export interface Annotation {
	text: string;
	entity?: string;
	period?: string;
}

export interface Review {
	edited_by?: string;
	edited_at?: string;
	checked_by?: string;
	checked_at?: string;
	approved_by?: string;
	approved_at?: string;
	published_at?: string;
	note?: string;
}

/** One observation from a long table, trimmed to what a chart needs. `entity` is computed from the query. */
export interface Row {
	entity: string;
	geo_id: string;
	period: string;
	value: number;
	unit: string;
	dims: Record<string, string>;
	source_ids: string;
	snapshot_ids: string;
	step_id: string;
	method_version: string;
	extraction_id: string;
	flags: string;
}

/** Explore state: what the reader has changed. The authored view is the default state. */
export interface ChartState {
	/** one-period recipes */
	period: string;
	/** time recipes: inclusive range of period strings, null = everything */
	range: [string, string] | null;
	/** selected entity ids; null means every entity the data holds */
	entities: string[] | null;
	view: 'chart' | 'table';
}

export interface SourceInfo {
	id: string;
	dataset_name: string;
	publisher: string;
	url: string;
	license: string;
	latest_vintage: string;
}
export interface SnapshotInfo {
	snapshot_id: string;
	source_id: string;
	vintage: string;
	requested_url: string;
	retrieved_at: string;
	retrieved_by: string;
	method: string;
	archive_url: string;
	object_key: string;
	/** the redistribution review's decision for this snapshot: yes, yes-with-attribution, no, review, pending */
	redistributable?: string;
}
export interface StepInfo {
	step_id: string;
	method_version: string;
	description: string;
	module: string;
	inputs: string[];
}
export interface ExtractionInfo {
	extraction_id: string;
	source_id: string;
	value_as_printed: string;
	locator: string;
	verified_by: string;
}
export interface Lineage {
	indicator: { id: string; name: string; unit: string; notes?: string; methods_page: string; family: string };
	sources: SourceInfo[];
	snapshots: SnapshotInfo[];
	steps: StepInfo[];
	extractions: ExtractionInfo[];
}

/** The ends of a range around one value (line, ranked_bar): a margin of error, an interval, a low and a high estimate. */
export interface RangeMark {
	entity: string;
	period: string;
	low: number;
	high: number;
}

/** One event on a timeline. `date` is a period as the charts write them (2026, 2026-03, 2026-03-15, 2026Q1). */
export interface TimelineEvent {
	date: string;
	/** what happened, in a few words */
	label: string;
	/** the row of the timeline the event sits on; events with no lane share one unnamed row */
	lane?: string;
	/** named on the chart and drawn in the emphasis colour; the rest are marks a reader can point at */
	emphasis?: boolean;
}

/** One flow of money on a flow chart: who pays, who is paid, how much. */
export interface FlowRow {
	from: string;
	to: string;
	value: number;
}

/**
 * One row of a diverging_range chart. Each side is [firm, furthest], signed: the solid bar runs from zero to
 * `firm`, the pale one from `firm` to `furthest`. [0, -10] reads "up to −10%"; [-10, -10] reads "−10%";
 * [-15, -25] reads "−15 to −25%". A row with neither side is drawn as its label alone.
 */
export interface RangeRow {
	label: string;
	/** a fall, drawn left of zero in the negative role */
	down?: [number, number];
	/** a rise, drawn right of zero in the positive role */
	up?: [number, number];
	/** a change that happens on both sides of the comparison, drawn in context gray */
	shared?: [number, number];
}

/** One cause in a shift_stack chart: `key` is the letter drawn on its blocks, `name` what the readout calls it. */
export interface ShiftCause {
	key: string;
	name: string;
}

/**
 * One row of a shift_stack chart: where it stands today, and what each cause adds or takes away in each of
 * two versions of the future, keyed by the cause's `key`. A positive number moves right, a negative left.
 */
export interface ShiftRow {
	label: string;
	base: number;
	/** the upper track, drawn in the positive role */
	up: Record<string, number>;
	/** the lower track, drawn in the negative role */
	down: Record<string, number>;
	/** [low, high] for where the upper track ends, drawn as a thin line */
	range?: [number, number];
	/** the number printed at each track's end; the sum of its blocks when left out */
	upEnd?: number;
	downEnd?: number;
}

/** One of several shapes on a radar: a score per spoke, the chart role it is drawn in, and its name for the key. */
export interface RadarOutline {
	values: number[];
	role: 'emphasis' | 'secondary' | 'positive' | 'negative' | 'context';
	/** tinted inside; for the shape the chart is about */
	fill?: boolean;
	dashed?: boolean;
	/** written once under the chart, beside a sample of the line */
	name?: string;
}

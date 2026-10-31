/** The Index's chart vocabulary (architecture draft §5.1). A chart definition lives in charts/<id>/chart.yaml. */

export type Frame = 'page' | 'social' | 'slide' | 'print';

export interface DataQuery {
	indicator: string;
	geo_level: string;
	/** authored period; explore may change it within `explore.periods` */
	period: string;
	/** dims every row must match, e.g. { category: 'High or very high' } */
	dims?: Record<string, string>;
}

export interface ChartDefinition {
	id: string;
	recipe: 'ranked_bar';
	status: 'draft' | 'data-checked' | 'design-approved' | 'published';
	version: number;
	data: DataQuery;
	/** the headline: a finding, written by hand */
	claim: string;
	/** the measure: what is counted, unit, population, period, caveat */
	subtitle: string;
	notes?: string;
	emphasis: { geo: string };
	/** headline template used when the reader explores away from the authored view */
	template: string;
	explore: { entities: 'all' | string[]; periods: string[] };
	frames: Frame[];
}

/** One observation from a long table, trimmed to what a chart needs. */
export interface Row {
	geo_id: string;
	period: string;
	value: number;
	unit: string;
	source_ids: string;
	snapshot_ids: string;
	step_id: string;
	method_version: string;
	extraction_id: string;
	flags: string;
}

/** Explore state: what the reader has changed. The authored view is the default state. */
export interface ChartState {
	period: string;
	/** selected geo ids; null means every entity the data holds */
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

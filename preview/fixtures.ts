// Illustrative data for the preview page: one small chart per recipe. The values are made up; the
// shapes are the ones the recipes are given by the Oregon AI Index (a definition, rows, lineage).
import type { ChartDefinition, Lineage, Recipe, Row, Annotation, DataQuery } from '../src/index';

const STATES = ['WA', 'CA', 'CO', 'UT', 'ID', 'OR', 'NV', 'AZ', 'MT', 'NM', 'WY', 'AK'];
// a repeatable wobble, so the page draws the same every time
const wobble = (i: number, j = 0) => ((i * 37 + j * 17) % 23) / 23;

function row(entity: string, geo_id: string, period: string, value: number, unit: string, dims: Record<string, string> = {}): Row {
	return { entity, geo_id, period, value: Math.round(value * 10) / 10, unit, dims, source_ids: '', snapshot_ids: '', step_id: '', method_version: '', extraction_id: '', flags: '' };
}

function def(id: string, recipe: Recipe, claim: string, subtitle: string, emphasis: string, data: Partial<DataQuery> = {}, annotations: Annotation[] = []): ChartDefinition {
	return {
		id, recipe, status: 'test', version: 1, claim, subtitle,
		data: { indicator: id, geo_level: 'state', ...data },
		emphasis: { entity: emphasis },
		template: '{measure}, {period}',
		explore: { entities: 'all' },
		frames: ['page', 'social', 'card', 'portrait', 'square', 'slide'],
		annotations
	};
}

// a rank strip names the place whose rank it draws
const withGeo = (d: ChartDefinition, geo: string): ChartDefinition => ({ ...d, emphasis: { ...d.emphasis, geo } });

export const lineage: Lineage = {
	indicator: { id: 'preview', name: 'Illustrative measure', unit: 'percent', methods_page: '', family: 'preview' },
	sources: [{ id: 'PREVIEW-001', dataset_name: 'Illustrative values', publisher: 'present preview', url: '', license: '', latest_vintage: '2026' }],
	snapshots: [], steps: [], extractions: []
};

export interface Fixture { def: ChartDefinition; rows: Row[]; }

const years = ['2019', '2020', '2021', '2022', '2023', '2024', '2025', '2026'];
const quarters = ['2023Q1', '2023Q2', '2023Q3', '2023Q4', '2024Q1', '2024Q2', '2024Q3', '2024Q4', '2025Q1', '2025Q2', '2025Q3', '2025Q4', '2026Q1', '2026Q2', '2026Q3'];
const parts = ['Very high', 'High', 'Moderate', 'Low'];

export const fixtures: Fixture[] = [
	{
		def: def('ranked-bar', 'ranked_bar', 'Oregon sits below the middle of the West on AI use by firms', 'Share of firms reporting AI use, percent, 2026 · illustrative values', 'US-OR', { period: '2026' },
			[{ text: 'A point below the median', entity: 'US-OR' }]),
		rows: STATES.map((s, i) => row(`US-${s}`, `US-${s}`, '2026', 34 - i * 1.6 + wobble(i) * 2, 'percent'))
	},
	{
		// a handful of bars: a comparison of two groups, whole percentages as the source printed them
		def: def('ranked-bar-few', 'ranked_bar', 'People were less sure they could do the task they felt was theirs', 'Percent answering definitely yes, two groups of respondents · illustrative values', 'own',
			{ period: '2026', entity: 'reading', entity_labels: { own: 'Task that felt theirs', other: 'Task that did not' } }),
		rows: [row('own', 'XX', '2026', 42, 'percent', { reading: 'own' }), row('other', 'XX', '2026', 63, 'percent', { reading: 'other' })]
	},
	{
		def: def('line', 'line', 'Oregon tracks the national rate, quarter by quarter', 'Share of firms reporting AI use, percent · illustrative values', 'US-OR', { geo_level: ['nation', 'state'] },
			[{ text: 'The survey question changed here; the series is not continuous across it', entity: 'US-OR', period: '2025Q1' }]),
		rows: quarters.flatMap((q, i) => [row('US', 'US', q, 4 + i * 1.45 + wobble(i) * 0.8, 'percent'), row('US-OR', 'US-OR', q, 3.2 + i * 1.5 + wobble(i, 3) * 1.6, 'percent')])
	},
	{
		def: def('small-multiples', 'small_multiples', 'Every Western state has climbed; none has pulled away', 'Share of firms reporting AI use, percent, one panel per state · illustrative values', 'US-OR'),
		rows: ['OR', 'WA', 'CA', 'ID', 'NV', 'CO'].flatMap((s, k) => years.map((y, i) => row(`US-${s}`, `US-${s}`, y, 3 + i * (2.2 + k * 0.25) + wobble(i, k) * 2, 'percent')))
	},
	{
		def: withGeo(def('rank-strip', 'rank_strip', 'Three measures put Oregon in three places', 'Oregon’s rank among twelve Western states on each measure · illustrative values', 'usage',
			{ entity: 'series', entity_labels: { usage: 'AI usage per person', people: 'People using generative AI', firms: 'Firms using AI' } }), 'US-OR'),
		rows: ['usage', 'people', 'firms'].flatMap((m, k) => STATES.map((s, i) => row(m, `US-${s}`, '2026', 10 + ((i * (k + 2) + k * 5) % 12) * 2.5 + wobble(i, k), k === 0 ? 'index' : 'percent', { series: m })))
	},
	{
		def: def('big-number', 'big_number', 'One firm in four here reports using AI; next door it is nearly one in three', 'Share of firms reporting AI use in the past two weeks · illustrative values', 'here',
			{ entity: 'reading', entity_labels: { here: 'of firms in Oregon report using AI', there: 'of firms in Washington' } }),
		rows: [row('here', 'US-OR', '2026', 23, 'percent', { reading: 'here' }), row('there', 'US-WA', '2026', 31, 'percent', { reading: 'there' })]
	},
	{
		// a unit written out in words follows the numeral and must not run into the next column
		def: def('big-number-long-unit', 'big_number', 'A unit written in words stays inside its column', 'Two readings whose unit is a phrase, not a sign · illustrative values', 'own',
			{ entity: 'reading', entity_labels: { own: 'could definitely do the task without help', other: 'could definitely do the other task' } }),
		rows: [row('own', 'XX', '2026', 42, 'percent of respondents', { reading: 'own' }), row('other', 'XX', '2026', 63, 'percent of respondents', { reading: 'other' })]
	},
	{
		def: def('stacked-bar', 'stacked_bar', 'Oregon’s jobs lean a little less toward high exposure', 'Share of employment by AI exposure category, percent, 2025 · illustrative values', 'US-OR',
			{ period: '2025', parts: 'category', share: true, dims: { category: parts } }),
		rows: ['OR', 'WA', 'CA', 'ID', 'NV', 'CO'].flatMap((s, k) => [22 + k * 1.5, 30 - k * 0.7, 28 - k * 0.5, 20 - k * 0.3].map((v, j) => row(`US-${s}`, `US-${s}`, '2025', v, 'percent', { category: parts[j] })))
	},
	{
		def: def('slope', 'slope', 'Exposure rose everywhere; Oregon’s rise was among the smaller', 'Share of employment in high-exposure occupations, percent, 2019 and 2025 · illustrative values', 'US-OR'),
		rows: ['OR', 'WA', 'CA', 'ID', 'NV', 'CO'].flatMap((s, k) => years.slice(0, 7).map((y, i) => row(`US-${s}`, `US-${s}`, y, 50 + k * 1.3 + i * (0.5 + k * 0.22), 'percent')))
	},
	{
		// a table of single readings: each cell its own entity, its row from entity_labels and its column from columns
		def: def('bar-table', 'bar_table', 'Managers took up AI tools at work faster than anyone else', 'Share who used an AI tool at work in the past week, percent, by group, three waves of one panel · illustrative values', 'm3',
			{ entity: 'reading',
				entity_labels: { m1: 'Managers', m2: 'Managers', m3: 'Managers', p1: 'Professionals', p2: 'Professionals', p3: 'Professionals', c1: 'Clerical and sales', c2: 'Clerical and sales', c3: 'Clerical and sales', t1: 'Trades and production', t2: 'Trades and production', t3: 'Trades and production', a1: 'All workers', a2: 'All workers', a3: 'All workers' },
				columns: Object.fromEntries(['m', 'p', 'c', 't', 'a'].flatMap((g) => [[`${g}1`, 'March 2026'], [`${g}2`, 'October 2026'], [`${g}3`, 'January 2027']])) }),
		rows: [['m', 31, 58, 63], ['p', 28, 49, 55], ['c', 19, 37, 41], ['t', 9, 17, 22], ['a', 23, 46, 52]].flatMap(([g, a, b, c]) => [row(`${g}1`, 'XX', '2026-03', Number(a), 'percent', { reading: `${g}1` }), row(`${g}2`, 'XX', '2026-10', Number(b), 'percent', { reading: `${g}2` }), row(`${g}3`, 'XX', '2027-01', Number(c), 'percent', { reading: `${g}3` })])
	},
	{
		// columns in different units: each column has its own scale and names its unit; a cell with no value is a dash
		def: def('bar-table-measures', 'bar_table', 'Oregon spends less on AI tools than its neighbours and uses them about as much', 'Three measures of AI at work, six Western states, 2026 · illustrative values', 'US-OR',
			{ period: '2026', parts: 'measure', dims: { measure: ['Firms using AI', 'Spending', 'Jobs posted'] } }),
		rows: ['WA', 'CA', 'OR', 'CO', 'ID', 'NV'].flatMap((s, k) => [row(`US-${s}`, `US-${s}`, '2026', 31 - k * 2.4 + wobble(k) * 3, 'percent', { measure: 'Firms using AI' }),
			row(`US-${s}`, `US-${s}`, '2026', [4.2, 19.5, 1.1, 2.3, 0.4, 0.7][k], 'USD billion', { measure: 'Spending' }),
			...(s === 'ID' ? [] : [row(`US-${s}`, `US-${s}`, '2026', [8400, 41200, 2900, 5100, 0, 1300][k], 'jobs', { measure: 'Jobs posted' })])])
	},
	{
		def: def('waves', 'waves', 'Young adults took to chat assistants first, and fastest', 'Share of adults who have ever used a chat assistant, percent, by survey wave · illustrative values', 'young',
			{ entity: 'age', entity_labels: { all: 'All adults', young: 'Adults 18 to 29' } }),
		rows: [['2023-03', 14, 33], ['2023-07', 18, 41], ['2024-02', 23, 43], ['2025-06', 34, 58]].flatMap(([p, a, y]) => [row('all', 'US', String(p), Number(a), 'percent', { age: 'all' }), row('young', 'US', String(p), Number(y), 'percent', { age: 'young' })])
	}
];

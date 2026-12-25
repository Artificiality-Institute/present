// Illustrative data for the preview page: one small chart per recipe. The values are made up; the
// shapes are the ones the recipes are given by the Oregon AI Index (a definition, rows, lineage).
import type { ChartDefinition, Lineage, Recipe, Row, Annotation, DataQuery } from '../src/index';

const STATES = ['WA', 'CA', 'CO', 'UT', 'ID', 'OR', 'NV', 'AZ', 'MT', 'NM', 'WY', 'AK'];
// a repeatable wobble, so the page draws the same every time
const wobble = (i: number, j = 0) => ((i * 37 + j * 17) % 23) / 23;
// the same idea with no visible pattern, for a scatter
const noise = (i: number) => { const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return v - Math.floor(v); };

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
const ALL_STATES = ['AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'DC', 'FL', 'GA', 'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD', 'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ', 'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC', 'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY'];
const COASTAL = ['WA', 'OR', 'CA', 'MA', 'NY', 'NJ', 'CT', 'MD', 'DC', 'VA', 'RI', 'NH', 'CO', 'UT'];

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
		// the value axis: a fall of a third, month by month over three years. The axis starts at zero, so the line
		// falls by a third of its height; under the axis each year is printed once
		def: def('line-from-zero', 'line', 'Hiring fell by a third in three years', 'Monthly hires as a share of staff, percent, January 2022 to December 2024 · illustrative values', 'firms',
			{ entity: 'series', entity_labels: { firms: 'All firms' } }),
		rows: Array.from({ length: 36 }, (_, i) => row('firms', 'XX', `${2022 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`, 2.7 - i * 0.026 + wobble(i) * 0.12, 'percent', { series: 'firms' }))
	},
	{
		// the value axis: values so close together that zero would press them into a sliver, so the axis is cut
		def: def('line-narrow', 'line', 'The preference for meeting in person has barely moved', 'Share preferring to meet in person, percent · illustrative values', 'all',
			{ entity: 'series', entity_labels: { all: 'All respondents' } }),
		rows: years.map((y, i) => row('all', 'XX', y, 55 + i * 1.1 + wobble(i) * 1.5, 'percent', { series: 'all' }))
	},
	{
		// the value axis: a score has no meaningful zero, so the definition names its whole scale and the axis runs 1 to 5
		def: def('line-score', 'line', 'Ratings slipped, a little, on a five-point scale', 'Mean rating, 1 to 5 · illustrative values', 'app',
			{ entity: 'series', entity_labels: { app: 'The assistant', other: 'Its rival' }, scale: [1, 5] }),
		rows: years.flatMap((y, i) => [row('app', 'XX', y, 4.21 - i * 0.07 + wobble(i) * 0.05, 'score out of 5', { series: 'app' }), row('other', 'XX', y, 3.6 + i * 0.03 + wobble(i, 2) * 0.05, 'score out of 5', { series: 'other' })])
	},
	{
		// two readings: two dots, the earlier hollow, joined by a dashed line, each with its value
		def: def('line-two-readings', 'line', 'Hiring also slowed at firms that never adopted the tool', 'Monthly hires as a share of staff, percent, January 2022 and December 2024; nothing was published for the months between · illustrative values', 'never',
			{ entity: 'series', entity_labels: { never: 'Firms that never adopted' } }),
		rows: [row('never', 'XX', '2022-01', 2.7, 'percent', { series: 'never' }), row('never', 'XX', '2024-12', 1.8, 'percent', { series: 'never' })]
	},
	{
		def: def('line-two-readings-several', 'line', 'Worry about jobs rose most; two other worries rose together', 'Share very worried, percent, 2025 and 2026; each line joins two published readings · illustrative values', 'jobs',
			{ entity: 'series', entity_labels: { jobs: 'Losing jobs', privacy: 'Loss of privacy', errors: 'Wrong answers' } }),
		rows: [row('jobs', 'XX', '2025', 29, 'percent', { series: 'jobs' }), row('jobs', 'XX', '2026', 41, 'percent', { series: 'jobs' }), row('privacy', 'XX', '2025', 27, 'percent', { series: 'privacy' }), row('privacy', 'XX', '2026', 30, 'percent', { series: 'privacy' }), row('errors', 'XX', '2025', 16, 'percent', { series: 'errors' }), row('errors', 'XX', '2026', 19, 'percent', { series: 'errors' })]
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
		// two numbers side by side are printed with the same digits after the point: 6.7% and 12.0%, not 12%
		def: def('big-number-alike', 'big_number', 'The high scenario is nearly double the low', 'Two ends of a range of scenarios, one whole and one not · illustrative values', 'high',
			{ entity: 'reading', entity_labels: { low: 'of electricity, low scenario', high: 'of electricity, high scenario' } }),
		rows: [row('low', 'XX', '2028', 6.7, 'percent', { reading: 'low' }), row('high', 'XX', '2028', 12, 'percent', { reading: 'high' })]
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
	},
	{
		// a before and after for several things, from single readings: each dot its own entity, its row from entity_labels and its group from columns
		def: def('paired-dots', 'paired_dots', 'Trust fell most where the stakes are highest', 'Share who would trust an AI system with each task, percent, two waves of one survey · illustrative values', '',
			{ entity: 'reading',
				entity_labels: Object.fromEntries(['Summarise a document', 'Draft an email', 'Screen job applicants', 'Give medical advice', 'Decide a loan', 'Tutor a child'].flatMap((t, i) => [[`t${i}a`, t], [`t${i}b`, t]])),
				columns: Object.fromEntries([0, 1, 2, 3, 4, 5].flatMap((i) => [[`t${i}a`, '2024'], [`t${i}b`, '2026']])) }),
		rows: [[71, 74], [64, 69], [38, 24], [41, 29], [33, 21], [47, 44]].flatMap(([a, b], i) => [row(`t${i}a`, 'XX', '2024', a, 'percent', { reading: `t${i}a` }), row(`t${i}b`, 'XX', '2026', b, 'percent', { reading: `t${i}b` })])
	},
	{
		// two groups across places, one place the subject: its row carries the colour and the rest are gray
		def: def('paired-dots-groups', 'paired_dots', 'In Oregon the gap between large and small firms is among the widest', 'Share of firms using AI, percent, by firm size, six Western states, 2026 · illustrative values', 'US-OR',
			{ period: '2026', parts: 'size', dims: { size: ['Small firms', 'Large firms'] } }),
		rows: ['WA', 'CA', 'OR', 'CO', 'ID', 'NV'].flatMap((s, k) => [row(`US-${s}`, `US-${s}`, '2026', 21 - k * 1.7 + wobble(k) * 2, 'percent', { size: 'Small firms' }), row(`US-${s}`, `US-${s}`, '2026', 44 - k * 2.6 + wobble(k, 2) * 9, 'percent', { size: 'Large firms' })])
	},
	{
		// a line with a range around every value of the series it is about: a margin of error from a survey
		def: def('line-range', 'line', 'Oregon’s rate has risen by more than its margin of error', 'Share of firms reporting AI use, percent, with the survey’s margin of error for Oregon · illustrative values', 'US-OR', { geo_level: ['nation', 'state'], range: 'bound' }),
		rows: quarters.flatMap((q, i) => { const v = 3.2 + i * 1.5 + wobble(i, 3) * 1.6, m = 2.6 - i * 0.06; return [row('US', 'US', q, 4 + i * 1.45 + wobble(i) * 0.8, 'percent'), row('US-OR', 'US-OR', q, v, 'percent'), row('US-OR', 'US-OR', q, v - m, 'percent', { bound: 'low' }), row('US-OR', 'US-OR', q, v + m, 'percent', { bound: 'high' })]; })
	},
	{
		// a ranked bar with a range around each value: where the ranges overlap, the order is not settled
		def: def('ranked-bar-range', 'ranked_bar', 'Four states cannot be told apart once the margins are drawn', 'Share of firms reporting AI use, percent, 2026, with each survey estimate’s margin of error · illustrative values', 'US-OR', { period: '2026', range: 'bound' }),
		rows: STATES.slice(0, 8).flatMap((s, i) => { const v = 34 - i * 1.6 + wobble(i) * 2, m = 1.4 + wobble(i, 5) * 2.2; return [row(`US-${s}`, `US-${s}`, '2026', v, 'percent'), row(`US-${s}`, `US-${s}`, '2026', v - m, 'percent', { bound: 'low' }), row(`US-${s}`, `US-${s}`, '2026', v + m, 'percent', { bound: 'high' })]; })
	},
	{
		// two measures set against each other: the first value of the `parts` dim runs along the bottom
		def: def('scatter', 'scatter', 'Oregon uses AI more than its incomes would predict', 'Share of adults using generative AI against median household income, the states and the nation, 2026 · illustrative values', 'US-OR',
			{ geo_level: ['nation', 'state'], period: '2026', parts: 'measure', dims: { measure: ['income', 'use'] }, axes: { x: 'Median household income', y: 'Adults using generative AI' } },
			[{ text: 'Seven points above states of similar income', entity: 'US-OR' }]),
		rows: [...ALL_STATES.map((s, i) => { const inc = 58 + noise(i) * 44; return [s, inc, 14 + (inc - 58) * 0.42 + (noise(i + 100) - 0.5) * 12 + (s === 'OR' ? 7 : 0)] as const; }), ['', 80.6, 24.1] as const]
			.flatMap(([s, inc, use]) => [row(s ? `US-${s}` : 'US', s ? `US-${s}` : 'US', '2026', Math.round(inc * 1000), 'USD', { measure: 'income' }), row(s ? `US-${s}` : 'US', s ? `US-${s}` : 'US', '2026', use, 'percent', { measure: 'use' })])
	},
	{
		def: def('tile-map', 'tile_map', 'AI use by firms is highest on the two coasts', 'Share of firms reporting AI use, percent, every state and the District of Columbia, 2026 · illustrative values', 'US-OR', { period: '2026' }),
		rows: ALL_STATES.map((s, i) => row(`US-${s}`, `US-${s}`, '2026', 11 + (COASTAL.includes(s) ? 11 : 0) + wobble(i, 6) * 13, 'percent'))
	}
];

// Words too long for a share frame: a headline of three lines and a subtitle of five or six leave the chart
// far less room than a frame usually has. Each chart must still be whole in every frame (ChartFrame measures
// the room and Chart draws in it): the last bar, the bottom axis and every panel.
const LONG = 'Share of working adults in each of four groups, by what they say matters most about their job: the first is purpose, learning and contribution; the second, pay and benefits; the third, belonging and sociability; the fourth, recognition. Several thousand workers in four countries, surveyed over two months. The groups are the author’s own classification and ties are broken toward the first three. Single readings, not a series · illustrative values';
export const longWords: Fixture[] = [
	{
		def: def('long-words-bars', 'ranked_bar', 'One worker in three values the job mainly for the work itself; one in four mainly for the pay', LONG, 'a',
			{ period: '2026', entity: 'reading', entity_labels: { a: 'Intrinsic', b: 'Transactional', c: 'Community', d: 'Status-driven' } }),
		rows: [row('a', 'XX', '2026', 33.2, 'percent', { reading: 'a' }), row('b', 'XX', '2026', 26.3, 'percent', { reading: 'b' }), row('c', 'XX', '2026', 23.1, 'percent', { reading: 'c' }), row('d', 'XX', '2026', 17.4, 'percent', { reading: 'd' })]
	},
	{
		def: def('long-words-line', 'line', 'Oregon’s share rose from 3.9 percent in the first quarter of 2023 to 25.1 percent in the third quarter of 2026, a little faster than the nation’s', LONG, 'US-OR', { geo_level: ['nation', 'state'] }),
		rows: quarters.flatMap((q, i) => [row('US', 'US', q, 4 + i * 1.45 + wobble(i) * 0.8, 'percent'), row('US-OR', 'US-OR', q, 3.2 + i * 1.5 + wobble(i, 3) * 1.6, 'percent')])
	},
	{
		// nine panels: three rows of four do not fit under these words, two rows of five do
		def: def('long-words-panels', 'small_multiples', 'Oregon’s share rose from 3.5 percent in 2019 to 19.6 percent in 2026, and every one of the nine Western states shown climbed with it', 'Share of firms reporting AI use, percent, one panel per state, 2019 to 2026. Each panel repeats the other eight states faintly behind its own, on one scale · illustrative values', 'US-OR'),
		rows: ['OR', 'WA', 'CA', 'ID', 'NV', 'CO', 'UT', 'AZ', 'MT'].flatMap((s, k) => years.map((y, i) => row(`US-${s}`, `US-${s}`, y, 3 + i * (2.2 + k * 0.25) + wobble(i, k) * 2, 'percent')))
	},
	{
		// fifty-one panels: far more than a share frame holds at full size, so the type shrinks until all are in
		def: def('long-words-many-panels', 'small_multiples', 'Every state and the District of Columbia has climbed since 2019', 'Share of firms reporting AI use, percent, one panel per place · illustrative values', 'US-OR'),
		rows: ALL_STATES.flatMap((s, k) => years.map((y, i) => row(`US-${s}`, `US-${s}`, y, 3 + i * (1.4 + (k % 9) * 0.2) + wobble(i, k) * 2, 'percent')))
	}
];

// The two recipes below take their own rows, not indicator rows.
export const events: import('../src/index').TimelineEvent[] = [
	...Array.from({ length: 70 }, (_, i) => ({ date: `${2019 + Math.floor((i * 7.3) % 8)}-${String(1 + ((i * 5) % 12)).padStart(2, '0')}`, label: `A bill introduced in a state legislature (${i + 1})`, lane: 'State law' })),
	...Array.from({ length: 34 }, (_, i) => ({ date: `${2022 + Math.floor((i * 3.1) % 5)}-${String(1 + ((i * 7) % 12)).padStart(2, '0')}`, label: `A model or product released (${i + 1})`, lane: 'Products' })),
	...Array.from({ length: 16 }, (_, i) => ({ date: `${2020 + Math.floor((i * 2.3) % 7)}-${String(1 + ((i * 11) % 12)).padStart(2, '0')}`, label: `A federal action (${i + 1})`, lane: 'Federal' })),
	{ date: '2022-11-30', label: 'A chat assistant opens to the public', lane: 'Products', emphasis: true },
	{ date: '2025-02', label: 'Reasoning models arrive', lane: 'Products', emphasis: true },
	{ date: '2023-10-30', label: 'Executive order on AI', lane: 'Federal', emphasis: true },
	{ date: '2024-05', label: 'First state AI act signed', lane: 'State law', emphasis: true },
	{ date: '2025-01', label: 'The order is withdrawn', lane: 'Federal', emphasis: true },
	{ date: '2026-03', label: 'Oregon passes its disclosure law', lane: 'State law', emphasis: true }
];
export const flows: import('../src/index').FlowRow[] = [
	{ from: 'Chip maker', to: 'Model lab', value: 100 },
	{ from: 'Model lab', to: 'Cloud provider', value: 300 },
	{ from: 'Cloud provider', to: 'Chip maker', value: 120 },
	{ from: 'Model lab', to: 'Chip maker', value: 40 },
	{ from: 'Investors', to: 'Model lab', value: 110 },
	{ from: 'Software firms', to: 'Model lab', value: 35 },
	{ from: 'Software firms', to: 'Cloud provider', value: 90 },
	{ from: 'Cloud provider', to: 'Data centre builders', value: 150 },
	{ from: 'Investors', to: 'Data centre builders', value: 60 }
];

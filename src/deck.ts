/**
 * Decks: an ordered list of slides, each a chart with its builds or a text slide, with speaker notes
 * (architecture draft §7; the file format is decks/README.md). The deck definition is YAML; the site
 * resolves each chart slide's definition, rows and lineage and hands the result to the player, the
 * reading page and the print page, which render the same Slide component.
 */
import type { ChartDefinition, ChartState, Lineage, Row } from './types.ts';
import { defaultState, selectRows } from './state.ts';

/** One step of a chart's build: the parts of the chart state it changes, and whether annotations show. */
export interface Build {
	/** entities shown at this step; omit to keep the authored selection */
	entities?: string[];
	/** one-period recipes: the period shown */
	period?: string;
	/** time recipes: the range shown */
	range?: [string, string];
	/** whether the chart's annotations are drawn; default: only on the last step */
	annotations?: boolean;
	/** a headline for this step; default: the chart's claim */
	headline?: string;
	/** a subtitle for this step; default: the chart's */
	subtitle?: string;
}

export type TextSlideKind = 'title' | 'section' | 'quote' | 'number' | 'text';

interface SlideBase {
	/** speaker notes, markdown rendered to HTML by the site */
	notes?: string;
	notesHtml?: string;
}
export interface TitleSlide extends SlideBase { type: 'title'; kicker?: string; title: string; subtitle?: string; date?: string }
export interface SectionSlide extends SlideBase { type: 'section'; kicker?: string; title: string; subtitle?: string }
export interface QuoteSlide extends SlideBase { type: 'quote'; text: string; attribution?: string }
export interface NumberSlide extends SlideBase { type: 'number'; value: string; label: string; detail?: string; source?: string }
export interface TextSlide extends SlideBase { type: 'text'; kicker?: string; title: string; body?: string; bodyHtml?: string }
export interface ChartSlide extends SlideBase { type: 'chart'; chart: string; builds?: Build[] }
export type DeckSlide = TitleSlide | SectionSlide | QuoteSlide | NumberSlide | TextSlide | ChartSlide;

export interface DeckDefinition {
	id: string;
	title: string;
	subtitle?: string;
	/** `draft` plays on the internal site only; `published` plays on the public site when every chart it shows is published */
	status: 'draft' | 'published';
	/** the line under the wordmark on text slides, e.g. "Oregon AI Index · 2027" */
	kicker?: string;
	updated?: string;
	slides: DeckSlide[];
}

/** A chart slide once the site has resolved it: the definition, the rows and the lineage travel with the deck. */
export interface ResolvedChartSlide extends SlideBase { type: 'chart'; chart: string; def: ChartDefinition; rows: Row[]; lineage: Lineage; steps: number; builds?: Build[] }
export type ResolvedSlide = (Exclude<DeckSlide, { type: 'chart' }> & { steps: 1 }) | ResolvedChartSlide;
export interface Deck extends Omit<DeckDefinition, 'slides'> { slides: ResolvedSlide[]; chartIds: string[]; public: boolean; /** decks/<id>.pdf exists (printed by the Frames workflow) */ pdf: boolean }

/** A step of a resolved chart slide: the state to render and the def to render it with. */
export interface Step { state: ChartState; def: ChartDefinition; headline: string; subtitle: string }

/** The steps a chart slide plays through: one per build, or the authored view alone. */
export function buildSteps(def: ChartDefinition, builds: Build[] | undefined): Step[] {
	const list = builds && builds.length ? builds : [{}];
	return list.map((b, i) => {
		const state = defaultState(def);
		if (b.entities) state.entities = [...b.entities];
		if (b.period) state.period = b.period;
		if (b.range) state.range = [...b.range];
		const last = i === list.length - 1;
		const annotations = (b.annotations ?? last) ? (def.annotations ?? []) : [];
		return { state, def: { ...def, annotations }, headline: b.headline ?? def.claim, subtitle: b.subtitle ?? def.subtitle };
	});
}

/** Rows for one step. */
export function stepRows(step: Step, rows: Row[]): Row[] {
	return selectRows(step.def, rows, step.state);
}

/** Every (slide, step) position of a deck in play order; text slides have one step. */
export function positions(slides: { steps?: number }[]): { slide: number; step: number }[] {
	const out: { slide: number; step: number }[] = [];
	slides.forEach((s, slide) => { for (let step = 0; step < Math.max(1, s.steps ?? 1); step++) out.push({ slide, step }); });
	return out;
}

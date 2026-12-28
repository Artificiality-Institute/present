/**
 * The publication a chart appears in: its name is the credit on every source line, and its licence is
 * printed on share frames. An app declares it once, in its root layout, and every chart beneath picks
 * it up:
 *
 *   import { setPublication } from '@artificiality/present';
 *   setPublication({
 *     name: 'Our Lives with AI',
 *     subject: 'US-OR',
 *     comparator: 'US',
 *     permalinkBase: 'https://commons.artificialityinstitute.org/charts'
 *   });
 *
 * Without a declaration a source line carries the sources alone.
 */
import { getContext, setContext } from 'svelte';

export interface Publication {
	/** the credit on the source line, e.g. "Our Lives with AI"; empty for none */
	name: string;
	/** the licence printed on share frames */
	license: string;
	/** the geography or entity the publication is about and marks on rank strips, e.g. "US-OR" */
	subject: string;
	/** optional benchmark comparator drawn in stronger context gray on line charts (e.g. "US"); empty for none */
	comparator: string;
	/** optional base URL (without trailing slash) for static/email frame permalinks, e.g. "https://commons.artificialityinstitute.org/charts" */
	permalinkBase: string;
}

const KEY = Symbol('present:publication');
const NONE: Publication = {
	name: '',
	license: 'CC BY 4.0',
	subject: '',
	comparator: 'US',
	permalinkBase: ''
};

/** Call during a component's setup (a root layout); applies to everything rendered inside it. */
export function setPublication(p: Partial<Publication>): void {
	setContext(KEY, { ...NONE, ...p });
}

export function getPublication(): Publication {
	return getContext<Publication | undefined>(KEY) ?? NONE;
}

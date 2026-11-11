/**
 * The publication a chart appears in: its name is the credit on every source line, and its licence is
 * printed on share frames. An app declares it once, in its root layout, and every chart beneath picks
 * it up:
 *
 *   import { setPublication } from '@artificiality/present';
 *   setPublication({ name: 'Oregon AI Index', subject: 'US-OR' });
 *
 * Without a declaration a source line carries the sources alone.
 */
import { getContext, setContext } from 'svelte';

export interface Publication {
	/** the credit on the source line, e.g. "Oregon AI Index"; empty for none */
	name: string;
	/** the licence printed on share frames */
	license: string;
	/** the geography the publication is about and marks on every chart (the kit's chart guide calls it the subject), e.g. "US-OR" */
	subject: string;
}

const KEY = Symbol('present:publication');
const NONE: Publication = { name: '', license: 'CC BY 4.0', subject: '' };

/** Call during a component's setup (a root layout); applies to everything rendered inside it. */
export function setPublication(p: Partial<Publication>): void {
	setContext(KEY, { ...NONE, ...p });
}

export function getPublication(): Publication {
	return getContext<Publication | undefined>(KEY) ?? NONE;
}

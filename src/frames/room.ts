/**
 * The room a frame leaves for its chart. A share frame has a fixed size, and its headline, subtitle and
 * source line take as many lines as their words need, so the height left for the chart is known only once
 * the words are laid out. ChartFrame measures it and tells whatever is drawn inside it; Chart reads it and
 * draws the recipe no taller than that. Outside a frame of fixed height (a page, print, a recipe used on
 * its own) there is no limit and the height is null.
 */
import { getContext, setContext } from 'svelte';

export interface Room {
	/** the height left for the chart, in px; null where the frame has no fixed height or has not measured yet */
	readonly height: number | null;
}

const KEY = Symbol('present:room');
const OPEN: Room = { height: null };

/** Called by ChartFrame during its setup; applies to everything rendered inside it. */
export function setRoom(room: Room): void {
	setContext(KEY, room);
}

export function getRoom(): Room {
	return getContext<Room | undefined>(KEY) ?? OPEN;
}

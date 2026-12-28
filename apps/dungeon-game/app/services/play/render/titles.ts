/**
 * The title of a foe under its name, as it meets the character: while it sleeps nearby and for a moment
 * after it wakes. Then only the name stays, so a fight is not read through two lines of letters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Foe } from "~/app/services/game/types";

import { sizeOf as extentOf, TILE } from "~/app/services/game/floor";
import { isAwake } from "~/app/services/game/foes";

import type { Titled } from "../rivals";

import { widthOf, writeEdged } from "../lettering";
import { follow } from "../view";

import type { Brush, Scene } from "./scene";

/** What a name with a title takes from the game and the page. */
export type Naming = Pick<Scene, "game" | "time" | "titles">;

/** How long a title stays after its foe wakes, in seconds; how much it raises the name, and what both leave at the edges, in units. */
export const TITLED = { stays: 4, row: 10, edge: 3 } as const;

/** The color of a title, quieter than any name. */
const PAINT = "#ece3cd";

/** When each foe was first seen awake, in seconds of the page. */
const WOKE = new WeakMap<Foe, number>();

/** Whether a foe woke only a moment ago, which is as long as a title stays. Asking about one awake starts its time. */
export function isMeeting(foe: Foe, time: number): boolean {
	let since = WOKE.get(foe) ?? time;
	WOKE.set(foe, since);
	return time - since < TITLED.stays;
}

/** The title to write under the name of a foe now, or null once it was read or for one without any. */
export function titleNow({ time, titles }: Naming, foe: Foe, of: Titled): string | null {
	if (!isAwake(foe)) {
		WOKE.delete(foe);
		return titles(of);
	}
	return isMeeting(foe, time) ? titles(of) : null;
}

/** The middle of a name over a foe, moved so the whole of it fits in the window. */
export function middleOf(
	{ visible }: Pick<Brush["size"], "visible">,
	{ hero, room }: Pick<Scene["game"], "hero" | "room">,
	x: number,
	wide: number,
): number {
	let whole = extentOf(room).columns * TILE;
	let left = Math.max(0, -follow(hero.x, visible, whole));
	let right = Math.min(whole, left + visible);
	let half = wide / 2 + TITLED.edge;
	return Math.max(left + half, Math.min(right - half, x));
}

/** Writes a title centered on a baseline. */
export function writeTitle({ context }: Brush, title: string, middle: number, y: number): void {
	writeEdged(context, title, { x: Math.round(middle - widthOf(title) / 2), y }, PAINT);
}

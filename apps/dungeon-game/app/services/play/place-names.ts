/**
 * The names on the doors of the town, in the player's language. A house where nobody trades has none, so a
 * name always means there is something to do inside.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

/** The places of the town with a name on them. */
const PLACES = [
	"home",
	"guild",
	"church",
	"smith",
	"shop",
	"bank",
	"workshop",
	"house-1",
	"house-5",
	"dungeon",
] as const;

/** The names of one translator, written once and kept while the language is the same. */
const WRITTEN = new WeakMap<I18n["t"], Readonly<Record<string, string>>>();

/** The name of each place of the town that has one, by its id. */
export function placeNames(t: I18n["t"]): Readonly<Record<string, string>> {
	let names = WRITTEN.get(t);
	if (names === undefined) {
		names = Object.fromEntries(PLACES.map((place) => [place, t(`places.${place}`)]));
		WRITTEN.set(t, names);
	}
	return names;
}

/**
 * Which music goes with each moment, read from the game alone, so the same moment always sounds the
 * same. A fight keeps its music until a few seconds after its last foe, so a pause to breathe between
 * two foes does not cut it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "~/app/services/game/engine";

import { isAwake } from "~/app/services/game/foes";
import { darknessAt } from "~/app/services/game/time";

import type { Theme } from "./music";

/** Seconds a fight's music goes on after the last foe awake. */
export const AFTERMATH = 4;

/** What choosing the music takes from the game. */
export type Moment = Pick<Game, "place" | "progress" | "room">;

/** The music of a moment. */
export interface Mood {
	/** What sounds now, all of it in time with each other. */
	playing: ReadonlyArray<Theme>;
	/** What may sound soon, the likeliest first, to have it ready. */
	next: ReadonlyArray<Theme>;
}

/** Seconds of play since a foe was last awake; endless away from the dungeon, where a fight is over. */
export function calmAfter(calm: number, { place, room }: Moment, seconds: number): number {
	if (place !== "floor") return Number.POSITIVE_INFINITY;
	return room.foes.some(isAwake) ? 0 : calm + seconds;
}

/** The theme of a place at an hour; the streets change theirs halfway through dusk and dawn. */
function themeOf(place: Moment["place"], hour: number): Theme {
	if (place === "floor") return "dungeon";
	if (place === "town") return darknessAt(hour) > 0.5 ? "night" : "town";
	return "indoors";
}

/**
 * The music of a moment.
 *
 * @param calm What {@link calmAfter} gives.
 * @param isTitle Whether the title covers the game.
 */
export function moodOf({ place, progress }: Moment, calm: number, isTitle: boolean): Mood {
	let theme = themeOf(place, progress.time);
	let streets = themeOf("town", progress.time);
	if (isTitle) return { playing: ["title"], next: [theme, streets] };
	if (theme === "dungeon") {
		return {
			playing: calm < AFTERMATH ? ["dungeon", "fight"] : ["dungeon"],
			next: ["fight", streets],
		};
	}
	return { playing: [theme], next: [streets, "dungeon", "indoors", "fight"] };
}

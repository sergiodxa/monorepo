/**
 * The character's luck, which makes what they find of a better rarity: their own, which grows with their
 * level, and that of the pieces they have worn since they came to the floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "./engine";
import type { Making } from "./loot";
import type { Gear } from "./types";

import { LUCK } from "./balance";
import { amountOf, usableIn } from "./gear";
import { levelOf } from "./growth/layers";
import { takenIn } from "./named/having";
import { SLOTS } from "./types";

/** The luck a character of a level has by themselves, as a share. */
export function ownLuck(level: number): number {
	return Math.min(LUCK.most, level * LUCK.level);
}

/** Each piece worn that has luck, by its id, with how much. */
function luckyPieces(gear: Gear): Map<string, number> {
	let pieces = SLOTS.flatMap((slot) => usableIn(gear, slot) ?? []);
	return new Map(
		pieces
			.map(({ id, properties }) => [id, amountOf(properties, "luck")] as const)
			.filter(([, amount]) => amount > 0),
	);
}

/** Has the lucky pieces worn now be the ones that count on the floor the character has just come to. */
export function settleLuck(game: Game): void {
	game.lucky = [...luckyPieces(game.progress.gear).keys()];
}

/** Stops counting a lucky piece the moment it is taken off, so putting it back on waits for the next floor. */
export function stepLuck(game: Game): void {
	if (game.lucky.length === 0) return;
	let worn = luckyPieces(game.progress.gear);
	if (game.lucky.some((id) => !worn.has(id))) game.lucky = game.lucky.filter((id) => worn.has(id));
}

/** The luck of the character right now, as the share it adds to the luck of whatever leaves a piece. */
export function fortuneIn({ lucky, progress }: Pick<Game, "lucky" | "progress">): number {
	let worn = luckyPieces(progress.gear);
	let lent = lucky.reduce((sum, id) => sum + (worn.get(id) ?? 0), 0);
	return ownLuck(levelOf(progress.growth)) + lent;
}

/** What every piece found in a game takes into account: the names it has already, and the character's luck. */
export function chanceIn(game: Game): Required<Pick<Making, "fortune" | "taken">> {
	return { fortune: fortuneIn(game), taken: takenIn(game) };
}

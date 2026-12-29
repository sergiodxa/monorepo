/**
 * The two ravens of a set: they fly over the character, and go in turns for whoever a hit of theirs has marked, or
 * the rune of a spell.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Foe } from "../types";

import { directionTo } from "../combat";
import { runedFor } from "../favors";
import { mindOf } from "../foes/mind";
import { isBeaten, isUnseen } from "../foes/state";
import { hurt } from "../strikes";
import { powerWith as mightWith } from "../weapons/hands";

import { featsOf } from "./feats";
import { powerWith } from "./using";

/** The name a foe remembers the mark the ravens follow by. */
const PREY = "prey";

/** Marks a foe for some seconds. */
export function mark(foe: Foe, seconds: number): void {
	mindOf(foe).cooldowns.set(PREY, seconds);
}

/** Whether a foe has the mark of a hit or the one of a rune. */
function isMarked(foe: Foe): boolean {
	return (mindOf(foe).cooldowns.get(PREY) ?? 0) > 0 || runedFor(foe) > 0;
}

/** The marked foe closest to the character, as far as the ravens go, or null. */
export function preyOf({
	hero,
	progress,
	room,
}: Pick<Game, "hero" | "progress" | "room">): Foe | null {
	let ravens = powerWith(progress.gear, "ravens");
	if (ravens === null) return null;
	let far = (foe: Foe) => Math.hypot(foe.x - hero.x, foe.y - hero.y);
	let marked = room.foes.filter((foe) => !isBeaten(foe) && !isUnseen(foe) && isMarked(foe));
	let near = marked.filter((foe) => far(foe) <= ravens.reach);
	return near.sort((one, other) => far(one) - far(other))[0] ?? null;
}

/** Has one of the ravens peck a marked foe every few moments. */
export function stepRavens(game: Game, seconds: number): void {
	let ravens = powerWith(game.progress.gear, "ravens");
	if (ravens === null) return;
	let flight = featsOf(game.hero).ravens;
	flight.next = Math.max(0, flight.next - seconds);
	let prey = preyOf(game);
	if (prey === null || flight.next > 0) return;
	flight.next = ravens.every;
	flight.pecks++;
	let power = mightWith(game, "right", 1) * ravens.share;
	let hit = { damage: "pierce" as const, direction: directionTo(game.hero, prey), power };
	if (hurt(game, prey, hit, 0, { harm: "ally" })) game.emit("pecked", prey);
}

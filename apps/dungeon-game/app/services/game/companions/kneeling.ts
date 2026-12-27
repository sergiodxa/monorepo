/**
 * What happens to a companion who cannot go on: they kneel, the character may help them up once on each trip,
 * and whoever nobody helps goes back to the Guild. Nobody dies.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Companion } from "../allies/state";
import type { Game } from "../engine";
import type { GuildmateId } from "../guildmates/cast";
import type { Controls } from "../types";

import { FIXED_STEP } from "../balance";

import { KNEELING } from "./balance";
import { carryHome } from "./contract";
import { speak } from "./voice";

/** Whom the character is helping up, and for how many seconds they have been. */
export interface Helping {
	who: GuildmateId;
	time: number;
	/** How far along it is, from 0 to 1. */
	share: number;
}

/** Takes somebody out of the trip and back to the Guild. */
function goHome(game: Game, ally: Companion): void {
	let { who } = ally.mate;
	speak(game, who, "leaving");
	game.allies = game.allies.filter((one) => one !== ally);
	carryHome(game, who, ally);
}

/** Brings somebody with no life left to their knees, or home when they had already been helped up. */
export function kneel(game: Game, ally: Companion): void {
	let { mate } = ally;
	if (mate.wasHelped) {
		goHome(game, ally);
		return;
	}
	Object.assign(ally, { life: 0, target: null, action: { kind: "kneel", time: 0 } });
	mate.isSigning = false;
	game.emit("knelt", ally, { who: mate.who });
	speak(game, mate.who, "kneeling");
}

/** Whether somebody is on their knees. */
function isKneeling(one: Game["allies"][number]): one is Companion {
	return one.kind === "companion" && one.action.kind === "kneel";
}

/** Sends home whoever has been on their knees for too long. */
export function holdOut(game: Game, ally: Companion): void {
	if (ally.action.time >= KNEELING.lasts) goHome(game, ally);
}

/** Sends home whoever the character leaves behind on their knees. */
export function leaveKneeling(game: Game): void {
	for (let ally of game.allies.filter(isKneeling)) goHome(game, ally);
}

/** Who the character could help up from where they stand, or null; foes around do not matter. */
export function kneelingNear({ allies, hero, place }: Game): Companion | null {
	if (place !== "floor" || hero.action.kind !== "free") return null;
	let near = allies
		.filter(isKneeling)
		.map((ally) => ({ ally, far: Math.hypot(ally.x - hero.x, ally.y - hero.y) }))
		.filter(({ far }) => far <= KNEELING.near);
	return near.sort((one, other) => one.far - other.far)[0]?.ally ?? null;
}

/**
 * Has the character help up whoever is on their knees beside them while they hold the button that uses
 * things. With a direction held it rolls as ever, so helping never keeps anybody from getting away.
 */
export function helpUp(game: Game, { dodge, move }: Controls): boolean {
	let ally = dodge && move.x === 0 && move.y === 0 ? kneelingNear(game) : null;
	if (ally === null) {
		game.helping = null;
		return false;
	}
	let { who } = ally.mate;
	let time = (game.helping?.who === who ? game.helping.time : 0) + FIXED_STEP;
	game.helping = { who, time, share: Math.min(1, time / KNEELING.helps) };
	if (time < KNEELING.helps) return true;
	game.helping = null;
	ally.mate.wasHelped = true;
	Object.assign(ally, {
		life: KNEELING.life,
		safe: KNEELING.safe,
		sinceHit: Infinity,
		action: { kind: "free", time: 0 },
	});
	game.emit("helped-up", ally, { who });
	speak(game, who, "helped");
	return true;
}

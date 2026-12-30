/**
 * How a fight with a boss, a king or a foe with a name was won: without a wound, one blow from falling, with
 * company, or in no time. It is what the neighbors talk about afterwards.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Foe, PersonId, Progress } from "../types";

import { WOUNDS } from "../balance";
import { isAwake } from "../foes";
import { hasBar } from "../foes/bosses";
import { hasName } from "../foes/state";

import type { Manner } from "./state";

import { REMARKS } from "./balance";
import { MANNERS } from "./state";

/** What is watched of the fight in the room. */
interface Bout {
	room: Game["room"];
	/** When the first of them woke, by the clock of the room. */
	since: number;
	/** The wounds the character had the last time they were looked at. */
	wounds: number;
	isHurt: boolean;
}

/** The fight each game is in the middle of. */
const BOUTS = new WeakMap<Game, Bout>();

/** Whether people would hear of the fall of a foe. */
function isTold(foe: Foe): boolean {
	return hasBar(foe.species) || hasName(foe);
}

/** Watches a step of the fight, from the moment a foe worth telling about is awake. */
export function watchBout(game: Game): void {
	let { clock, hero, room } = game;
	let bout = BOUTS.get(game);
	if (!room.foes.some((foe) => isTold(foe) && isAwake(foe))) {
		if (bout !== undefined && bout.room !== room) BOUTS.delete(game);
		return;
	}
	if (bout?.room !== room) {
		BOUTS.set(game, { room, since: clock, wounds: hero.wounds, isHurt: false });
		return;
	}
	if (hero.wounds > bout.wounds) bout.isHurt = true;
	bout.wounds = hero.wounds;
}

/** Keeps how the fight was won, once the last foe worth telling about has fallen. */
export function noteDeed(game: Game, foe: Foe): void {
	let bout = BOUTS.get(game);
	let { allies, clock, floor, hero, progress, room } = game;
	if (!isTold(foe) || bout?.room !== room) return;
	if (room.foes.some((one) => one !== foe && isTold(one) && isAwake(one))) return;
	BOUTS.delete(game);
	let isHurt = bout.isHurt || hero.wounds > bout.wounds;
	let is: Record<Manner, boolean> = {
		barely: isHurt && hero.wounds >= WOUNDS - 1,
		unhurt: !isHurt,
		together: allies.some(({ life, mate }) => mate !== null && life > 0),
		quick: clock - bout.since <= REMARKS.quick,
	};
	let manners = MANNERS.filter((manner) => is[manner]);
	if (manners.length === 0) return;
	progress.neighborhood.deed = { day: progress.day, floor, manners, told: 0 };
}

/** What a neighbor has yet to say of the last fight, or null. Each says each thing once in a playthrough. */
export function remarkOf(
	{ day, neighborhood }: Progress,
	person: PersonId,
): { manner: Manner; floor: number } | null {
	let { deed, remarks } = neighborhood;
	if (deed === null || day >= deed.day + REMARKS.days || deed.told >= REMARKS.tellers) return null;
	if (!person.startsWith("neighbor-")) return null;
	let manner = deed.manners.find((one) => !remarks.includes(`${person}/${one}`));
	return manner === undefined ? null : { manner, floor: deed.floor };
}

/** Notes that a neighbor said it, and what they talked of is left to the others. */
export function noteRemark({ neighborhood }: Progress, person: PersonId, manner: Manner): void {
	neighborhood.remarks.push(`${person}/${manner}`);
	let { deed } = neighborhood;
	if (deed === null) return;
	deed.told++;
	let others = deed.manners.filter((one) => one !== manner);
	if (others.length > 0) deed.manners = [...others, manner];
}

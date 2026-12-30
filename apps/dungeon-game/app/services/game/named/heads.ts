/**
 * The five heads of light of the set of Tiamat. Every hit takes the next of her elements and leaves it on whoever it
 * reaches, and the fifth has her heads rise around the character and strike, each with the element of its own hit.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DamageType } from "../damage";
import type { Game } from "../engine";
import type { Foe } from "../types";
import type { HitEffects } from "../weapons/effects";

import { directionTo } from "../combat";
import { mindOf } from "../foes/mind";
import { isBeaten, isUnseen } from "../foes/state";
import { isGreat } from "../foes/stray";
import { QUEEN_TOUCH } from "../sets/balance";
import { hurt } from "../strikes";
import { leave } from "../weapons/effects";

import { featsOf } from "./feats";
import { powerWith } from "./using";

/** What each head does, from the first hit to the fifth. The poison of the last is of the dark, as every other. */
const ELEMENTS = [
	"fire",
	"water",
	"ice",
	"darkness",
	"darkness",
] as const satisfies ReadonlyArray<DamageType>;

/**
 * Gives a hit that got through the next element, and has the heads rise with the last. While they are out the hits
 * take none and count for nothing.
 */
export function takeColor(game: Game, foe: Foe, power: number): void {
	let heads = powerWith(game.progress.gear, "heads");
	if (heads === null || foe.isDummy === true) return;
	let feats = featsOf(game.hero);
	if (feats.heads !== null) return;
	let { blind = 0, ...effects }: HitEffects & { blind?: number } = QUEEN_TOUCH[feats.taken.length]!;
	leave(foe, effects);
	if (blind > 0 && !isGreat(foe)) mindOf(foe).lost = Math.max(mindOf(foe).lost, blind);
	game.emit("colored", foe, { color: feats.taken.length });
	feats.taken.push(power);
	if (feats.taken.length < heads.every) return;
	feats.heads = { time: 0, powers: feats.taken, struck: [] };
	feats.taken = [];
	game.emit("heads-rose", game.hero);
}

/** The foes a head can reach, the closest first. */
function reachedBy({ hero, room }: Game, radius: number): Foe[] {
	let far = (foe: Foe) => Math.hypot(foe.x - hero.x, foe.y - hero.y);
	return room.foes
		.filter((foe) => !isBeaten(foe) && !isUnseen(foe) && foe.isDummy !== true && far(foe) <= radius)
		.sort((one, other) => far(one) - far(other));
}

/** Has the heads that are out strike one after another, each a different foe while there are enough of them. */
export function stepHeads(game: Game, seconds: number): void {
	let feats = featsOf(game.hero);
	let heads = powerWith(game.progress.gear, "heads");
	if (heads === null) {
		feats.taken = [];
		feats.heads = null;
		return;
	}
	let out = feats.heads;
	if (out === null) return;
	out.time += seconds;
	let turn = out.struck.length;
	let next = heads.rises + turn * heads.apart;
	if (turn === out.powers.length) {
		if (out.time >= next + heads.stays) feats.heads = null;
		return;
	}
	if (out.time < next) return;
	let near = reachedBy(game, heads.radius);
	let foe = near[turn % Math.max(1, near.length)];
	out.struck.push(foe === undefined ? null : { x: foe.x, y: foe.y });
	if (foe === undefined) return;
	let power = out.powers[turn]! * heads.share;
	let hit = { damage: ELEMENTS[turn]!, direction: directionTo(game.hero, foe), power };
	game.emit("head-struck", foe, { color: turn });
	hurt(game, foe, hit, 0);
}

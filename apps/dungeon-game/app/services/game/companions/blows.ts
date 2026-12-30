/**
 * What the hits of the companions do: the touch of their god, the opening their signature move leaves in a
 * foe, and the team blow the character makes of it. A god sees none of it as the character's doing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Companion } from "../allies/state";
import type { Hit } from "../combat";
import type { Game } from "../engine";
import type { Foe, Vector } from "../types";
import type { HitEffects } from "../weapons/effects";

import { powerOfAlly } from "../allies/state";
import { WEAPONS } from "../balance";
import { isBoss } from "../foes/bosses";
import { mindOf } from "../foes/mind";
import { isAwake, isBeaten, isUnseen } from "../foes/state";
import { isLeftToHero } from "../growth/missions";
import { noteRally, rallyAt } from "../magic/branches/war/fight";
import { ATTRIBUTES } from "../progress";
import { hurt } from "../strikes";
import { stun } from "../weapons/effects";
import { heldIn } from "../weapons/hands";

import { COMPANION, LEAVES, OPENING, SIGNATURE, TEAM_BLOW, TOUCHES } from "./balance";
import { trustOf } from "./state";
import { speakUp } from "./voice";

/** Whether a foe can only be finished by the character, or by whatever they do: a boss, or one of their mission. */
export function isKeptForHero(foe: Foe): boolean {
	return isBoss(foe.species) || foe.isMission === true;
}

/** The life of a foe that no hit of a companion goes past. */
export function leftToHero(foe: Foe): number {
	return isKeptForHero(foe) ? Math.min(foe.life, mindOf(foe).whole * LEAVES.life) : 0;
}

/** Whether a companion can go for a foe: up, in sight and already in the fight. */
export function isForCompanions(game: Game, foe: Foe): boolean {
	if (isBeaten(foe) || isUnseen(foe) || foe.isDummy === true) return false;
	return isAwake(foe) && !isLeftToHero(game, foe);
}

/**
 * What the touch of somebody leaves on a foe. One kept for the character never burns or
 * suffers poison from it, and a boss is never stunned.
 */
function touchOn(foe: Foe, { mate }: Companion, isOpener: boolean): HitEffects {
	let { touch } = mate.style;
	let amount = TOUCHES[touch][isOpener ? "move" : "hit"];
	let isLasting = touch === "burn" || touch === "poison";
	let isSpared = (isLasting && isKeptForHero(foe)) || (touch === "stun" && isBoss(foe.species));
	return amount === 0 || isSpared ? {} : { [touch]: amount };
}

/** Leaves a foe open to the next blow of the character. */
function openUp(game: Game, foe: Foe, { mate }: Companion): void {
	let { who } = mate;
	let isGreat = isBoss(foe.species);
	let left = OPENING.lasts[trustOf(game.progress, who)] * (isGreat ? OPENING.boss : 1);
	mindOf(foe).opened = { left, lasts: left, by: who };
	if (!isGreat && foe.life > 0) stun(foe, OPENING.stuns);
	game.emit("opened-foe", foe, { who });
}

/** Lands a hit of a companion on a foe, and answers whether it got past its shield. */
export function hitWithCompanion(
	game: Game,
	ally: Companion,
	foe: Foe,
	{
		direction,
		isOpener = false,
		share = 1,
	}: { direction: Vector; isOpener?: boolean; share?: number },
): boolean {
	if (!isForCompanions(game, foe)) return false;
	let part = share * (isOpener ? SIGNATURE.share : (ally.form.share ?? 1)) * rallyAt(game, ally);
	let effects = touchOn(foe, ally, isOpener);
	let hit: Hit = {
		power: powerOfAlly(game, ally) * part,
		direction,
		damage: ally.form.damage,
		effects,
	};
	let landed = hurt(game, foe, hit, 0, {
		bite: COMPANION.bite * part,
		harm: ally.mate.met === undefined ? "companion" : "other",
		by: ally.mate.who,
		ignoresShield: isOpener,
	});
	if (!landed) return false;
	noteRally(game, ally, foe);
	if (effects.burn !== undefined || effects.poison !== undefined) {
		let isAiledByOther = ally.mate.met !== undefined;
		Object.assign(mindOf(foe), { isAiledByMate: true, isAiledByOther });
	}
	if (isOpener && !isBeaten(foe) && game.room.foes.includes(foe)) openUp(game, foe, ally);
	return true;
}

/** What an open foe adds to a hit of the character's; 1 for a foe that is not open, and for a hit too light to spend it. */
export function teamPower(foe: Foe, bite: number): number {
	if ((foe.mind?.opened ?? null) === null || bite < TEAM_BLOW.least) return 1;
	return isBoss(foe.species) ? TEAM_BLOW.boss : TEAM_BLOW.power;
}

/** Spends the opening of a foe on the team blow that has just landed, which now and then calls for some words. */
export function noteTeamBlow(game: Game, foe: Foe): void {
	let mind = mindOf(foe);
	if (mind.opened === null) return;
	game.emit("team-blow", foe, { who: mind.opened.by });
	mind.opened = null;
	if (game.voices.blows++ % TEAM_BLOW.told === 0) speakUp(game, "team-blow");
}

/** Runs the openings of the room out. */
export function stepOpenings({ room }: Game, seconds: number): void {
	for (let { mind } of room.foes) {
		if (mind === undefined || mind.opened === null) continue;
		mind.opened.left -= seconds;
		if (mind.opened.left <= 0) mind.opened = null;
	}
}

/** Teaches the character part of what a foe would have, when a companion has finished it. */
export function learnFrom(game: Game, foe: Foe): void {
	let { gear } = game.progress;
	let held = heldIn(gear, "right") ?? heldIn(gear, "left");
	let { attributes } = WEAPONS[held?.item?.weapon ?? "cestus"];
	let each = (foe.strong ? 6 : 4) * LEAVES.hits * LEAVES.learns;
	for (let name of ATTRIBUTES) game.train(name, (attributes[name] ?? 0) * each, foe);
}

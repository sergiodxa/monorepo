/**
 * Somebody who was already fighting when the character came into the room: they go on by themselves, as a companion
 * would, whether the character helps or walks on. Whoever helps is thanked, and it is not forgotten.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Companion } from "../../allies/state";
import type { Game } from "../../engine";
import type { Foe } from "../../types";

import { placeBeside } from "../../allies/company";
import { directionTo, facingOf } from "../../combat";
import { growTrust } from "../../companions/contract";
import { createCompanion } from "../../companions/mate";
import { speak } from "../../companions/voice";
import { isBoss } from "../../foes/bosses";
import { mindOf } from "../../foes/mind";
import { hasName, isAwake, isBeaten } from "../../foes/state";
import { isWanderer } from "../../foes/wanderers";
import { isBlocked } from "../../movement";
import { moveReputation } from "../../reputation";
import { isGuildmate } from "../cast";

import type { Sighting } from "./state";

import { EARNS, FIGHT } from "./balance";
import { remember } from "./meeting";
import { sightingOn } from "./state";

/** The fight of the room the character is in, or null. */
function fightHere({ current, floor, place, progress }: Game): Sighting | null {
	if (place !== "floor") return null;
	let sighting = sightingOn(progress, floor);
	return sighting?.kind === "fight" && sighting.room === current ? sighting : null;
}

/** Whether somebody of the room was fighting on their own before the character came. */
export function isMet(one: Game["allies"][number]): one is Companion {
	return one.kind === "companion" && one.mate.met !== undefined;
}

/** Whether a foe stands out from the common ones, and so is left for the character. */
export function standsOut(foe: Foe): boolean {
	return hasName(foe) || foe.traits !== undefined || isWanderer(foe.species) || isBoss(foe.species);
}

/**
 * Has whoever fights in the room the character has just come into be there, with every foe of it awake and after
 * them. With the foes gone, or somebody with a name in their place, they had already left.
 */
export function meetFighter(game: Game): void {
	let sighting = fightHere(game);
	if (sighting === null || game.allies.some(isMet)) return;
	let { progress, room, seed } = game;
	let foes = room.foes.filter((foe) => !isBeaten(foe) && !foe.rare);
	if (foes.length === 0 || room.foes.some(standsOut)) {
		sighting.stage = "over";
		return;
	}
	let { who } = sighting;
	let isFirst = sighting.stage === "waiting";
	sighting.stage = "seen";
	let at = isBlocked(game, sighting) ? placeBeside(game, sighting) : sighting;
	let ally = createCompanion(who, at, `${seed}/${sighting.day}/met`, progress.god);
	let { from, to } = ally.form.life;
	ally.form = { ...ally.form, life: { from: from * FIGHT.life, to: to * FIGHT.life } };
	ally.mate.met = { calm: 0 };
	game.allies = [...game.allies, ally];
	for (let foe of foes) {
		let mind = mindOf(foe);
		mind.hidden = false;
		mind.busy = null;
		mind.hunt = null;
		mind.quarry = ally;
		foe.action = { kind: "hunt", time: 0 };
		foe.facing = facingOf(directionTo(foe, ally));
	}
	ally.facing = facingOf(directionTo(ally, foes[0]!));
	if (isFirst) game.emit("other-met", ally, { who });
	speak(game, who, "call");
}

/** Ends their fight: they thank whoever fought beside them or helped them up, and go on their way. */
function finish(game: Game, ally: Companion): void {
	let { hero, progress, room, struckIn } = game;
	let { mate } = ally;
	let { who } = mate;
	let sighting = fightHere(game);
	if (sighting !== null) sighting.stage = "over";
	Object.assign(ally, { target: null, safe: 0, action: { kind: "free", time: 0 } });
	mate.parting = FIGHT.stays;
	mate.isSigning = false;
	ally.facing = facingOf(directionTo(ally, hero));
	if (!isGuildmate(who) || (struckIn !== room && !mate.wasHelped)) {
		speak(game, who, "leaving");
		return;
	}
	speak(game, who, "thanks");
	game.emit("other-thanked", ally, { who });
	moveReputation(progress, EARNS.fight);
	remember(progress, who, "fight");
	growTrust(game, who);
}

/**
 * Runs what only somebody met below does in a step, and answers whether it was all: they stop once nobody has fought
 * them for a moment, say what they have to say and leave.
 */
export function stepMet(game: Game, ally: Companion, seconds: number): boolean {
	let { mate } = ally;
	if (mate.met === undefined) return false;
	if (mate.parting !== undefined && mate.parting !== null) {
		mate.parting -= seconds;
		if (mate.parting <= 0) game.allies = game.allies.filter((one) => one !== ally);
		return true;
	}
	let isTense = game.room.foes.some((foe) => isAwake(foe) && !isBeaten(foe));
	mate.met.calm = isTense ? 0 : mate.met.calm + seconds;
	if (ally.action.kind === "kneel" || mate.met.calm < FIGHT.ends) return false;
	finish(game, ally);
	return true;
}

/** Closes the fight of somebody who could not go on, and whom the Guild takes home. */
export function endFight(game: Game): void {
	let sighting = fightHere(game);
	if (sighting !== null) sighting.stage = "over";
}

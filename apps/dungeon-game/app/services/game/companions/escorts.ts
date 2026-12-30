/**
 * Somebody walked somewhere, a neighbor to a floor or a hurt adventurer home: they follow a few steps behind, back off from foes and crouch when one gets
 * close, and never fight. Who asks for it, what it pays and when it is lost belongs to the requests of the town,
 * which begin and end the walk through the functions of this module.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CompanionForm, Escorted, Walker } from "../allies/state";
import type { Game } from "../engine";
import type { Vector } from "../types";

import { ALLY_TIMES } from "../allies/balance";
import { placeBeside } from "../allies/company";
import { standAt } from "../allies/state";
import {
	distanceOf,
	follow,
	nearestThreat,
	separate,
	stepAside,
	turnTo,
	walk,
} from "../allies/walking";
import { carefulWay } from "../caution/paths";
import { directionTo, facingOf } from "../combat";
import { isGuildmate } from "../guildmates/cast";
import { loseHurt } from "../guildmates/others/meeting";
import { isBlocked, move } from "../movement";
import { loseEscort } from "../requests/escorts";

import type { SavedCompanion } from "./company";

import { COMPANION, ESCORT, VOICE } from "./balance";
import { clearLine } from "./clearing";
import { describeBody, restoreBody } from "./company";
import { stepOff } from "./dodging";
import { holdOut } from "./kneeling";
import { speak } from "./voice";

/** What somebody who never fights is in a fight, for as much as foes heed them. */
function formWith(draws: number): CompanionForm {
	return {
		damage: "blunt",
		speed: ESCORT.speed,
		life: { from: ESCORT.life, to: ESCORT.life },
		guards: { front: 1, rest: 1 },
		isFirm: false,
		draws,
		presses: 0,
		reach: 0,
		arc: 0,
		windup: 0,
		strike: 0,
		rest: 0,
	};
}

/** The neighbor on their feet, and down, where foes heed them less. */
const FORMS = { up: formWith(ESCORT.draws.up), down: formWith(ESCORT.draws.down) } as const;

/** Whether somebody already is where they wanted, and only stays to say goodbye. */
export function isParting({ mate }: Pick<Game["allies"][number], "mate">): boolean {
	return mate !== null && "parting" in mate && mate.parting !== null;
}

/** The neighbor on their way to a floor beside the character, or null. */
export function escortedOf({ allies }: Pick<Game, "allies">): Escorted | null {
	return allies.find((one): one is Escorted => one.kind === "escorted" && !isParting(one)) ?? null;
}

/** Somebody to take to a floor, at a point of a room. */
function createEscorted(who: Walker, at: Vector): Escorted {
	return {
		...standAt(at),
		kind: "escorted",
		species: null,
		form: FORMS.up,
		mate: { who, wasHelped: false, parting: null, isDarkTold: false },
	};
}

/**
 * Has a neighbor walk with the character from now on, whole: as a trip begins, before its first room, or beside
 * them on a floor unless they are already at a place of it. There is one at a time, so with somebody already there
 * nothing changes.
 */
export function joinEscort(game: Game, who: Walker, from: Vector | null = null): void {
	if (escortedOf(game) !== null) return;
	let at = from ?? (game.place === "floor" ? placeBeside(game, game.hero) : game.hero);
	let ally = createEscorted(who, at);
	game.allies = [...game.allies, ally];
	game.emit("companion-joined", ally, { who });
}

/** Whether the neighbor is on their feet and near the character, as they have to be to arrive anywhere. */
export function isEscortReady(game: Game): boolean {
	let ally = escortedOf(game);
	if (ally === null || ally.action.kind === "kneel") return false;
	return distanceOf(ally, game.hero) <= ESCORT.arrives;
}

/**
 * Ends the walk where they wanted to go: they say so, stay for a moment with nothing able to hurt them, and
 * go home on their own. Answers false when nobody was being taken.
 */
export function partWithEscort(game: Game): boolean {
	let ally = escortedOf(game);
	if (ally === null) return false;
	let { who } = ally.mate;
	ally.mate.parting = ESCORT.stays;
	Object.assign(ally, { form: FORMS.up, safe: Infinity, action: { kind: "free", time: 0 } });
	ally.facing = facingOf(directionTo(ally, game.hero));
	speak(game, who, "arriving");
	game.emit("companion-left", ally, { who, parting: "done" });
	return true;
}

/** Has the Guild carry somebody home, hurt, which is when what a neighbor asked for is lost. */
export function carryEscortHome(game: Game, ally: Escorted): void {
	if (isGuildmate(ally.mate.who)) loseHurt(game, ally);
	else loseEscort(game, "hurt");
	game.emit("companion-left", ally, { who: ally.mate.who, parting: "hurt" });
}

/** What a saved trip keeps of the neighbor, under its own name, or nothing without one. */
export function describeEscort(game: Pick<Game, "allies">): {
	escort?: SavedCompanion<Walker>;
} {
	let ally = escortedOf(game);
	return ally === null ? {} : { escort: { who: ally.mate.who, ...describeBody(ally) } };
}

/** Brings back the neighbor of a saved trip as they were. */
export function restoreEscort(game: Game, saved: SavedCompanion<Walker>): void {
	let ally = createEscorted(
		saved.who,
		isBlocked(game, saved) ? placeBeside(game, game.hero) : saved,
	);
	restoreBody(ally, saved);
	game.allies.push(ally);
}

/** Gets down, for the foe that is close, and says so now and then. */
function crouch(game: Game, ally: Escorted): void {
	ally.form = FORMS.down;
	turnTo(ally, { kind: "crouch", time: 0 });
	speak(game, ally.mate.who, "foe-near");
}

/** Stays down while a foe is close, unless the character is getting too far. */
function stayDown(game: Game, ally: Escorted): void {
	let isAlone = distanceOf(ally, game.hero) > ESCORT.leaves;
	let isClose = nearestThreat(game, ally, ESCORT.cowers * 1.3) !== null;
	if (ally.action.time < ESCORT.crouches || (isClose && !isAlone)) return;
	ally.form = FORMS.up;
	turnTo(ally, { kind: "free", time: 0 });
}

/** The way from a foe that also leads to the character, so nobody runs off on their own. */
function wayOut(game: Game, ally: Escorted, threat: Vector): Vector {
	let away = directionTo(threat, ally);
	let near = directionTo(ally, game.hero);
	let way = { x: away.x + near.x * 0.6, y: away.y + near.y * 0.6 };
	let long = Math.hypot(way.x, way.y);
	return long < 0.2 ? { x: -away.y, y: away.x } : { x: way.x / long, y: way.y / long };
}

/** Follows the character, away from what hurts and from whoever fights. */
function live(game: Game, ally: Escorted, seconds: number): void {
	ally.form = FORMS.up;
	let far = distanceOf(ally, game.hero);
	let threat = far > ESCORT.leaves ? null : nearestThreat(game, ally, ESCORT.flees);
	if (threat !== null && distanceOf(ally, threat) <= ESCORT.cowers) {
		crouch(game, ally);
		return;
	}
	if (stepOff(game, ally, seconds) || clearLine(game, ally, seconds)) return;
	if (threat !== null) {
		let way = wayOut(game, ally, threat);
		if (walk(game, ally, way, ally.form.speed, seconds)) crouch(game, ally);
		else ally.facing = facingOf(way);
		return;
	}
	if (nearestThreat(game, ally, Infinity) === null) {
		ally.life = Math.min(1, ally.life + COMPANION.heals * seconds);
		remark(game, ally);
	}
	if (far > ESCORT.behind) follow(game, ally, seconds, carefulWay);
	stepAside(game, ally, seconds);
}

/** Says something of the dark, once on each trip and only in a quiet moment. */
function remark(game: Game, { mate }: Escorted): void {
	if (mate.isDarkTold || game.voices.quiet < VOICE.every) return;
	mate.isDarkTold = speak(game, mate.who, "dark");
}

/** Waits for the moment of leaving, and goes. */
function part(game: Game, ally: Escorted, seconds: number): void {
	ally.mate.parting! -= seconds;
	if (ally.mate.parting! > 0) return;
	game.allies = game.allies.filter((one) => one !== ally);
}

/** Runs what somebody who was hit does until they stand again: they get out of the way of the blow and crouch. */
function stagger(game: Game, ally: Escorted, seconds: number): void {
	let { action } = ally;
	if (action.kind !== "stagger") return;
	let fading = Math.max(0, 1 - action.time / 0.16) * seconds;
	let by = { x: action.push.x * fading, y: action.push.y * fading };
	move(game.room, ally, by, { foe: true });
	if (action.time < ALLY_TIMES.stagger) return;
	speak(game, ally.mate.who, "hurt");
	turnTo(ally, { kind: "free", time: 0 });
}

/** Advances a neighbor by a step. */
export function stepEscorted(game: Game, ally: Escorted, seconds: number): void {
	ally.safe = Math.max(0, ally.safe - seconds);
	ally.sinceHit += seconds;
	ally.action.time += seconds;
	if (isParting(ally)) {
		part(game, ally, seconds);
		return;
	}
	switch (ally.action.kind) {
		case "kneel":
			holdOut(game, ally);
			return;
		case "crouch":
			stayDown(game, ally);
			return;
		case "stagger":
			stagger(game, ally, seconds);
			return;
		default:
			live(game, ally, seconds);
			separate(game, ally);
	}
}

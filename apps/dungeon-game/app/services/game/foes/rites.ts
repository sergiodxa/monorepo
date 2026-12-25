/**
 * What the traits of a foe make it do as the fight goes on: the fire behind its steps, the call for
 * others of its kind, and the step through the shadows. The last two show where they will come out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Foe, Vector } from "../types";

import { quarryOf } from "../allies/state";
import { TRAITS } from "../balance";
import { directionTo, FACINGS, facingOf } from "../combat";
import { isBlocked } from "../movement";

import type { Rite } from "./mind";

import { markPath } from "./marks";
import { mindOf } from "./mind";
import { bring, placesAround } from "./perform";
import { isAwake } from "./state";
import { hasTrait } from "./traits";

/** Leaves the next flame once the foe has walked far enough from the last one. */
function burnPath(foe: Foe): void {
	let mind = mindOf(foe);
	let { apart, ...flame } = TRAITS.embers;
	if (foe.walked - mind.trailed < apart) return;
	mind.trailed = foe.walked;
	markPath(foe, { kind: "fire", ...flame });
}

/** The place behind whoever a foe goes for, or beside them when a wall takes it; null when none is free. */
function placeBehind(game: Game, foe: Foe): Vector | null {
	let quarry = quarryOf(game, foe);
	let { x, y } = FACINGS[quarry.facing];
	let far = TRAITS.shadow.behind;
	let places = [
		{ x: quarry.x - x * far, y: quarry.y - y * far },
		{ x: quarry.x - y * far, y: quarry.y - x * far },
		{ x: quarry.x + y * far, y: quarry.y + x * far },
	];
	return places.find((place) => !isBlocked(game, place)) ?? null;
}

/** Stands a foe still for a rite, open to any hit, which breaks it when it throws the foe off balance. */
function begin(foe: Foe, rite: Pick<Rite, "kind" | "spots" | "lasts">): void {
	foe.action = { kind: "rest", time: 0, length: rite.lasts };
	mindOf(foe).rite = { ...rite, time: 0, doing: foe.action };
}

/** Whether a foe is hurt enough to call for others. */
function isBadlyHurt(foe: Foe): boolean {
	return foe.life <= mindOf(foe).whole * TRAITS.call.below;
}

/** Begins the rite a foe is due, between two attacks and with breath to spare. */
function choose(game: Game, foe: Foe): void {
	let mind = mindOf(foe);
	if (foe.action.kind !== "hunt" || foe.stamina < TRAITS.breath) return;
	let { room } = game;
	if (hasTrait(foe, "call") && !mind.hasCalled && isBadlyHurt(foe)) {
		let vacancies = TRAITS.call.crowd - room.foes.length;
		let spots = placesAround(game, foe).slice(
			0,
			Math.max(0, Math.min(TRAITS.call.brings, vacancies)),
		);
		if (spots.length === 0) return;
		begin(foe, { kind: "call", spots, lasts: TRAITS.call.time });
		game.emit("called", foe);
		return;
	}
	if (!hasTrait(foe, "shadow") || mind.lurks > 0) return;
	let quarry = quarryOf(game, foe);
	let distance = Math.hypot(quarry.x - foe.x, quarry.y - foe.y);
	if (distance < TRAITS.shadow.near || distance > TRAITS.shadow.far) return;
	let spot = placeBehind(game, foe);
	if (spot === null) return;
	mind.lurks = TRAITS.shadow.every;
	begin(foe, { kind: "shadow", spots: [spot], lasts: TRAITS.shadow.time });
	game.emit("hid", foe);
}

/** Ends a rite: the ones called arrive, or the foe comes out behind and takes a moment to strike. */
function complete(game: Game, foe: Foe, { kind, spots }: Rite): void {
	if (kind === "call") {
		mindOf(foe).hasCalled = true;
		bring(
			game,
			spots.map((at) => ({ at, species: foe.species })),
		);
		game.emit("emerged", foe);
		return;
	}
	let [spot] = spots;
	if (spot === undefined || isBlocked(game, spot)) return;
	Object.assign(foe, {
		x: spot.x,
		y: spot.y,
		facing: facingOf(directionTo(spot, quarryOf(game, foe))),
	});
	foe.action = { kind: "rest", time: 0, length: TRAITS.shadow.rest };
	game.emit("emerged", foe);
}

/** Advances what the traits of an awake foe do on their own. Being thrown off balance breaks a rite. */
export function stepRites(game: Game, foe: Foe, seconds: number): void {
	if (foe.traits === undefined || foe.traits.length === 0 || !isAwake(foe)) return;
	let mind = mindOf(foe);
	mind.steady = Math.max(0, mind.steady - seconds);
	mind.lurks = Math.max(0, mind.lurks - seconds);
	if (mind.hidden) return;
	if (hasTrait(foe, "embers")) burnPath(foe);
	let { rite } = mind;
	if (rite === null) {
		choose(game, foe);
		return;
	}
	rite.time += seconds;
	let isOver = rite.time >= rite.lasts;
	if (!isOver && foe.action === rite.doing) return;
	mind.rite = null;
	if (isOver && foe.action.kind !== "stagger") complete(game, foe, rite);
}

/**
 * The circle on the floor of a sanctuary, which calls its lord once the character touches it. Until then the room has
 * nobody in it, and a lord left behind goes back into its circle, which waits to be touched again.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Foe, Room } from "../types";
import type { WorldFixture } from "../world/types";

import { FIXED_STEP } from "../balance";
import { createFoe } from "../foes/create";
import { isSanctuary } from "../world/geometry";

import type { LordSpecies } from "./kinds";

import { APPEARS, CIRCLE } from "./balance";
import { isLord } from "./kinds";
import { lordOn } from "./sanctuaries";

/** A lord on its way out of its circle. It joins the room at the end, so until then it neither hurts nor is hurt. */
export interface Rising {
	/** Seconds since the circle was touched. */
	time: number;
	lord: Foe & { species: LordSpecies };
}

/** The circle of a room, or undefined in any other room. */
export function circleOf({ world }: Room): WorldFixture | undefined {
	return world?.fixtures.find(({ kind }) => kind === "circle");
}

/** Begins the call of the lord of the room. One that has already fallen anywhere comes back furious. */
export function touchCircle(game: Game, circle: WorldFixture): void {
	let { floor, progress, room, seed } = game;
	let species = lordOn(seed, floor, progress.world);
	if (species === null || circle.used === true) return;
	circle.used = true;
	let isFurious = progress.world.lords.some(({ lord }) => lord === species);
	let lord = Object.assign(createFoe(1, species, CIRCLE, { floor, isFurious }), { species });
	room.rising = { time: 0, lord };
	game.emit("circle-lit", circle, { species });
}

/** Brings the lord of the room out little by little, and has it join the room once it is whole. */
export function stepCircle(game: Game): void {
	let { room } = game;
	let { rising } = room;
	if (rising === undefined) return;
	rising.time += FIXED_STEP;
	if (rising.time < APPEARS.time) return;
	let { lord } = rising;
	delete room.rising;
	lord.action = { kind: "rest", time: 0, length: APPEARS.stands };
	room.foes.push(lord);
	game.emit("lord-came", lord, { species: lord.species });
}

/**
 * Leaves every sanctuary the character is not in as they would find it: with nobody in it, and with its circle waiting
 * unless its lord has fallen.
 */
export function leaveSanctuaries({ room, rooms }: Game): void {
	for (let other of rooms) {
		let circle = circleOf(other);
		if (other === room || circle === undefined || !isSanctuary(other)) continue;
		let isLeft = other.rising !== undefined || other.foes.some(({ species }) => isLord(species));
		if (isLeft) circle.used = false;
		delete other.rising;
		other.foes = other.foes.filter((foe) => foe.serves !== true && !isLord(foe.species));
	}
}

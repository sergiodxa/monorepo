/**
 * The fallen adventurers who get up when somebody searches them: which bodies do, what each fights with,
 * and how they leave what was on them once they fall again.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";

import type { Game } from "./engine";
import type { Foe, Item, Vector, WeaponKind } from "./types";
import type { WorldFixture } from "./world/types";

import { RISEN } from "./balance";
import { directionTo, facingOf } from "./combat";
import { keyOf } from "./floors";
import { movesWith } from "./foes/adventurer";
import { createFoe } from "./foes/create";
import { mindOf } from "./foes/mind";
import { act } from "./foes/perform";
import { leaveItem } from "./pack";

/** Whether the body of a room gets up when it is searched, the same all day long. */
export function isRestless(
	seed: number,
	{ day, floor, room }: { day: number; floor: number; room: number },
): boolean {
	if (floor < RISEN.from) return false;
	return createRandom(seed).derive(`risen-${floor}-${room}-${day}`).bool(RISEN.chance);
}

/** What a risen body strikes with: the weapon that was on it, or the worn sword nobody would take. */
export function weaponOf({ risen }: Pick<Foe, "risen">): WeaponKind {
	return risen?.item.type === "weapon" ? risen.item.weapon : "short-sword";
}

/** Which of the adventurers lies in a room, so a body looks the same before and after it gets up. */
export function whoFell(floor: number, room: number): number {
	return floor + room;
}

/** Makes a foe the risen body that has an item on it, with a shield only when that is the item. */
export function wakeWith(foe: Foe, item: Item, who: number): Foe {
	foe.risen = { item, who };
	foe.moves = movesWith(weaponOf(foe));
	if (item.type !== "shield") foe.shield = null;
	mindOf(foe).potions = 0;
	return foe;
}

/** Gets the body of the room up, with what searching it would have given still on it. */
export function rise(game: Game, body: Vector, item: Item): void {
	let { floor, hero, room } = game;
	let id = room.foes.reduce((most, foe) => Math.max(most, foe.id), 0) + 1;
	let foe = wakeWith(createFoe(id, "fallen", body, { floor }), item, whoFell(floor, room.id));
	foe.facing = facingOf(directionTo(foe, hero));
	act(foe, "rise", RISEN.rise);
	room.foes.push(foe);
	game.emit("risen", foe);
}

/** Notes that a body has nothing left on it, for the rest of the day. */
export function empty(game: Game, body: WorldFixture | undefined): void {
	if (body !== undefined) body.used = true;
	game.progress.opened.push(keyOf(game.floor, game.current));
}

/** Leaves what was on a risen body where it fell, and nothing else. Answers whether it was one. */
export function layDown(game: Game, foe: Foe): boolean {
	if (foe.risen === undefined) return false;
	let body = game.room.world?.fixtures.find(({ kind }) => kind === "fallen");
	if (body !== undefined) Object.assign(body, { x: foe.x, y: foe.y });
	empty(game, body);
	leaveItem(game, foe.risen.item, foe);
	return true;
}

/**
 * What waits on the floor for the button: where it lands so the character can get to it, how it is picked
 * up, and the offer to wear at once what was just taken, which lasts until the character moves on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "./engine";
import type { Loot } from "./pack";
import type { Equipment, Fixture, Hand, Item, Rarity, Slot, Vector } from "./types";

import { FINDS } from "./balance";
import { sizeOf, TILE } from "./floor";
import { displacedBy, gearWith, hasRoomFor, putItem, takeItem } from "./inventory";
import { isEquipment, isLasting, needsHand, slotsOf } from "./items";
import { fits, standingOn } from "./movement";
import { gather, isLoot, leaveItem, refuse, waitingIn } from "./pack";
import { nextTile } from "./way-map";

/** The offer to wear something at once. */
export interface Fresh {
	/** The piece, which is in the bag, or on the floor when the bag has no room for it. */
	item: Equipment;
	/** What lies on the floor, for a piece that did not fit; null for one in the bag. */
	lying: Loot | null;
	/** Where the character was when they took it. */
	from: Vector;
	/** Whether they have stood still since, after which any move ends the offer. */
	isStill: boolean;
}

/** The tile under a point, counting along the rows of a room. */
function tileOf({ room }: Game, { x, y }: Vector): number {
	let { columns, rows } = sizeOf(room);
	let column = Math.min(columns - 1, Math.max(0, Math.floor(x / TILE)));
	return Math.min(rows - 1, Math.max(0, Math.floor(y / TILE))) * columns + column;
}

/**
 * Where something that waits for the button lands: right where it fell, or on the closest ground the
 * character can walk to when that is across water, a chasm or inside a wall.
 */
export function landingFor(game: Game, { x, y }: Vector): Vector {
	let { hero, room } = game;
	let goal = tileOf(game, hero);
	let isNear = (tile: number) => tile === goal || nextTile(room, tile, goal, standingOn) !== null;
	if (Math.hypot(x - hero.x, y - hero.y) <= TILE || isNear(tileOf(game, { x, y }))) return { x, y };
	let { columns, rows } = sizeOf(room);
	let found: Vector = { x: hero.x, y: hero.y };
	for (let tile = 0; tile < columns * rows; tile++) {
		let spot = standingOn(tile % columns, Math.floor(tile / columns));
		if (!isNear(tile) || !fits(room, spot)) continue;
		if (Math.hypot(spot.x - x, spot.y - y) < Math.hypot(found.x - x, found.y - y)) found = spot;
	}
	return found;
}

/** Whether a piece is a great find: legendary or above, or one that only somebody leaves. */
export function isGreat(item: Item): item is Equipment & { rarity: GreatRarity } {
	return isEquipment(item) && (item.rarity === "legendary" || isLasting(item));
}

/** The ranks of the great finds. */
export type GreatRarity = Extract<Rarity, "legendary" | "mythic" | "set" | "trophy">;

/** Whether something on the floor can go in the bag as it is now. */
export function hasRoomForLoot({ progress }: Game, { item }: Fixture): boolean {
	return item === undefined || hasRoomFor(progress, "bag", item);
}

/** Offers a piece to be worn at once; what is not worn offers nothing. */
function offer(game: Game, item: Item, lying: Loot | null): void {
	let { x, y } = game.hero;
	game.fresh = isEquipment(item) ? { item, lying, from: { x, y }, isStill: false } : null;
}

/** Picks up what the button found on the floor. What does not fit stays there, and can still be worn from there. */
export function pickUp(game: Game, fixture: Fixture): void {
	if (!isLoot(fixture)) return;
	let isIn = gather(game, fixture);
	if (!isIn) refuse(game, fixture);
	offer(game, fixture.item, isIn ? null : fixture);
}

/** The hand a piece goes in: the one that already holds something of its kind, or else its usual one. */
function handFor({ gear }: Game["progress"], item: Equipment): Hand {
	let [usual, other]: Hand[] = item.type === "weapon" ? ["right", "left"] : ["left", "right"];
	let isAlike = (hand: Hand) => (gear[hand]?.type === "weapon") === (item.type === "weapon");
	let isInOther = gear[other!] !== null && isAlike(other!);
	return isInOther && (gear[usual!] === null || !isAlike(usual!)) ? other! : usual!;
}

/** The slot a piece would go in at once. */
function slotFor(progress: Game["progress"], item: Equipment): Slot {
	return needsHand(item) ? handFor(progress, item) : slotsOf(item)[0]!;
}

/** The piece the button would put on right now, or null without one. Armor waits for no foe to be awake. */
export function wearable({ fresh, isCalm }: Game): Equipment | null {
	if (fresh === null) return null;
	return fresh.item.type === "armor" && !isCalm ? null : fresh.item;
}

/**
 * Puts on the piece just taken. What comes off goes in the bag, and what finds no room there stays on the
 * floor at the character's feet. Answers whether there was anything to put on.
 */
export function wearFresh(game: Game): boolean {
	let { fresh, hero, progress, room } = game;
	let item = wearable(game);
	if (fresh === null || item === null) return false;
	game.fresh = null;
	if (fresh.lying === null) {
		if (takeItem(progress, "bag", item.id) === null) return false;
	} else {
		if (!room.fixtures.includes(fresh.lying)) return false;
		room.fixtures = room.fixtures.filter((one) => one !== fresh.lying);
		if (item.isLucky === true) delete item.isLucky;
	}
	let slot = slotFor(progress, item);
	let off = displacedBy(progress.gear, item, slot).map((one) => progress.gear[one]!);
	progress.gear = gearWith(progress.gear, item, slot);
	let left = off.filter((piece) => !putItem(progress, "bag", piece));
	for (let piece of left) leaveItem(game, piece, hero);
	game.emit("dressed", hero, { item, ...(left[0] === undefined ? {} : { left: left[0] }) });
	return true;
}

/**
 * Ends the offer to wear a piece once the character moves. A direction still held from walking up to it
 * counts only after they have gone some steps, so nobody has to stop dead to use the offer.
 */
export function stepFresh(game: Game, move: Vector): void {
	let { fresh, hero, progress, room } = game;
	if (fresh === null) return;
	let { item, lying } = fresh;
	if (!fresh.isStill && move.x === 0 && move.y === 0) {
		fresh.isStill = true;
		fresh.from = { x: hero.x, y: hero.y };
	}
	let moved = Math.hypot(hero.x - fresh.from.x, hero.y - fresh.from.y);
	let isThere =
		lying === null
			? progress.bag.items.some(({ id }) => id === item.id)
			: room.fixtures.includes(lying);
	if (!isThere || moved > (fresh.isStill ? FINDS.still : FINDS.walking)) game.fresh = null;
}

/** The great finds the character has left behind in some rooms. */
export function greatIn(rooms: ReadonlyArray<Game["room"]>): Loot[] {
	return rooms.flatMap(waitingIn).filter(({ isLeft, item }) => isLeft !== true && isGreat(item));
}

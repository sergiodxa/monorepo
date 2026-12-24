/**
 * The bag on a trip: what the character walks over goes in while there is room, chests and lost bags add
 * to it, and a fall leaves all of it below.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "./engine";
import type { DroppedBag, Fixture, Item, Vector } from "./types";

import { isEmpty, splitCrystals } from "./bags";
import { BAGS, CRYSTAL_VALUES, FIXED_STEP } from "./balance";
import { keyOf } from "./floors";
import { tell } from "./growing";
import { putItem } from "./inventory";
import { openChest } from "./loot";
import { REACH } from "./reach";

/** Seconds a crystal lies on the floor before it can be picked up, so it is seen falling. */
const SETTLES = 0.3;

/** Leaves an item on the floor, for the character to pick up by walking over it. */
export function leaveItem(game: Game, item: Item, { x, y }: Vector): Fixture {
	let loot: Fixture = { kind: "loot", x, y, item };
	game.room.fixtures.push(loot);
	return loot;
}

/** Gives the character an item: in the bag, or at their feet when it does not fit. */
export function giveItem(game: Game, item: Item): void {
	if (putItem(game.progress, "bag", item)) {
		game.emit("looted", game.hero, { item });
		return;
	}
	game.refused = leaveItem(game, item, game.hero);
	game.emit("full", game.hero, { item });
}

/** Leaves everything the bag holds where the character fell: crystals, coins and items. */
export function fall(game: Game): void {
	let { carried: crystals, current: room, floor, hero, progress, shards } = game;
	hero.action = { kind: "fallen", time: 0 };
	let { x, y } = hero;
	let count = Math.max(shards, Math.min(crystals, 1));
	let { coins } = progress;
	let bag = { floor, room, x, y, crystals, count, coins, items: progress.bag.items };
	if (!isEmpty(bag)) progress.bags.push(bag);
	progress.coins = 0;
	progress.bag = { ...progress.bag, items: [] };
	game.carried = 0;
	game.shards = 0;
	game.arrows = [];
	game.magic.leave();
	tell(game, { kind: "fallen" });
	game.emit("fallen", hero);
	if (progress.world.hardcore) game.emit("ended", hero);
}

/** The crystals that still fit in the pouch. */
function pouchLeft({ progress, shards }: Game): number {
	return BAGS[progress.bag.size].crystals - shards;
}

/** Says once that something does not fit, until the character walks away from it. */
function refuse(game: Game, at: Vector, item?: Item): void {
	if (game.refused !== null) return;
	game.refused = at;
	game.emit("full", at, item === undefined ? {} : { item });
}

/** Picks up the crystals and the items the character walks over, while there is room for them. */
export function collect(game: Game): void {
	let { hero, progress, room } = game;
	let isNear = (at: Vector) => Math.hypot(at.x - hero.x, at.y - hero.y) <= REACH.crystal;
	if (game.refused !== null && !isNear(game.refused)) game.refused = null;
	room.crystals = room.crystals.filter((crystal) => {
		crystal.time += FIXED_STEP;
		if (crystal.time < SETTLES || !isNear(crystal)) return true;
		if (pouchLeft(game) <= 0) {
			refuse(game, crystal);
			return true;
		}
		game.carried += CRYSTAL_VALUES[crystal.size]!;
		game.shards++;
		game.emit("crystal", crystal);
		return false;
	});
	for (let loot of room.fixtures) {
		let { item } = loot;
		if (loot.kind !== "loot" || item === undefined || !isNear(loot)) continue;
		if (game.refused === loot) continue;
		if (!putItem(progress, "bag", item)) {
			refuse(game, loot, item);
			continue;
		}
		room.fixtures = room.fixtures.filter((other) => other !== loot);
		game.emit("looted", loot, { item });
	}
}

/** Opens a chest, once a day: its coins go in the bag, and the rest at the character's feet. */
export function unlock(game: Game, chest: Fixture): void {
	let { floor, progress } = game;
	let { coins, item } = openChest(game.seed, progress, floor);
	chest.isOpen = true;
	progress.opened.push(keyOf(floor, game.current));
	progress.coins += coins;
	leaveItem(game, item, game.hero);
	game.emit("unlocked", chest);
}

/**
 * Takes back what fits of a bag left on an earlier trip: its coins always, crystals up to the pouch
 * and items up to the free slots. What does not fit stays in it.
 */
export function recoverBag(game: Game, fixture: Fixture): void {
	let { progress } = game;
	let isHere = (bag: DroppedBag) =>
		bag.floor === game.floor &&
		bag.room === game.current &&
		bag.x === fixture.x &&
		bag.y === fixture.y;
	for (let bag of progress.bags.filter(isHere)) {
		let taken = splitCrystals(bag, Math.max(0, pouchLeft(game)));
		game.carried += taken.crystals;
		game.shards += taken.count;
		bag.crystals -= taken.crystals;
		bag.count -= taken.count;
		progress.coins += bag.coins;
		bag.coins = 0;
		bag.items = bag.items.filter((item) => !putItem(progress, "bag", item));
	}
	progress.bags = progress.bags.filter((bag) => !isEmpty(bag));
	game.emit("bag", fixture);
	if (progress.bags.some(isHere)) {
		game.emit("full", fixture);
		return;
	}
	let { room } = game;
	room.fixtures = room.fixtures.filter(
		(other) => other.kind !== "bag" || other.x !== fixture.x || other.y !== fixture.y,
	);
}

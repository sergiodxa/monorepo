/**
 * The bag on a trip: crystals, gems and parts go in as the character walks over them, equipment and
 * grimoires wait for the button, chests and lost bags add to it, and a fall leaves all of it below.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "./engine";
import type { Pocket } from "./glow";
import type { Crystal, DroppedBag, Fixture, Item, Room, Vector } from "./types";

import { dismissAll } from "./allies/company";
import { isEmpty, splitCrystals } from "./bags";
import { BAGS, CRYSTAL_VALUES, FIXED_STEP } from "./balance";
import { noteWin } from "./bestiary/notes";
import { keepShare } from "./companions/contract";
import { landingFor } from "./finds";
import { stepOutOfRock, TILE } from "./floor";
import { keyOf } from "./floors";
import { grimoireIn, noteChest } from "./grimoires";
import { tell } from "./growing";
import { hasRoomFor, putItem } from "./inventory";
import { createGems, isEquipment, isStack } from "./items";
import { noteSpell } from "./library";
import { hasGem, openChest } from "./loot";
import { chanceIn } from "./luck";
import { REACH } from "./reach";
import { rememberFoe } from "./rivals/rivals";

/** Seconds a crystal lies on the floor before it can be picked up, so it is seen falling. */
const SETTLES = 0.3;

/** Leaves an item on the floor. What waits for the button always lands where the character can get to it, and nothing lands inside of a wall. */
export function leaveItem(game: Game, item: Item, at: Vector): Loot {
	let clear = stepOutOfRock(game.room, at);
	let { x, y } = isStack(item) ? clear : landingFor(game, clear);
	let loot: Loot = { kind: "loot", x, y, item };
	game.room.fixtures.push(loot);
	if (isEquipment(item) && item.isLucky === true) game.emit("lucky", loot, { item });
	return loot;
}

/** How far apart what falls together lands, so nothing covers the rest, in pixels. */
const ASIDE = 9;

/** A place some steps beside a spot, on the side of the middle of the room. */
function aside({ room }: Game, { x, y }: Vector, steps = 1): Vector {
	let middle = (room.tiles[0]!.length * TILE) / 2;
	return { x: x + (x < middle ? ASIDE : -ASIDE) * steps, y };
}

/** Leaves some gems on the floor beside a spot, on the side of the middle of the room; none for zero. */
export function leaveGems(game: Game, count: number, at: Vector): void {
	if (count > 0) leaveItem(game, createGems(count), aside(game, at));
}

/** Gives the character an item: in the bag, or at their feet when it does not fit. */
export function giveItem(game: Game, item: Item): void {
	if (putItem(game.progress, "bag", item)) {
		game.emit("looted", game.hero, { item });
		return;
	}
	let left = leaveItem(game, item, game.hero);
	game.refused = left;
	refuse(game, left);
}

/** Leaves everything the bag holds where the character fell, less what the foe that beat them takes. */
export function fall(game: Game): void {
	let { carried: crystals, current: room, floor, hero, progress, shards } = game;
	hero.action = { kind: "fallen", time: 0 };
	let { x, y } = hero;
	let count = Math.max(shards, Math.min(crystals, 1));
	let { coins } = progress;
	let bag = { floor, room, x, y, crystals, count, coins, items: progress.bag.items };
	noteWin(game);
	game.nemesis = rememberFoe(game, bag);
	if (!isEmpty(bag)) progress.bags.push(bag);
	progress.coins = 0;
	progress.bag = { ...progress.bag, items: [] };
	game.carried = 0;
	game.shards = 0;
	game.arrows = [];
	dismissAll(game);
	game.magic.leave();
	tell(game, { kind: "fallen" });
	game.emit("fallen", hero);
	if (progress.world.hardcore) game.emit("ended", hero);
}

/** The crystals that still fit in the pouch. */
function pouchLeft({ progress, shards }: Game): number {
	return BAGS[progress.bag.size].crystals - shards;
}

/** An item that lies on the floor. */
export type Loot = Fixture & { item: Item };

/** Something on the floor to pick up. */
export type Lying = Crystal | Loot;

/** Whether something on the floor is an item, which goes in the slots of the bag. */
export function isItem(lying: Lying): lying is Loot {
	return "item" in lying;
}

/** Whether a fixture of a room is an item to pick up. */
export function isLoot(fixture: Fixture): fixture is Loot {
	return fixture.kind === "loot" && fixture.item !== undefined;
}

/** The part of the bag something goes in. */
export function pocketOf(lying: Lying): Pocket {
	return isItem(lying) ? "bag" : "pouch";
}

/**
 * Whether something is small loot, which the glow brings and the character takes by walking over it:
 * crystals, gems and parts of monsters. Everything else waits for the button.
 */
export function isSmall(lying: Lying): boolean {
	return !isItem(lying) || isStack(lying.item);
}

/** The small loot of a room, without what the character left there on purpose. */
export function lyingIn({ crystals, fixtures }: Room): Lying[] {
	let isLeft = (lying: Lying) => isItem(lying) && lying.isLeft === true;
	return [...crystals, ...fixtures.filter(isLoot)].filter((one) => isSmall(one) && !isLeft(one));
}

/** Everything in a room that waits for the character to pick it up with the button. */
export function waitingIn({ fixtures }: Room): Loot[] {
	return fixtures.filter(isLoot).filter((loot) => !isSmall(loot));
}

/** Whether something has finished falling, and can be picked up. */
export function hasSettled(lying: Lying): boolean {
	return !("time" in lying) || lying.time >= SETTLES;
}

/** Whether there is room for something in the part of the bag it goes in. */
export function fitsInBag(game: Game, lying: Lying): boolean {
	return isItem(lying) ? hasRoomFor(game.progress, "bag", lying.item) : pouchLeft(game) > 0;
}

/** Moves something from the floor of the room to the bag, and answers whether it fit. */
export function gather(game: Game, lying: Lying, { isSilent = false } = {}): boolean {
	let { room } = game;
	if (!fitsInBag(game, lying)) return false;
	if (isItem(lying)) {
		if (isEquipment(lying.item)) delete lying.item.isLucky;
		putItem(game.progress, "bag", lying.item);
		room.fixtures = room.fixtures.filter((other) => other !== lying);
		if (!isSilent) game.emit("looted", lying, { item: lying.item });
		return true;
	}
	game.carried += keepShare(game.progress, CRYSTAL_VALUES[lying.size]!);
	game.shards++;
	room.crystals = room.crystals.filter((other) => other !== lying);
	if (!isSilent) game.emit("crystal", lying);
	return true;
}

/** Tells the player that something does not fit, which the glow then has no need to tell in this room. */
export function refuse(game: Game, lying: Lying): void {
	game.glow?.told[pocketOf(lying)].add(game.room);
	game.emit("full", lying, isItem(lying) ? { item: lying.item } : {});
}

/** Picks up the small loot the character walks over, while there is room for it. */
export function collect(game: Game): void {
	let { hero, room } = game;
	let isNear = (at: Vector) => Math.hypot(at.x - hero.x, at.y - hero.y) <= REACH.crystal;
	if (game.refused !== null && !isNear(game.refused)) game.refused = null;
	for (let crystal of room.crystals) crystal.time += FIXED_STEP;
	for (let lying of [...room.crystals, ...room.fixtures.filter(isLoot).filter(isSmall)]) {
		if (!hasSettled(lying) || !isNear(lying) || game.refused === lying) continue;
		if (gather(game, lying) || game.refused !== null) continue;
		game.refused = lying;
		refuse(game, lying);
	}
}

/** Opens a chest, once a day: its coins go in the bag, and the rest at the character's feet. */
export function unlock(game: Game, chest: Fixture): void {
	let { floor, progress } = game;
	let { coins, item } = openChest(game.seed, progress, { level: floor, ...chanceIn(game) });
	let gems = hasGem(game.seed, progress) ? 1 : 0;
	let book = grimoireIn(game.seed, progress, floor);
	noteChest(progress.magic, book);
	if (book !== null) noteSpell(progress.library, book.spell, { kind: "chest", floor });
	chest.isOpen = true;
	progress.opened.push(keyOf(floor, game.current));
	progress.coins += coins;
	if (item !== null) leaveItem(game, item, game.hero);
	leaveGems(game, gems, game.hero);
	if (book !== null) leaveItem(game, book, aside(game, game.hero, 2));
	game.emit("unlocked", chest, item === null ? { coins } : {});
}

/** Moves what fits of a lost bag to the character's: its coins always, crystals up to the pouch and items up to the free slots. */
export function takeBack(game: Game, bag: DroppedBag): void {
	let { progress } = game;
	let taken = splitCrystals(bag, Math.max(0, pouchLeft(game)));
	game.carried += taken.crystals;
	game.shards += taken.count;
	bag.crystals -= taken.crystals;
	bag.count -= taken.count;
	progress.coins += bag.coins;
	bag.coins = 0;
	bag.items = bag.items.filter((item) => !putItem(progress, "bag", item));
}

/** Takes back what fits of a bag left on an earlier trip. What does not fit stays in it. */
export function recoverBag(game: Game, fixture: Fixture): void {
	let { progress } = game;
	let isHere = (bag: DroppedBag) =>
		bag.floor === game.floor &&
		bag.room === game.current &&
		bag.x === fixture.x &&
		bag.y === fixture.y;
	for (let bag of progress.bags.filter(isHere)) {
		takeBack(game, bag);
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

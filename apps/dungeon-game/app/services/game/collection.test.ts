/**
 * What the Collection takes, that it never uses or needs a slot of the chest, and that everything a chest
 * holds is in one place of it and in one only.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { readyProgress } from "../../test/game";
import { pieceNamed, unnamed } from "../../test/named";

import type { Equipment, Item, Progress } from "./types";

import { COLLECTION } from "./balance";
import { collectionFullness, collectionOf, isCollected } from "./collection";
import { HOMES } from "./economy/balance";
import { chestSlots } from "./economy/home";
import { HOME_STAGES } from "./economy/state";
import { plainWeapon } from "./gear";
import { moveItem, roomIn, slotsTaken } from "./inventory";
import { createGems } from "./items";
import { DEFAULT_LOOK } from "./look";
import { readSave, SAVE_VERSION } from "./save";
import { RARITIES, UNIQUES } from "./types";

/** A sword of a rank, without a name. */
function sword(rarity: Equipment["rarity"], id: string = rarity): Equipment {
	return { ...plainWeapon(id, "steel", "long-sword"), rarity };
}

/** A chest with every slot of its ordinary part taken, in a home. */
function crowded(home: Progress["economy"]["home"], ...bag: Item[]): Progress {
	let progress = readyProgress();
	progress.economy.home = home;
	progress.chest.items = Array.from({ length: chestSlots(progress.economy) }, (_, index) =>
		sword("epic", `plain-${index}`),
	);
	progress.bag.items = bag;
	return progress;
}

/** Every id a Collection shows, one for each time it is shown. */
function shownIn(items: Item[]): string[] {
	let { groups, sets } = collectionOf(items);
	let places = sets.flatMap((one) => one.places);
	return [...places, ...groups].flatMap((one) => one.items.map(({ id }) => id));
}

describe("what goes in the Collection", () => {
	test("is every piece with a name, and from legendary up any other", () => {
		expect(UNIQUES.filter((unique) => !isCollected(pieceNamed(unique)))).toEqual([]);
		let ordinary = RARITIES.filter((rarity) => !isCollected(sword(rarity)));
		expect(ordinary).toEqual(["common", "uncommon", "rare", "epic"]);
		expect(isCollected(createGems(3))).toBe(false);
		expect(isCollected({ type: "grimoire", id: "book", spell: "storm" })).toBe(false);
	});
});

describe.each(["large-house", "mansion"] as const)("a full chest in the %s", (home) => {
	test("still takes every piece of the Collection, and nothing else", () => {
		let kept = [pieceNamed("thor-head"), pieceNamed("gram"), pieceNamed("asterion")];
		let progress = crowded(home, ...kept, sword("legendary"), sword("mythic"), sword("rare"));
		let taken = slotsTaken(progress, "chest");
		let moved = progress.bag.items.map(({ id }) => isSuccess(moveItem(progress, id, "chest")));

		expect(moved).toEqual([true, true, true, true, true, false]);
		expect([slotsTaken(progress, "chest"), roomIn(progress, "chest")]).toEqual([taken, 0]);
	});
});

describe.each(["room", "cottage", "house"] as const)("a full chest in the %s", (home) => {
	test("still takes the pieces of the sets, and nothing else", () => {
		let kept = [pieceNamed("thor-head"), pieceNamed("gram"), pieceNamed("asterion")];
		let progress = crowded(home, ...kept, sword("legendary"), sword("mythic"), sword("rare"));
		let moved = progress.bag.items.map(({ id }) => isSuccess(moveItem(progress, id, "chest")));
		expect(moved).toEqual([true, false, false, false, false, false]);
	});
});

test("only the two largest homes have a showcase, and moving to one frees the slots of the Collection", () => {
	expect(HOME_STAGES.filter((home) => HOMES[home].showcase)).toEqual(["large-house", "mansion"]);
	let progress = readyProgress();
	progress.economy.home = "house";
	progress.chest.items = [sword("rare"), pieceNamed("gram"), pieceNamed("asterion")];
	let before = structuredClone(progress.chest.items);
	expect(slotsTaken(progress, "chest")).toBe(3);
	progress.economy.home = "large-house";
	expect(slotsTaken(progress, "chest")).toBe(1);
	expect(progress.chest.items).toEqual(before);
});

test("taking a piece out of the Collection needs room in the bag", () => {
	let progress = readyProgress();
	progress.chest.items = [pieceNamed("gram")];
	while (roomIn(progress, "bag") > 0) {
		progress.bag.items.push(sword("rare", `r-${progress.bag.items.length}`));
	}
	expect(isSuccess(moveItem(progress, "gram", "bag"))).toBe(false);
	progress.bag.items.pop();
	expect(isSuccess(moveItem(progress, "gram", "bag"))).toBe(true);
});

describe("the order of the Collection", () => {
	test("shows every piece once, twins included", () => {
		let named = UNIQUES.map((unique) => pieceNamed(unique));
		let twins = [pieceNamed("fafnir", "twin"), unnamed("gram"), sword("mythic")];
		let items = [...named, ...twins.map((item, index) => ({ ...item, id: `twin-${index}` }))];
		expect(shownIn([...items, sword("epic")]).sort()).toEqual(items.map(({ id }) => id).sort());
	});

	test("puts a piece that fits two groups in the first: its set, the trophies, its name, its rank", () => {
		let items = ["fafnir", "asterion", "gram", "mjolnir"].map((id) =>
			pieceNamed(id as Parameters<typeof pieceNamed>[0]),
		);
		let { groups, sets } = collectionOf([...items, sword("legendary"), sword("mythic")]);
		expect(sets.map(({ set }) => set)).toEqual(["fafnir"]);
		expect(sets[0]!.places.map((place) => place.items.length)).toEqual([1, 0, 0]);
		expect(groups.map(({ group, items: own }) => [group, own.map(({ id }) => id)])).toEqual([
			["named", ["gram", "mjolnir"]],
			["trophy", ["asterion"]],
			["mythic", ["mythic"]],
			["legendary", ["legendary"]],
		]);
	});

	test("has only the sets begun, with a place for every piece", () => {
		expect(collectionOf([])).toEqual({ sets: [], groups: [] });
		let { sets } = collectionOf([pieceNamed("thor-feet")], ["lich"]);
		expect(sets.map(({ places, set }) => [set, places.length])).toEqual([
			["lich", 2],
			["thor", 4],
		]);
	});
});

test("its showcase looks fuller with each step of pieces, and with nothing else", () => {
	let pieces = UNIQUES.slice(0, COLLECTION.steps.at(-1)).map((unique) => pieceNamed(unique));
	let looks = [0, ...COLLECTION.steps].map((count) =>
		collectionFullness([sword("epic"), ...pieces.slice(0, count)]),
	);
	expect(looks).toEqual([0, 1, 2, 3, 4]);
});

test("a save with a mixed chest keeps everything, each thing in its part", async () => {
	let progress = readyProgress();
	progress.economy.home = "large-house";
	progress.chest.items = [
		sword("rare"),
		pieceNamed("gram"),
		createGems(2),
		pieceNamed("thor-head"),
	];
	let save = { version: SAVE_VERSION, seed: 7, look: DEFAULT_LOOK, progress };
	let read = await readSave(JSON.stringify(save));
	if (!isSuccess(read)) throw read.error;

	let { items } = read.data.progress.chest;
	expect(items).toEqual(progress.chest.items);
	expect(shownIn(items)).toEqual(["thor-head", "gram"]);
	expect(slotsTaken(read.data.progress, "chest")).toBe(2);
});

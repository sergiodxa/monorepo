/**
 * A save survives the trip through the browser's storage, and anything else is refused.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { expect, test } from "vitest";

import { readyProgress } from "../../test/game";
import { BEFORE_ITEMS } from "../../test/old-save";

import type { Look } from "./look";
import type { Save } from "./save";
import type { WorldRoom } from "./world/types";

import { newEconomy } from "./economy/state";
import { Game, NO_CONTROLS } from "./engine";
import { CAST } from "./foes/parties";
import { plainArmor, plainFocus, plainShield, plainWeapon, protectionOf } from "./gear";
import { createGems, createPart } from "./items";
import { DEFAULT_LOOK, PLAIN } from "./look";
import { noMagic } from "./magic/progress";
import { newNeighborhood } from "./neighborhood/state";
import { standingOf } from "./reputation";
import { readSave, SAVE_VERSION } from "./save";
import { FOCUS_KINDS } from "./types";
import { createFloor } from "./world/dungeon";

const SAVE: Save = {
	version: SAVE_VERSION,
	trip: null,
	seed: 12,
	look: { ...DEFAULT_LOOK, paint: "scarlet-gold" },
	progress: {
		...readyProgress(),
		bags: [{ floor: 1, room: 2, x: 40, y: 80, crystals: 9, count: 9, coins: 0, items: [] }],
	},
};

test("reads back what was written", async () => {
	let read = await readSave(JSON.stringify(SAVE));

	expect(isSuccess(read) && read.data).toEqual(SAVE);
});

test.each(["", "{", "null", "{}", JSON.stringify({ ...SAVE, version: 0 })])(
	"refuses %j",
	async (stored) => {
		expect(isFailure(await readSave(stored))).toBe(true);
	},
);

test("a save from before the church keeps everything, with no god, no job and a neutral standing", async () => {
	let { god: _, jobs: __, reputation: ___, ...before } = SAVE.progress;
	let old = { ...before, coins: 812, crystals: 30, deepest: 6, day: 14 };
	let read = await readSave(JSON.stringify({ ...SAVE, progress: old }));
	if (!isSuccess(read)) throw read.error;

	let { god, jobs, reputation, ...kept } = read.data.progress;
	expect(kept).toEqual(old);
	expect({ god, jobs }).toEqual({ god: null, jobs: { taken: null, closed: [] } });
	expect(standingOf(reputation)).toBe("neutral");
});

test("a character from before faces could be chosen keeps the face they had", async () => {
	let look = {
		hair: "curly",
		hairColor: "gray",
		skin: "tan",
		eyes: "hazel",
		cloth: "sky",
		paint: null,
	};
	let read = await readSave(JSON.stringify({ ...SAVE, look }));

	expect(isSuccess(read) && read.data.look).toEqual({ ...look, ...PLAIN });
});

test("keeps everything chosen about a face", async () => {
	let look: Look = {
		...DEFAULT_LOOK,
		hair: "locs",
		face: "fierce",
		beard: "long-beard",
		mark: "glasses",
		earrings: true,
		pointedEars: true,
		streak: true,
	};
	let read = await readSave(JSON.stringify({ ...SAVE, look }));

	expect(isSuccess(read) && read.data.look).toEqual(look);
});

test("keeps the god, the reputation and a job half done", async () => {
	let goal = { kind: "hunt", species: "bat", count: 5 } as const;
	let taken = { id: "4-1", goal, pay: 50, due: 6, done: 2 };
	let progress = { ...SAVE.progress, god: "neith" as const, reputation: 61 };
	let save: Save = {
		...SAVE,
		progress: { ...progress, jobs: { taken, closed: ["4-1"], depth: 3 } },
	};
	let read = await readSave(JSON.stringify(save));

	expect(isSuccess(read) && read.data).toEqual(save);
});

test("fills what a save from before floors existed lacks, new for each reading", async () => {
	let { deepest: _, passages: __, time: ___, ...progress } = SAVE.progress;
	let old = {
		...progress,
		bags: [{ room: 2, x: 40, y: 80, crystals: 9, count: 9, coins: 0, items: [] }],
	};
	let stored = JSON.stringify({ ...SAVE, progress: old });
	let first = await readSave(stored);
	if (!isSuccess(first)) throw first.error;

	expect(first.data).toEqual(SAVE);
	first.data.progress.passages.push(3);
	let second = await readSave(stored);
	expect(isSuccess(second) && second.data.progress.passages).toEqual([]);
});

test("a save from before items opens with the same pieces in their slots, as worn as they were", async () => {
	let old = JSON.parse(BEFORE_ITEMS) as { progress: Record<string, unknown> };
	let read = await readSave(JSON.stringify(old));
	if (!isSuccess(read)) throw read.error;
	let { bag, bags, chest, gear, made, market, opened, ...kept } = read.data.progress;

	expect(gear).toEqual({
		right: { ...plainWeapon("old-weapon", "steel", "long-sword"), condition: 0.6125 },
		left: null,
		head: null,
		body: { ...plainArmor("old-body", "iron", "body"), condition: 0.2 },
		feet: null,
		accessory: null,
	});
	expect(protectionOf(gear)).toMatchObject({ protection: 4.6, condition: 0.2 });
	expect(bags).toEqual([
		{ floor: 4, room: 2, x: 150, y: 96, crystals: 18, count: 18, coins: 0, items: [] },
	]);
	expect({ bag, chest, made, market, opened }).toEqual({
		bag: { size: "basic", items: [] },
		chest: { items: [], coins: 0 },
		made: 0,
		market: { bought: [], found: [], lost: [] },
		opened: [],
	});
	let { bags: _, gear: __, ...before } = old.progress;
	expect(kept).toMatchObject(before);

	let again = await readSave(JSON.stringify(read.data));
	expect(isSuccess(again) && again.data).toEqual(read.data);
});

test("a save from before the strata, the bank and magic gets them, and its floors are charted when it opens", async () => {
	let read = await readSave(BEFORE_ITEMS);
	if (!isSuccess(read)) throw read.error;
	let { economy, magic, world } = read.data.progress;

	expect(world.charted).toBeNull();
	expect(world.hardcore).toBe(false);
	expect(economy).toEqual(newEconomy());
	expect(magic).toEqual(noMagic());
	expect(new Game(read.data.seed, read.data.progress).progress.world.charted).toBe(7);
});

test("a save from before the strata sees the styles of the caves on the floors it had already charted", async () => {
	let read = await readSave(BEFORE_ITEMS);
	if (!isSuccess(read)) throw read.error;
	let { progress } = new Game(read.data.seed, read.data.progress);
	let roomsOn = (floor: number) =>
		createFloor(read.data.seed, {
			cast: CAST,
			day: 1,
			floor,
			world: progress.world,
		}) as WorldRoom[];

	for (let [floor, style] of [
		[2, "caves"],
		[5, "burrow"],
		[7, "catacombs"],
	] as const) {
		expect(new Set(roomsOn(floor).map(({ world }) => world.style))).toEqual(new Set([style]));
	}
	let laid = [4, 5, 7].flatMap(roomsOn).map(({ world }) => world.detail?.style);
	expect(laid).toEqual(expect.arrayContaining(["burrow", "catacombs"]));
});

test("a save from when one hand was the main one keeps each piece on its side, all the rest untouched", async () => {
	let long = plainWeapon("found-1", "steel", "long-sword");
	let hammer = plainWeapon("found-2", "iron", "hammer");
	let dagger = { ...plainWeapon("found-3", "iron", "dagger"), condition: 0.4 };
	let shield = { ...plainShield("start-off", "wood"), condition: 0.7 };
	for (let [main, off] of [
		[long, shield],
		[long, dagger],
		[hammer, null],
		[null, shield],
		[null, null],
	]) {
		let { left: _, right: __, ...worn } = SAVE.progress.gear;
		let old = { ...SAVE, progress: { ...SAVE.progress, gear: { main, off, ...worn } } };
		let read = await readSave(JSON.stringify(old));
		if (!isSuccess(read)) throw read.error;

		expect(read.data).toEqual({
			...SAVE,
			progress: { ...SAVE.progress, gear: { ...worn, right: main, left: off } },
		});
		let game = new Game(read.data.seed, read.data.progress);
		game.step(NO_CONTROLS);
		expect(game.progress.gear).toMatchObject({ right: main, left: off });
		let again = await readSave(JSON.stringify(read.data));
		expect(isSuccess(again) && again.data).toEqual(read.data);
	}
});

test("a shield from before items goes in the left hand", async () => {
	let old = JSON.parse(BEFORE_ITEMS) as { progress: { gear: object } };
	old.progress.gear = { sword: null, armor: null, shield: { material: "wood", condition: 0.9 } };
	let read = await readSave(JSON.stringify(old));

	expect(isSuccess(read) && read.data.progress.gear).toMatchObject({
		right: null,
		body: null,
		left: { ...plainShield("old-shield", "wood"), condition: 0.9 },
	});
});

test("keeps every kind of item, worn, in the bag, in the chest and in a lost bag", async () => {
	let ring = {
		id: "found-3",
		type: "accessory",
		shape: "ring",
		rarity: "rare",
		level: 4,
		properties: [{ effect: "stamina", amount: 3.2 }],
		unique: null,
	} as const;
	let progress = readyProgress();
	progress.gear = { ...progress.gear, left: plainWeapon("a", "steel", "dagger") };
	progress.gear.accessory = { ...ring, properties: [...ring.properties] };
	progress.bag = {
		size: "fine",
		items: [plainWeapon("b", "wood", "scepter"), createPart("wing", 4)],
	};
	progress.chest = {
		items: [
			plainShield("c", "orichalcum"),
			...FOCUS_KINDS.map((kind) => plainFocus(kind, "steel", kind)),
		],
		coins: 50,
	};
	progress.bags = [
		{ ...SAVE.progress.bags[0]!, coins: 9, items: [plainArmor("d", "iron", "head")] },
	];
	let save = { ...SAVE, progress };
	let read = await readSave(JSON.stringify(save));

	expect(isSuccess(read) && read.data).toEqual(save);
});

test("refuses a weapon of a material it is never made of", async () => {
	let progress = readyProgress();
	progress.gear.right = plainWeapon("a", "leather", "long-sword");

	expect(isFailure(await readSave(JSON.stringify({ ...SAVE, progress })))).toBe(true);
});

test("a save from before anyone gave a lost piece back keeps its shops, and nobody owes it one", async () => {
	let shield = plainShield("found-1", "iron");
	let progress = { ...SAVE.progress, market: { bought: ["smith-1-0"], found: [shield] } };
	let read = await readSave(JSON.stringify({ ...SAVE, progress }));

	expect(isSuccess(read) && read.data.progress.market).toEqual({ ...progress.market, lost: [] });
});

test("keeps what a friend has for the character, what a piece was mended from and which are gifts", async () => {
	let kept = { ...plainShield("found-1", "iron"), isGift: true, mendedFrom: 0.3 };
	let lost = [{ bag: "1/2/40/80", items: ["found-1"], friend: "adventurer-2" as const, kept }];
	let market = { bought: [], found: [], lost };
	let read = await readSave(JSON.stringify({ ...SAVE, progress: { ...SAVE.progress, market } }));

	expect(isSuccess(read) && read.data.progress.market).toEqual(market);
});

test("a Trident of Poseidon from when it was a legendary spear is the mythic one, wherever it is kept", async () => {
	let trident = (id: string) => ({
		...plainWeapon(id, "steel", "spear"),
		rarity: "legendary" as const,
		unique: "trident" as const,
		level: 14,
		condition: 0.4,
		properties: [{ effect: "slow" as const, amount: 0.2 }],
		before: { rarity: "legendary" as const, level: 12 },
	});
	let now = (id: string) => ({
		...trident(id),
		weapon: "trident",
		rarity: "mythic",
		condition: 1,
		before: { rarity: "mythic", level: 12 },
	});
	let progress = {
		...SAVE.progress,
		gear: { ...SAVE.progress.gear, right: trident("hand") },
		bag: { ...SAVE.progress.bag, items: [trident("bag"), plainWeapon("own", "iron", "spear")] },
		chest: { items: [trident("chest")], coins: 0 },
		bags: [{ ...SAVE.progress.bags[0]!, items: [trident("below")] }],
		market: {
			bought: [],
			found: [trident("shop")],
			lost: [{ bag: "1/2/40/80", items: ["kept"], friend: "adventurer-2", kept: trident("kept") }],
		},
	};
	let read = await readSave(JSON.stringify({ ...SAVE, progress }));
	if (!isSuccess(read)) throw read.error;

	let { bag, bags, chest, gear, market } = read.data.progress;
	expect(gear.right).toEqual(now("hand"));
	expect(bag.items).toEqual([now("bag"), plainWeapon("own", "iron", "spear")]);
	expect(chest.items).toEqual([now("chest")]);
	expect(bags[0]!.items).toEqual([now("below")]);
	expect(market.found).toEqual([now("shop")]);
	expect(market.lost[0]!.kept).toEqual(now("kept"));
	expect(await readSave(JSON.stringify(read.data))).toEqual(read);
});

test("the trophies of a save from when they were legendary have a rarity of their own, wherever they are kept", async () => {
	let common = { level: 60, properties: [], condition: 0.4, rarity: "legendary" as const };
	let trophies = [
		{ ...plainArmor("horns", "iron", "head"), ...common, unique: "asterion" as const },
		{ ...plainArmor("mantle", "leather", "body"), ...common, unique: "mantle" as const },
		{ ...plainArmor("slough", "leather", "feet"), ...common, unique: "slough" as const },
		{ ...plainWeapon("nail", "steel", "short-sword"), ...common, unique: "nail" as const },
	];
	let apple = {
		type: "accessory" as const,
		id: "apple",
		shape: "amulet" as const,
		rarity: "legendary" as const,
		level: 60,
		properties: [],
		unique: "apple" as const,
		before: { rarity: "legendary" as const, level: 40 },
	};
	let luck = { ...plainWeapon("luck", "steel", "short-sword"), ...common, unique: null };
	let progress = {
		...SAVE.progress,
		gear: { ...SAVE.progress.gear, head: trophies[0]!, accessory: apple },
		bag: { ...SAVE.progress.bag, items: [trophies[1]!, luck] },
		chest: { items: [trophies[2]!, trophies[3]!], coins: 0 },
	};
	let read = await readSave(JSON.stringify({ ...SAVE, progress }));
	if (!isSuccess(read)) throw read.error;
	let kept = read.data.progress;
	expect(kept.gear.head).toEqual({ ...trophies[0], rarity: "trophy", condition: 1 });
	expect(kept.gear.accessory).toEqual({
		...apple,
		rarity: "trophy",
		before: { rarity: "trophy", level: 40 },
	});
	expect(kept.bag.items).toEqual([{ ...trophies[1], rarity: "trophy", condition: 1 }, luck]);
	expect(kept.chest.items).toEqual(
		trophies.slice(2).map((trophy) => ({ ...trophy, rarity: "trophy", condition: 1 })),
	);
});

test("a save from before the gems has none and has not heard of them, and one with them keeps them", async () => {
	let { knowsGems: _, ...old } = SAVE.progress;
	let read = await readSave(JSON.stringify({ ...SAVE, progress: old }));
	if (!isSuccess(read)) throw read.error;
	expect(read.data.progress).toEqual(SAVE.progress);

	let before = { rarity: "common", level: 0 } as const;
	let blade = { ...plainWeapon("blade", "iron", "dagger"), rarity: "rare" as const, before };
	let bag = { ...SAVE.progress.bag, items: [blade, createGems(4)] };
	let progress = { ...SAVE.progress, bag, knowsGems: true };
	let again = await readSave(JSON.stringify({ ...SAVE, progress }));
	expect(isSuccess(again) && again.data.progress).toEqual(progress);
});

test("a save from before the sets of the gods has found no piece of theirs, and a count is kept", async () => {
	let { strayPieces: _, ...old } = SAVE.progress;
	let read = await readSave(JSON.stringify({ ...SAVE, progress: old }));
	if (!isSuccess(read)) throw read.error;
	expect(read.data.progress.strayPieces).toBe(0);

	let progress = { ...SAVE.progress, strayPieces: 5 };
	let again = await readSave(JSON.stringify({ ...SAVE, progress }));
	expect(isSuccess(again) && again.data.progress).toEqual(progress);
});

test("a save from before the weaknesses has found out nothing, and one with findings keeps them", async () => {
	let { findings: _, ...old } = SAVE.progress;
	let read = await readSave(JSON.stringify({ ...SAVE, progress: old }));
	if (!isSuccess(read)) throw read.error;
	expect(read.data.progress.findings).toEqual([]);

	let findings = [{ species: "talos" as const, damage: "blunt" as const, times: 2 }];
	let progress = { ...SAVE.progress, findings };
	let again = await readSave(JSON.stringify({ ...SAVE, progress }));
	expect(isSuccess(again) && again.data.progress).toEqual(progress);
});

test("a save from before the rivals has none, and one with them keeps who they are and what they hold", async () => {
	let { rivals: _, ...old } = SAVE.progress;
	let read = await readSave(JSON.stringify({ ...SAVE, progress: old }));
	if (!isSuccess(read)) throw read.error;
	expect(read.data.progress.rivals).toEqual({ made: 0, waiting: [] });

	let rival = {
		id: "rival-4",
		name: "Morgrat",
		species: "skeleton" as const,
		floor: 6,
		room: 3,
		x: 90,
		y: 120,
		rank: 2 as const,
		holds: { crystals: 30, count: 4, items: [plainShield("mine", "iron")] },
	};
	let progress = { ...SAVE.progress, rivals: { made: 4, waiting: [rival] } };
	let again = await readSave(JSON.stringify({ ...SAVE, progress }));
	expect(isSuccess(again) && again.data.progress.rivals).toEqual({
		made: 4,
		waiting: [{ ...rival, traits: [] }],
	});
});

test("whoever knew the skeleton guard gets the archer with all its practice, and so does every book of it", async () => {
	let book = (id: string) => ({ type: "grimoire" as const, id, spell: "skeleton-guard" });
	let progress = {
		...SAVE.progress,
		god: "hades",
		magic: {
			slots: [
				{ spell: "skeleton-warrior", level: 12, uses: 3 },
				{ spell: "skeleton-guard", level: 9, uses: 5 },
				null,
			],
			gifted: true,
			chests: { dry: 2, found: ["skeleton-guard", "mist"] },
		},
		bag: { ...SAVE.progress.bag, items: [book("bag-book")] },
		chest: { items: [book("chest-book")], coins: 0 },
		bags: [{ ...SAVE.progress.bags[0], items: [book("lost-book")] }],
	};

	let read = await readSave(JSON.stringify({ ...SAVE, progress }));
	if (isFailure(read)) throw read.error;
	let { bag, bags, chest, magic } = read.data.progress;
	expect(magic).toEqual({
		slots: [
			{ spell: "skeleton-warrior", level: 12, uses: 3 },
			{ spell: "skeleton-archer", level: 9, uses: 5 },
			null,
		],
		gifted: true,
		chests: { dry: 2, found: ["skeleton-archer", "mist"] },
	});
	for (let items of [bag.items, chest.items, bags[0]!.items]) {
		expect(items).toMatchObject([{ type: "grimoire", spell: "skeleton-archer" }]);
	}
});

test("whoever had the guardian of runes gets the valkyrie with the same practice, wherever its book was", async () => {
	let book = (id: string) => ({ type: "grimoire" as const, id, spell: "rune-guardian" });
	let progress = {
		...SAVE.progress,
		god: "odin",
		magic: {
			slots: [
				{ spell: "blast-rune", level: 12, uses: 3 },
				{ spell: "rune-guardian", level: 21, uses: 7 },
				null,
			],
			gifted: true,
			chests: { dry: 1, found: ["rune-guardian", "mist"] },
		},
		library: {
			books: [book("shelf-book")],
			got: [{ spell: "rune-guardian", from: { kind: "chest", floor: 9 } }],
		},
		bag: { ...SAVE.progress.bag, items: [book("bag-book")] },
		chest: { items: [book("chest-book")], coins: 0 },
		bags: [{ ...SAVE.progress.bags[0], items: [book("lost-book")] }],
	};

	let read = await readSave(JSON.stringify({ ...SAVE, progress }));
	if (isFailure(read)) throw read.error;
	let { bag, bags, chest, library, magic } = read.data.progress;
	expect(magic.slots[1]).toEqual({ spell: "valkyrie", level: 21, uses: 7 });
	expect(magic.chests.found).toEqual(["valkyrie", "mist"]);
	expect(library.got.map(({ spell }) => spell)).toEqual(["valkyrie"]);
	for (let items of [bag.items, chest.items, bags[0]!.items, library.books]) {
		expect(items).toMatchObject([{ type: "grimoire", spell: "valkyrie" }]);
	}
	expect(JSON.stringify(read.data)).not.toContain("rune-guardian");
});

test("a save from before the town changed has nothing to tell, and one with it keeps it", async () => {
	let { inn: _, neighborhood: __, ...old } = SAVE.progress;
	let read = await readSave(JSON.stringify({ ...SAVE, progress: old }));
	if (!isSuccess(read)) throw read.error;
	expect(read.data.progress).toMatchObject({ inn: 0, neighborhood: newNeighborhood() });

	let neighborhood = {
		...newNeighborhood(),
		helped: [{ who: "neighbor-2" as const, day: 9 }],
		ate: 12,
		whole: ["bells" as const],
		hunt: { set: "plates" as const, found: 2, next: { floor: 4, room: 6, x: 90, y: 120 } },
		since: 14,
		deed: { day: 13, floor: 15, manners: ["barely" as const], told: 1 },
		remarks: ["neighbor-1/unhurt"],
		fall: { day: 14, floor: 5, words: ["berta-any"] },
		consoled: ["ulises-spikes", "berta-any"],
		places: [{ id: "kitchen" as const, day: 9, isTold: true }],
		dined: 13,
		inn: ["repairs" as const],
	};
	let progress = { ...SAVE.progress, inn: 4, neighborhood };
	let again = await readSave(JSON.stringify({ ...SAVE, progress }));
	expect(isSuccess(again) && again.data.progress).toEqual(progress);
});

test("a save from before the inn counts whoever was already brought home", async () => {
	let { inn: _, ...old } = SAVE.progress;
	let where = { who: "adventurer-9", floor: 3, room: 2, x: 90, y: 120 };
	let lost = { ...where, until: 8, ended: 6, told: null };
	let at = async (end: string) => {
		let guildmates = { ...old.guildmates, lost: { ...lost, end } };
		let read = await readSave(JSON.stringify({ ...SAVE, progress: { ...old, guildmates } }));
		if (!isSuccess(read)) throw read.error;
		return read.data.progress.inn;
	};
	expect(await at("saved")).toBe(1);
	expect(await at("gone")).toBe(0);
});

test("a save from before anybody talked of a fall has nothing to say of one", async () => {
	let { consoled: _, fall: __, ...neighborhood } = newNeighborhood();
	let progress = { ...SAVE.progress, neighborhood: { ...neighborhood, ate: 12 } };
	let read = await readSave(JSON.stringify({ ...SAVE, progress }));
	if (!isSuccess(read)) throw read.error;
	expect(read.data.progress.neighborhood).toEqual({ ...newNeighborhood(), ate: 12 });
});

test("a save from before anybody opened a place has none", async () => {
	let { dined: _, places: __, ...neighborhood } = newNeighborhood();
	let progress = { ...SAVE.progress, neighborhood: { ...neighborhood, ate: 12 } };
	let read = await readSave(JSON.stringify({ ...SAVE, progress }));
	if (!isSuccess(read)) throw read.error;
	expect(read.data.progress.neighborhood).toEqual({ ...newNeighborhood(), ate: 12 });
});

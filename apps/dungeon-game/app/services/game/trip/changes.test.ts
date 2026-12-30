/**
 * A trip that is saved goes on as it was: the same place and the same things carried, foes that fell stay
 * down and nothing used comes back. One that no longer makes sense ends at home.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { AllyKind } from "../allies/kinds/index";
import type { Teammate } from "../allies/state";
import type { Progress, Room, Vector } from "../types";

import { growthAt, readyProgress } from "../../../test/game";
import { BEFORE_ANCESTRAL, BEFORE_STYLES } from "../../../test/old-save";
import { callAlly } from "../allies/company";
import { ALLIES, ALLY_KINDS } from "../allies/kinds/index";
import { newEconomy } from "../economy/state";
import { Game, NO_CONTROLS } from "../engine";
import { createFoe } from "../floor";
import { barOf, isAwake } from "../foes";
import { hasBar } from "../foes/bosses";
import { mindOf } from "../foes/mind";
import { plainArmor } from "../gear";
import { tell } from "../growing";
import { DEFAULT_LOOK } from "../look";
import { learnSpell, noMagic } from "../magic/progress";
import { SPELLS } from "../magic/spells";
import { isBlocked } from "../movement";
import { readSave, SAVE_VERSION } from "../save";
import { isOutbreakHere } from "../stirring";
import { stepOutOfRock } from "../world/geometry";
import { newWorld } from "../world/memory";
import { stratumOf } from "../world/strata";

import type { SavedTrip } from "./save";

/** A game whose character has just come down to a floor. */
function goTo(floor: number, change: Partial<Progress> = {}, seed = 3): Game {
	let game = new Game(seed, { ...readyProgress(), god: "tyr", growth: growthAt(9), ...change });
	game.travelTo(floor);
	return game;
}

/** Calls an ally with a spell the character has just learned. */
function callKnown(
	game: Game,
	kind: AllyKind,
	...how: [Vector, Pick<Teammate, "isWoven" | "level">]
): void {
	learnSpell(game.progress.magic, ALLIES[kind].spell);
	callAlly(game, kind, ...how);
}

/** What is written for a game, with its trip changed when a test asks for it. */
function write(game: Game, change: (trip: SavedTrip) => unknown = (trip) => trip): string {
	let { progress, seed } = game;
	let trip = change(structuredClone(game.describeTrip()!));
	return JSON.stringify({ version: SAVE_VERSION, seed, look: DEFAULT_LOOK, progress, trip });
}

/** The game that opens from what was written. */
async function open(stored: string): Promise<Game> {
	let read = await readSave(stored);
	if (!isSuccess(read)) throw read.error;
	let { progress, seed, trip } = read.data;
	return new Game(seed, progress, { trip });
}

/** What the player can tell apart in the rooms of a floor. */
function seen(rooms: Room[]) {
	return rooms.map(({ crystals, fixtures, foes, visited, world }) => ({
		visited,
		foes: foes.map(({ id, isMission = false, rare, species, strong }) => ({
			id,
			species,
			strong,
			rare,
			isMission,
		})),
		crystals: crystals.map(({ size, x, y }) => ({ size, x, y })),
		fixtures: fixtures.map(({ isOpen = false, item = null, kind, x, y }) => ({
			kind,
			x,
			y,
			isOpen,
			item,
		})),
		services: world?.fixtures.map(({ kind, used = false }) => ({ kind, used })),
	}));
}

/** Puts the character on some free ground of a room, with nobody awake. */
function standIn(game: Game, room: number): void {
	game.current = room;
	game.room.visited = true;
	Object.assign(game.hero, { x: 160, y: 120 });
}

describe("a trip that goes on", () => {
	test("finds the same foes asleep and busy, and none on a floor walked before they were", async () => {
		let doing = ({ rooms }: Game) =>
			rooms.map(({ foes }) => foes.map((foe) => [foe.species, mindOf(foe).busy?.doing ?? null]));
		let isBusy = (game: Game) => doing(game).some((foes) => foes.some(([, busy]) => busy !== null));
		let game = [2, 3, 4, 6, 7, 8].map((floor) => goTo(floor)).find(isBusy)!;
		expect(doing(await open(write(game)))).toEqual(doing(game));

		let old = await open(
			write(game, (trip) => {
				for (let floor of trip.floors) delete floor.isLively;
				return trip;
			}),
		);
		expect(isBusy(old)).toBe(false);
	});

	test("finds who took the place of a kind that kept away, once it is already back", async () => {
		let economy = newEconomy();
		economy.wild.scarce = [{ species: "wasp", until: 1000, isKnown: true }];
		let usual = [2, 3, 4, 6].map((floor) => goTo(floor));
		let thinned = [2, 3, 4, 6].map((floor) => goTo(floor, { economy: structuredClone(economy) }));
		expect(thinned.map(({ rooms }) => seen(rooms))).not.toEqual(
			usual.map(({ rooms }) => seen(rooms)),
		);
		for (let game of thinned) {
			let stored = write(game);
			let later = JSON.parse(stored) as { progress: Progress };
			later.progress.economy.wild.scarce = [];
			expect(seen((await open(JSON.stringify(later))).rooms)).toEqual(seen(game.rooms));
		}
	});

	test("keeps the place, the wounds, the bag and the time", async () => {
		let game = goTo(3);
		Object.assign(game.hero, { x: 100, y: 100, facing: "left", wounds: 1, stamina: 40 });
		Object.assign(game.hero, { poisoned: 3, venom: 4 });
		Object.assign(game, { carried: 37, shards: 5 });
		game.magic.mana = 12;
		game.trip = { ...game.trip, isFlameSpent: true };
		let next = await open(write(game));

		expect(next).toMatchObject({ place: "floor", floor: 3, current: 0, carried: 37, shards: 5 });
		expect(next.hero).toMatchObject({ x: 100, y: 100, facing: "left", wounds: 1, stamina: 40 });
		expect(next.hero).toMatchObject({ poisoned: 3, venom: 4 });
		expect(next.magic.mana).toBe(12);
		expect(next.trip).toEqual(game.trip);
		expect(next.takeEvents().map(({ kind }) => kind)).toEqual(["arrived"]);
	});

	test("keeps every spell and every ally that stays, whatever their branches", async () => {
		for (let first = 0; first < SPELLS.length; first += 3) {
			let known = SPELLS.slice(first, first + 3);
			let slots = noMagic().slots.map((_, index) =>
				index < known.length ? { spell: known[index]!, level: 21, uses: 4 } : null,
			);
			let magic = { ...noMagic(), slots };
			let game = goTo(27, { magic, deepest: 30 });
			game.lastBeaten = "wolf";
			for (let kind of ALLY_KINDS.filter((one) => known.includes(ALLIES[one].spell)))
				callAlly(game, kind, game.hero, { isWoven: false, level: 21 });
			let next = await open(write(game));

			expect(next.progress.magic.slots).toEqual(magic.slots);
			let staying = game.allies.filter(({ left }) => left === Infinity);
			let told = ({ kind, level, life, species }: Teammate) => ({ kind, level, life, species });
			expect(next.allies.map(told)).toEqual(staying.map(told));
			for (let step = 0; step < 60; step++) next.step(NO_CONTROLS);
			expect(next.allies).toHaveLength(staying.length);
		}
	});

	test("opens a trip of the game from before the ancestral spells, with its allies and its golem", async () => {
		let next = await open(BEFORE_ANCESTRAL);
		expect(next).toMatchObject({ place: "floor", floor: 27, lastBeaten: null });
		expect(next.allies).toMatchObject([
			{ kind: "warrior", level: 12, species: null },
			{ kind: "golem", level: 13, species: null },
			{ kind: "archer", level: 14, species: null },
		]);
		expect(next.progress.magic.slots).toEqual([
			{ spell: "skeleton-warrior", level: 12, uses: 3 },
			{ spell: "golem", level: 13, uses: 3 },
			{ spell: "skeleton-archer", level: 14, uses: 3 },
		]);
		expect(next.progress.bag.items).toMatchObject([{ type: "grimoire", spell: "golem" }]);
		for (let step = 0; step < 300; step++) next.step(NO_CONTROLS);
		expect(next.allies).toHaveLength(3);
		expect((await open(write(next))).allies).toHaveLength(3);
	});

	test("opens a trip from before the styles where it was, with the beaten foes still down", async () => {
		let next = await open(BEFORE_STYLES);
		expect(next).toMatchObject({ place: "floor", floor: 8, current: 0 });
		expect(next.hero).toMatchObject({ x: 80, y: 90 });
		let ids = (room: number) => next.rooms[room]!.foes.map(({ id }) => id);
		expect(ids(1)).not.toContain(1);
		expect(ids(3)).not.toContain(2);
		expect(ids(3)).not.toContain(3);
		for (let step = 0; step < 300; step++) next.step(NO_CONTROLS);
		expect(next.hero.action.kind).toBe("free");
		expect(await open(write(next))).toMatchObject({ place: "floor", floor: 8 });
	});

	test("keeps what was used of the detail of a style, only in its room", async () => {
		let game = goTo(1);
		let world = game.progress.world;
		let floor = Array.from({ length: 75 }, (_, index) => index + 1).find(
			(one) => stratumOf(3, one, world).style === "mine",
		)!;
		game = goTo(floor, { deepest: floor });
		let dressed = game.rooms.filter((room) => room.world?.detail);
		expect(dressed.length).toBeGreaterThan(1);
		dressed[0]!.world!.detail!.spent = [2, 5];
		let next = await open(write(game));
		let kept = next.rooms.flatMap(({ world: { detail = null } = {} }) => detail ?? []);
		expect(kept.map(({ spent }) => spent)).toEqual([[2, 5], ...dressed.slice(1).map(() => [])]);
		expect(kept.map(({ laid }) => laid)).toEqual(dressed.map((room) => room.world!.detail!.laid));
	});

	test("remembers the floors where Healing treated a wound, and loading gives none back", async () => {
		let magic = noMagic();
		learnSpell(magic, "healing");
		let game = goTo(3, { magic });
		for (let room of game.rooms) room.foes = [];
		/** Casts it with two wounds and answers the ones left. */
		let heal = (one: Game) => {
			one.hero.wounds = 2;
			one.magic.rest({ ...one.magicStats, mana: 400 });
			for (let step = 0; step < 100; step++) one.step({ ...NO_CONTROLS, spells: [true] });
			one.step(NO_CONTROLS);
			return one.hero.wounds;
		};
		expect(heal(game)).toBe(1);

		let next = await open(write(game));
		expect(next.trip.healed).toEqual([3]);
		expect(heal(next)).toBe(2);
	});

	test("one written before any spell treated wounds has every floor still to use", async () => {
		let old = write(goTo(3)).replaceAll(',"healed":[]', "");
		expect(old).not.toContain("healed");
		expect((await open(old)).trip.healed).toEqual([]);
	});

	test("the floors where a potion stayed on the belt go on, and a save from before them has none", async () => {
		let game = goTo(3);
		game.trip = { ...game.trip, wished: [2, 3] };
		let saved = write(game);
		expect((await open(saved)).trip.wished).toEqual([2, 3]);
		let old = saved.replaceAll(',"wished":[2,3]', "");
		expect(old).not.toContain("wished");
		expect((await open(old)).trip.wished).toEqual([]);
	});

	test("the allies come back as they were, and a save from before them has none", async () => {
		let game = goTo(3);
		callKnown(game, "archer", { x: game.hero.x, y: game.hero.y }, { isWoven: true, level: 7 });
		game.allies[0]!.life = 0.4;
		let next = await open(write(game));
		expect(next.allies).toMatchObject([{ kind: "archer", level: 7, life: 0.4, isWoven: true }]);
		let older = await open(write(game, (trip) => ({ ...trip, allies: undefined })));
		expect(older.place).toBe("floor");
		expect(older.allies).toEqual([]);
	});

	test("a raised foe comes back as the foe it was, with whoever could rise next", async () => {
		let game = goTo(3);
		game.lastBeaten = "wolf";
		callKnown(game, "raised", { x: game.hero.x, y: game.hero.y }, { isWoven: false, level: 5 });
		game.lastBeaten = "spider";
		let next = await open(write(game));
		expect(next.allies).toMatchObject([{ kind: "raised", species: "wolf" }]);
		expect(next.lastBeaten).toBe("spider");
		let older = await open(write(game, (trip) => ({ ...trip, lastBeaten: undefined })));
		expect(older.place).toBe("floor");
		expect(older.lastBeaten).toBeNull();
	});

	test("what came out of another foe is still one of those that leave nothing", async () => {
		let game = goTo(3);
		let foe = createFoe(1000, "skeleton", { x: 100, y: 100 }, {});
		foe.isSpawned = true;
		game.room.foes.push(foe);
		let { room } = await open(write(game));
		expect(room.foes.find(({ id }) => id === 1000)?.isSpawned).toBe(true);
	});

	test("a guard of an older save comes back as the archer its spell calls now, in its place", async () => {
		let game = goTo(3);
		let { x, y } = game.hero;
		callKnown(game, "archer", { x, y }, { isWoven: true, level: 7 });
		game.allies[0]!.life = 0.4;
		game.trip = {
			...game.trip,
			attempt: { left: 2, escapes: 0, spare: 1, spells: ["skeleton-archer"] },
		};
		let book = { type: "grimoire" as const, id: "book", spell: "skeleton-archer" as const };
		game.room.fixtures.push({ kind: "loot", x: 90, y: 100, item: book });
		let older = write(game)
			.replace('"kind":"archer"', '"kind":"guard"')
			.replaceAll("skeleton-archer", "skeleton-guard");
		expect(older).toContain('"kind":"guard"');
		expect(older.split("skeleton-guard")).toHaveLength(4);
		let next = await open(older);
		let [{ x: left, y: top }] = [game.allies[0]!];
		expect(next.allies).toMatchObject([
			{ kind: "archer", level: 7, life: 0.4, isWoven: true, x: left, y: top },
		]);
		expect(next.trip.attempt?.spells).toEqual(["skeleton-archer"]);
		expect(next.trip.attempt?.spare).toBe(1);
		expect(next.room.fixtures).toContainEqual(
			expect.objectContaining({ kind: "loot", item: { ...book, spell: "skeleton-archer" } }),
		);
	});

	test("a stone of runes of an older save comes back as the valkyrie, who still has her help to give", async () => {
		let game = goTo(3);
		let { x, y } = game.hero;
		callKnown(game, "valkyrie", { x, y }, { isWoven: false, level: 12 });
		game.allies[0]!.life = 0.6;
		game.trip = {
			...game.trip,
			attempt: { left: 2, escapes: 0, spare: 1, spells: ["valkyrie"] },
		};
		let older = write(game)
			.replace('"kind":"valkyrie"', '"kind":"sentinel"')
			.replaceAll('"valkyrie"', '"rune-guardian"');
		expect(older).toContain('"kind":"sentinel"');
		let next = await open(older);
		expect(next.allies).toMatchObject([
			{ kind: "valkyrie", level: 12, life: 0.6, hasRescued: false },
		]);
		expect(next.trip.attempt?.spells).toEqual(["valkyrie"]);
	});

	test("a valkyrie who already helped has nothing left to give after a save", async () => {
		let game = goTo(3);
		let { x, y } = game.hero;
		callKnown(game, "valkyrie", { x, y }, { isWoven: false, level: 1 });
		Object.assign(game.allies[0]!, { hasRescued: true });
		expect((await open(write(game))).allies).toMatchObject([{ hasRescued: true }]);
	});

	test.each([1, 3, 5, 9, 15, 16, 31, 45, 50, 75])("floor %i is as it was left", async (floor) => {
		for (let seed = 1; seed <= 4; seed++) {
			let game = goTo(floor, {}, seed);
			for (let [index, room] of game.rooms.entries()) {
				if (index % 2 === 1) room.foes = room.foes.slice(1);
				let free = stepOutOfRock(room, { x: 90, y: 100 });
				if (index % 3 === 0) room.crystals.push({ ...free, size: 1, time: 3 });
				room.visited = index < 3;
				for (let one of room.fixtures) if (one.kind === "campfire") one.kind = "embers";
				for (let one of room.fixtures) if (one.kind === "chest") one.isOpen = true;
				for (let one of room.world?.fixtures ?? []) if (one.kind === "fallen") one.used = true;
			}
			game.room.visited = true;
			let next = await open(write(game));

			expect(next.place).toBe("floor");
			expect(seen(next.rooms)).toEqual(seen(game.rooms));
			expect(next.describeTrip()).toEqual(game.describeTrip());
		}
	});

	test("remembers the floors above, and they start over on the next trip", async () => {
		let game = goTo(1);
		let foes = game.rooms.flatMap((room) => room.foes).length;
		for (let room of game.rooms) room.foes = [];
		game.travelTo(2);
		let next = await open(write(game));
		next.travelTo(1);
		expect(next.rooms.flatMap((room) => room.foes)).toEqual([]);

		next.travelTo(0);
		expect(next.describeTrip()).toBeNull();
		next.travelTo(1);
		expect(next.rooms.flatMap((room) => room.foes)).toHaveLength(foes);
	});

	test("what was dropped waits at the character's feet until they walk away", async () => {
		let game = goTo(1);
		let boots = plainArmor("boots", "iron", "feet");
		game.progress.bag.items = [boots];
		game.dropItem("boots");
		let next = await open(write(game));
		for (let step = 0; step < 30; step++) next.step(NO_CONTROLS);

		expect(next.progress.bag.items).toEqual([]);
		expect(next.room.fixtures.find(({ kind }) => kind === "loot")?.item).toEqual(boots);
	});

	test("foes that were awake in another room are back at their posts, whole", async () => {
		let game = goTo(1);
		let index = game.rooms.findIndex((room) => room.foes.length > 0);
		let posts = structuredClone(
			game.rooms[index]!.foes.map(({ id, life, x, y }) => ({ id, life, x, y })),
		);
		for (let foe of game.rooms[index]!.foes) {
			Object.assign(foe, { x: 90, y: 90, life: 0.5, action: { kind: "hunt", time: 1 } });
		}
		let next = await open(write(game));

		expect(next.rooms[index]!.foes).toMatchObject(posts);
		expect(next.rooms[index]!.foes.some(isAwake)).toBe(false);
	});

	test("a floor walked yesterday keeps its foes and its open chests", async () => {
		let game = goTo(7);
		let before = seen(game.rooms);
		let chest = game.rooms.flatMap((room) => room.fixtures).find(({ kind }) => kind === "chest");
		if (chest !== undefined) chest.isOpen = true;
		game.progress.day++;
		game.progress.opened = [];
		let next = await open(write(game));

		expect(seen(next.rooms).map(({ foes }) => foes)).toEqual(before.map(({ foes }) => foes));
		expect(seen(next.rooms)).toEqual(seen(game.rooms));
	});

	test("whoever was saved on top of a chest goes on beside it", async () => {
		let game = goTo(9);
		for (let seed = 4; ; seed++) {
			if (game.rooms.some((room) => room.fixtures.some(({ kind }) => kind === "chest"))) break;
			game = goTo(9, {}, seed);
		}
		let room = game.rooms.find(({ fixtures }) => fixtures.some(({ kind }) => kind === "chest"))!;
		let { x, y } = room.fixtures.find(({ kind }) => kind === "chest")!;
		let next = await open(write(game, (trip) => Object.assign(trip, { room: room.id, x, y })));

		expect(next.place).toBe("floor");
		expect(next.current).toBe(room.id);
		expect(isBlocked(next, next.hero)).toBe(false);
		expect(Math.hypot(next.hero.x - x, next.hero.y - y)).toBeLessThan(24);
	});

	test("what came out of another foe is still one of those that leave nothing", async () => {
		let game = goTo(4);
		let room = game.rooms.find(({ foes }) => foes.length > 1)!;
		let [first, second] = room.foes;
		first!.isSpawned = true;
		let next = await open(write(game));
		let again = next.rooms.find(({ id }) => id === room.id)!.foes;
		expect(again.find(({ id }) => id === first!.id)?.isSpawned).toBe(true);
		expect(again.find(({ id }) => id === second!.id)?.isSpawned).toBeUndefined();
	});

	test("an outbreak that came later neither fills the floor nor ends with it", async () => {
		let game = goTo(4);
		let stirring = { id: "late", floor: 4, since: 1, isKnown: false, isPosted: false };
		game.progress.economy.stirrings = [{ ...stirring, kind: "outbreak", species: "bat" }];
		let next = await open(write(game));

		expect(next.progress.economy.stirrings).toHaveLength(1);
		expect(seen(next.rooms)).toEqual(seen(game.rooms));
		expect(isOutbreakHere(next.rooms)).toBe(false);
	});

	test("the dead stay dead in a small save", () => {
		let game = goTo(20);
		for (let room of game.rooms) room.foes = room.foes.slice(1);

		expect(JSON.stringify(game.describeTrip()).length).toBeLessThan(2000);
	});
});

describe("a mission halfway", () => {
	/** A game on the floor of a mission already accepted. */
	function onMission(god: "neith" | "tyr"): Game {
		let progress = readyProgress();
		progress.growth.mission = { state: "taken", tries: 0, god, floor: 4 };
		return goTo(4, { god, deepest: 4, growth: progress.growth });
	}

	/** The rooms with somebody of the mission in them. */
	function dens({ rooms }: Game): number[] {
		return rooms.flatMap(({ foes, id }) =>
			foes.some((foe) => foe.isMission === true) ? [id] : [],
		);
	}

	test("the prey waits in the hiding place it ran to, at the end of the same tracks", async () => {
		let game = onMission("neith");
		let [first] = dens(game);
		tell(game, { kind: "tracked" });
		tell(game, { kind: "escaped" });
		expect(dens(game)).not.toEqual([first]);
		let next = await open(write(game));

		expect(dens(next)).toEqual(dens(game));
		expect(next.tracks).toEqual(game.tracks);
		expect(next.trip.attempt).toEqual({ left: 1, escapes: 1 });
		expect(seen(next.rooms)).toEqual(seen(game.rooms));
	});

	test("the champion of a mission that was lost keeps its strength", async () => {
		let game = onMission("tyr");
		let champion = game.rooms.flatMap(({ foes }) => foes).find(({ isMission }) => isMission)!;
		tell(game, { kind: "fight", isMission: true });
		tell(game, { kind: "fled", isMission: true });
		expect(game.progress.growth.mission.state).toBe("open");
		let next = await open(write(game));
		let [found] = next.rooms
			.flatMap(({ foes }) => foes)
			.filter(({ might }) => might === champion.might);

		expect(found).toMatchObject({ species: champion.species, armor: champion.armor });
	});
});

describe("a trip that cannot be", () => {
	test.each<[string, (trip: SavedTrip) => unknown]>([
		["a room the floor does not have", (trip) => ({ ...trip, room: 99 })],
		["a floor that was never walked", (trip) => ({ ...trip, floor: 2 })],
		[
			"a floor nobody reached",
			(trip) => ({ ...trip, floor: 9, floors: [{ floor: 9, day: 1, rooms: [] }] }),
		],
		["a place inside a wall", (trip) => ({ ...trip, x: 4, y: 4 })],
		["a place out of the room", (trip) => ({ ...trip, x: -900, y: 116 })],
		[
			"loot out of its room",
			(trip) => ({
				...trip,
				floors: [{ floor: 1, day: 1, rooms: [{ id: 0, crystals: [{ x: 9999, y: 0, size: 0 }] }] }],
			}),
		],
		[
			"a crystal of no size",
			(trip) => ({
				...trip,
				floors: [{ floor: 1, day: 1, rooms: [{ id: 0, crystals: [{ x: 90, y: 90, size: 40 }] }] }],
			}),
		],
		["a trip of another shape", () => ({ floor: "three" })],
		["words", () => "somewhere"],
	])("%s: the character wakes at home without what they carried", async (_, change) => {
		let game = goTo(1, { coins: 40 });
		game.carried = 50;
		let next = await open(write(game, change));

		expect(next).toMatchObject({ place: "home", floor: 0, carried: 0 });
		expect(next.progress.coins).toBe(40);
		expect(next.hero.action.kind).toBe("free");
	});

	test("a champion keeps its traits, and one saved before they existed has none", async () => {
		let game = goTo(33);
		let room = game.rooms.find(({ world }) => world?.kind === "champion")!;
		let [champion] = room.foes;
		expect(champion?.traits).toHaveLength(2);
		champion!.traits = ["burst", "call"];
		room.foes = [champion!, createFoe(90, "skeleton", { x: 160, y: 120 })];
		let foesIn = (one: Game) => one.rooms[room.id]!.foes;

		let after = await open(write(game));
		expect(foesIn(after).map(({ traits }) => traits)).toEqual([["burst", "call"], undefined]);
		expect(mindOf(foesIn(after)[0]!).whole).toBe(champion!.life);

		let before = await open(
			write(game, (trip) => {
				for (let { foes = [] } of trip.floors.flatMap(({ rooms }) => rooms)) {
					for (let foe of foes) delete foe.traits;
				}
				return trip;
			}),
		);
		expect(foesIn(before)).toHaveLength(2);
		expect(foesIn(before).some(({ traits }) => traits !== undefined)).toBe(false);
	});

	test("a save from before trips were kept wakes at home", async () => {
		let next = await open(write(goTo(1), () => undefined));

		expect(next.place).toBe("home");
	});
});

describe("the moment to save", () => {
	test("is any in the town, and on a floor one without foes awake or a blow halfway", () => {
		let game = new Game(3, { ...readyProgress(), god: "tyr" });
		expect(game.unsavable).toBeNull();
		game.travelTo(1);
		expect(game.unsavable).toBeNull();

		standIn(game, 1);
		let foe = createFoe(1, "skeleton", { x: 60, y: 120 });
		game.room.foes = [foe];
		expect(game.unsavable).toBeNull();
		game.alert();
		expect(game.unsavable).toBe("fight");

		game.room.foes = [];
		game.hero.action = { kind: "drink", time: 0, potion: "potion" };
		expect(game.unsavable).toBe("busy");
	});
});

describe("a boss in a saved trip", () => {
	test("from before the life bars, with others that came, gets its whole bar and its new armor", async () => {
		let game = goTo(14);
		let id = game.rooms.findIndex(({ foes }) => foes.some(({ species }) => hasBar(species)));
		let fresh = game.rooms[id]!.foes.find(({ species }) => hasBar(species))!;
		let stored = write(game, (trip) => {
			let { might, rare, species, strong, x, y } = fresh;
			let old = { id: fresh.id, species, x, y, strong, rare, might, protection: 3.4, life: 3 };
			let late = { ...old, id: 90, species: "bat", protection: 0, life: 1 };
			return { ...trip, floors: [{ floor: 14, day: 1, rooms: [{ id, foes: [old, late] }] }] };
		});
		let opened = await open(stored);
		let boss = opened.rooms[id]!.foes.find(({ species }) => hasBar(species))!;

		expect(opened.rooms[id]!.foes).toHaveLength(2);
		expect(barOf(boss)).toBe(1);
		expect(boss.life).toBe(fresh.life);
		expect(boss.armor.protection).toBe(fresh.armor.protection);
	});

	test("changes at half to the same way of fighting it had, after some hits", async () => {
		let bosses = [{ floor: 14, day: 1 }];
		let seconds = [3, 4, 5, 6, 7, 8].map(async (seed) => {
			let world = { ...newWorld({ seed, run: "run" }), bosses };
			let game = goTo(14, { day: 9, world }, seed);
			let room = game.rooms.find(({ foes }) => foes.some(({ species }) => hasBar(species)))!;
			let boss = room.foes.find(({ species }) => hasBar(species))!;
			boss.life *= 0.7;
			room.foes.push(createFoe(90, "bat", { x: 160, y: 120 }));
			let again = (await open(write(game))).rooms[room.id]!.foes;
			let same = again.find(({ species }) => hasBar(species))!;
			expect(barOf(same)).toBe(1);
			expect(mindOf(same).second).toBe(mindOf(boss).second);
			return mindOf(same).second;
		});
		expect(new Set(await Promise.all(seconds)).size).toBe(2);
	});
});

test("the rooms walked on a trip are known on the next one, and the rest are still to be found", () => {
	let game = goTo(2);
	for (let room of game.rooms.slice(0, 3)) room.visited = true;
	game.recall();
	expect(game.progress.world.maps).toEqual([{ floor: 2, rooms: [0, 1, 2] }]);

	game.travelTo(2);
	expect(game.rooms.map(({ known = false }) => known)).toEqual(game.rooms.map(({ id }) => id < 3));
	expect(game.rooms[1]!.visited).toBe(false);
});

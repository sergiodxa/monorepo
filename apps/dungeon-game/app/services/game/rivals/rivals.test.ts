/**
 * The rivals played through the engine: what the foe that beats the character takes, where it waits, how
 * it grows, and that what it holds is always in one place alone, also after leaving and coming back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { Stirring } from "../economy/state";
import type { Durable, Foe, FoeSpecies, GameEvent, Progress } from "../types";

import en from "../../../../resources/locales/en";
import es from "../../../../resources/locales/es";
import { createFight, run } from "../../../test/foes";
import { growthAt, readyProgress } from "../../../test/game";
import { ScriptedPlayer } from "../../../test/scripted-player";
import { BAGS, CRYSTAL_VALUES, DAY } from "../balance";
import { newEconomy } from "../economy/state";
import { Game, NO_CONTROLS } from "../engine";
import { GUARDS } from "../foes/bosses";
import { createFoe } from "../foes/create";
import { plainShield, plainWeapon } from "../gear";
import { missionRooms } from "../growing";
import { DEFAULT_LOOK } from "../look";
import { readSave, SAVE_VERSION } from "../save";
import { SPECIES } from "../types";

import type { Rank, Rival } from "./state";

import { RIVALS } from "./balance";
import { nameFor, oldNameFor } from "./names";
import { raiseRival } from "./rivals";
import { canBeRival, nothing } from "./state";
import { placeOf, settleTitles, titleFor, TITLES } from "./titles";

/** The floor of these tests. */
const FLOOR = 3;

/** The most valuable piece of the bags of these tests. */
const BEST: Durable = plainWeapon("best", "steel", "long-sword");

/** What the bags of these tests hold, the best neither first nor last. */
const HELD: ReadonlyArray<Durable> = [
	plainShield("wood", "wood"),
	BEST,
	plainWeapon("iron", "iron", "long-sword"),
];

/** A game whose character has come down to a floor with a full bag. */
function goDown(change: Partial<Progress> = {}, { floor = FLOOR, seed = 3 } = {}): Game {
	let progress = { ...readyProgress(), growth: growthAt(9), ...change };
	if (change.bag === undefined)
		progress.bag = { ...progress.bag, items: structuredClone([...HELD]) };
	let game = new Game(seed, progress);
	game.travelTo(floor);
	return game;
}

/** A common fight of the floor, as far from the entrance as the first one there is. */
function fightRoom(game: Game): number {
	return game.rooms.find(({ foes, id }) => id > 0 && foes.some((foe) => canBeRival(foe.species)))!
		.id;
}

/** Plays until something happens, and answers it with everything before it. */
function until(game: Game, kind: GameEvent["kind"], seconds = 30): GameEvent {
	for (let time = 0; time < seconds; time += 1 / 60) {
		game.step(NO_CONTROLS);
		let found = game.takeEvents().find((event) => event.kind === kind);
		if (found !== undefined) return found;
	}
	throw new Error(`${kind} never happened`);
}

/** A skeleton alone in the first common fight of the floor, with the character there too. */
function commonFoe(game: Game): Foe {
	game.current = fightRoom(game);
	let foe = createFoe(90, "skeleton", { x: 160, y: 100 }, { floor: game.floor });
	game.room.foes = [foe];
	return foe;
}

/** Has a foe beat a character who stands still with a single wound left. */
function fall(game: Game, foe = commonFoe(game)): void {
	game.room.visited = true;
	foe.action = { kind: "hunt", time: 0 };
	Object.assign(game.hero, { x: foe.x, y: foe.y + 20, wounds: 2, facing: "down" });
	for (let time = 0; time < 30 && game.hero.action.kind !== "fallen"; time += 1 / 60) {
		game.step(NO_CONTROLS);
	}
	expect(game.hero.action.kind).toBe("fallen");
}

/** Has a foe beat the character and waits for the rescue, after a night when others go through the bags. */
function lose(game: Game, foe?: Foe): GameEvent {
	fall(game, foe);
	return until(game, "rescued");
}

/** Where the rivals of a floor are: their rooms. */
function roomsWith(game: Game): number[] {
	return game.rooms
		.filter(({ foes }) => foes.some(({ rival }) => rival !== undefined))
		.map(({ id }) => id);
}

/** Stands the character in the room of the only rival of the floor, and answers it. */
function face(game: Game): Foe {
	game.current = roomsWith(game)[0]!;
	game.room.visited = true;
	let foe = game.room.foes.find(({ rival }) => rival !== undefined)!;
	Object.assign(game.hero, { x: foe.x, y: foe.y + 40, wounds: 0 });
	return foe;
}

/** Hits a foe with clean blows until it falls. */
function beat(game: Game, foe: Foe): void {
	for (let i = 0; i < 200 && game.room.foes.includes(foe); i++) {
		foe.armor.condition = 0;
		game.strikeFoe(foe, { power: 50, direction: { x: 0, y: 1 } });
	}
	expect(game.room.foes).not.toContain(foe);
}

/** The game that opens from the save of another. */
async function reopen(game: Game): Promise<Game> {
	let { progress, seed } = game;
	let trip = game.place === "floor" ? game.describeTrip() : null;
	let read = await readSave(
		JSON.stringify({ version: SAVE_VERSION, seed, look: DEFAULT_LOOK, progress, trip }),
	);
	if (!isSuccess(read)) throw read.error;
	return new Game(seed, read.data.progress, { trip: read.data.trip });
}

/** Every place a piece of these tests is in, which has to be a single one for each. */
function placesOf(game: Game): string[] {
	let { bag, bags, market, rivals } = game.progress;
	let ground = game.rooms.flatMap(({ fixtures }) => fixtures.flatMap(({ item }) => item ?? []));
	return [
		...bag.items.map(({ id }) => `bag ${id}`),
		...bags.flatMap(({ items }) => items.map(({ id }) => `lost ${id}`)),
		...rivals.waiting.flatMap(({ holds }) => holds.items.map(({ id }) => `rival ${id}`)),
		...market.found.map(({ id }) => `market ${id}`),
		...ground.map(({ id }) => `ground ${id}`),
	]
		.filter((place) => HELD.some(({ id }) => place.endsWith(` ${id}`)))
		.sort();
}

/** A rival waiting somewhere, as a playthrough keeps it. */
function rivalAt(change: Partial<Rival> = {}): Rival {
	return {
		id: "rival-1",
		name: "Test",
		species: "skeleton",
		floor: FLOOR,
		room: 2,
		x: 160,
		y: 120,
		rank: 1,
		traits: [],
		holds: { ...nothing(), items: [structuredClone(BEST)] },
		...change,
	};
}

/** The rivals of a playthrough with these waiting. */
function waiting(...all: Rival[]): Pick<Progress, "rivals"> {
	return { rivals: { made: all.length, waiting: all } };
}

describe("the foe that beats the character", () => {
	test("stays with a name and the best piece, and the rest waits in the bag", () => {
		let game = goDown();
		fall(game);
		let places = placesOf(game);
		let { rival } = until(game, "rescued");
		let [stays] = game.progress.rivals.waiting;

		expect(stays).toMatchObject({ floor: FLOOR, rank: 1, species: "skeleton", traits: [] });
		expect(stays!.name).not.toBe("");
		expect(rival).toMatchObject({ name: stays!.name, floor: FLOOR, holds: { items: [BEST] } });
		expect(places).toEqual(["lost iron", "lost wood", "rival best"]);
		expect(placesOf(game)).toContain("rival best");
	});

	test("takes a part of the crystals when the bag has no equipment", () => {
		let game = goDown({ bag: { ...readyProgress().bag, items: [] } });
		Object.assign(game, { carried: 100, shards: 10 });
		fall(game);
		let { bags, rivals } = game.progress;
		let { holds } = rivals.waiting[0]!;

		expect(holds.items).toEqual([]);
		expect(holds.count).toBe(5);
		expect(holds.count + bags[0]!.count).toBe(10);
		expect(holds.crystals + bags[0]!.crystals).toBe(100);
	});

	test("leaves nobody behind when there was nothing to take", () => {
		let game = goDown({ bag: { ...readyProgress().bag, items: [] } });
		expect(lose(game).rival).toBeUndefined();
		expect(game.progress.rivals).toEqual({ made: 0, waiting: [] });
	});

	test("an archer stays for the arrow that finished the character", () => {
		let game = goDown();
		game.current = fightRoom(game);
		let archer = createFoe(90, "archer", { x: 160, y: 80 }, { floor: FLOOR });
		game.room.foes = [archer];
		lose(game, archer);
		expect(game.progress.rivals.waiting).toMatchObject([{ species: "archer" }]);
	});

	test("nobody stays for a trap, a foe that has already fallen or a single life", () => {
		let direction = { x: 0, y: 1 };
		let trapped = goDown();
		trapped.hero.wounds = 2;
		trapped.strikeHero({ power: 1e9, direction, by: { by: "trap", trap: "spikes" } });
		expect(until(trapped, "rescued").rival).toBeUndefined();

		let avenged = goDown();
		avenged.hero.wounds = 2;
		let by = {
			by: "foe",
			id: 99,
			species: "archer",
			strong: false,
			rare: false,
			isChampion: false,
		};
		avenged.strikeHero({ power: 1e9, direction, by: by as never });
		expect(until(avenged, "rescued").rival).toBeUndefined();

		let single = goDown();
		single.progress.world.hardcore = true;
		single.current = fightRoom(single);
		single.hero.wounds = 2;
		let foe = createFoe(90, "skeleton", { x: 160, y: 100 }, { floor: FLOOR });
		single.room.foes = [foe];
		single.strikeHero({
			power: 1e9,
			direction,
			by: { ...by, id: 90, species: "skeleton" } as never,
		});
		run(single, 1);
		expect(single.hero.wounds).toBe(3);

		for (let { progress } of [trapped, avenged, single])
			expect(progress.rivals.waiting).toEqual([]);
	});

	test("bosses and wanderers never stay", () => {
		let never = SPECIES.filter((species) => !canBeRival(species));
		expect(never).toContain("bellringer");
		expect(never).toContain("arachne");
		expect(never).toContain("forerunner");
		expect(canBeRival("skeleton")).toBe(true);
	});
});

describe("losing to it again", () => {
	test("makes it stronger up to the last rank, taking something else each time until then", () => {
		let game = goDown();
		lose(game);
		let taken = [["best"], ["best", "iron"], ["best", "iron", "wood"], ["best", "iron", "wood"]];
		for (let [index, ids] of taken.entries()) {
			let [rival] = game.progress.rivals.waiting;
			expect(rival!.rank).toBe(Math.min(3, index + 1));
			expect(rival!.holds.items.map(({ id }) => id)).toEqual(ids);
			let left = HELD.filter(({ id }) => !ids.includes(id));
			game.progress.bags = [];
			game.progress.bag.items = structuredClone(left);
			game.travelTo(FLOOR);
			lose(game, face(game));
		}
		expect(game.progress.rivals.waiting).toHaveLength(1);
	});

	test("takes nothing more at the last rank", () => {
		let game = goDown(waiting(rivalAt({ rank: 3, holds: nothing() })));
		fall(game, face(game));
		expect(placesOf(game)).toEqual(["lost best", "lost iron", "lost wood"]);
		expect(until(game, "rescued").rival).toMatchObject({ rank: 3, holds: nothing() });
	});
});

test("a fourth rival sends the oldest away, and what it held stays where it was", () => {
	let old = (number: number) =>
		rivalAt({
			id: `rival-${number}`,
			floor: number + 5,
			holds: { crystals: 9, count: 2, items: [] },
		});
	let game = goDown(waiting(old(1), old(2), old(3)));
	fall(game);
	let { bags, rivals } = game.progress;

	expect(rivals.waiting.map(({ id }) => id)).toEqual(["rival-2", "rival-3", "rival-4"]);
	expect(bags.find(({ floor }) => floor === 6)).toMatchObject({ room: 2, crystals: 9, count: 2 });
	expect(until(game, "rescued").rival!.gone).toMatchObject({ floor: 6 });
});

describe("where it waits", () => {
	test("near where the character fell, away from the way down, on every trip", () => {
		for (let seed = 1; seed <= 15; seed++) {
			let game = goDown({}, { seed });
			lose(game);
			for (let trip = 0; trip < 2; trip++) {
				game.travelTo(FLOOR);
				let rooms = roomsWith(game);
				expect(rooms).toHaveLength(1);
				expect(rooms).not.toContain(0);
				let { fixtures, foes, world } = game.rooms[rooms[0]!]!;
				expect(foes.every(({ rare, rival }) => rare || rival !== undefined)).toBe(true);
				expect(world?.shut ?? false).toBe(false);
				expect(["champion", "boss"]).not.toContain(world?.kind);
				expect(fixtures.map(({ kind }) => kind)).not.toContain("stairs-down");
				game.travelTo(0);
			}
		}
	});

	test("three on one floor have a room each, apart from the mission and the wanderer", () => {
		let stirrings: Stirring[] = [
			{
				id: "wanderer-7",
				kind: "wanderer",
				floor: 5,
				species: "bellringer",
				since: 7,
				isKnown: true,
				isPosted: false,
			},
		];
		let species: FoeSpecies[] = ["skeleton", "bat", "guard"];
		let rivals = species.map((one, index) =>
			rivalAt({ id: `rival-${index}`, species: one, floor: 5, room: 1 }),
		);
		for (let seed = 1; seed <= 10; seed++) {
			let economy = { ...newEconomy(), stirrings };
			let game = goDown({ day: 7, economy, ...waiting(...rivals) }, { floor: 5, seed });
			let rooms = roomsWith(game);
			expect(rooms).toHaveLength(3);
			let mission = missionRooms(seed, game.progress, game);
			for (let id of rooms) {
				expect([...mission]).not.toContain(id);
				expect(game.rooms[id]!.foes.map((foe) => foe.species)).not.toContain("bellringer");
			}
		}
	});

	test("an outbreak ends without it, and does not take it away", () => {
		let outbreak: Stirring = {
			id: "outbreak-1",
			kind: "outbreak",
			floor: FLOOR,
			species: "bat",
			since: 1,
			isKnown: true,
			isPosted: false,
		};
		let economy = { ...newEconomy(), stirrings: [outbreak] };
		let game = goDown({ economy, ...waiting(rivalAt()) });
		expect(roomsWith(game)).toHaveLength(1);
		for (let room of game.rooms) {
			game.current = room.id;
			for (let foe of room.foes.filter(({ rival }) => rival === undefined)) beat(game, foe);
		}
		expect(game.takeEvents().map(({ kind }) => kind)).toContain("contained");
		expect(roomsWith(game)).toHaveLength(1);
	});
});

describe("meeting it again", () => {
	test("has a moment of its own once for each trip", () => {
		let game = goDown(waiting(rivalAt()));
		let foe = face(game);
		let { rival } = until(game, "rival-met");
		expect(rival).toMatchObject({ name: "Test", rank: 1, holds: { items: [BEST] } });
		expect(foe.action.kind).toBe("rest");
		foe.action = { kind: "idle", time: 0 };
		expect(run(game, 2)).not.toContain("rival-met");
	});

	test("beating it gives back what it took, with a gem and a larger crystal", () => {
		let game = goDown({ bag: { ...readyProgress().bag, items: [] }, ...waiting(rivalAt()) });
		let foe = face(game);
		let strong = createFoe(90, "skeleton", foe, { floor: FLOOR, strong: true });
		beat(game, foe);
		let { progress, room } = game;
		let largest = Math.max(...room.crystals.map(({ size }) => size));
		expect(progress.rivals.waiting).toEqual([]);
		expect(placesOf(game)).toEqual(["bag best"]);
		expect(room.fixtures.flatMap(({ item }) => item ?? []).map(({ type }) => type)).toContain(
			"gem",
		);
		expect(game.takeEvents().map(({ kind }) => kind)).toContain("rival-beaten");
		room.foes.push(strong);
		room.crystals = [];
		beat(game, strong);
		expect(largest).toBeGreaterThan(room.crystals[0]!.size);
		expect(largest).toBeLessThan(CRYSTAL_VALUES.length);
	});

	test("what does not fit waits in a bag at the character's feet", () => {
		let full = Array.from({ length: BAGS.basic.slots }, (_, index) =>
			plainShield(`full-${index}`, "wood"),
		);
		let game = goDown({
			bag: { ...readyProgress().bag, items: full },
			...waiting(rivalAt()),
		});
		beat(game, face(game));
		expect(placesOf(game)).toEqual(["lost best"]);
		let { x, y } = game.hero;
		expect(game.room.fixtures.filter(({ kind }) => kind === "bag")).toMatchObject([{ x, y }]);
	});
});

describe("what it holds is in one place", () => {
	test("whatever is saved: at home, on the floor before it, and after beating it", async () => {
		let game = goDown();
		expect(placesOf(await reopen(game))).toEqual(["bag best", "bag iron", "bag wood"]);
		lose(game);
		let held = placesOf(game);
		expect(held).toContain("rival best");
		expect(held.filter((place) => place.endsWith("best"))).toHaveLength(1);
		let next = await reopen(game);
		expect(placesOf(next)).toEqual(held);
		next.travelTo(FLOOR);
		let [room] = roomsWith(next);
		face(next);
		next = await reopen(next);
		expect(placesOf(next)).toEqual(held);
		expect(roomsWith(next)).toEqual([room]);

		let foe = face(next);
		expect(foe.life).toBe(RIVALS.ranks[0]!.life.near);
		beat(next, foe);
		next = await reopen(next);
		expect(placesOf(next)).toEqual(
			held.map((place) => (place === "rival best" ? "bag best" : place)).sort(),
		);
		expect(roomsWith(next)).toEqual([]);
		next.travelTo(0);
		next.travelTo(FLOOR);
		expect(roomsWith(next)).toEqual([]);
	});

	test("a rival that woke up and moved is the same one after a save", async () => {
		let game = goDown(waiting(rivalAt({ rank: 2 })));
		let foe = face(game);
		run(game, 1.5);
		let next = await reopen(game);
		let [again] = next.room.foes.filter(({ rival }) => rival === foe.rival);
		expect(again).toMatchObject({ life: RIVALS.ranks[1]!.life.near, might: foe.might });
	});

	test("a saved trip with a rival the playthrough does not know goes on without it", async () => {
		let game = goDown(waiting(rivalAt()));
		face(game).x += 4;
		let { progress, seed } = game;
		let trip = game.describeTrip();
		let read = await readSave(
			JSON.stringify({
				version: SAVE_VERSION,
				seed,
				look: DEFAULT_LOOK,
				progress: { ...progress, ...waiting() },
				trip,
			}),
		);
		if (!isSuccess(read)) throw read.error;
		let next = new Game(seed, read.data.progress, { trip: read.data.trip });
		expect(next.place).toBe("floor");
		expect(roomsWith(next)).toEqual([]);
	});

	test("other adventurers never bring back or sell it", () => {
		let game = goDown(waiting(rivalAt()));
		game.travelTo(0);
		for (let day = 0; day < 4; day++) {
			game.progress.time = DAY.begins - 0.0001;
			run(game, 0.1);
		}
		expect(placesOf(game)).toContain("rival best");
		expect(game.progress.market.found.map(({ id }) => id)).not.toContain("best");
	});
});

test("a name is the same for the same seed and never one that is already waiting", () => {
	let game = goDown();
	lose(game);
	let twin = goDown();
	lose(twin);
	expect(twin.progress.rivals).toEqual(game.progress.rivals);
	let taken: string[] = [];
	let random = { pick: <T>(all: ReadonlyArray<T>): T => all[0]! };
	for (let i = 0; i < 3; i++) taken.push(nameFor(random as never, "skeleton", taken));
	expect(new Set(taken).size).toBe(3);
});

describe.each([1, 61])("a rival on floor %i", (floor) => {
	test.each([
		[1, 0.9],
		[2, 0.85],
		[3, 0.8],
	] as const)(
		"of rank %i is a longer fight than a strong foe, and can be won",
		(rank: Rank, least: number) => {
			let fights = SPECIES.filter(canBeRival).flatMap((species) =>
				[1, 2, 3, 4].map((seed) => {
					let game = createFight([species], { floor, seed });
					let [foe] = game.room.foes;
					let { species: kind } = foe!;
					game.room.foes = [raiseRival(rivalAt({ floor, rank, species: kind }), 1, foe!)];
					let player = new ScriptedPlayer(game, seed);
					return { won: player.fight(90), seconds: player.time };
				}),
			);
			let seconds = fights.reduce((sum, one) => sum + one.seconds, 0) / fights.length;
			expect(fights.filter(({ won }) => won).length / fights.length).toBeGreaterThanOrEqual(least);
			expect(seconds).toBeGreaterThan(5);
			expect(seconds).toBeLessThan(20);
		},
		300_000,
	);
});

describe("the titles", () => {
	/** A rival with a rank, waiting on the floor of these tests, that has never had a title. */
	function untitled(rank: Rank, change: Partial<Rival> = {}): Rival {
		return {
			id: "rival-1",
			name: "Morgrat",
			species: "skeleton",
			floor: FLOOR,
			room: 1,
			x: 160,
			y: 100,
			rank,
			traits: [],
			holds: { crystals: 0, count: 0, items: [BEST] },
			...change,
		};
	}

	test("come with the second defeat and grow with the third, and stay from then on", async () => {
		let game = goDown();
		expect(lose(game).rival).toMatchObject({ rank: 1, title: undefined });
		let [rival] = game.progress.rivals.waiting;
		expect(rival!.title).toBeUndefined();

		let told: (string | undefined)[] = [];
		for (let step of ["second", "third"]) {
			game.progress.bag.items = structuredClone([...HELD]);
			game.travelTo(FLOOR);
			let news = lose(game, face(game)).rival!;
			expect(news.hasGrown).toBe(true);
			expect(news.title).toEqual(rival!.title);
			expect(rival!.title!.id).toMatch(new RegExp(`^${step}\\.`));
			told.push(rival!.title!.id);
		}
		expect(new Set(told).size).toBe(2);

		game.progress.god = "loki";
		game.progress.bag.items = structuredClone([...HELD]);
		game.travelTo(FLOOR);
		let last = lose(game, face(game)).rival!;
		expect(last.hasGrown).toBeUndefined();
		expect(last.title!.id).toBe(told[1]);
		expect((await reopen(game)).progress.rivals.waiting[0]!.title).toEqual(last.title);
	});

	test("tell only what is true", () => {
		let seen = new Set<string>();
		for (let seed = 0; seed < 200; seed++) {
			for (let rank of [2, 3] as Rank[]) {
				let progress = { ...readyProgress(), god: null };
				let title = titleFor(seed, progress, untitled(rank))!;
				seen.add(title.id);
				expect(title.god).toBeUndefined();
				if (title.goods !== undefined) expect(title.goods).toBe("weapon");
				if (title.place !== undefined) expect(title.place).toBe(placeOf(seed, FLOOR, progress));
				let faithful = titleFor(seed, { ...progress, god: "tyr" }, untitled(rank))!;
				seen.add(faithful.id);
				if (faithful.god !== undefined) expect(faithful.god).toBe("tyr");
				expect(titleFor(seed, progress, untitled(rank))).toEqual(title);
			}
		}
		expect(seen.size).toBe(TITLES.second.length + TITLES.third.length);
	});

	test("are never the same for two rivals that wait", () => {
		for (let seed = 0; seed < 60; seed++) {
			let progress = readyProgress();
			let waiting = [1, 2, 3].map((number) => untitled(2, { id: `rival-${number}` }));
			progress.rivals = { made: 3, waiting };
			settleTitles(seed, progress);
			expect(new Set(waiting.map(({ title }) => title!.id)).size).toBe(3);
		}
	});

	test("are other than the ones of the foes that fell last", () => {
		for (let seed = 0; seed < 60; seed++) {
			let progress = readyProgress();
			let told: string[] = [];
			for (let number = 1; number <= 7; number++) {
				let title = titleFor(seed, progress, untitled(2, { id: `rival-${number}` }))!;
				expect(told.slice(-4)).not.toContain(title.id);
				told.push(title.id);
				let fall = {
					kind: "rival",
					name: "Morgrat",
					species: "wolf",
					floor: FLOOR,
					wins: 2,
				} as const;
				progress.bestiary.fallen.unshift({ ...fall, title, day: number });
			}
		}
	});

	test("are given to the rivals saved before there were any, by their rank", async () => {
		let progress = readyProgress();
		let waiting = ([1, 2, 3] as Rank[]).map((rank) => untitled(rank, { id: `rival-${rank}` }));
		progress.rivals = { made: 3, waiting };
		let game = new Game(3, readyProgress());
		game.progress.rivals = progress.rivals;
		let read = await reopen(game);
		let [one, two, three] = read.progress.rivals.waiting.map(({ title }) => title?.id);
		expect(one).toBeUndefined();
		expect(two).toMatch(/^second\./);
		expect(three).toMatch(/^third\./);
		let again = await reopen(read);
		expect(again.progress.rivals).toEqual(read.progress.rivals);
	});

	test("change nothing of the fight", () => {
		let rival = untitled(3);
		let plain = raiseRival(rival, 1, { x: 1, y: 1 });
		let titled = raiseRival({ ...rival, title: { id: "third.undefeated" } }, 1, { x: 1, y: 1 });
		expect(titled).toEqual(plain);
	});
});

test("no foe is ever given the name of a boss", () => {
	let bosses = [en, es].flatMap(({ economy }) => GUARDS.map((id) => economy.species[id].one));
	expect(new Set(bosses).size).toBeGreaterThanOrEqual(GUARDS.length);
	for (let species of ["skeleton", "wolf", "spider", "goblin", "sprite", "golem"] as const) {
		let taken: string[] = [];
		while (taken.length < 120) taken.push(nameFor(createRandom(1), species, taken));
		expect(new Set(taken).size).toBe(120);
		expect(taken.filter((name) => bosses.includes(name))).toEqual([]);
		let old = Array.from({ length: 120 }, (_, floor) =>
			oldNameFor(createRandom(1), species, floor),
		);
		expect(new Set(old).size).toBe(120);
		expect(old.filter((name) => [...bosses, ...taken].includes(name))).toEqual([]);
	}
});

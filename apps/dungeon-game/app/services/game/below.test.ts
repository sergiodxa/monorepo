/**
 * The dungeon played with its buttons: what each stratum does, traps, doors that shut, bosses, cities,
 * whoever is met on the way, the door of the Abyss, and an only life.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { goHome, startGame, growthAt, readyProgress } from "../../test/game";

import type { Game } from "./engine";
import type { Controls, Foe, GameEvent, Progress, Vector } from "./types";
import type { RoomWorld, WorldFixture } from "./world/types";

import { CRYSTAL_PRICE, DAY, FIXED_STEP, PRICES_BELOW, WOUNDS } from "./balance";
import { NO_CONTROLS } from "./engine";
import { buildTiles, createFoe, endOf, isDoorway, isShut, isSolid } from "./floor";
import { isBoss } from "./foes/bosses";
import { handIn, jobsToday } from "./jobs";
import { sellCrystals } from "./trade";
import { newWorld, visitCity } from "./world/memory";
import { fragmentsOn } from "./world/story";
import { spikesAt } from "./world/traps";

/** A game with everything a trip needs, already on a floor. */
function goTo(floor: number, change: Partial<Progress> = {}, seed = 3): Game {
	let game = startGame(seed, {
		...readyProgress(),
		coins: 1_000_000,
		growth: growthAt(9),
		...change,
	});
	game.travelTo(floor);
	return game;
}

/** Runs the game for some seconds with the same buttons held, and answers what happened. */
function hold(game: Game, controls: Partial<Controls>, seconds: number): GameEvent[] {
	for (let time = 0; time < seconds; time += FIXED_STEP) game.step({ ...NO_CONTROLS, ...controls });
	return game.takeEvents();
}

/** The names of what happened. */
function kinds(events: GameEvent[]): GameEvent["kind"][] {
	return events.map(({ kind }) => kind);
}

/** Lets go of the buttons and presses the one that uses things. */
function press(game: Game): GameEvent["kind"][] {
	hold(game, {}, 0.02);
	return kinds(hold(game, { dodge: true }, 0.01));
}

/** Stands beside something of the world and uses it. */
function visit(game: Game, kind: WorldFixture["kind"]): GameEvent["kind"][] {
	let service = game.services.find((one) => one.kind === kind);
	expect(service, `a ${kind} here`).toBeDefined();
	Object.assign(game.hero, { x: service!.x, y: service!.y + 18 });
	hold(game, {}, 0.02);
	expect(game.nearby()).toMatchObject({ kind });
	return press(game);
}

/** Changes the ground, the rules or anything else of the room the character is in. */
function shape(game: Game, change: Partial<RoomWorld>): void {
	Object.assign(game.room.world!, change);
	game.room.tiles = game.room.tiles.map((row) => row.replaceAll("o", "."));
}

/** Rows of the same ground for a whole room. */
function covered(ground: string): string[] {
	return Array.from({ length: 12 }, () => ground.repeat(20));
}

/** Goes to the last room of the floor, in its middle. */
function goToEnd(game: Game, at: Vector = { x: 160, y: 150 }): void {
	game.current = endOf(game.rooms);
	Object.assign(game.hero, at);
	game.takeEvents();
}

/** Leaves a foe with one hit left and strikes it. */
function finish(game: Game, foe: Foe): void {
	foe.life = 0.01;
	foe.shield = null;
	foe.armor.protection = 0;
	foe.action = { kind: "hunt", time: 0 };
	game.strikeFoe(foe, { power: 1000, direction: { x: 1, y: 0 } });
}

describe("floors", () => {
	test("the same playthrough finds the same floors again", () => {
		let [one, other] = [goTo(12), goTo(12)];

		expect(one.rooms).toEqual(other.rooms);
		expect(one.rooms.every(({ world }) => world !== undefined)).toBe(true);
	});

	test.each([
		["safe", true],
		["camp", true],
		["city", true],
		["combat", false],
	] as const)("running in a room of the kind %s costs nothing: %s", (kind, isFree) => {
		let game = goTo(12);
		goToEnd(game);
		shape(game, { kind, rules: [], ground: covered(".") });
		game.room.foes = [];
		game.hero.stamina = game.effects.stamina;
		hold(game, { move: { x: 1, y: 0 }, run: true }, 0.3);
		expect(game.running).toBe(true);
		expect(game.hero.stamina === game.effects.stamina).toBe(isFree);
	});

	test("a city is arrived at by its near stairs, remembered, and left by the far ones", () => {
		let game = goTo(15);
		expect(game.progress.world.cities).toEqual([15]);
		expect(game.room.world?.kind).toBe("city");
		expect(isSolid(game.room, game.hero.x, game.hero.y)).toBe(false);

		let down = game.room.fixtures.find(({ kind }) => kind === "stairs-down")!;
		Object.assign(game.hero, { x: down.x, y: down.y + 16 });
		press(game);
		expect(game.floor).toBe(16);
		hold(game, {}, 0.5);
		let up = game.room.fixtures.find(({ kind }) => kind === "stairs-up")!;
		Object.assign(game.hero, { x: up.x, y: up.y + 16 });
		press(game);
		expect(game.floor).toBe(15);
		expect(game.hero.x).toBeGreaterThan(400);
		expect(isSolid(game.room, game.hero.x, game.hero.y)).toBe(false);
	});
});

describe("what a place does", () => {
	test("water holds the feet back, and the cold the breath", () => {
		let game = goTo(20);
		shape(game, { kind: "combat", rules: [], ground: covered("."), harshness: 1 });
		let dry = game.effects;

		shape(game, { ground: covered("~") });
		expect(game.effects.speed).toBeLessThan(dry.speed * 0.7);
		shape(game, { ground: covered("."), rules: ["frozen"] });
		expect(game.effects.recovery).toBeCloseTo(dry.recovery * 0.5);
	});

	test("spores poison whoever stands on them, by how harsh the place is, and say so once", () => {
		let game = goTo(20);
		shape(game, { kind: "combat", rules: [], ground: covered("%"), harshness: 0.5 });
		let events = kinds(hold(game, {}, 1));

		expect(events.filter((kind) => kind === "spores")).toHaveLength(1);
		expect(game.hero.venom).toBe(13);
		shape(game, { ground: covered(".") });
		hold(game, {}, 3.2);
		expect(game.hero.poisoned).toBe(0);
	});

	test("the stronger of two poisons is the one felt", () => {
		let game = goTo(20);
		shape(game, { kind: "combat", rules: [], ground: covered("%"), harshness: 0.1 });
		game.strikeHero({ power: 0.1, direction: { x: 0, y: 1 }, effects: { poison: 4 } });
		hold(game, {}, 0.1);

		expect(game.hero.venom).toBe(16);
	});

	test("each rise of the spikes hits once, and whoever flies is over them", () => {
		let game = goTo(20);
		shape(game, { kind: "hazard", rules: [], ground: covered("^"), slits: [], shut: false });
		let walker = createFoe(1, "skeleton", { x: 60, y: 90 }, { floor: 20 });
		let flyer = createFoe(2, "bat", { x: 250, y: 150 }, { floor: 20 });
		for (let foe of [walker, flyer])
			foe.action = { kind: "stagger", time: 0, length: 60, push: { x: 0, y: 0 } };
		game.room.foes = [walker, flyer];
		game.progress.gear.body = null;
		let events = [];
		let clock = game.clock;
		while (spikesAt(game.room, clock) !== "up") {
			expect(game.hero.wounds).toBe(0);
			events.push(...hold(game, {}, 0.01));
			clock = game.clock;
		}
		while (spikesAt(game.room, game.clock) === "up") events.push(...hold(game, {}, 0.01));

		expect(kinds(events).filter((kind) => kind === "wounded")).toHaveLength(1);
		expect(walker.armor.condition < 1 || walker.life < 1).toBe(true);
		expect({ armor: flyer.armor.condition, life: flyer.life }).toEqual({ armor: 1, life: 1 });
	});

	test("the arrow of a slit hits the foe in its way", () => {
		let game = goTo(20);
		let slits = [{ x: 16, y: 120, towards: 1, offset: 0 }] as const;
		shape(game, {
			kind: "hazard",
			rules: [],
			ground: covered("."),
			slits: [...slits],
			shut: false,
		});
		let foe = createFoe(1, "skeleton", { x: 100, y: 124 }, { floor: 20 });
		foe.action = { kind: "stagger", time: 0, length: 60, push: { x: 0, y: 0 } };
		game.room.foes = [foe];
		Object.assign(game.hero, { x: 200, y: 124 });
		hold(game, {}, 3.2);

		expect(foe.armor.condition < 1 || foe.life < 1).toBe(true);
		expect(game.hero.wounds).toBe(0);
	});
});

describe("doors that shut", () => {
	test("keep the character in until the last foe falls", () => {
		let game = goTo(8);
		let [side, next] = Object.entries(game.room.doors)[0]!;
		let room = game.rooms[next!]!;
		let foe = createFoe(1, "skeleton", { x: 60, y: 90 }, { floor: 8 });
		foe.action = { kind: "stagger", time: 0, length: 60, push: { x: 0, y: 0 } };
		room.foes = [foe];
		Object.assign(room.world!, { shut: true, slits: [], boss: null });
		let doors = { up: [160, 4], down: [160, 190], left: [3, 116], right: [317, 116] };
		let [x, y] = doors[side as keyof typeof doors];
		Object.assign(game.hero, { x, y });
		expect(kinds(hold(game, {}, 0.5))).toContain("shut");

		let [back] = Object.entries(room.doors).find(([, to]) => to === 0)!;
		[x, y] = doors[back as keyof typeof doors];
		Object.assign(game.hero, { x, y });
		hold(game, {}, 0.1);
		expect(game.room).toBe(room);
		expect(isShut(room)).toBe(true);

		finish(game, foe);
		expect(kinds(game.takeEvents())).toEqual(expect.arrayContaining(["fell", "unshut"]));
		Object.assign(game.hero, { x, y });
		hold(game, {}, 0.1);
		expect(game.current).toBe(0);
	});
});

describe("a shut door", () => {
	/** The middle of the opening of each door, the way out through it, and the arrival from the room beyond it. */
	const SIDES = [
		["up", [160, 100], { x: 0, y: -1 }],
		["down", [160, 140], { x: 0, y: 1 }],
		["left", [50, 118], { x: -1, y: 0 }],
		["right", [270, 118], { x: 1, y: 0 }],
	] as const;

	/** A room with a door on every side and a foe that keeps them shut. */
	function shutIn() {
		let game = goTo(8);
		let tiles = buildTiles(Array(8).fill(".".repeat(18)), { up: 1, down: 1, left: 1, right: 1 });
		Object.assign(game.room, { tiles, fixtures: [] });
		shape(game, { kind: "combat", rules: [], ground: covered("."), slits: [], shut: true });
		let foe = createFoe(1, "skeleton", { x: 100, y: 80 }, { floor: 8 });
		foe.action = { kind: "stagger", time: 0, length: 60, push: { x: 0, y: 0 } };
		game.room.foes = [foe];
		return { game, foe };
	}

	/** Whether any corner of the character's feet is in the opening of a door. */
	function isOnDoor({ hero, room }: Game): boolean {
		return [-5, 5].some((x) => [0, -6].some((y) => isDoorway(room, hero.x + x, hero.y + y)));
	}

	test.each(SIDES)("%s takes its place: nobody walks or rolls onto it", (_, [x, y], move) => {
		let { foe, game } = shutIn();
		Object.assign(game.hero, { x, y });
		hold(game, { move }, 2);
		hold(game, { move, dodge: true }, 0.5);
		expect(isOnDoor(game)).toBe(false);
		let { x: atX, y: atY } = game.hero;

		finish(game, foe);
		hold(game, { move }, 0.1);
		expect(isOnDoor(game)).toBe(true);
		expect(Math.hypot(game.hero.x - atX, game.hero.y - atY)).toBeGreaterThan(2);
	});

	test.each(SIDES)("%s leaves whoever stood in its opening in front of it", (_, [x, y], move) => {
		let { game } = shutIn();
		Object.assign(game.hero, { x: x + move.x * 300, y: y + move.y * 300 });
		hold(game, {}, 0.02);
		expect(isOnDoor(game)).toBe(false);
		let before = { ...game.hero };
		hold(game, { move: { x: -move.x, y: -move.y } }, 0.3);
		expect(Math.hypot(game.hero.x - before.x, game.hero.y - before.y)).toBeGreaterThan(5);
	});
});

describe("a boss", () => {
	test("closes the stairs until it falls, leaves good equipment and stays away some days", () => {
		let game = goTo(14);
		goToEnd(game);
		let boss = game.room.foes.find((foe) => isBoss(foe.species))!;
		expect(boss).toBeDefined();
		game.room.foes = [boss];
		boss.action = { kind: "stagger", time: 0, length: 60, push: { x: 0, y: 0 } };
		let down = game.room.fixtures.find(({ kind }) => kind === "stairs-down")!;
		Object.assign(game.hero, { x: down.x, y: down.y + 4 });
		expect(kinds(hold(game, {}, 0.5))).toEqual(["guarded"]);
		expect(game.floor).toBe(14);

		Object.assign(game.hero, { x: 160, y: 160 });
		finish(game, boss);
		let fell = game.takeEvents().find(({ kind }) => kind === "fell");
		expect(fell?.species).toBe(boss.species);
		expect(game.isGuarded).toBe(false);
		expect(game.progress.world.bosses).toEqual([{ floor: 14, day: 1 }]);
		let loot = game.room.fixtures.filter(({ kind }) => kind === "loot");
		expect(loot.some(({ item }) => item !== undefined)).toBe(true);

		let foesOn = (day: number) => {
			let later = goTo(14, { ...game.progress, day });
			return later.rooms.flatMap(({ foes }) => foes).filter(({ species }) => isBoss(species));
		};
		expect(foesOn(3)).toHaveLength(0);
		expect(foesOn(6)).toHaveLength(1);
	});

	test("is told of when the character comes in", () => {
		let game = goTo(14);
		let end = endOf(game.rooms);
		let [from] = game.rooms.filter(({ doors }) => Object.values(doors).includes(end));
		let [side] = Object.entries(from!.doors).find(([, to]) => to === end)!;
		game.current = from!.id;
		from!.foes = [];
		let doors = { up: [160, 4], down: [160, 190], left: [3, 116], right: [317, 116] };
		let [x, y] = doors[side as keyof typeof doors];
		Object.assign(game.hero, { x, y });

		expect(kinds(hold(game, {}, 0.05))).toContain("boss");
	});
});

describe("whoever is met below", () => {
	test("a rider gets off to rest, and buys from the saddle", () => {
		let game = goTo(5);
		game.cheat({ kind: "lasting", cheat: "mount", isOn: true });
		hold(game, {}, 0.05);
		game.hero.mount!.isRidden = true;
		expect(visit(game, "merchant")).toContain("counter");
		expect(game.hero.mount?.isRidden).toBe(true);
		game.closeTrade();
		expect(visit(game, "shelter")).toContain("dismounted");
		expect(game.hero.mount?.isRidden).toBe(false);
	});

	test("in a safe zone things are sold, mended and treated", () => {
		let game = goTo(5);
		game.hero.wounds = 2;
		expect(visit(game, "shelter")).toContain("sheltered");
		expect(game.hero.wounds).toBe(0);

		expect(visit(game, "merchant")).toContain("counter");
		expect(game).toMatchObject({ trading: "shop", building: null });
		game.closeTrade();
		visit(game, "repairer");
		expect(game.trading).toBe("smith");
	});

	test("in a safe zone a banker keeps savings, for a fee the town does not ask", () => {
		let game = goTo(5);
		expect(visit(game, "banker")).toContain("counter");
		expect(game).toMatchObject({ visiting: "bank", bank: "zone", isPaused: true });
		game.closeVisit();
		game.travelTo(0);
		expect(game.bank).toBe("town");
	});

	test("the Guild of a city leaves the crystals in the pouch until they are sold, and those count for the job", () => {
		let game = goTo(15);
		let goal = { kind: "crystals", count: 30 } as const;
		game.progress.jobs.taken = { id: "job", goal, pay: 100, due: 9, done: 0 };
		game.progress.crystals = 5;
		game.carried = 40;
		game.shards = 8;

		expect(visit(game, "clerk")).toContain("counter");
		expect(game).toMatchObject({ bank: "city", carried: 40, shards: 8, trading: "guild" });
		expect(game.progress.jobs.taken).toMatchObject({ done: 0 });

		let { coins } = game.progress;
		expect(sellCrystals(game.progress, game.carried).status).toBe("success");
		game.emptyPouch();
		expect(game).toMatchObject({ carried: 0, shards: 0 });
		expect(game.progress.coins).toBe(coins + 40 * CRYSTAL_PRICE);
		expect(game.progress.crystals).toBe(5);
		expect(game.progress.jobs.taken).toMatchObject({ done: 30 });
		expect(handIn(game.progress).status).toBe("success");
		expect(game).toMatchObject({ floor: 15, place: "floor" });
	});

	test("mending costs more in a safe zone than in the town", () => {
		let game = goTo(5);
		visit(game, "repairer");
		expect(game.priceRate).toBe(PRICES_BELOW);
		game.closeTrade();
		game.travelTo(0);

		expect(game).toMatchObject({ place: "town", priceRate: 1 });
	});

	test("a trip home is paid and keeps the bag, and the town then sells the way down", () => {
		let game = goTo(15);
		game.carried = 30;
		visit(game, "carrier");
		let before = game.progress.coins;
		hold(game, { move: { x: 1, y: 0 } }, 0.2);
		expect(game.encounter).toMatchObject({ kind: "trips" });
		game.answerEncounter({ to: 0 });
		expect(game).toMatchObject({ place: "town", floor: 0, encounter: null });
		expect(game.progress.crystals).toBe(30);
		expect(game.progress.coins).toBeLessThan(before);

		let service = game.services.find(({ kind }) => kind === "carrier")!;
		expect(isSolid(game.room, service.x, service.y)).toBe(false);
		game.people = [];
		visit(game, "carrier");
		game.answerEncounter({ to: 15 });
		expect(game).toMatchObject({ place: "floor", floor: 15 });
	});

	test("nobody sells trips in town before a city is known", () => {
		let game = goTo(3);
		game.travelTo(0);

		expect(game.services).toEqual([]);
	});

	test("without coins the trip is refused and still offered", () => {
		let game = goTo(5, { coins: 0 });
		visit(game, "carrier");
		game.answerEncounter({ to: 0 });

		expect(kinds(game.takeEvents())).toContain("refused");
		expect(game).toMatchObject({ floor: 5, encounter: { kind: "trips" } });
	});

	test("praying before the statue of a city writes what was learned, and the trip goes on", () => {
		let game = goTo(15, { god: "tyr" });
		game.progress.pending = { ...game.progress.pending, strength: 40 };
		let { strength } = game.progress.attributes;
		visit(game, "shrine");
		game.answerEncounter("pray");

		expect(kinds(game.takeEvents())).toContain("prayed");
		expect(game.encounter).toBeNull();
		expect(game.progress.attributes.strength).toBeGreaterThan(strength);
		expect(game.progress.pending.strength).toBe(0);
		expect(game.prayer?.step).toBe("written");
		expect(game).toMatchObject({ place: "floor", floor: 15 });
	});

	test("without a god the statue of a city writes it too, with no offering to leave", () => {
		let game = goTo(15, { god: null });
		game.progress.pending = { ...game.progress.pending, strength: 40 };

		expect(visit(game, "shrine")).toContain("prayed");
		expect(game.encounter).toBeNull();
	});

	test("a mission taken in a city waits on its floor, even on one already walked on this trip", () => {
		let god = "tyr" as const;
		let growth = growthAt(1);
		let feats = { ...growth.record.feats, [god]: 1000 };
		let game = goTo(13, {
			god,
			growth: { ...growth, record: { ...growth.record, feats } },
			attributes: { ...readyProgress().attributes, strength: 600 },
		});
		game.travelTo(15);
		visit(game, "shrine");
		game.answerEncounter("pray");
		for (let i = 0; i < 5 && game.prayer !== null; i++) game.answerPrayer(true);
		let { mission } = game.progress.growth;
		expect(mission).toMatchObject({ state: "taken", floor: 13 });

		game.travelTo(13);
		expect(game.rooms.some(({ foes }) => foes.some(({ isMission }) => isMission))).toBe(true);
	});

	test("a night at the inn of a city heals, and brings a new day with new jobs and foes", () => {
		let game = goTo(14, { god: "tyr" });
		for (let room of game.rooms) room.foes = [];
		game.travelTo(15);
		let { day } = game.progress;
		let jobs = jobsToday(game.seed, game.progress).map(({ id }) => id);
		Object.assign(game.hero, { wounds: 2, poisoned: 5 });
		game.progress.opened = ["14/1"];

		expect(visit(game, "inn")).toContain("slept");
		expect(game.hero).toMatchObject({ wounds: 0, poisoned: 0 });
		expect(game.progress).toMatchObject({ day: day + 1, time: DAY.wakes, opened: [] });
		expect(game).toMatchObject({ place: "floor", floor: 15 });
		expect(game.describeTrip()?.floors.map(({ floor }) => floor)).toEqual([15]);
		for (let { id } of jobsToday(game.seed, game.progress)) expect(jobs).not.toContain(id);
		expect(game.progress.world.maps.some(({ floor }) => floor === 14)).toBe(true);

		game.travelTo(14);
		expect(game.rooms.some(({ foes }) => foes.length > 0)).toBe(true);
	});

	test("a rest in a safe zone keeps the day", () => {
		let game = goTo(5);
		let { day } = game.progress;
		visit(game, "shelter");

		expect(game.progress.day).toBe(day);
	});

	test("the blessing of an offering lasts until home", () => {
		let game = goTo(15);
		game.progress.god = "tyr";
		visit(game, "shrine");
		game.answerEncounter("accept");
		expect(kinds(game.takeEvents())).toContain("blessed");
		expect(game.progress.world.blessing).not.toBeNull();

		game.travelTo(0);
		game.takeEvents();
		goHome(game);
		expect(game.progress.world.blessing).toBeNull();
		expect(kinds(game.takeEvents())).toContain("unblessed");
	});

	test("somebody who fell is searched once a day", () => {
		let game = goTo(12);
		let room = game.rooms.find(({ world }) =>
			world!.fixtures.some(({ kind }) => kind === "fallen"),
		);
		expect(room).toBeDefined();
		game.current = room!.id;
		room!.foes = [];
		expect(visit(game, "fallen")).toContain("searched");
		expect(game.nearby()?.kind).not.toBe("fallen");

		let isUsed = (day: number) => {
			let opened = day === 1 ? game.progress.opened : [];
			let rooms = goTo(12, { ...game.progress, day, opened }).rooms;
			return rooms[room!.id]!.world!.fixtures.find(({ kind }) => kind === "fallen")?.used;
		};
		expect([isUsed(1), isUsed(2)]).toEqual([true, false]);
	});

	test("what is read is remembered, and the game waits meanwhile", () => {
		let floor = Array.from({ length: 74 }, (_, at) => at + 1).find(
			(at) => fragmentsOn(at).length > 0,
		)!;
		let game = goTo(floor);
		let room = game.rooms.find(({ world }) =>
			world!.fixtures.some(({ fragment }) => fragment !== undefined),
		)!;
		game.current = room.id;
		room.foes = [];
		let { fragment, kind } = room.world!.fixtures.find((one) => one.fragment !== undefined)!;
		visit(game, kind);
		let { x } = game.hero;
		hold(game, { move: { x: 1, y: 0 } }, 0.3);
		expect(game.encounter).toEqual({ kind: "fragment", fragment });
		expect(game.hero.x).toBe(x);

		press(game);
		expect(game.encounter).toBeNull();
		expect(game.progress.world.story.fragments).toContain(fragment);
	});

	test("the item of a grave goes in the bag, or at the feet when it is full", () => {
		let item = structuredClone(readyProgress().gear.right!);
		let grave = { seed: 3, run: "old", floor: 2, room: 0, x: 160, y: 120, god: null, day: 4, item };
		for (let isFull of [false, true]) {
			let progress = readyProgress({ world: { ...newWorld({ seed: 3, run: "new" }), grave } });
			let game = goTo(2, progress);
			if (isFull) game.progress.bag.items = Array.from({ length: 200 }, () => ({ ...item }));
			visit(game, "grave");
			game.answerEncounter("close");

			expect(kinds(game.takeEvents())).toContain(isFull ? "full" : "looted");
			expect(game.progress.world.grave?.item).toBeNull();
			expect(game.services.find(({ kind }) => kind === "grave")?.used).toBe(true);
			expect(game.room.fixtures.some(({ kind }) => kind === "loot")).toBe(isFull);
		}
	});
});

describe("stories in town", () => {
	test("a neighbor tells what happened below once, in place of their line", () => {
		let game = goTo(1);
		game.travelTo(0);
		let teller = game.people.find(({ id }) => id === "neighbor-1")!;
		game.people = [teller];
		Object.assign(game.hero, { x: teller.x, y: teller.y + 16 });
		press(game);
		expect(game.speech).toEqual({ person: "neighbor-1", line: 0, fragment: "legend-1" });

		press(game);
		press(game);
		expect(game.speech).toEqual({ person: "neighbor-1", line: 0 });
	});

	test("the Guild tells what it knows before opening its counter", () => {
		let game = startGame(3, { ...readyProgress(), reputation: 100, deepest: 10 });
		game.travelTo(0);
		let door = game.room.fixtures.find(({ building }) => building === "guild")!;
		game.people = [];
		Object.assign(game.hero, { x: door.x, y: door.y + 11 });
		press(game);
		let counter = game.room.fixtures.find(({ kind }) => kind === "counter")!;
		Object.assign(game.hero, { x: counter.x, y: counter.y + 16 });
		press(game);
		expect(game.encounter?.kind).toBe("truth");
		expect(game.trading).toBeNull();

		press(game);
		expect(game).toMatchObject({ encounter: null, trading: "guild" });
		expect(game.progress.world.story.truths).toHaveLength(1);
	});
});

describe("the door of the Abyss", () => {
	/** A game before the one who guards the door, with nobody else around. */
	function atDoor(): Game {
		let game = goTo(75);
		goToEnd(game);
		visit(game, "guardian");
		return game;
	}

	test("can be left after the talk, and the next one is short", () => {
		let game = atDoor();
		expect(game.encounter).toEqual({ kind: "scene", scene: "meeting" });
		game.answerEncounter("close");
		expect(game.room.foes).toEqual([]);

		visit(game, "guardian");
		expect(game.encounter).toEqual({ kind: "scene", scene: "rematch" });
	});

	test("opens when its guardian yields, with their weapon and the stairs down", () => {
		let game = atDoor();
		game.answerEncounter("accept");
		let [guardian] = game.room.foes;
		expect(guardian).toMatchObject({ species: "forerunner", action: { kind: "hunt" } });
		expect(game.services.some(({ kind }) => kind === "guardian")).toBe(false);

		for (let i = 0; i < 40 && game.encounter === null; i++) finish(game, guardian!);
		let yielded = game.takeEvents().find(({ kind }) => kind === "yielded");
		expect(yielded?.species).toBe("forerunner");
		expect(game.encounter).toEqual({ kind: "scene", scene: "yielding" });
		let weapon = game.room.fixtures.find(({ kind }) => kind === "loot")?.item;
		expect(weapon).toMatchObject({ type: "weapon", rarity: "mythic", condition: 1 });

		press(game);
		press(game);
		expect(game.encounter).toBeNull();
		expect(game.room.foes).toEqual([]);
		expect(game.room.fixtures.map(({ kind }) => kind)).toEqual(
			expect.arrayContaining(["stairs-down", "loot"]),
		);
		expect(isSolid(game.room, game.hero.x, game.hero.y)).toBe(false);

		game.travelTo(0);
		game.people = [];
		let home = game.services.find(({ kind }) => kind === "guardian")!;
		expect(isSolid(game.room, home.x, home.y)).toBe(false);
		visit(game, "guardian");
		expect(game.encounter).toEqual({ kind: "visit", line: "visit-1" });
	});
});

describe("an only life", () => {
	test("ends with the fall, and nobody comes for the character", () => {
		let world = newWorld({ seed: 3, run: "once", hardcore: true });
		let game = goTo(2, readyProgress({ world }));
		game.hero.wounds = WOUNDS - 1;
		game.progress.gear.body = null;
		game.strikeHero({ power: 50, direction: { x: 0, y: 1 } });
		expect(kinds(game.takeEvents())).toEqual(expect.arrayContaining(["fallen", "ended"]));

		game.rescue();
		expect(game).toMatchObject({ place: "floor", floor: 2 });
		expect(game.hero.action.kind).toBe("fallen");
	});

	test("in a normal one the rescue comes", () => {
		let game = goTo(2, { world: visitCity(newWorld({ seed: 3, run: "x" }), 15) });
		game.hero.wounds = WOUNDS - 1;
		game.progress.gear.body = null;
		game.strikeHero({ power: 50, direction: { x: 0, y: 1 } });
		expect(kinds(game.takeEvents())).not.toContain("ended");

		game.rescue();
		expect(game.building).toBe("church");
	});
});

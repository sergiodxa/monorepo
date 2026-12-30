/**
 * The lords of the elements, played through the steps of the game: where their sanctuaries are, what those leave as it
 * was, how each one calls, what it leaves and how long it stays away.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { Foe, Room } from "../types";
import type { WorldFixture } from "../world/types";

import { press } from "../../../test/arena";
import { createFight, firstFoe, run } from "../../../test/foes";
import { growthAt, readyProgress } from "../../../test/game";
import { answerFall } from "../answering";
import { enterRoom } from "../below";
import { homeOf } from "../bestiary/lore";
import { Game, NO_CONTROLS } from "../engine";
import { createFloor } from "../floor";
import { bareFloor, furnishFloor } from "../floors";
import { mindOf } from "../foes/mind";
import { CAST } from "../foes/parties";
import { barOf, turningPointOf } from "../foes/state";
import { DEFAULT_LOOK } from "../look";
import { SPELLBOOK } from "../magic/spells";
import { fits, standingOn } from "../movement";
import { readSave, SAVE_VERSION } from "../save";
import { NATURES } from "../weaknesses";
import { isHall, isSanctuary, OPPOSITE, SIDES, STEPS, TILE } from "../world/geometry";
import { withoutHall } from "../world/halls";
import { hasBoss, isCity, isThreshold, stratumOf, styleSpan } from "../world/strata";

import type { LordSpecies } from "./kinds";

import { APPEARS, CIRCLE, RETURNS, SANCTUARIES } from "./balance";
import { circleOf } from "./circle";
import { LORDS } from "./kinds";
import { LORD_RECORDS } from "./lords";
import { lordOn, noteLord } from "./sanctuaries";
import { callServants } from "./servants";

/** The playthroughs looked at. */
const SEEDS = [1, 3, 42, 481516, 7919] as const;

/** The floors looked at, past the first strata of the Abyss. */
const FLOORS = Array.from({ length: 105 }, (_, index) => index + 1);

/** The first floor of a playthrough with the sanctuary of a lord, which `bareFloor` found a wall for. */
function floorOf(lord: LordSpecies, seed = 3): number {
	let progress = readyProgress();
	return FLOORS.find(
		(floor) =>
			lordOn(seed, floor, progress.world) === lord &&
			bareFloor(seed, progress, floor).some(isSanctuary),
	)!;
}

/** A playthrough beside the circle of a lord, which nobody has touched. */
function beside(lord: LordSpecies): { circle: WorldFixture; game: Game; room: Room } {
	let floor = floorOf(lord);
	let progress = { ...readyProgress(), growth: growthAt(floor), deepest: floor };
	let game = new Game(3, progress);
	game.travelTo(floor);
	let room = game.rooms.find(isSanctuary)!;
	game.current = room.id;
	Object.assign(game.hero, { x: CIRCLE.x, y: CIRCLE.y + 20 });
	game.step(NO_CONTROLS);
	game.takeEvents();
	return { circle: circleOf(room)!, game, room };
}

/** A playthrough in front of a lord it has just called. */
function facing(lord: LordSpecies): { foe: Foe; game: Game; room: Room } {
	let { game, room } = beside(lord);
	press(game, "dodge");
	run(game, APPEARS.time);
	return { foe: room.foes[0]!, game, room };
}

/** What decorates a finished floor, chosen among its rooms with the sanctuary already there. */
const DECORATIONS = new Set(["enormous", "idols", "oddity"]);

/** What a floor is made of, for a comparison. */
function still(room: object): unknown {
	return JSON.parse(JSON.stringify(room), (key, value) =>
		DECORATIONS.has(key) ? undefined : value,
	);
}

describe("the sanctuaries", () => {
	test.each(SEEDS)("are one for every three floors of the style of a lord, on seed %i", (seed) => {
		let { world } = readyProgress();
		for (let floor of FLOORS) {
			let { from, to } = styleSpan(floor);
			let { style } = stratumOf(seed, floor, world);
			let ruled = FLOORS.filter((one) => one >= from && one <= to && lordOn(seed, one, world));
			let isTheirs = Object.values(SANCTUARIES).some((one) => one.style === style);
			if (to <= FLOORS.length) expect(ruled, `floor ${floor}`).toHaveLength(isTheirs ? 1 : 0);
			if (!ruled.includes(floor)) continue;
			expect(hasBoss(floor) || isCity(floor) || isThreshold(floor)).toBe(false);
		}
	});

	test.each(SEEDS)("change only the wall they open of the floor, on seed %i", (seed) => {
		let progress = readyProgress();
		let { day, world } = progress;
		for (let floor of FLOORS.filter((one) => lordOn(seed, one, world) !== null)) {
			let before = createFloor(seed, { day, floor, world, cast: CAST });
			let rooms = bareFloor(seed, progress, floor);
			let sanctuary = rooms.find(isSanctuary);
			if (sanctuary === undefined) continue;
			expect(rooms[sanctuary.id]).toBe(sanctuary);
			let hall = rooms.find(isHall);
			let [side] = SIDES.filter((one) => sanctuary.doors[one] !== undefined);
			let host = rooms[sanctuary.doors[side!]!]!;
			let after = withoutHall(rooms).filter(({ id }) => id !== 0);
			for (let room of after.filter(({ id }) => !Object.values(hall?.doors ?? {}).includes(id))) {
				let same = before[room.id]!;
				if (room !== host) {
					expect(still(room)).toEqual(still(same));
					continue;
				}
				let { [OPPOSITE[side!]]: opened, ...doors } = room.doors;
				expect(opened).toBe(sanctuary.id);
				expect(still({ ...room, doors, tiles: [] })).toEqual(still({ ...same, tiles: [] }));
				expect(room.fixtures).toEqual(same.fixtures);
			}
		}
	});

	test.each(SEEDS)("stand on a place nobody has, whose door can be walked, on seed %i", (seed) => {
		let progress = readyProgress();
		for (let floor of FLOORS) {
			let rooms = bareFloor(seed, progress, floor);
			let sanctuary = rooms.find(isSanctuary);
			if (sanctuary === undefined) continue;
			let taken = rooms.filter((room) => !isHall(room)).map(({ at }) => `${at.x},${at.y}`);
			expect(new Set(taken).size).toBe(taken.length);
			let [side] = SIDES.filter((one) => sanctuary.doors[one] !== undefined);
			let host = rooms[sanctuary.doors[side!]!]!;
			let way = STEPS[OPPOSITE[side!]];
			expect({ x: host.at.x + way.x, y: host.at.y + way.y }).toEqual(sanctuary.at);
			let feet = { up: [10, 3], down: [10, 9], left: [2, 7], right: [18, 7] } as const;
			let [column, row] = feet[OPPOSITE[side!]];
			expect(fits(host, standingOn(column, row)), `floor ${floor}`).toBe(true);
			expect(fits(sanctuary, CIRCLE)).toBe(true);
		}
	});

	test("find a wall on almost every floor that has one", () => {
		let progress = readyProgress();
		let wanted = SEEDS.flatMap((seed) =>
			FLOORS.filter((floor) => lordOn(seed, floor, progress.world) !== null).map((floor) =>
				bareFloor(seed, progress, floor).some(isSanctuary),
			),
		);
		expect(wanted.filter(Boolean).length / wanted.length).toBeGreaterThan(0.9);
	});

	test("have a dark circle for some days after their lord falls", () => {
		let floor = floorOf("ifrit");
		let progress = { ...readyProgress(), day: 20 };
		let after = (days: number) => {
			let lords = [{ lord: "ifrit" as const, floor, day: 20 - days }];
			let world = { ...progress.world, lords };
			return circleOf(furnishFloor(3, { ...progress, world }, floor).find(isSanctuary)!)!.used;
		};
		expect(after(0)).toBe(true);
		expect(after(RETURNS - 1)).toBe(true);
		expect(after(RETURNS)).toBeUndefined();
	});

	test("are where the bestiary says each lord is", () => {
		let { world } = readyProgress();
		for (let lord of LORDS) {
			let floor = FLOORS.find((one) => lordOn(3, one, world) === lord)!;
			expect(homeOf(3, { deepest: 105, world }, lord)[0]!.from).toBe(floor);
			expect(homeOf(3, { deepest: floor - 1, world }, lord)).toEqual([]);
		}
	});
});

describe.each(LORDS)("%s", (lord) => {
	test("comes out of its circle once somebody touches it, and hurts nobody meanwhile", () => {
		let { circle, game, room } = beside(lord);
		run(game, 3);
		expect(room.foes).toEqual([]);
		expect(game.nearby()).toBe(circle);
		expect(press(game, "dodge")).toContain("circle-lit");
		expect(game.nearby()).toBeNull();
		let { x } = game.hero;
		for (let step = 0; step < 60 * (APPEARS.time - 0.2); step++) {
			game.step({ ...NO_CONTROLS, move: { x: 1, y: 0 } });
			expect(room.foes).toEqual([]);
		}
		expect(game.hero.x).toBeGreaterThan(x + 20);
		expect(game.hero.wounds).toBe(0);
		expect(run(game, 0.3)).toContain("lord-came");
		expect(room.foes.map(({ species }) => species)).toEqual([lord]);
		expect(room.rising).toBeUndefined();
		run(game, 2);
		expect(room.foes[0]!.action.kind).not.toBe("idle");
	});

	test("calls its elementals from half of its life on, twice at most, and they leave next to nothing", () => {
		let game = createFight([{ species: lord, at: { x: 160, y: 90 } }], { awake: true, floor: 14 });
		let foe = firstFoe(game);
		let calls = 0;
		let wait = (seconds: number) => {
			for (let passed = 0; passed < seconds; passed += 0.1) {
				game.hero.wounds = 0;
				calls += run(game, 0.1).filter((kind) => kind === "called").length;
			}
		};
		wait(10);
		expect(calls).toBe(0);
		foe.life = turningPointOf(foe);
		wait(60);
		expect(calls).toBeGreaterThan(0);
		expect(mindOf(foe).calls).toBeLessThanOrEqual(2);
		let servants = game.room.foes.filter((one) => one !== foe);
		expect(servants.length).toBeGreaterThan(0);
		for (let servant of servants) {
			expect(servant).toMatchObject({
				species: LORD_RECORDS[lord].servant,
				serves: true,
				isSpawned: true,
			});
		}
	});

	test("is weak to something and unhurt by its own element, and has a life bar", () => {
		let { element } = SANCTUARIES[lord];
		let { immune, resists, weak } = NATURES[lord];
		expect(immune).toBe(element);
		expect(resists).not.toContain(weak);
		expect([weak, ...resists]).not.toContain(element);
		expect(barOf(facing(lord).foe)).toBe(1);
	});

	test("leaves the grimoire of its element the first time, and a gem in its place to whoever knows it", () => {
		let { element } = SANCTUARIES[lord];
		let { teaches } = LORD_RECORDS[lord];
		expect(SPELLBOOK[teaches]).toMatchObject({ element, rank: "ancestral" });
		let left = ({ fixtures }: Room) =>
			fixtures.flatMap(({ item, kind }) => (kind === "loot" ? [item!] : []));
		let { foe, game, room } = facing(lord);
		noteLord(game, foe);
		let first = left(room);
		expect(first.filter((item) => item.type === "grimoire")).toMatchObject([{ spell: teaches }]);
		expect(first.filter((item) => item.type === "gem")).toHaveLength(1);
		room.fixtures = [];
		noteLord(game, foe);
		expect(left(room).map(({ type }) => type)).not.toContain("grimoire");
		expect(left(room).filter(({ type }) => type === "gem")).toHaveLength(1);

		let other = facing(lord);
		other.game.progress.bag.items.push({ type: "grimoire", id: "own", spell: teaches });
		noteLord(other.game, other.foe);
		expect(left(other.room).map(({ type }) => type)).not.toContain("grimoire");
		expect(left(other.room).filter(({ type }) => type === "gem")).toHaveLength(2);
	});
});

test.each(LORDS)("%s has the ones it calls come at both sides of it", (lord) => {
	let { foe, game, room } = facing(lord);
	Object.assign(game.hero, { x: CIRCLE.x, y: 172 });
	let { servant } = LORD_RECORDS[lord];
	callServants(game, foe, [servant, servant]);
	let [left, right] = room.foes.slice(1);
	expect(foe.x - left!.x).toBeGreaterThan(50);
	expect(right!.x - foe.x).toBeGreaterThan(50);
});

test("one that fell before comes back furious", () => {
	let { game, room } = beside("ifrit");
	let { world } = game.progress;
	game.progress.world = { ...world, lords: [{ lord: "ifrit", floor: 1, day: 0 }] };
	press(game, "dodge");
	run(game, APPEARS.time);
	expect(room.foes[0]!.mind!.second).toBe(2);
});

test("a lord left behind goes back into its circle with those it called, and the circle waits", () => {
	let { foe, game, room } = facing("undine");
	room.foes.push({ ...foe, id: 2, species: "wild-water", serves: true, isSpawned: true });
	game.current = 0;
	enterRoom(game);
	expect(room.foes).toEqual([]);
	expect(circleOf(room)!.used).toBe(false);
	game.current = room.id;
	Object.assign(game.hero, { x: CIRCLE.x, y: CIRCLE.y + 20 });
	expect(game.nearby()).toBe(circleOf(room));
});

test("a call left halfway ends there, and one can be made again", () => {
	let { game, room } = beside("undine");
	press(game, "dodge");
	run(game, 0.5);
	game.current = 0;
	enterRoom(game);
	run(game, APPEARS.time);
	expect(room.foes).toEqual([]);
	expect(room.rising).toBeUndefined();
	expect(circleOf(room)!.used).toBe(false);
});

test.each([
	["before the touch", 0, false],
	["while the lord comes out", 0.5, true],
	["during the fight", APPEARS.time + 1, true],
])("a save made in the room %s loads with the circle waiting", async (_, seconds, isTouched) => {
	let { game } = beside("gnome");
	if (isTouched) press(game, "dodge");
	run(game, seconds);
	let { progress, seed } = game;
	let trip = game.describeTrip()!;
	let stored = JSON.stringify({ version: SAVE_VERSION, seed, look: DEFAULT_LOOK, progress, trip });
	let read = await readSave(stored);
	if (!isSuccess(read)) throw read.error;
	let next = new Game(read.data.seed, read.data.progress, { trip: read.data.trip });
	expect(isSanctuary(next.room)).toBe(true);
	expect(next.room.foes).toEqual([]);
	expect(next.room.rising).toBeUndefined();
	Object.assign(next.hero, { x: CIRCLE.x, y: CIRCLE.y + 20 });
	expect(press(next, "dodge")).toContain("circle-lit");
	run(next, APPEARS.time);
	expect(next.room.foes.map(({ species }) => species)).toEqual(["gnome"]);
});

test("a save made after a lord falls loads with its circle dark", () => {
	let { foe, game, room } = facing("sylph");
	room.foes = [];
	noteLord(game, foe);
	let trip = structuredClone(game.describeTrip()!);
	let next = new Game(3, structuredClone(game.progress), { trip });
	expect(circleOf(next.room)!.used).toBe(true);
	Object.assign(next.hero, { x: CIRCLE.x, y: CIRCLE.y + 20 });
	expect(next.nearby()?.kind).not.toBe("circle");
});

test("a floor is clear without its lord, whom nobody has to face", () => {
	let { game, room } = facing("jokul");
	let fallen = game.rooms.find(({ foes }) => foes.length > 0 && foes !== room.foes)!.foes[0]!;
	for (let one of game.rooms) if (one !== room) one.foes = [];
	game.current = 1;
	answerFall(game, fallen);
	expect(game.takeEvents().map(({ kind }) => kind)).toContain("answered");
	expect(room.foes.map(({ species }) => species)).toEqual(["jokul"]);
});

test("a save from before the lords reads as one where none has fallen", async () => {
	let progress = readyProgress();
	let { lords: _, ...world } = progress.world;
	let old = {
		version: SAVE_VERSION,
		seed: 7,
		look: DEFAULT_LOOK,
		progress: { ...progress, world },
	};
	let read = await readSave(JSON.stringify(old));
	if (!isSuccess(read)) throw read.error;
	expect(read.data.progress.world.lords).toEqual([]);
});

test("the circle is a tile or more away from every pillar", () => {
	let { room } = facing("raiju");
	for (let x of [-TILE, 0, TILE])
		for (let y of [-TILE, 0, TILE]) {
			expect(fits(room, { x: CIRCLE.x + x, y: CIRCLE.y + y })).toBe(true);
		}
});

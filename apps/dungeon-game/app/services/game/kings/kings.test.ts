/**
 * The kings, played through the steps of the game: how they call and what cuts it short, how many serve at
 * once, what each does when it is alone, what it leaves, and where one turns up.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { describe, expect, test } from "vitest";

import type { Game } from "../engine";
import type { Foe, GameEvent, Vector } from "../types";

import { createFight, firstFoe, run, wound } from "../../../test/foes";
import { growthAt, readyProgress } from "../../../test/game";
import { BOSS_BAR } from "../balance";
import { Game as Playing } from "../engine";
import { furnishFloor } from "../floors";
import { mindOf } from "../foes/mind";
import { barOf, moveOf } from "../foes/state";
import { hasBoss, isCity, isThreshold, stratumOf } from "../world/strata";

import type { KingSpecies } from "./kinds";

import { BY_DEPTH, COURT, CUT, VISIT } from "./balance";
import { gravesOf, isCalling } from "./court";
import { isKing, KINGS } from "./kinds";
import { KING_RECORDS, kingsIn } from "./kings";
import { leaveCourts, seat } from "./placing";
import { reignAt } from "./reign";

/** A fight with a king alone, which has just seen the character. */
function facing(
	species: KingSpecies,
	{ at = { x: 160, y: 60 }, floor = 5 }: { at?: Vector; floor?: number } = {},
): { game: Game; king: Foe } {
	let game = createFight([{ species, at }], { awake: true, floor });
	let king = firstFoe(game);
	return { game, king };
}

/** Lets seconds pass with the character whole, and answers what happened. */
function wait(game: Game, seconds: number, until: () => boolean = () => false): string[] {
	let events: string[] = [];
	for (let passed = 0; passed < seconds && !until(); passed += 0.1) {
		game.hero.wounds = 0;
		events.push(...run(game, 0.1));
	}
	return events;
}

/** Waits until a king begins to call. */
function untilCall(game: Game, king: Foe): void {
	wait(game, 30, () => isCalling(king));
	expect(isCalling(king)).toBe(true);
}

/** The servants beside a king. */
function servantsOf({ room }: Game): Foe[] {
	return room.foes.filter(({ species }) => !isKing(species));
}

/** The kings that call others; the slime king sheds them instead. */
const CALLERS = KINGS.filter((species) => KING_RECORDS[species].court.length > 0);

describe.each(CALLERS)("the %s", (species) => {
	test.each([5, 20])(
		"calls its own again and again on floor %i, never more than its court holds",
		(floor) => {
			let { game } = facing(species, { floor });
			let holds = reignAt(floor).court;
			let most = 0;
			wait(game, 90, () => {
				most = Math.max(most, servantsOf(game).length);
				return false;
			});

			expect(most).toBeGreaterThan(holds - 4);
			expect(most).toBeLessThanOrEqual(holds);
			let { court } = KING_RECORDS[species];
			for (let servant of servantsOf(game)) expect(court).toContain(servant.species);
		},
	);

	test("goes on calling for as long as they fall", () => {
		let { game, king } = facing(species);
		let fell = 0;
		wait(game, 200, () => {
			for (let servant of servantsOf(game)) {
				game.trapFoe(servant, { power: 99, direction: { x: 1, y: 0 } });
				fell++;
			}
			king.life = 5;
			return fell > 24;
		});
		expect(fell).toBeGreaterThan(24);
	});

	test("has its call cut short by a hit, which leaves it open", () => {
		let { game, king } = facing(species);
		untilCall(game, king);
		let before = servantsOf(game).length;
		game.strikeFoe(king, { power: 0.01, direction: { x: 0, y: -1 } });
		let events = run(game, 0.02);

		expect(events).toContain("call-cut");
		expect(king.action).toMatchObject({ kind: "rest", length: CUT.open });
		wait(game, CUT.open - 0.2);
		expect(servantsOf(game)).toHaveLength(before);
	});

	test("stands open once it has called", () => {
		let { game, king } = facing(species);
		untilCall(game, king);
		wait(game, 3, () => king.action.kind === "rest");
		expect(king.action).toMatchObject({ kind: "rest" });
		expect((king.action as { length: number }).length).toBeGreaterThan(2);
		expect(servantsOf(game).length).toBeGreaterThan(0);
	});

	test("warns long enough for the character to reach it", () => {
		let { game, king } = facing(species);
		untilCall(game, king);
		let { windup } = moveOf(game, king, (king.action as { move: string }).move);
		expect(windup).toBeGreaterThanOrEqual(0.9);
	});

	test("is served by foes that leave no piece and go away with the character", () => {
		let { game, king } = facing(species);
		untilCall(game, king);
		wait(game, 4, () => servantsOf(game).length > 0);
		for (let servant of servantsOf(game)) {
			expect(servant).toMatchObject({ isSpawned: true, serves: true });
		}
		let { room } = game;
		leaveCourts({ room: { ...room }, rooms: [room] } as Game);
		expect(room.foes).toEqual([king]);
	});
});

describe.each(KINGS)("the %s, once it falls,", (species) => {
	test("leaves a good piece and a gem, and nobody else comes", () => {
		let { game, king } = facing(species);
		let events: GameEvent["kind"][] = [];
		for (let hit = 0; hit < 40 && king.life > 0; hit++) {
			let side = king.x < 160 ? 290 : 30;
			Object.assign(game.hero, { x: side, y: 170, wounds: 0 });
			wound(game, king);
			events.push(...(run(game, 0.2) as GameEvent["kind"][]));
		}
		expect(events).toContain("king-gone");
		let left = game.room.fixtures.flatMap((one) => (one.kind === "loot" ? [one.item] : []));
		expect(
			left.some((item) => item !== undefined && "rarity" in item && item.rarity !== "common"),
		).toBe(true);
		let count = servantsOf(game).length;
		wait(game, 20);
		expect(servantsOf(game).length).toBeLessThanOrEqual(count);
	});
});

test("the goblin king keeps its own between it and the character", () => {
	let { game, king } = facing("goblin-king", { at: { x: 160, y: 90 } });
	untilCall(game, king);
	wait(game, 4, () => servantsOf(game).length > 0);
	let far: number[] = [];
	wait(game, 12, () => {
		far.push(Math.hypot(king.x - game.hero.x, king.y - game.hero.y));
		return false;
	});
	let nearest = [...far].sort((one, other) => one - other)[Math.floor(far.length / 4)]!;
	expect(nearest).toBeGreaterThan(45);
});

test("the goblin king runs when it is alone, until it has to stop for breath", () => {
	let { game, king } = facing("goblin-king");
	let hasStopped = false;
	for (let step = 0; step < 400 && !hasStopped; step++) {
		let mind = mindOf(king);
		mind.cooldowns.set("horn", 9);
		Object.assign(game.hero, { x: king.x, y: Math.min(170, king.y + 60), wounds: 0 });
		run(game, 0.02);
		hasStopped = king.action.kind === "rest" && (king.action as { length: number }).length === 1.7;
	}
	expect(hasStopped).toBe(true);
});

test("the lich gets up the ones that fell where they lie", () => {
	let { game, king } = facing("lich");
	untilCall(game, king);
	wait(game, 4, () => servantsOf(game).length > 2);
	let places = servantsOf(game).map(({ species, x, y }) => ({ species, x, y }));
	for (let servant of servantsOf(game)) {
		game.trapFoe(servant, { power: 99, direction: { x: 1, y: 0 } });
	}
	run(game, 0.05);
	expect(gravesOf(king)).toHaveLength(places.length);
	Object.assign(game.hero, { x: 30, y: 170 });
	untilCall(game, king);
	wait(game, 4, () => servantsOf(game).length > 0);
	expect(servantsOf(game).length).toBe(places.length);
	for (let servant of servantsOf(game)) {
		let isThere = gravesNear(places, servant);
		expect(isThere).toBe(true);
	}
	expect(gravesOf(king)).toHaveLength(0);
});

/** Whether one of some places is where a foe that has just come up stands. */
function gravesNear(places: ReadonlyArray<{ x: number; y: number }>, { x, y }: Foe): boolean {
	return places.some((place) => Math.hypot(place.x - x, place.y - y) < 24);
}

test("a king has a life bar that turns at half, as a boss does", () => {
	let { game, king } = facing("lich");
	for (let hit = 0; hit < 9; hit++) wound(game, king);
	expect(run(game, 0.05)).toContain("roared");
	expect(king.life).toBeCloseTo(BOSS_BAR.turns * createLife(king), 1);
});

/** The whole life of a king, twice what is left at the half where it turns. */
function createLife({ life }: Foe): number {
	return life / BOSS_BAR.turns;
}

describe("a king that turns up for a day", () => {
	/** The floors a playthrough finds one on, on a day. */
	function visits(seed: number, day: number, opened: string[] = []): Map<number, Game["rooms"]> {
		let found = new Map<number, Game["rooms"]>();
		for (let floor = 1; floor <= 90; floor++) {
			let progress = { ...readyProgress(), deepest: 90, day, opened };
			let rooms = furnishFloor(seed, progress, floor);
			if (rooms.some(({ foes }) => foes.some(({ species }) => isKing(species)))) {
				found.set(floor, rooms);
			}
		}
		return found;
	}

	test("comes now and then, to a room nobody has to cross to reach the stairs", () => {
		let count = 0;
		for (let day = 1; day <= 6; day++) {
			for (let [floor, rooms] of visits(7, day)) {
				count++;
				expect(floor).toBeGreaterThanOrEqual(VISIT.from);
				expect(isCity(floor) || hasBoss(floor) || isThreshold(floor)).toBe(false);
				let held = rooms.filter(({ foes }) => foes.some(({ species }) => isKing(species)));
				expect(held).toHaveLength(1);
				let [room] = held;
				expect(room!.fixtures.every(({ kind }) => !kind.startsWith("stairs"))).toBe(true);
				let king = room!.foes.find(({ species }) => isKing(species))!;
				expect(kingsIn(stratumOf(7, floor))).toContain(king.species);
			}
		}
		expect(count).toBeGreaterThan(1);
		expect(count).toBeLessThan(40);
	}, 30_000);

	test("is not there again on the day it fell", () => {
		let [floor] = [...visits(7, 1).keys(), ...visits(7, 2).keys()];
		let day = visits(7, 1).has(floor!) ? 1 : 2;
		expect(visits(7, day, [`${floor}/king`]).has(floor!)).toBe(false);
	});

	test("is where the trip finds it again", () => {
		let seed = 7;
		let day = Array.from({ length: 20 }, (_, index) => index + 1).find(
			(one) => visits(seed, one).size > 0,
		)!;
		let [floor] = visits(seed, day).keys();
		let progress = { ...readyProgress(), growth: growthAt(floor!), deepest: 90, day };
		let game = new Playing(seed, progress);
		game.travelTo(floor!);
		let trip = game.describeTrip()!;
		let again = new Playing(seed, structuredClone(progress), { trip });
		let kingsOf = ({ rooms }: Game) =>
			rooms.flatMap(({ foes, id }) =>
				foes.flatMap(({ species, x, y }) => (isKing(species) ? [{ id, species, x, y }] : [])),
			);
		expect(kingsOf(game)).toHaveLength(1);
		expect(kingsOf(again)).toEqual(kingsOf(game));
	});
});

test("the rats of their king hold their ground when one of them falls", () => {
	let ratsBeside = (others: ReadonlyArray<"rat-king" | "rat">) => {
		let game = createFight(
			[...others, "rat" as const, "rat" as const].map((species, index) => ({
				species,
				at: { x: 100 + index * 30, y: 70 },
			})),
			{ awake: true, floor: 5 },
		);
		game.trapFoe(game.room.foes.at(-1)!, { power: 99, direction: { x: 1, y: 0 } });
		run(game, 0.02);
		return game.room.foes.filter(({ mind }) => mind?.afraid !== null).length;
	};
	expect(ratsBeside(["rat"])).toBe(2);
	expect(ratsBeside(["rat-king"])).toBe(0);
});

test("a king deeper down keeps more servants, hits harder for its floor and has a bar that lasts longer", () => {
	let [first, last] = [reignAt(BY_DEPTH.floors.from), reignAt(BY_DEPTH.floors.to)];
	expect(last.court).toBe(COURT.most);
	expect(first.court).toBeLessThan(last.court);
	expect(first.might).toBeLessThan(last.might);
	expect(first.most).toBeGreaterThan(last.most);
	expect(reignAt(90)).toEqual(last);
	let bar = (floor: number) => {
		let { game, king } = facing("orc-king", { floor });
		king.armor.condition = 0;
		king.action = { kind: "rest", time: 0, length: 9 };
		game.strikeFoe(king, { power: 1e9, direction: { x: 0, y: -1 } });
		return barOf(king)!;
	};
	expect(bar(5)).toBeCloseTo(1 - first.most);
	expect(bar(20)).toBeCloseTo(1 - last.most);
});

test("the rat king starts with more beside it than the others, and digs once it is past half", () => {
	let room = createFight([]).room;
	seat(room, "rat-king", { floor: 20, random: createRandom(3) });
	expect(room.foes.map(({ species }) => species)).toEqual([
		"rat-king",
		...Array.from({ length: 6 }, () => "rat"),
	]);
	let { game, king } = facing("rat-king");
	king.life = 1;
	mindOf(king).phase = 1;
	let hasDug = false;
	wait(game, 40, () => (hasDug ||= mindOf(king).hidden));
	expect(hasDug).toBe(true);
	wait(game, 4, () => !mindOf(king).hidden);
	expect(mindOf(king).hidden).toBe(false);
});

/**
 * The story by depth: every fragment waits in the dungeon or in town, the Guild tells what it knows in
 * order, beating the one who went before opens the door, and both languages have every line.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import en from "~/resources/locales/story/en";
import es from "~/resources/locales/story/es";

import type { FragmentId, WorldFixture, WorldProgress, WorldRoom } from "./types";

import { createFloor } from "./dungeon";
import { destinationsFrom, newWorld, oldWorld, settleWorld } from "./memory";
import {
	beatGuardian,
	crystalGlow,
	fragmentsOn,
	hear,
	humOn,
	isDoorOpen,
	isGuardianHome,
	learn,
	meetGuardian,
	nextLegend,
	nextTruth,
	outbreaksUnder,
	sceneAtDoor,
	SCENES,
	visitGuardian,
	VISITS,
} from "./story";
import { FRAGMENTS, STRATA, TRUTHS } from "./types";

const FRESH = newWorld({ seed: 1, run: "a" });

/** Everything that tells a fragment on a floor. */
function toldOn(seed: number, floor: number, world: WorldProgress): WorldFixture[] {
	let rooms = createFloor(seed, { floor, world }) as WorldRoom[];
	return rooms.flatMap((room) => room.world.fixtures).filter(({ fragment }) => fragment);
}

/** Every key of a bundle, with the values its texts ask for. */
function shapeOf(texts: object, path = ""): string[] {
	return Object.entries(texts).flatMap(([key, value]) => {
		if (typeof value === "object") return shapeOf(value as object, `${path}${key}.`);
		let asked = [...String(value).matchAll(/\{\$\w+\}/g)].map(([one]) => one).sort();
		return [`${path}${key} ${asked.join()}`];
	});
}

describe("fragments", () => {
	test("each waits in one place, on the floors of its part of the story", () => {
		let bands = {
			carving: [1, 15],
			trick: [16, 30],
			friend: [31, 45],
			worry: [46, 60],
			plea: [61, 75],
		} as const;
		let floors = Array.from({ length: 100 }, (_, index) => index + 1);
		let found = floors.flatMap((floor) => fragmentsOn(floor).map((id) => ({ floor, id })));

		expect(found.map(({ id }) => id).sort()).toEqual(
			FRAGMENTS.filter((id) => !id.startsWith("legend")).sort(),
		);
		for (let { floor, id } of found) {
			let [from, to] = bands[id.split("-")[0] as keyof typeof bands];
			expect(floor).toBeGreaterThanOrEqual(from);
			expect(floor).toBeLessThanOrEqual(to);
		}
	});

	test("a floor holds all of its fragments, for new and old playthroughs", () => {
		for (let seed of [1, 2, 3, 4, 5]) {
			for (let world of [FRESH, settleWorld(oldWorld(), 80)]) {
				for (let floor = 1; floor <= 75; floor++) {
					let told = toldOn(seed, floor, world).map(({ fragment }) => fragment);
					expect(told).toEqual([...fragmentsOn(floor)]);
				}
			}
		}
	}, 30_000);

	test("the town tells its stories one by one, as the character goes deeper", () => {
		let world = FRESH;
		let told: (FragmentId | null)[] = [];
		for (let deepest of [0, 1, 1, 5, 9, 10, 40]) {
			let next = nextLegend(world, deepest);
			told.push(next);
			if (next !== null) world = hear(world, next);
		}

		expect(told).toEqual([null, "legend-1", null, "legend-2", null, "legend-3", null]);
		expect(hear(world, "legend-1")).toBe(world);
	});
});

describe("the Guild", () => {
	test("it keeps quiet without trust or without depth, and then tells one thing at a time", () => {
		expect(nextTruth(FRESH, { deepest: 75, reputation: 59 })).toBeNull();
		expect(nextTruth(FRESH, { deepest: 7, reputation: 100 })).toBeNull();

		let world = FRESH;
		for (let truth of TRUTHS) {
			expect(nextTruth(world, { deepest: 64, reputation: 85 })).toBe(truth);
			world = learn(world, truth);
		}
		expect(nextTruth(world, { deepest: 90, reputation: 100 })).toBeNull();
	});

	test("the last truths ask for more trust than the first", () => {
		let world = TRUTHS.slice(0, -1).reduce(learn, FRESH);

		expect(nextTruth(world, { deepest: 90, reputation: 84 })).toBeNull();
	});
});

describe("floor 75 and after", () => {
	test("the first meeting is long, the next ones short, and none after beating them", () => {
		let met = meetGuardian(FRESH);

		expect(sceneAtDoor(FRESH)).toBe("meeting");
		expect(sceneAtDoor(met)).toBe("rematch");
		expect(sceneAtDoor(beatGuardian(met, 80).world)).toBeNull();
	});

	test("beating them opens the door once, and floor 75 can be reached by transport", () => {
		let { isFirst, world } = beatGuardian(meetGuardian(FRESH), 80);

		expect(isFirst).toBe(true);
		expect(isDoorOpen(FRESH)).toBe(false);
		expect(isDoorOpen(world)).toBe(true);
		expect(isGuardianHome(world)).toBe(true);
		expect(world.story.opened).toBe(80);
		expect(destinationsFrom(world, 0)).toContain(75);
		expect(beatGuardian(world, 90)).toEqual({ isFirst: false, world });
	});

	test("the open door brings more outbreaks, on any floor, and quickens the crystals", () => {
		let { world } = beatGuardian(FRESH, 80);
		let beats = (one: WorldProgress) => {
			let glow = Array.from({ length: 4200 }, (_, index) => crystalGlow(one, 60, index / 100));
			return glow.filter((now, index) => now > 0.7 && (glow[index - 1] ?? 0) <= 0.7).length;
		};

		expect(outbreaksUnder(FRESH)).toEqual({ often: 1, anyFloor: false });
		expect(outbreaksUnder(world)).toEqual({ often: 2, anyFloor: true });
		expect(beats(FRESH)).toBe(3);
		expect(beats(world)).toBe(5);
	});

	test("the crystals glow softly at first and clearly by floor 46, and never go out", () => {
		let glowOn = (floor: number) =>
			Array.from({ length: 140 }, (_, index) => crystalGlow(FRESH, floor, index / 10));
		let [first, middle, deep] = [3, 30, 55].map((floor) => Math.max(...glowOn(floor)));

		expect(first).toBeLessThan(0.25);
		expect(middle).toBeGreaterThan(first! * 2);
		expect(Math.max(...glowOn(46))).toBeGreaterThan(0.9);
		expect(deep).toBeCloseTo(1);
		expect(Math.min(...glowOn(55))).toBeGreaterThan(0.4);
	});

	test("the crystals swell without a jolt, and stay in the middle of it without a time", () => {
		let glow = Array.from({ length: 840 }, (_, index) => crystalGlow(FRESH, 60, index / 60));
		let steps = glow.slice(1).map((now, index) => Math.abs(now - glow[index]!));

		expect(Math.max(...steps)).toBeLessThan(0.003);
		expect(crystalGlow(FRESH, 60, null)).toBeCloseTo((Math.max(...glow) + Math.min(...glow)) / 2);
	});

	test("the dungeon is heard from floor 31, louder down to 75", () => {
		expect([1, 30, 75, 200].map(humOn)).toEqual([0, 0, 1, 1]);
		expect(humOn(40)).toBeGreaterThan(humOn(31));
	});

	test("the game goes on below, floor after floor", () => {
		let { world } = beatGuardian(FRESH, 80);

		for (let floor of [76, 90, 120, 299, 300, 1000]) {
			expect(createFloor(1, { floor, world }).length).toBeGreaterThan(0);
		}
	});

	test("visits go through every line, and then repeat the later ones", () => {
		let { world } = beatGuardian(FRESH, 80);
		let lines: string[] = [];
		for (let visit = 0; visit < VISITS.all * 2; visit++) {
			let next = visitGuardian(world);
			lines.push(next.line);
			world = next.world;
		}

		expect(new Set(lines.slice(0, VISITS.all)).size).toBe(VISITS.all);
		expect(lines.slice(VISITS.all)).not.toContain("visit-1");
		for (let line of lines) expect(Object.keys(en.visits)).toContain(line);
	});
});

describe("the texts", () => {
	test("both languages have the same keys and ask for the same values", () => {
		expect(shapeOf(es)).toEqual(shapeOf(en));
	});

	test("there is one for each fragment, truth, stratum and line of a scene", () => {
		expect(Object.keys(en.fragments).sort()).toEqual([...FRAGMENTS].sort());
		expect(Object.keys(en.truths)).toEqual([...TRUTHS]);
		expect(Object.keys(en.strata)).toEqual([...STRATA, "abyss"]);
		expect(Object.keys(en.scenes)).toEqual(Object.keys(SCENES));
		for (let [name, lines] of Object.entries(SCENES)) {
			let texts = en.scenes[name as keyof typeof SCENES];
			expect(Object.keys(texts)).toEqual(lines.map(({ line }) => line));
		}
	});
});

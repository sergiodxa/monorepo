/**
 * The fight with Tiamat, played through the steps of the game: how she comes out of her circle bar by bar, whose turn it
 * is to strike, what reaches her heads, how they vanish and what is left once she is gone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { GameEvent, Room, Vector } from "../types";
import type { WorldProgress } from "../world/types";

import { press } from "../../../test/arena";
import { growthAt, readyProgress } from "../../../test/game";
import { FIXED_STEP } from "../balance";
import { enterRoom } from "../below";
import { Game, NO_CONTROLS } from "../engine";
import { endOf, isLair } from "../floor";
import { FIRST_GUARDED } from "../foes/guards";
import { mindOf } from "../foes/mind";
import { graceOf, isCovered } from "../foes/state";
import { DEFAULT_LOOK } from "../look";
import { readSave, SAVE_VERSION } from "../save";
import { DEPTHS } from "../world/balance";

import type { Tiamat } from "./tiamat";

import { CIRCLE, FALLS, FEET, RETURNS, RISES, SINKS } from "./balance";
import { darkenLair } from "./lair";
import { depthOf, sealsLeft } from "./seals";
import { awake, barsOf, isAttacking } from "./tiamat";

/** The world of a playthrough with every seal lit. */
function opened(seed: number): WorldProgress {
	let { world } = readyProgress();
	for (let count = 1; ; count++) {
		let floors = Array.from({ length: count }, (_, turn) => FIRST_GUARDED + turn * DEPTHS.stratum);
		let next = { ...world, bosses: floors.map((floor) => ({ floor, day: 1 })) };
		if (sealsLeft(seed, next) === 0) return next;
	}
}

/** The character beside the circle of the lair, which nobody has touched. */
function beside(seed = 3): { game: Game; room: Room } {
	let world = opened(seed);
	let progress = { ...readyProgress(), day: 9, growth: growthAt(200), deepest: 300, world };
	let game = new Game(seed, progress);
	game.travelTo(89);
	let room = game.rooms.find(isLair)!;
	game.current = room.id;
	Object.assign(game.hero, { x: CIRCLE.x, y: CIRCLE.y + 16, facing: "up" });
	game.step(NO_CONTROLS);
	game.takeEvents();
	return { game, room };
}

/** Lets the fight run with nobody at the buttons, the character kept whole and wherever a test wants them. */
function play(
	game: Game,
	seconds: number,
	{ at, until }: { at?: Vector; until?: () => boolean } = {},
): GameEvent["kind"][] {
	let heard: GameEvent["kind"][] = [];
	for (let time = 0; time < seconds && until?.() !== true; time += FIXED_STEP) {
		game.hero.wounds = 0;
		if (at !== undefined) Object.assign(game.hero, at);
		game.step(NO_CONTROLS);
		heard.push(...game.takeEvents().map(({ kind }) => kind));
	}
	return heard;
}

/** Tiamat with her five heads out and ready to strike. */
function facing(seed = 3): { game: Game; room: Room; tiamat: Tiamat } {
	let { game, room } = beside(seed);
	press(game, "dodge");
	play(game, RISES.first + 0.1);
	return { game, room, tiamat: room.tiamat! };
}

/** Lands a hit no armor stops on one of her heads. */
function smite(game: Game, tiamat: Tiamat, index: number): void {
	game.strikeFoe(tiamat.heads[index]!, { power: 1e15, direction: { x: 0, y: -1 } });
}

/** Empties the bar of the phase she is in. */
function empty(game: Game, tiamat: Tiamat): void {
	let { phase } = tiamat;
	for (let hit = 0; hit < 80 && tiamat.phase === phase; hit++) {
		smite(game, tiamat, awake(tiamat)[0]!.index);
		play(game, FIXED_STEP);
	}
	play(game, RISES.bar + 0.1);
}

describe("the circle", () => {
	test("calls five heads, which nothing hurts until they are out", () => {
		let { game, room } = beside();
		expect(room.foes).toHaveLength(0);
		press(game, "dodge");
		expect(room.foes).toHaveLength(5);
		let tiamat = room.tiamat!;
		smite(game, tiamat, 0);
		play(game, 0.5);
		expect(barsOf(tiamat).bars).toEqual([1, 1, 1]);
		play(game, RISES.first);
		expect(tiamat.stage).toBe("fights");
	});

	test("pushes whoever stands on it off", () => {
		let { game, room } = beside();
		press(game, "dodge");
		play(game, RISES.first);
		let { at } = room.tiamat!;
		let far = Math.hypot(
			(game.hero.x - at.x) / FEET.rising.x,
			(game.hero.y - at.y) / FEET.rising.y,
		);
		expect(far).toBeGreaterThan(0.95);
	});

	test("waits as it was for whoever leaves", () => {
		let { game, room, tiamat } = facing();
		empty(game, tiamat);
		game.current = game.rooms[endOf(game.rooms)]!.id;
		enterRoom(game);
		expect(room.tiamat).toBeUndefined();
		expect(room.foes).toHaveLength(0);
		expect(room.world!.fixtures.find(({ kind }) => kind === "circle")!.used).toBe(false);
	});
});

describe("the first bar", () => {
	test("has one head strike at a time, and all of them in turn", () => {
		let { game, tiamat } = facing();
		let struck = new Set<string>();
		play(game, 45, {
			at: { x: 320, y: 330 },
			until: () => {
				let striking = tiamat.heads.filter(isAttacking);
				expect(striking.length).toBeLessThanOrEqual(1);
				for (let { species } of striking) struck.add(species);
				return struck.size === 5;
			},
		});
		expect(struck.size).toBe(5);
	});

	test("moves the circle away from the character now and then", () => {
		let { game, tiamat } = facing();
		let at = { x: 320, y: 262 };
		let heard = play(game, 60, { at, until: () => tiamat.at.x !== CIRCLE.x });
		expect(tiamat.stage).toBe("rises");
		expect(Math.hypot(tiamat.at.x - at.x, tiamat.at.y - at.y)).toBeGreaterThan(100);
		expect(heard).toContain("tiamat-moved");
		play(game, SINKS.time + RISES.again);
		expect(tiamat.stage).toBe("fights");
	});

	test("goes down by the hardest hit when a blow reaches several heads", () => {
		let { game, tiamat } = facing();
		smite(game, tiamat, 0);
		play(game, FIXED_STEP);
		let one = 1 - barsOf(tiamat).bars[0]!;
		for (let index of [0, 1, 2, 3, 4]) smite(game, tiamat, index);
		play(game, FIXED_STEP);
		let all = 1 - one - barsOf(tiamat).bars[0]!;
		expect(one).toBeGreaterThan(0.02);
		expect(all).toBeCloseTo(one, 5);
	});

	test("lets a weapon in the hand reach only a head that is low", () => {
		let { game, tiamat } = facing();
		let low = 0;
		play(game, 25, {
			at: { x: 320, y: 262 },
			until: () => {
				for (let { foe } of awake(tiamat)) {
					let reaches = isCovered(foe, (at) => Math.hypot(at.x - foe.x, at.y - foe.y) < 1);
					let isUp = foe.action.kind === "hunt" || foe.action.kind === "windup";
					if (isUp && foe.y < tiamat.at.y - 60) expect(reaches).toBe(false);
					if (reaches && foe.action.kind === "rest") low++;
				}
				return tiamat.attacks >= 3;
			},
		});
		expect(low).toBeGreaterThan(60);
	});

	test("brings each low head near enough to the floor for a sword", () => {
		let { game, tiamat } = facing();
		let near = new Map<string, number>();
		play(game, 50, {
			at: { x: 320, y: 330 },
			until: () => {
				if (tiamat.stage !== "fights") return false;
				for (let { foe } of awake(tiamat)) {
					if (foe.action.kind !== "rest" || foe.action.time < 1) continue;
					let edge = tiamat.at.y + FEET.bars[0].y;
					let isBeside = Math.abs(foe.x - tiamat.at.x) > FEET.bars[0].x;
					let far = isBeside ? 0 : edge - foe.y - graceOf(foe);
					near.set(foe.species, far);
				}
				return near.size === 5;
			},
		});
		expect(near.size).toBe(5);
		for (let far of near.values()) expect(far).toBeLessThan(22);
	});
});

describe("the bars", () => {
	test("empty one after another, and nothing left of a hit goes on to the next", () => {
		let { game, tiamat } = facing();
		empty(game, tiamat);
		expect(tiamat.phase).toBe(1);
		expect(barsOf(tiamat).bars).toEqual([0, 1, 1]);
		empty(game, tiamat);
		expect(tiamat.phase).toBe(2);
		expect(barsOf(tiamat)).toEqual({ bars: [0, 0, 1], parts: [1, 1, 1, 1, 1] });
		expect(tiamat.heads).toHaveLength(5);
	});

	test("clear the floor and the air while she comes out", () => {
		let { game, tiamat } = facing();
		play(game, 1.2);
		let { phase } = tiamat;
		for (let hit = 0; hit < 80 && tiamat.phase === phase; hit++) {
			smite(game, tiamat, 2);
			play(game, FIXED_STEP);
		}
		expect(tiamat.stage).toBe("rises");
		expect(tiamat.heads.every((foe) => mindOf(foe).marks.length === 0)).toBe(true);
		let heard = play(game, RISES.bar - 0.2);
		expect(heard).not.toContain("wounded");
	});

	test("have her claws strike whoever stays close from the second on", () => {
		let { game, tiamat } = facing();
		empty(game, tiamat);
		let { at } = tiamat;
		let heard = play(game, 8, { at: { x: at.x, y: at.y + 24 } });
		expect(heard).toContain("tiamat-clawed");
	});

	test("have her walk after the character in the last one", () => {
		let { game, tiamat } = facing();
		empty(game, tiamat);
		empty(game, tiamat);
		let from = { ...tiamat.at };
		play(game, 14, { at: { x: 90, y: 330 } });
		expect(tiamat.at.x).toBeLessThan(from.x - 20);
		expect(tiamat.facing).not.toBe("right");
	});
});

describe("the last bar", () => {
	/** Tiamat whole, with some of her heads gone in the order given. */
	function whole(asleep: ReadonlyArray<number>): ReturnType<typeof facing> {
		let fight = facing();
		empty(fight.game, fight.tiamat);
		empty(fight.game, fight.tiamat);
		for (let index of asleep) {
			let before = fight.tiamat.asleep.length;
			for (let hit = 0; hit < 40 && fight.tiamat.asleep.length === before; hit++) {
				smite(fight.game, fight.tiamat, index);
			}
		}
		return fight;
	}

	test("lets her heads fall in the order the character chooses, and none comes back", () => {
		let { game, room, tiamat } = whole([3, 0]);
		expect(tiamat.asleep).toEqual(["tiamat-black", "tiamat-red"]);
		expect(tiamat.vanishing.map(({ index }) => index)).toEqual([3, 0]);
		play(game, 6);
		expect(tiamat.vanishing).toEqual([]);
		expect(room.foes).toHaveLength(3);
		expect(barsOf(tiamat).parts).toEqual([0, 1, 1, 0, 1]);
		expect(game.progress.world.tiamat).toBeNull();
	});

	test("has the last head strike again soon", () => {
		let count = ({ game, tiamat }: ReturnType<typeof facing>) => {
			let before = tiamat.attacks;
			play(game, 24, { at: { x: 320, y: 330 } });
			return tiamat.attacks - before;
		};
		expect(count(whole([0, 1, 2, 3]))).toBeGreaterThanOrEqual(5);
		expect(count(whole([]))).toBeGreaterThanOrEqual(8);
	});

	test("ends with a prize, the circle dark and the day written down", () => {
		let { game, room, tiamat } = whole([0, 1, 2, 3, 4]);
		expect(tiamat.stage).toBe("falls");
		expect(tiamat.vanishing.map(({ index }) => index)).toEqual([0, 1, 2, 3]);
		expect(game.progress.world.tiamat).toEqual({ day: 9, times: 1 });
		let heard = play(game, FALLS + 0.1);
		expect(heard).toContain("tiamat-gone");
		expect(room.tiamat).toBeUndefined();
		expect(room.foes).toHaveLength(0);
		expect(press(game, "dodge")).not.toContain("tiamat-came");
	});
});

describe("her sleep", () => {
	test("keeps the circle dark for its days and no longer", () => {
		let { game, room } = beside();
		let circle = room.world!.fixtures.find(({ kind }) => kind === "circle")!;
		let world = { ...game.progress.world, tiamat: { day: 9, times: 1 } };
		darkenLair({ ...game.progress, day: 9 + RETURNS, world }, game.rooms);
		expect(circle.used).not.toBe(true);
		darkenLair({ ...game.progress, day: 8 + RETURNS, world }, game.rooms);
		expect(circle.used).toBe(true);
	});

	test("is read as none from a save of before her", async () => {
		let progress = readyProgress();
		let { tiamat: _, ...world } = progress.world;
		let old = {
			version: SAVE_VERSION,
			seed: 3,
			look: DEFAULT_LOOK,
			progress: { ...progress, world },
		};
		let read = await readSave(JSON.stringify(old));
		if (!isSuccess(read)) throw read.error;
		expect(read.data.progress.world.tiamat).toBeNull();
	});
});

test("she is as deep as the last dragon of her seals", () => {
	for (let seed of [1, 3, 42, 7919]) {
		let world = opened(seed);
		expect(depthOf(seed, world)).toBe(world.bosses.at(-1)!.floor);
	}
});

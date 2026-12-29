/**
 * The Gate of Demons played through the steps of the game: its glyphs, its four monsters and its slime.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { describe, expect, test } from "vitest";

import type { DamageType } from "../../damage";
import type { Game } from "../../engine";
import type { Foe, Vector } from "../../types";
import type { RoomWorld } from "../../world/types";
import type { Laying } from "../style";

import { createFight, firstFoe, run } from "../../../../test/foes";
import { floorWearing } from "../../../../test/styled-floors";
import { mindOf } from "../../foes/mind";
import { CAST } from "../../foes/parties";
import { createFloor } from "../../world/dungeon";
import { TILE } from "../../world/geometry";
import { newWorld } from "../../world/memory";
import { CRIMSON_SLIME } from "../slimes/kinds";
import { laidIn } from "../style";

import type { Glyphs } from "./glyphs";

import { HEADS } from "./cerberus";
import { glyphAt, GLYPHS, layGlyphs } from "./glyphs";
import { LIVE_BOMB_FUSE } from "./live-bomb";
import { GATE } from "./style";
import { PALE_THREAD } from "./succubus";

/** The glyphs of a fight, new for each one since they remember who stepped on them. */
function glyphs(): Glyphs {
	return {
		things: [
			{ x: 80, y: 75 },
			{ x: 270, y: 75 },
		],
	};
}

/** Dresses the room of a fight in the style, with its detail when there is some. */
function dress(game: Game, laid: Glyphs | null = null): number[] {
	let spent: number[] = [];
	game.room.world = {
		style: "gate",
		detail: laid === null ? null : { style: "gate", laid, spent },
		rules: [],
		ground: game.room.tiles.map((row) => ".".repeat(row.length)),
		kind: "combat",
		harshness: 0,
		slits: [],
		fixtures: [],
		guardian: null,
		shut: false,
		boss: null,
	} as unknown as RoomWorld;
	return spent;
}

/** Lands a blow on a foe from a place, weak enough for it to stand. */
function strikeFrom(
	game: Game,
	foe: Foe,
	{ damage = "slash", from, power = 0.1 }: { damage?: DamageType; from: Vector; power?: number },
): void {
	let far = Math.hypot(foe.x - from.x, foe.y - from.y);
	let direction = { x: (foe.x - from.x) / far, y: (foe.y - from.y) / far };
	game.strikeFoe(foe, { power, direction, damage });
}

/** How much the character has taken, in armor and in life. */
function harmOf(game: Game): number {
	return game.hero.wounds + 1 - game.hero.armor.condition;
}

/** Whether a foe is winding a move up. */
function isWinding({ action }: Foe, move: string): boolean {
	return action.kind === "windup" && action.move === move;
}

describe("the glyphs", () => {
	test("stand on free floor, apart from each other", () => {
		let laid = 0;
		for (let seed = 1; seed <= 12; seed++) {
			let world = newWorld({ seed, run: "a" });
			let floor = floorWearing("gate", seed) + 1;
			for (let room of createFloor(seed, { cast: CAST, day: 1, floor, world })) {
				let carved = laidIn(room, GATE);
				if (carved === null) continue;
				laid++;
				expect(carved.things.length).toBeGreaterThanOrEqual(GLYPHS.least);
				for (let [index, at] of carved.things.entries()) {
					expect(room.tiles[Math.floor(at.y / TILE)]![Math.floor(at.x / TILE)]).toBe(".");
					for (let other of carved.things.slice(index + 1))
						expect(Math.hypot(other.x - at.x, other.y - at.y)).toBeGreaterThanOrEqual(GLYPHS.apart);
				}
			}
		}
		expect(laid).toBeGreaterThan(20);
	});

	test("are left out of a room where too few fit", () => {
		let free = ["xxxx", "x..x", "xxxx"];
		expect(layGlyphs({ free } as unknown as Laying, createRandom(1))).toBeNull();
	});

	test("sleep until somebody steps on one, and burn whoever stays, once", () => {
		let game = createFight([], { at: { x: 160, y: 150 } });
		let laid = glyphs();
		dress(game, laid);
		run(game, 3);
		expect(harmOf(game)).toBe(0);
		Object.assign(game.hero, { x: 80, y: 77 });
		run(game, GLYPHS.warning - 0.1);
		expect(harmOf(game)).toBe(0);
		let kinds = run(game, GLYPHS.lasts + 0.3);
		expect(kinds.filter((kind) => kind === "wounded" || kind === "stopped")).toHaveLength(1);
		expect(run(game, GLYPHS.cools - 0.5).filter((kind) => kind === "stopped")).toHaveLength(0);
	});

	test("spare whoever keeps walking, and catch the foe that comes behind", () => {
		let game = createFight([{ species: "skeleton", at: { x: 130, y: 77 } }], {
			at: { x: 80, y: 77 },
		});
		dress(game, glyphs());
		let foe = firstFoe(game);
		foe.moves = [];
		run(game, 0.1);
		Object.assign(game.hero, { x: 200, y: 150 });
		Object.assign(foe, { x: 80, y: 77 });
		foe.action = { kind: "stagger", time: 0, length: 9, push: { x: 0, y: 0 } };
		let before = foe.armor.condition + foe.life;
		run(game, 2);
		expect(harmOf(game)).toBe(0);
		expect(game.room.foes.length === 0 || foe.armor.condition + foe.life < before).toBe(true);
	});

	test("are dark again on another visit", () => {
		let laid = glyphs();
		let game = createFight([], { at: { x: 80, y: 77 } });
		dress(game, laid);
		run(game, 0.5);
		expect(glyphAt(laid, 0, 0).kind).toBe("dark");
	});
});

describe("the live bomb", () => {
	test("lights its fuse beside the character and blows up at its end", () => {
		let game = createFight([{ species: "live-bomb", at: { x: 60, y: 70 } }], {
			at: { x: 100, y: 70 },
			awake: true,
		});
		let bomb = firstFoe(game);
		run(game, 5, { until: () => mindOf(bomb).marks.length > 0 });
		let kinds = run(game, LIVE_BOMB_FUSE.fuse - 0.1);
		expect(kinds).not.toContain("burst");
		kinds = run(game, 0.3);
		expect(kinds).toContain("burst");
		expect(harmOf(game)).toBeGreaterThan(0);
		expect(game.room.foes).toHaveLength(0);
	});

	test("rolls away from a blow and bursts on whoever it meets", () => {
		let game = createFight(
			[
				{ species: "live-bomb", at: { x: 80, y: 70 } },
				{ species: "skeleton", at: { x: 150, y: 70 } },
			],
			{ at: { x: 56, y: 70 } },
		);
		let [bomb, other] = game.room.foes as [Foe, Foe];
		other.moves = [];
		other.action = { kind: "stagger", time: 0, length: 9, push: { x: 0, y: 0 } };
		let before = other.armor.condition + other.life;
		strikeFrom(game, bomb, { from: game.hero, power: 1e9 });
		expect(game.room.foes).toHaveLength(2);
		let kinds = run(game, 1);
		expect(kinds).toContain("burst");
		expect(harmOf(game)).toBe(0);
		expect(game.room.foes).not.toContain(bomb);
		expect(!game.room.foes.includes(other) || other.armor.condition + other.life < before).toBe(
			true,
		);
	});

	test("goes off however often it is hit once its fuse is lit", () => {
		let game = createFight([{ species: "live-bomb", at: { x: 80, y: 70 } }]);
		let bomb = firstFoe(game);
		let seen: string[] = [];
		for (let blow = 0; blow < 12 && !seen.includes("burst"); blow++) {
			strikeFrom(game, bomb, { from: { x: 160, y: 70 }, power: 1e9, damage: "slash" });
			seen.push(...run(game, 0.4));
		}
		expect(seen).toContain("burst");
	});

	test("falls to water without a blast", () => {
		let game = createFight([{ species: "live-bomb", at: { x: 80, y: 70 } }]);
		strikeFrom(game, firstFoe(game), { from: { x: 160, y: 70 }, power: 1e9, damage: "water" });
		expect(run(game, 2)).not.toContain("burst");
		expect(game.room.foes).toHaveLength(0);
	});
});

describe("the greater demon", () => {
	/** A fight up to the moment the demon begins to open its ring. */
	function opening(): { game: Game; demon: Foe } {
		let game = createFight([{ species: "greater-demon", at: { x: 60, y: 70 } }], {
			at: { x: 200, y: 70 },
			awake: true,
		});
		let demon = firstFoe(game);
		run(game, 8, { until: () => isWinding(demon, "imp-ring") });
		run(game, 0.3);
		return { game, demon };
	}

	test("calls two imps out of its ring, which leave nothing but what the called ones do", () => {
		let { game, demon } = opening();
		expect(mindOf(demon).marks).toHaveLength(1);
		run(game, 1.5, { until: () => game.room.foes.length > 1 });
		run(game, 0.1);
		let imps = game.room.foes.filter(({ species }) => species === "imp");
		expect(imps).toHaveLength(2);
		expect(imps.every(({ isSpawned }) => isSpawned)).toBe(true);
		expect(mindOf(demon).marks.filter(({ tied }) => tied)).toHaveLength(0);
	});

	test("has its ring closed by any blow", () => {
		let { game, demon } = opening();
		strikeFrom(game, demon, { from: game.hero, power: 0.01 });
		expect(demon.action.kind).toBe("stagger");
		run(game, 2);
		expect(game.room.foes).toHaveLength(1);
	});
});

describe("the succubus", () => {
	/** A fight up to the moment her thread holds. */
	function held(): { game: Game; succubus: Foe } {
		let game = createFight([{ species: "succubus", at: { x: 60, y: 70 } }], {
			at: { x: 130, y: 70 },
			awake: true,
		});
		let succubus = firstFoe(game);
		let isHolding = () => succubus.action.kind === "act" && succubus.action.move === "pale-thread";
		run(game, 12, {
			until: () => {
				Object.assign(game.hero, { wounds: 0 });
				return isHolding();
			},
		});
		expect(isHolding()).toBe(true);
		return { game, succubus };
	}

	test("draws stamina and mana, and life once her thread has lasted whole", () => {
		let { game, succubus } = held();
		let { stamina } = game.hero;
		let { condition } = game.hero.armor;
		let { mana } = game.magic;
		run(game, 0.8);
		expect(game.hero.stamina).toBeLessThan(stamina);
		expect(game.magic.mana).toBeLessThanOrEqual(mana);
		expect(game.hero.armor.condition).toBe(condition);
		run(game, 2, { until: () => succubus.action.kind === "rest" });
		expect(game.hero.armor.condition).toBeLessThan(condition);
	});

	test("is cut by a blow and by distance", () => {
		let hit = held();
		strikeFrom(hit.game, hit.succubus, { from: hit.game.hero, power: 0.01 });
		expect(hit.succubus.action.kind).toBe("stagger");
		let far = held();
		Object.assign(far.game.hero, { x: far.succubus.x + PALE_THREAD.breaks + 20 });
		run(far.game, 0.05);
		expect(far.succubus.action.kind).toBe("rest");
	});
});

describe("cerberus", () => {
	test("bites, breathes fire and howls, always in the same order", () => {
		let game = createFight([{ species: "cerberus", at: { x: 60, y: 70 } }], {
			at: { x: 110, y: 70 },
			awake: true,
		});
		let dog = firstFoe(game);
		let seen: string[] = [];
		run(game, 30, {
			until: () => {
				game.hero.wounds = 0;
				let { action } = dog;
				if (action.kind === "windup" && seen.at(-1) !== action.move) {
					seen.push(action.move ?? "");
					expect(mindOf(dog).phase).toBe((seen.length - 1) % HEADS.length);
				}
				return seen.length === 6;
			},
		});
		let order: string[] = HEADS.map(({ id }) => id);
		expect(seen).toEqual([...order, ...order]);
	});
});

describe("the crimson slime", () => {
	/** A slime split in two far from the character. */
	function halves(): Game {
		let game = createFight([{ species: "crimson-slime", at: { x: 60, y: 70 } }], {
			at: { x: 280, y: 160 },
		});
		strikeFrom(game, firstFoe(game), { from: game.hero, power: 1e9 });
		expect(game.room.foes).toHaveLength(2);
		return game;
	}

	test("has halves that swell and burst when they are left alone", () => {
		let game = halves();
		let foes = game.room.foes.slice();
		expect(run(game, CRIMSON_SLIME.after - 0.3)).not.toContain("burst");
		run(game, 3, { until: () => foes.some((foe) => mindOf(foe).marks.length > 0) });
		expect(run(game, 5, { until: () => game.room.foes.length === 0 })).toContain("burst");
		expect(game.room.foes).toHaveLength(0);
	});

	test("has halves that fall to a blow like any other", () => {
		let game = halves();
		for (let foe of game.room.foes.slice()) strikeFrom(game, foe, { from: game.hero, power: 1e9 });
		expect(game.room.foes).toHaveLength(0);
		expect(run(game, 6)).not.toContain("burst");
	});
});

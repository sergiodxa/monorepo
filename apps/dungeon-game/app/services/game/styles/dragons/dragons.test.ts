/**
 * The lair of the dragons, played through the steps of the game: the breath of each color and what it leaves on the
 * floor, the vents, and how each beast that lives beside the dragons fights.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Game } from "../../engine";
import type { FoeSpecies } from "../../types";
import type { RoomWorld } from "../../world/types";

import { createFight, firstFoe, run } from "../../../../test/foes";
import { floorWearing } from "../../../../test/styled-floors";
import { mindOf } from "../../foes/mind";
import { CAST } from "../../foes/parties";
import { empower } from "../../rivals/power";
import { createFloor } from "../../world/dungeon";
import { TILE } from "../../world/geometry";
import { leave } from "../../world/leavings";
import { newWorld } from "../../world/memory";
import { stratumOf } from "../../world/strata";
import { laidIn } from "../style";

import type { Vents } from "./vents";

import { COATS, DRAGON_COLORS } from "./colors";
import { riddleOf } from "./sphinx";
import { DRAGONS } from "./style";
import { VENTS } from "./vents";

/** One vent under the character, and another far from them. */
const VENTED: Vents = {
	color: "blue",
	at: [
		{ x: 160, y: 156, offset: 0 },
		{ x: 60, y: 90, offset: 3 },
	],
};

/** A fight in a room of the lair, with its vents when asked for. */
function lairFight(
	species: ReadonlyArray<FoeSpecies>,
	at = { x: 160, y: 156 },
	vents: Vents | null = null,
): Game {
	let foes = species.map((one) => ({ species: one, at: { x: 160, y: 90 } }));
	let game = createFight(foes, { at, awake: true });
	game.room.world = {
		style: "dragons",
		detail: vents === null ? null : { style: "dragons", laid: vents, spent: [] },
		rules: [],
		ground: game.room.tiles.map((row) => ".".repeat(row.length)),
		kind: "combat",
		harshness: 1,
		slits: [],
		fixtures: [],
		shut: false,
		boss: null,
	} as unknown as RoomWorld;
	return game;
}

describe("the breath of a dragon", () => {
	test.each(DRAGON_COLORS)(
		"of the %s one warns for a second, then lands and leaves its own",
		(color) => {
			let game = lairFight([`${color}-dragon`], { x: 160, y: 150 });
			let foe = firstFoe(game);
			let isBreathing = () => foe.action.kind === "windup" && foe.action.move === `${color}-breath`;
			run(game, 15, { until: isBreathing });
			Object.assign(game.hero, { wounds: 0, action: { kind: "free" } });
			expect(isBreathing()).toBe(true);
			expect(mindOf(foe).marks).toHaveLength(COATS[color].breath.count);
			expect(run(game, 1)).not.toContain("wounded");

			let told = run(game, 1.2);
			expect(told.some((kind) => kind === "wounded" || kind === "stopped")).toBe(true);
			let { leaves } = COATS[color].breath;
			expect(game.room.leavings?.[0]?.kind).toBe(leaves?.kind);
		},
	);

	test("opens into a cone, and that of a whelp is a small one", () => {
		let reachOf = (species: FoeSpecies) => {
			let game = lairFight([species], { x: 160, y: 150 });
			let foe = firstFoe(game);
			run(game, 6, { until: () => mindOf(foe).marks.length > 0 });
			let { marks } = mindOf(foe);
			let radii = marks.map(({ radius }) => radius);
			expect(radii).toEqual([...radii].sort((one, other) => one - other));
			return Math.max(...marks.map((mark) => Math.hypot(mark.x - foe.x, mark.y - foe.y)));
		};
		expect(reachOf("red-whelp")).toBeLessThan(reachOf("red-dragon") * 0.6);
	});
});

describe("what a breath leaves", () => {
	test("changes how whoever stands in it walks, rolls and sees, and goes away", () => {
		let game = lairFight([]);
		let before = game.conditions;
		let at = { x: game.hero.x, y: game.hero.y, radius: 20, lasts: 1 };

		leave(game.room, { ...at, kind: "frost" });
		expect(game.conditions.slide).toBeGreaterThan(before.slide);
		leave(game.room, { ...at, kind: "shade" });
		expect(game.conditions.sight).toBeLessThan(before.sight);
		leave(game.room, { ...at, kind: "sprouts" });
		let grabbed = game.conditions.speed;
		expect(grabbed).toBeLessThan(before.speed);
		leave(game.room, { ...at, kind: "puddle" });
		expect(game.conditions.speed).toBeLessThan(grabbed);

		run(game, 1.1);
		expect(game.room.leavings).toBeUndefined();
		expect(game.conditions).toEqual(before);
	});
});

describe("the vents", () => {
	test("glow before they puff, once on whoever stands there, and leave what the color leaves", () => {
		let game = lairFight([], undefined, VENTED);
		expect(run(game, VENTS.every - VENTS.puffs - 0.1)).not.toContain("wounded");
		let told = run(game, VENTS.puffs + 0.2);
		expect(told.filter((kind) => kind === "wounded" || kind === "stopped")).toHaveLength(1);
		expect(game.room.leavings?.[0]?.kind).toBe("puddle");
	});

	test("open over free floor in the color of their lair, with only dragons of that color around", () => {
		let laid = 0;
		for (let seed = 1; seed <= 10; seed++) {
			let world = newWorld({ seed, run: "a" });
			let floor = floorWearing("dragons", seed) + 2;
			let { dragons } = stratumOf(seed, floor, world);
			for (let room of createFloor(seed, { cast: CAST, day: 1, floor, world })) {
				let others = DRAGON_COLORS.filter((color) => color !== dragons);
				for (let { species } of room.foes) {
					expect(
						others.some((color) => species.startsWith(`${color}-`) && /dragon|whelp/.test(species)),
					).toBe(false);
				}
				let vents = laidIn(room, DRAGONS);
				if (vents === null) continue;
				laid++;
				expect(vents.color).toBe(dragons);
				for (let { x, y } of vents.at)
					expect(room.tiles[Math.floor(y / TILE)]![Math.floor(x / TILE)]).toBe(".");
			}
		}
		expect(laid).toBeGreaterThan(20);
	});
});

describe("the beasts", () => {
	test("each head of a chimera attacks in its turn", () => {
		let game = lairFight(["chimera"]);
		let foe = firstFoe(game);
		let moves: string[] = [];
		for (let step = 0; step < 60 * 14; step++) {
			game.hero.wounds = 0;
			run(game, 1 / 60);
			if (foe.action.kind === "windup" && foe.action.time < 0.01) {
				moves.push(foe.action.move ?? "");
			}
		}
		expect(moves.slice(0, 4)).toEqual([
			"chimera-pounce",
			"chimera-flame",
			"chimera-spit",
			"chimera-pounce",
		]);
	});

	test("each volley of a manticore is wider than the one before", () => {
		let game = lairFight(["manticore"], { x: 160, y: 180 });
		let volleys: number[] = [];
		for (let step = 0; step < 60 * 6; step++) {
			let before = game.arrows.length;
			game.hero.wounds = 0;
			run(game, 1 / 60);
			if (game.arrows.length > before) volleys.push(game.arrows.length - before);
		}
		expect(volleys.slice(0, 3)).toEqual([1, 3, 7]);
	});

	test("a wyvern stings whoever is left behind it, and nobody who is ahead", () => {
		let game = lairFight(["wyvern"], { x: 160, y: 130 });
		let foe = firstFoe(game);
		run(game, 5, { until: () => foe.action.kind === "rest" });
		Object.assign(game.hero, { x: foe.x, y: foe.y - 24 });
		run(game, 0.05);
		expect(foe.action).toMatchObject({ kind: "windup", move: "wyvern-sting" });

		let other = lairFight(["wyvern"], { x: 160, y: 130 });
		let ahead = firstFoe(other);
		run(other, 5, { until: () => ahead.action.kind === "rest" });
		Object.assign(other.hero, { x: ahead.x, y: ahead.y + 24 });
		run(other, 0.05);
		expect(ahead.action.kind).toBe("rest");
	});

	test("one of the three signs of a sphinx is safe, and the others are not", () => {
		let outcomes = [0, 1, 2].map((step) => {
			let game = lairFight(["sphinx"], { x: 160, y: 156 });
			let foe = firstFoe(game);
			run(game, 6, { until: () => riddleOf(foe) !== null });
			let { safe, signs } = riddleOf(foe)!;
			let sign = signs[(safe + step) % 3]!;
			let isHit = false;
			for (let index = 0; index < 60 * 3; index++) {
				Object.assign(game.hero, { x: sign.x, y: sign.y });
				isHit ||= run(game, 1 / 60).some((kind) => kind === "wounded" || kind === "stopped");
			}
			return isHit;
		});
		expect(outcomes).toEqual([false, true, true]);
	});
});

test("a lair has the slime that changes color among whoever can wait in it", () => {
	for (let seed = 1; seed <= 5; seed++) {
		let floor = floorWearing("dragons", seed);
		let stratum = stratumOf(seed, floor, newWorld({ seed, run: "a" }));
		let known = CAST.partiesOf(stratum, floor).flatMap(({ species }) => species);
		expect(known).toContain("shifting-slime");
		expect(known).toContain(`${stratum.dragons!}-dragon`);
	}
});

test.each(DRAGON_COLORS)(
	"a grown %s dragon goes on with what it began while blows land on it",
	(color) => {
		let game = createFight([{ species: `${color}-dragon`, at: { x: 100, y: 80 } }], {
			at: { x: 200, y: 80 },
			awake: true,
		});
		let dragon = firstFoe(game);
		dragon.armor.condition = 0;
		for (let blow = 0; blow < 6; blow++) {
			game.strikeFoe(dragon, { power: 1, direction: { x: -1, y: 0 } });
			expect(dragon.action.kind).not.toBe("stagger");
			run(game, 0.3);
		}
		expect(game.room.foes).toContain(dragon);
	},
);

test("a dragon with a name has at least the life of any other", () => {
	let game = createFight([{ species: "red-dragon", at: { x: 100, y: 80 } }]);
	let dragon = firstFoe(game);
	let { life } = dragon;
	empower(dragon, { life: { near: 1, far: 1 }, might: 1, protection: 1 });
	expect(dragon.life).toBe(life);
});

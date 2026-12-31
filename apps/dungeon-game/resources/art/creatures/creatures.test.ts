/**
 * Checks every frame of every creature: that it keeps the size it announces, has a color for each of its
 * pixels in every coat, stays inside of its picture, and can be told apart by its shape.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { ABYSS_GUARDS } from "~/app/services/game/foes/guards";
import { LORDS } from "~/app/services/game/lords/kinds";
import { SLIMES_SPECIES } from "~/app/services/game/styles/slimes/species";
import { STRATA } from "~/app/services/game/world/types";

import type { Condition, CreatureDrawing } from "./creature";

import {
	drawCreature,
	drawMoment,
	feetOf,
	HEAVY,
	momentOf,
	poseFor,
	POSES,
	posesOf,
	sizeOfCreature,
	VIEWS,
} from "./creature";
import { HEADS } from "./heads";

import { CREATURES } from "./index";

const COATS = ["common", "strong", "rare", "rare-strong"] as const;
const BOSSES = [
	"minotaur",
	"arachne",
	"hydra",
	"talos",
	"fenrir",
	"typhon",
	"leviathan",
	"lindorm",
	"nidhogg",
	"ladon",
	...LORDS,
	"forerunner",
] as const;

/** The creatures whose look changes once their armor breaks. */
const ARMORED = [
	"treant",
	"drowned",
	"golem",
	"fallen",
	"talos",
	"forerunner",
	"bull-devotee",
] as const;

/** The creatures without a head to grow. */
const HEADLESS: ReadonlyArray<string> = ["crab", "haunted-sword", "jelly", "wisp"];

/** The ones that carry their heads forward or aside, or something over them, whose signs go over the tallest of their views. */
const LONG_NECKED: ReadonlyArray<string> = ["leviathan", "nidhogg", "ladon", "raiju", "tiamat-red"];

/** The weapons the one who went before can have. */
const WEAPONS = [
	"long-sword",
	"spear",
	"bow",
	"hammer",
	"dagger",
	"cestus",
	"short-sword",
	"scepter",
	"trident",
	"sling",
	"chakram",
] as const;

/** The frames of a creature in every view and pose of a phase, by name. */
function framesOf(
	creature: CreatureDrawing,
	condition: Condition = {},
	isGiant = false,
): Map<string, string[]> {
	let phase = condition.phase ?? 0;
	return new Map(
		VIEWS.flatMap((view) =>
			posesOf(creature).flatMap((pose) =>
				Array.from({ length: POSES[pose].frames }, (_, frame): [string, string[]] => [
					`${phase}/${view}/${pose}/${frame}`,
					drawMoment(creature, momentOf(pose, frame, view, condition), isGiant),
				]),
			),
		),
	);
}

/** The names of the frames that touch the edge of their picture, where something may be cut. */
function cutFrames(frames: ReadonlyMap<string, string[]>): string[] {
	return [...frames]
		.filter(([, grid]) => {
			let edges = [grid[0]!, grid.at(-1)!, ...grid.flatMap((row) => [row[0]!, row.at(-1)!])];
			return edges.some((keys) => /[^.]/.test(keys));
		})
		.map(([name]) => name);
}

/** The shape of a drawing without its colors. */
function shapeOf(grid: ReadonlyArray<string>): string {
	return grid.join("\n").replaceAll(/[^.\n]/g, "#");
}

describe.each(Object.entries(CREATURES))("%s", (id, creature: CreatureDrawing) => {
	let isBoss = (BOSSES as ReadonlyArray<string>).includes(id);
	let frames = new Map(
		(isBoss ? [0, 1, 2] : [0]).flatMap((phase) => [...framesOf(creature, { phase })]),
	);

	test("keeps its size, its feet and its colors in every frame", () => {
		let { height, width } = sizeOfCreature(creature);
		let keys = new Set<string>();
		for (let grid of frames.values()) {
			expect(grid).toHaveLength(height);
			expect(new Set(grid.map((row) => row.length))).toEqual(new Set([width]));
			for (let key of grid.join("")) keys.add(key);
		}
		keys.delete(".");
		for (let coat of COATS) {
			let { colors: palette } = drawCreature(creature, momentOf("idle", 0, "down"), coat);
			expect([...keys].filter((key) => !/^#[0-9a-f]{6}$/.test(palette[key] ?? ""))).toEqual([]);
		}
		let [x, y] = feetOf(creature);
		expect(x).toBeLessThan(width);
		expect(y).toBeLessThan(height);
	});

	test("has nothing cut by the edge of its picture", () => {
		expect(cutFrames(frames)).toEqual([]);
	});

	test("has room for a giant head in every frame, and grows it only when asked to", () => {
		let giant = new Map(
			(isBoss ? [0, 2] : [0]).flatMap((phase) => [...framesOf(creature, { phase }, true)]),
		);
		let { height, width } = sizeOfCreature(creature, true);
		for (let grid of giant.values())
			expect([grid.length, grid[0]!.length]).toEqual([height, width]);
		expect(cutFrames(giant)).toEqual([]);
		let painted = (grid: ReadonlyArray<string>) => grid.join("").replaceAll(".", "").length;
		let [own, grown] = [frames, giant].map((all) => painted(all.get("0/side/idle/0")!));
		if (HEADLESS.includes(id)) expect(grown).toBe(own);
		else expect(grown).toBeGreaterThan(own! * 1.1);
	}, 60_000);

	test("shows a different drawing for each thing it does", () => {
		for (let view of VIEWS) {
			let drawn = ["idle/0", "signal/1", "attack/1", "stagger/0", "tired/0", "fall/1"].map((name) =>
				frames.get(`0/${view}/${name}`)!.join("\n"),
			);
			expect(new Set(drawn).size).toBe(drawn.length);
		}
	});
});

/** Those that share the drawing of another one in colors of their own. */
const DYED = new Set<string>(["ice-wolf", "stone-golem", ...SLIMES_SPECIES.slice(1)]);

test("every creature has a shape of its own", () => {
	let shapes = Object.entries(CREATURES)
		.filter(([id]) => !DYED.has(id))
		.map(([, creature]) => shapeOf(drawMoment(creature, momentOf("idle", 0, "side"))));
	expect(new Set(shapes).size).toBe(shapes.length);
});

test.each(BOSSES)("%s looks different in each phase", (id) => {
	let drawn = [0, 1, 2].map((phase) =>
		drawMoment(CREATURES[id], momentOf("idle", 0, "down", { phase, isBare: phase > 0 })).join("\n"),
	);
	expect(new Set(drawn).size).toBe(3);
});

test("the guardian of each stratum is another one, drawn whole in colors of its own", () => {
	let { guardian } = CREATURES;
	let looks = STRATA.map((_, phase) => {
		let frames = framesOf(guardian, { phase });
		expect(cutFrames(frames)).toEqual([]);
		let keys = new Set([...frames.values()].flat().join(""));
		keys.delete(".");
		expect([...keys].filter((key) => guardian.palettes.common[key] === undefined)).toEqual([]);
		return drawMoment(guardian, momentOf("idle", 0, "down", { phase })).join("\n");
	});
	expect(new Set(looks).size).toBe(STRATA.length);
});

test.each(ARMORED)("%s looks different once its armor breaks", (id) => {
	let [whole, broken] = [false, true].map((isBare) => framesOf(CREATURES[id], { isBare }));
	expect(cutFrames(broken!)).toEqual([]);
	expect(broken!.get("0/down/idle/0")).not.toEqual(whole!.get("0/down/idle/0"));
	let keys = new Set([...broken!.values()].flat().join(""));
	keys.delete(".");
	expect([...keys].filter((key) => CREATURES[id].palettes.common[key] === undefined)).toEqual([]);
});

test.each(WEAPONS)("the one who went before fights with a %s", (weapon) => {
	let { forerunner } = CREATURES;
	for (let phase of [0, 2]) {
		let frames = framesOf(forerunner, { phase, weapon, isBare: true });
		expect(cutFrames(frames)).toEqual([]);
		let keys = new Set([...frames.values()].flat().join(""));
		keys.delete(".");
		expect([...keys].filter((key) => forerunner.palettes.common[key] === undefined)).toEqual([]);
	}
});

describe.each([0, 1, 2])("the adventurer number %i, up again,", (phase) => {
	test.each([...WEAPONS, "short-sword", "heavy-sword", "staff"] as const)(
		"fights with a %s",
		(weapon) => {
			let { risen } = CREATURES;
			for (let isBare of [true, false]) {
				let frames = framesOf(risen, { phase, weapon, isBare });
				expect(cutFrames(frames)).toEqual([]);
				let keys = new Set([...frames.values()].flat().join(""));
				keys.delete(".");
				expect([...keys].filter((key) => risen.palettes.common[key] === undefined)).toEqual([]);
			}
		},
	);
});

test("a creature without a pose does the nearest thing it can", () => {
	expect(poseFor(CREATURES.wolf, "roll")).toBe("walk");
	expect(poseFor(CREATURES.fallen, "roll")).toBe("roll");
	expect(poseFor(CREATURES.fallen, "yield")).toBe("tired");
	let guards: ReadonlyArray<string> = [...HEAVY, "rush"];
	let own = Object.keys(POSES).filter((pose) => !guards.includes(pose));
	expect(posesOf(CREATURES.forerunner)).toEqual(own);
	expect(poseFor(CREATURES.forerunner, "swing")).toBe("attack");
	expect(poseFor(CREATURES.forerunner, "recover")).toBe("idle");
});

test.each(ABYSS_GUARDS)("the dragon %s has the frames of a boss at the stairs", (species) => {
	expect(HEAVY.map((pose) => poseFor(CREATURES[species], pose))).toEqual([...HEAVY]);
});

test.each(Object.entries(CREATURES))("the head of a %s is where its signs go", (id, creature) => {
	let [x, y] = feetOf(creature);
	let tops = VIEWS.map((view) => {
		let grid = drawMoment(creature, momentOf("idle", 0, view));
		return y + (creature.lift ?? 0) - grid.findIndex((row) => /[^.]/.test(row.slice(x - 3, x + 4)));
	});
	let head = HEADS[id as keyof typeof HEADS];
	if (LONG_NECKED.includes(id)) tops = [Math.max(...tops)];
	for (let top of tops) expect(Math.abs(top - head)).toBeLessThanOrEqual(8);
});

test.each([
	"typhon",
	"leviathan",
	"lindorm",
	"nidhogg",
	"ladon",
	"fafnir",
	"wyvern",
	...["red", "blue", "white", "black", "green"].flatMap((color) => [
		`${color}-dragon`,
		`${color}-whelp`,
		`tiamat-${color}`,
	]),
])("%s keeps its own colors when it is strong or rare, and changes its eyes", (id) => {
	let { palettes } = CREATURES[id as keyof typeof CREATURES];
	let { x: eyes, ...colors } = palettes.common;
	for (let coat of ["strong", "rare", "rare-strong"] as const) {
		expect(palettes[coat]).toMatchObject(colors);
		expect(palettes[coat].x).not.toBe(eyes);
	}
});

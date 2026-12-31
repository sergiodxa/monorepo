/**
 * Checks the sheets: that each frame of a creature is where the game looks for it, that colors that let
 * the floor through keep doing so, and that looks that draw the same share a name.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { bitmapOf } from "../bitmap";
import { drawMoment, momentOf, paletteOf, POSES, posesOf, VIEWS } from "../creatures/creature";
import { CREATURES } from "../creatures/index";

import type { CreatureId } from "./sheet";

import { EFFECTS, effectsOf, FOE_EFFECTS } from "./effects";
import { orderOf, paintOrder } from "./orders";
import { paintFrames, placeOf } from "./sheet";

/** The shape of a frame of a sheet, with a mark for each painted pixel. */
function shapeOf(
	{ columns, frame, pixels }: ReturnType<typeof paintFrames>,
	index: number,
): string {
	let [left, top] = [(index % columns) * frame.width, Math.floor(index / columns) * frame.height];
	return Array.from({ length: frame.height }, (_, y) =>
		Array.from({ length: frame.width }, (_pixel, x) =>
			pixels.data[((top + y) * pixels.width + left + x) * 4 + 3] === 0 ? "." : "#",
		).join(""),
	).join("\n");
}

test("a color keeps how much it lets through, and a key without one stays clear", () => {
	let { pixels } = paintFrames([
		bitmapOf({ grid: ["ab."], palette: { a: "#ff8000", b: "#10203040" } }),
	]);
	expect([...pixels.data]).toEqual([255, 128, 0, 255, 16, 32, 48, 64, 0, 0, 0, 0]);
});

test.each<[CreatureId]>([["wolf"], ["fallen"], ["fenrir"]])(
	"every frame of %s is where the game looks for it",
	(id) => {
		let creature = CREATURES[id];
		let painted = paintOrder(orderOf({ id, coat: "common", condition: {} }));
		let seen = new Set<number>();
		for (let pose of ["idle", "attack", "tired", "fall"] as const) {
			for (let view of VIEWS) {
				for (let frame = 0; frame < POSES[pose].frames; frame++) {
					let index = placeOf(creature, pose, view, frame);
					seen.add(index);
					let grid = drawMoment(creature, momentOf(pose, frame, view));
					expect(shapeOf(painted, index)).toBe(grid.join("\n").replaceAll(/[^.\n]/g, "#"));
				}
			}
		}
		expect(seen.size).toBe(24);
	},
);

test.each(["common", "strong", "rare", "rare-strong"] as const)(
	"a creature drawn once wears its %s colors as if drawn for them",
	(coat) => {
		for (let isGiant of [false, true]) {
			let creature = CREATURES.wolf;
			let palette = paletteOf(creature, {}, coat);
			let drawings = posesOf(creature).flatMap((pose) =>
				VIEWS.flatMap((view) =>
					Array.from({ length: POSES[pose].frames }, (_, frame) => ({
						grid: drawMoment(creature, momentOf(pose, frame, view, {}), isGiant),
						palette,
					})),
				),
			);
			let painted = paintOrder(orderOf({ id: "wolf", coat, condition: {}, isGiant }));
			expect(painted).toEqual(paintFrames(drawings.map(bitmapOf)));
		}
	},
);

describe("a look", () => {
	test("keeps only what changes how the creature is drawn", () => {
		let condition = { phase: 2, isBare: true, weapon: "bow" } as const;
		expect(orderOf({ id: "wolf", coat: "rare", condition }).name).toBe("wolf/rare");
		expect(orderOf({ id: "golem", coat: "common", condition }).name).toBe("golem/common/true");
		expect(orderOf({ id: "forerunner", coat: "common", condition }).name).toBe(
			"forerunner/common/2/true/bow",
		);
	});

	test("shows the hand of the triton king empty while its trident is away", () => {
		let [full, empty] = [false, true].map((isBare) =>
			orderOf({ id: "triton-king", coat: "common", condition: { isBare } }),
		);
		expect(empty!.name).not.toBe(full!.name);
		expect(paintOrder(empty!).pixels.data).not.toEqual(paintOrder(full!).pixels.data);
	});
});

test("a giant head is a sheet of its own, with larger frames", () => {
	let look = { id: "wolf", coat: "common", condition: {} } as const;
	let [own, giant] = [orderOf(look), orderOf({ ...look, isGiant: true })];
	expect(giant.name).toBe("wolf-giant/common");
	expect(paintOrder(giant).frame.width).toBeGreaterThan(paintOrder(own).frame.width);
});

test("the effects of foes and of each spell are there by name", () => {
	for (let name of FOE_EFFECTS) expect(EFFECTS.has(name)).toBe(true);
	expect(FOE_EFFECTS).toContain("fireball/flight");
	expect(effectsOf("fireball")).toEqual([
		"fireball/flight",
		"fireball/impact",
		"fireball/explosion",
	]);
});

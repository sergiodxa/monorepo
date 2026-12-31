/**
 * Checks that `@sdxc/pixel-art` draws every frame of every creature to the last byte, straight from the
 * grids and after a trip through JSON.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { test } from "vitest";

import type { Flat } from "~/app/test/pixel-art";

import { expectTheSame } from "~/app/test/pixel-art";

import type { CreatureId } from "./studio/sheet";

import { drawMoment, momentOf, paletteOf, POSES, posesOf, VIEWS } from "./creatures/creature";
import { CREATURES } from "./creatures/index";

/** Every frame of a creature as it first shows itself. */
function framesOf(id: CreatureId): Flat[] {
	let creature = CREATURES[id];
	let palette = paletteOf(creature, {}, "common");
	return posesOf(creature).flatMap((pose) =>
		VIEWS.flatMap((view) =>
			Array.from({ length: POSES[pose].frames }, (_, frame) => ({
				grid: drawMoment(creature, momentOf(pose, frame, view, {})),
				palette,
			})),
		),
	);
}

test("every creature comes out the same in every frame", () => {
	for (let id of Object.keys(CREATURES) as CreatureId[]) expectTheSame(framesOf(id));
}, 120_000);

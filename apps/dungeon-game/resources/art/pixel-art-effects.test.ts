/**
 * Checks that `@sdxc/pixel-art` draws every frame of every effect to the last byte, straight from its
 * pixels and after a trip through JSON.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { test } from "vitest";

import { expectTheSame, flatten } from "~/app/test/pixel-art";

import { EFFECTS } from "./studio/effects";

test("every effect comes out the same in every frame", () => {
	for (let { draw, frames } of EFFECTS.values())
		expectTheSame(Array.from({ length: frames }, (_, frame) => flatten(draw(frame))));
}, 120_000);

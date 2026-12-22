/**
 * Tests for placing a building where its preview snapped it, and leaving every other command,
 * or a placement the pointer has since moved off, where the player pointed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import type { Command } from "~/app/services/simulation/commands";

import { snapped } from "./snap";

const OUTFALL: Command = {
	type: "place-building",
	actor: "g-city",
	building: "sewageOutfall",
	x: 10,
	y: 4,
};

test("places a building where the preview for that same pointer spot snapped it", () => {
	let snap = { from: JSON.stringify(OUTFALL), at: { x: 12, y: 5 } };
	expect(snapped(OUTFALL, snap)).toEqual({ ...OUTFALL, x: 12, y: 5 });
});

test("leaves a placement the pointer has moved off, and any other command, as it is", () => {
	let snap = { from: JSON.stringify(OUTFALL), at: { x: 12, y: 5 } };
	let moved: Command = { ...OUTFALL, x: 11 };
	expect(snapped(moved, snap)).toEqual(moved);
	let road: Command = { type: "demolish", actor: "g-city", x: 10, y: 4 } as Command;
	expect(snapped(road, snap)).toEqual(road);
	expect(snapped(OUTFALL, null)).toEqual(OUTFALL);
});

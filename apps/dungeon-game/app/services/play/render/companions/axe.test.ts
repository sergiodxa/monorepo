/**
 * The axes of a companion look away from the body from the front and from behind, and ahead from the side.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, it } from "vitest";

import type { Facing, Hand } from "~/app/services/game/types";
import type { Picture } from "~/resources/art/sprite";

import { restOf } from "~/app/services/play/render/stance";
import { AXE_IN_HAND } from "~/resources/art/people";

import type { Edge } from "./axe";

import { axeIn } from "./axe";
import { gearOf } from "./pictures";

/** A picture for each side, which only has to be told apart from the other. */
const AXES = { left: {} as Picture, right: {} as Picture } as const satisfies Record<Edge, Picture>;

/** The side the edge of an axe looks to. */
function edgeOf(picture: Picture): Edge {
	return picture === AXES.left ? "left" : "right";
}

/** The side the edge looks to in each hand, with the place of that hand. */
function edges(facing: Facing): Array<{ edge: Edge; hand: Hand; x: number }> {
	let { held } = restOf(gearOf("adventurer-8"), facing);
	return held.map(({ hand, x }) => {
		return { edge: edgeOf(axeIn(AXES, hand, facing).picture), hand, x };
	});
}

it.each(["down", "up"] as const)("the edges look away from the body facing %s", (facing) => {
	expect(edges(facing)).toHaveLength(2);
	for (let { edge, x } of edges(facing)) expect(edge).toBe(x < 0 ? "left" : "right");
});

it.each(["left", "right"] as const)("the edges look ahead facing %s", (facing) => {
	for (let { edge } of edges(facing)) expect(edge).toBe(facing);
});

it("the hand is on the handle, on either side", () => {
	let handle = { left: AXE_IN_HAND, right: AXE_IN_HAND.flipX() };
	for (let hand of ["left", "right"] as const) {
		let { from, picture } = axeIn(AXES, hand, "down");
		let [x, y] = from.map(Math.floor) as [number, number];
		expect(handle[edgeOf(picture)].get(x, y)).toBe("k");
	}
});

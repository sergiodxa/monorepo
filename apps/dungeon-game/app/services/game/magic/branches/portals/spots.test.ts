/**
 * Where the portals leave somebody, tried in every room of floors of every kind: always on ground that can be
 * stood on, with a way on foot back to where they were.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Room, Vector } from "../../../types";

import { createFloor, sizeOf } from "../../../floor";
import { isBlocked, standingOn } from "../../../movement";
import { turned } from "../../craft";

import { BLINK } from "./balance";
import { isOpen, settle, strideAhead } from "./spots";

/** A few of the free spots of a room, spread over all of it. */
function standsIn(room: Room): Vector[] {
	let { columns, rows } = sizeOf(room);
	let spots = Array.from({ length: columns * rows }, (_, index) =>
		standingOn(index % columns, Math.floor(index / columns)),
	);
	return spots.filter((spot) => !isBlocked({ room }, spot)).filter((_, index) => index % 9 === 0);
}

/** The eight ways from a spot. */
const WAYS = Array.from({ length: 8 }, (_, index) =>
	turned({ x: 0, y: -1 }, (index * Math.PI) / 4),
);

describe("where the portals leave somebody", () => {
	test.each([3, 8, 13, 18, 23, 28, 33, 38, 43, 48, 53, 58])("on floor %d", (floor) => {
		for (let room of createFloor(5, { floor })) {
			for (let from of standsIn(room)) {
				let ends = WAYS.flatMap((way) => {
					let reach = { x: from.x + way.x * BLINK.further, y: from.y + way.y * BLINK.further };
					return [strideAhead(room, from, way, BLINK.further), settle(room, reach, from)];
				});
				let wrong = ends.filter((end) => end !== null && !isOpen(room, end, from));
				expect(wrong).toEqual([]);
			}
		}
	});
});

/**
 * Building lots as the map draws them: yard tiles by owner, the ground each yard shows by use, and
 * the edge round footprint and yard together.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Building } from "~/app/services/simulation/types";

import { lotOutline, yardGround, yardOwners } from "./lots-view";

/** An operating 1×1 building of `type` at 2,2, with `yard` as flat rectangles when given. */
function lot(type: string, yard?: number[]): Building {
	return {
		id: `b-${type}`,
		type,
		x: 2,
		y: 2,
		width: 1,
		height: 1,
		owner: "a-city",
		status: "operating",
		network: null,
		connected: true,
		service: { electricity: 1, water: 1 },
		residents: 0,
		workers: 0,
		...(yard === undefined ? {} : { yard }),
	};
}

describe("yardOwners", () => {
	test("maps every yard tile to its building and leaves footprints out", () => {
		let house = lot("house", [3, 2, 1, 2]);
		let owners = yardOwners([house, lot("shop")], 10);

		expect([...owners.keys()].sort((a, b) => a - b)).toEqual([23, 33]);
		expect(owners.get(23)).toBe(house);
	});
});

describe("yardGround", () => {
	test("gives homes a lawn, shops a car park and industry a loading yard", () => {
		expect(yardGround(lot("house"))).toBe("lawn");
		expect(yardGround(lot("shop"))).toBe("parking");
		expect(yardGround(lot("factory"))).toBe("yard");
	});
});

describe("lotOutline", () => {
	test("runs round footprint and yard together, never between the house and its garden", () => {
		let edges = lotOutline(lot("house", [3, 2, 1, 1]));

		expect(edges).toHaveLength(6);
		expect(edges).not.toContainEqual([3, 2, 3, 3]);
		expect(edges).toContainEqual([2, 2, 2, 3]);
		expect(edges).toContainEqual([4, 2, 4, 3]);
	});
});

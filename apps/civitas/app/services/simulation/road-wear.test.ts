/**
 * Road wear reads a segment's length from its tiles, so a long straight street wears, fails and
 * costs by its whole length rather than by the turns it makes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { createSmallWorld } from "~/app/test/simulation";

import { segmentSteps } from "./road-wear";

describe("segmentSteps", () => {
	test("a straight street of eleven tiles runs ten steps, though it makes no turn", () => {
		let sim = createSmallWorld({}, { trackChanges: false });
		let built = sim.execute({
			type: "build-road",
			actor: sim.player,
			from: { x: 4, y: 4 },
			to: { x: 14, y: 4 },
		});
		if (!isSuccess(built)) throw new Error("The test street was refused");
		let [id] = sim.world.network().segmentsAt({ x: 8, y: 4 });
		let segment = sim.world.data.roads.segments[id ?? ""];
		if (segment === undefined) throw new Error("The test street has no segment");

		expect(segment.via).toEqual([]);
		expect(segmentSteps(sim.world, segment)).toBe(10);
	});
});

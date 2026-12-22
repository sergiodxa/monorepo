/**
 * Tests that restoring a world traces its flood basins while it loads, so the first storm after
 * a load reuses them instead of tracing the whole map's drainage inside a tick.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test, vi } from "vitest";

import type { DrawnHazard } from "../hazards";

let traced = 0;

vi.doMock("../basins", async (load) => {
	let basins = await load<typeof import("../basins")>();
	return {
		...basins,
		buildDrainage(...args: Parameters<typeof basins.buildDrainage>) {
			traced += 1;
			return basins.buildDrainage(...args);
		},
	};
});

test("a restored world's first storm reuses the basins traced while it loaded", async () => {
	let { createSmallWorld } = await import("~/app/test/simulation");
	let { Simulation } = await import("../engine");
	let { floodOf } = await import("./hazards");
	let saved = createSmallWorld({}, { trackChanges: false }).snapshot();
	traced = 0;
	let restored = Simulation.restore(saved, { trackChanges: false });
	expect(traced).toBe(1);

	let storm: DrawnHazard = { kind: "storm", magnitude: 60, start: 0, duration: 4 };
	floodOf(restored.world, storm);
	expect(traced).toBe(1);
});

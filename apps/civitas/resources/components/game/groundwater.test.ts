/**
 * The water the page reads from the engine: the aquifer a new world's wells pump gives each tile
 * under it a depth from its ground height, and a groundwater change replaces the mirror.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { Simulation } from "~/app/services/simulation/engine";
import { headOf, wellAquifer } from "~/app/services/simulation/hydrology";

import { depthToWater, waterTable } from "./groundwater";
import { elevationAt } from "./relief";
import { applyChanges, createView } from "./view";

test("measures depth to water from the ground over the aquifer wells pump", () => {
	let view = createView(Simulation.create({ seed: "groundwater-test" }).snapshot());
	let table = waterTable(view);

	expect(table).not.toBeNull();
	if (table === null) return;
	expect(table.aquifer).toBe(wellAquifer(view.aquifers));
	let tile = table.aquifer.extent[0];
	if (tile === undefined) return expect.fail("aquifer without extent");
	let expected =
		elevationAt(view, tile.x, tile.y) - headOf(table.aquifer, view.tileSizeMeters ** 2);
	expect(depthToWater(view, table, tile.x, tile.y)).toBe(expected);
	expect(depthToWater(view, table, -1, -1)).toBeNull();
});

test("follows the monthly groundwater change", () => {
	let view = createView(Simulation.create({ seed: "groundwater-test" }).snapshot());

	applyChanges(view, [
		{ type: "groundwater", aquifers: [], river: { flow: 9000, allowance: 900 } },
	]);

	expect(waterTable(view)).toBeNull();
	expect(view.river).toEqual({ flow: 9000, allowance: 900 });
});

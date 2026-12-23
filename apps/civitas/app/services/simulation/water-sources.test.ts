/**
 * The ways to add water a town without a river is offered: a well field draws on the deep
 * aquifer anywhere, priced per m³ beside single wells, counting what the best ground yields.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { Simulation } from "./engine";
import { waterOffers } from "./water-sources";

test("offers a well field anywhere, at about a single well's price per m³", () => {
	let sim = Simulation.create({ seed: "well-field-offer" });
	let offers = waterOffers(sim.world, sim.player);
	let field = offers.find((offer) => offer.kind === "wellField");
	let well = offers.find((offer) => offer.kind === "well");

	expect(field).toMatchObject({ site: "anywhere", upfront: 250_000 });
	if (field === undefined || well === undefined) return expect.fail("missing well offers");
	expect(field.capacity).toBeGreaterThan(0);
	expect(field.capacity).toBeLessThanOrEqual(1_000);
	expect(field.unitCost).toBeLessThanOrEqual(well.unitCost);
});

test("gives a new game's deep aquifer a regional extent that refills it", () => {
	let sim = Simulation.create({ seed: "well-field-offer" });
	let deep = sim.world.data.aquifers.at(-1);
	expect(deep?.regional?.conductance).toBeGreaterThan(0);
});

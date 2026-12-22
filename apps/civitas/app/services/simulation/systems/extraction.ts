/**
 * The extraction system: each day every operating extractor takes from the deposit of its
 * resource under its footprint, scaled by its service, and sells it on the external market, so a
 * finite stock pays its owner the margin over extraction cost until it runs out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { System } from "../system";
import type { Building } from "../types";
import type { World } from "../world";

import { DAY } from "../calendar";
import { efficiency } from "../indicators";
import { toCentavos } from "../money";
import { depositsUnder, extract, RESOURCES, unitCost, visibleDeposits } from "../resources";

/**
 * Runs daily in `settle`, after service is allocated, so an extractor without power takes
 * nothing that day. A deposit exhausted by one extractor yields nothing to the next.
 */
export const extraction: System = {
	name: "extraction",
	interval: DAY,
	owns: ["deposits"],
	phases: {
		settle({ world }) {
			let changed = false;
			for (let building of world.buildings()) {
				if (extractBy(world, building)) changed = true;
			}
			if (!changed) return;
			let { deposits, config } = world.data;
			world.changes.push({
				type: "deposits",
				deposits: structuredClone(visibleDeposits(deposits, config.settings.resourceDiscovery)),
			});
		},
	},
};

/**
 * Takes one day's extraction for `building`, if it extracts, from the first deposit of its
 * resource under it with stock left, and books the sale's margin to its owner. Whether a
 * deposit changed.
 */
function extractBy(world: World, building: Building): boolean {
	let extracts = world.content.buildings[building.type]?.extracts;
	if (extracts === undefined) return false;
	let resource = RESOURCES[extracts.resource];
	if (resource === undefined) return false;
	let share = efficiency(building, world.content);
	if (share === 0) return false;
	let deposits = world.data.deposits;
	let deposit = depositsUnder(deposits, building).find(
		(candidate) => candidate.resource === resource.id && candidate.remaining > 0,
	);
	if (deposit === undefined) return false;
	let result = extract(deposit, extracts.perDay * share, 1);
	if (result.taken === 0) return false;
	world.data.deposits = deposits.map((entry) => (entry.id === deposit.id ? result.deposit : entry));
	let margin = result.taken * (resource.price * deposit.grade - unitCost(resource, deposit));
	let external = world.data.city.external;
	if (margin > 0) world.transfer(external, building.owner, toCentavos(margin), "extraction");
	if (margin < 0) world.transfer(building.owner, external, toCentavos(-margin), "extraction");
	return true;
}

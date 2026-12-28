/**
 * What a side may have now: its faction allows it and it has what it asks for first, be it a technology
 * or a finished building.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { World } from "../world";

import { isStanding } from "./structure";

/** Whether a side can order something, or the id of what it needs first; `never` for another faction. */
export function availabilityOf(
	world: World,
	player: number,
	id: string,
): { state: "ready" | "never" } | { state: "needs"; what: string } {
	let { data } = world.pack;
	let side = world.players[player]!;
	if (!world.pack.allows(side.faction, id)) return { state: "never" };
	/** Neither what became something better, nor what others have yet to become. */
	if (world.currentOf(player, id) !== id) return { state: "never" };
	let ways = Object.entries(data.technologies).filter(([, { upgrades }]) => {
		return Object.values(upgrades).includes(id);
	});
	if (ways.length > 0 && !ways.some(([way]) => side.technologies.includes(way))) {
		return { state: "never" };
	}
	let { requires } = data.entities[id] ?? data.technologies[id]!;
	let missing = requires.find((need) => !hasMet(world, player, need));
	return missing === undefined ? { state: "ready" } : { state: "needs", what: missing };
}

/** Whether a side researched a technology, or has a building of a type standing. */
function hasMet(world: World, player: number, need: string): boolean {
	if (world.players[player]!.technologies.includes(need)) return true;
	for (let entity of world.entities.values()) {
		if (entity.owner === player && entity.type === need && isStanding(entity)) return true;
	}
	return false;
}

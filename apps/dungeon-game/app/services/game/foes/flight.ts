/**
 * Which foes fly. What is on the ground does nothing to them: they cross water at their usual speed and
 * no spike reaches them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { FoeSpecies } from "../types";

import { kingOf } from "../kings/kings";
import { lordOf } from "../lords/lords";
import { monsterOf } from "../styles/monsters";
import { isHead } from "../tiamat/kinds";

/** The ones that came before the styles, whose monsters say it themselves, as kings do. The heads of Tiamat are always over the floor. */
const FLYING: ReadonlySet<FoeSpecies> = new Set<FoeSpecies>([
	"bat",
	"sprite",
	"wasp",
	"wisp",
	"lantern-moth",
]);

/** Whether a species never touches the ground. */
export function flies(species: FoeSpecies): boolean {
	return (
		FLYING.has(species) ||
		isHead(species) ||
		[monsterOf(species), kingOf(species), lordOf(species)].some((one) => one?.flies === true)
	);
}

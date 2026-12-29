/**
 * The body of the crystal golem against magic: which spells it sends back at whoever cast them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Foe, Vector } from "../../types";

import { FACINGS } from "../../combat";
import { mindOf } from "../../foes/mind";

import { PRISM } from "./crystal-golem";

/** The name its wait between two spells sent back goes by among the waits of its attacks. */
const GLARE = "glare";

/** Whether a crystal golem is free to send a spell back: awake, and with no attack of its own on its way. */
export function isPrism({ action, species }: Pick<Foe, "action" | "species">): boolean {
	return species === "crystal-golem" && action.kind === "hunt";
}

/** Whether a spell going in a direction comes back from a foe. It then takes a moment to be ready for another. */
export function sendsBack(foe: Foe, { x, y }: Vector): boolean {
	if (!isPrism(foe)) return false;
	let front = FACINGS[foe.facing];
	if (x * front.x + y * front.y >= -PRISM.front * Math.hypot(x, y)) return false;
	let { cooldowns } = mindOf(foe);
	if ((cooldowns.get(GLARE) ?? 0) > 0) return false;
	cooldowns.set(GLARE, PRISM.again);
	return true;
}

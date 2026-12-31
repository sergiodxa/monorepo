/**
 * What necromancy shows: the ground opening as a skeleton rises, its bones coming apart, and the darkness
 * a mage throws.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { BONES } from "./necromancy/bones";
import { bursting } from "./necromancy/bursting";
import { erupting } from "./necromancy/erupting";
import { FLIGHT } from "./necromancy/flight";
import { LANDING } from "./necromancy/landing";
import { LEAVING } from "./necromancy/leaving";
import { rising } from "./necromancy/rising";
import { SOUL } from "./necromancy/soul";

/** The spell of the warrior. */
const skeletonWarrior = { rise: rising(20), falls: BONES } as const;

/** The spell of the archer. */
const skeletonArcher = { rise: rising(20), falls: BONES, impact: LANDING } as const;

/** The spell of the mage. */
const skeletonMage = {
	rise: rising(24),
	falls: BONES,
	flight: FLIGHT,
	impact: bursting(11, 5),
	explosion: bursting(26, 7),
} as const;

/** The spell that raises a foe. */
const raiseFallen = {
	rise: rising(26),
	falls: LEAVING,
	aura: SOUL,
	impact: LANDING,
	explosion: erupting(40),
} as const;

/** What every spell of necromancy shows. */
export const NECROMANCY_ANIMATIONS = {
	"skeleton-warrior": skeletonWarrior,
	"skeleton-archer": skeletonArcher,
	"skeleton-mage": skeletonMage,
	"raise-fallen": raiseFallen,
} as const;

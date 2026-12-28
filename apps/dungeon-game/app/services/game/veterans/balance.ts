/**
 * The numbers of the veterans, the common monsters with a name of their own because they have lived for so
 * long: how often a floor has one, how strong age makes it and what it leaves.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RankPower } from "../rivals/balance";
import type { Rarity } from "../types";

/** How strong a veteran is from a floor on, over a strong foe of its species there. */
interface AgePower extends RankPower {
	from: number;
}

/**
 * The veterans. `chance` is how likely a floor has one, which grows evenly from the first floor to the
 * second and stays there until `always`, the floor from which each one has its own. `grows` is what a
 * veteran that became a rival adds each time it wins again, `floors` how many it takes to be a century older,
 * and `luck`, `least` and `gems` are what one leaves.
 */
export const VETERANS = {
	chance: { from: { floor: 10, share: 0.15 }, to: { floor: 60, share: 0.85 } },
	always: 76,
	ages: [
		{ from: 10, life: { near: 14, far: 6 }, might: 1.2, protection: 1.1 },
		{ from: 31, life: { near: 17, far: 7 }, might: 1.3, protection: 1.1 },
		{ from: 61, life: { near: 20, far: 8 }, might: 1.4, protection: 1.1 },
	],
	grows: { life: { near: 3, far: 1 }, might: 0.1 },
	floors: 10,
	luck: 1.9,
	least: "rare",
	gems: 1,
} as const satisfies {
	chance: Record<"from" | "to", { floor: number; share: number }>;
	always: number;
	ages: ReadonlyArray<AgePower>;
	grows: Pick<RankPower, "life" | "might">;
	floors: number;
	luck: number;
	least: Rarity;
	gems: number;
};

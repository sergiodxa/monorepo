/**
 * What the spells of war show: a cry that opens as a wave, a banner in the floor and the ground it covers, a
 * dread with a face, and somebody who comes with a standard and leaves.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { covering } from "./war/covering";
import { driven } from "./war/driven";
import { falls } from "./war/falls";
import { flag } from "./war/flag";
import { fright } from "./war/fright";
import { looming } from "./war/looming";
import { rise } from "./war/rise";
import { roused } from "./war/roused";
import { shout } from "./war/shout";

/** What every spell of war shows. */
export const WAR_ANIMATIONS = {
	"battle-cry": { impact: shout, roused },
	banner: { flag, area: covering(58), wide: covering(76), impact: driven },
	terror: { impact: looming, sign: fright },
	"standard-bearer": { rise, falls },
} as const;

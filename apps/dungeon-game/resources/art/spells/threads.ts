/**
 * The spells of threads: the needle and its trail, the net that waits on the floor and the silk it wraps with,
 * the knot over each tied foe, and what comes and goes with the giant spider.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { WEB } from "~/app/services/game/magic/branches/threads/balance";

import { cocoon } from "./threads/cocoon";
import { knot } from "./threads/knot";
import { needleFlight } from "./threads/needle-flight";
import { opens } from "./threads/opens";
import { rises } from "./threads/rises";
import { silk } from "./threads/silk";
import { stitch } from "./threads/stitch";
import { unravels } from "./threads/unravels";
import { waits } from "./threads/waits";
import { wraps } from "./threads/wraps";

/** What every spell of threads shows. */
export const THREAD_ANIMATIONS = {
	needle: { flight: needleFlight, impact: stitch(9) },
	web: { area: waits(WEB.radius), wide: waits(WEB.wider), opens, impact: wraps, cocoon },
	"tied-fates": { impact: stitch(13), knot },
	"giant-spider": { rise: rises, falls: unravels, impact: stitch(11), silk },
} as const;

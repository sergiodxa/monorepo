/**
 * What the illusions show: a figure put together out of rose light, the one that comes apart in smoke, the
 * cloak of the invisibility, and the whirl that turns heads.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { bursting } from "./illusion/bursting";
import { CLOAK } from "./illusion/cloak";
import { DIZZY } from "./illusion/dizzy";
import { gathering } from "./illusion/gathering";
import { staying } from "./illusion/staying";
import { TURNS } from "./illusion/turns";
import { VANISHES } from "./illusion/vanishes";

/** What every spell of illusion shows. */
export const ILLUSION_ANIMATIONS = {
	decoy: { rise: gathering(18), falls: VANISHES, explosion: bursting(36) },
	invisibility: { impact: CLOAK },
	confusion: { impact: TURNS, area: staying(46), wide: staying(62), sign: DIZZY },
	double: { rise: gathering(24), falls: VANISHES, impact: bursting(12), explosion: bursting(42) },
} as const;

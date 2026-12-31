/**
 * What the spells of the body look like: a fist of red light that crosses the room, the plates of a hardened skin,
 * the trails of a frenzy, and the star Castor comes down from.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { beating } from "./body/beating";
import { closing } from "./body/closing";
import { falls } from "./body/falls";
import { flight } from "./body/flight";
import { impact } from "./body/impact";
import { plates } from "./body/plates";
import { rise } from "./body/rise";
import { trails } from "./body/trails";

/** What every spell of the body shows. */
export const BODY_ANIMATIONS = {
	"far-fist": { flight, impact },
	"hard-skin": { closing, plates },
	frenzy: { beating, trails },
	castor: { rise, falls },
} as const;

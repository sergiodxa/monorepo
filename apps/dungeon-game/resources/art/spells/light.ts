/**
 * The spells of light: a ray, the circle of a sanctuary with what rises from it, and the burst that
 * heals, with the sign of a wound that closes, and the being that comes down in a column of light.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { dawn } from "./light/dawn";
import { descent } from "./light/descent";
import { flight } from "./light/flight";
import { impact } from "./light/impact";
import { lit } from "./light/lit";
import { mended } from "./light/mended";

/** The ray: it flies, and it flashes where it lands. */
const RAY_OF_LIGHT = { flight, impact };

/** The circle of the sanctuary, at the size it starts with and at the one it grows to. */
const SANCTUARY = { area: lit(46), wide: lit(60) };

/** The light that heals: how it opens, at its two sizes, and the sign of a wound it closed. */
const HEALING = { impact: dawn(50, 7, 14), explosion: dawn(68, 7, 14), mended };

/** The being of light: a column brings it, its flash fills the room around it, and it goes out as a star. */
const LIGHT_ELEMENTAL = { rise: descent, impact, flash: dawn(58, 7, 16), falls: dawn(22, 6, 14) };

/** What every spell of light shows. */
export const LIGHT_ANIMATIONS = {
	"ray-of-light": RAY_OF_LIGHT,
	sanctuary: SANCTUARY,
	healing: HEALING,
	"light-elemental": LIGHT_ELEMENTAL,
} as const;

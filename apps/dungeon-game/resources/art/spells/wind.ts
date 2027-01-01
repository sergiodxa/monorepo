/**
 * The spells of the wind: a blade that flies, the funnel of a whirlwind with what it drags, and the
 * hurricane that turns around the character, open in its middle, with the gales that leave it, and the being that
 * gathers foes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { alights } from "./wind/alights";
import { around46 } from "./wind/around-46";
import { flight } from "./wind/flight";
import { gale } from "./wind/gale";
import { gale360 } from "./wind/gale-360";
import { gathering } from "./wind/gathering";
import { impact } from "./wind/impact";
import { whirl } from "./wind/whirl";

/** The blade of wind: it flies, and it breaks into curls. */
const GUST = { flight, impact };

/** The whirlwind, at the size it starts with and at the one it grows to. */
const WHIRLWIND = { area: whirl(42), wide: whirl(58) };

/** The hurricane around the character, and each of the gales that leave it. */
const HURRICANE = { area: around46, gale };

/** The being of air: it comes down in a funnel, gathers foes, blows them away and scatters. */
const AIR_ELEMENTAL = {
	rise: alights,
	aura: gathering,
	impact,
	slam: gale360(44, 6),
	falls: gale360(24, 6),
};

/** What every spell of wind shows. */
export const WIND_ANIMATIONS = {
	gust: GUST,
	whirlwind: WHIRLWIND,
	hurricane: HURRICANE,
	"air-elemental": AIR_ELEMENTAL,
} as const;

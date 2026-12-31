/**
 * What the spells of sound look like: rings of turquoise with a golden edge that spread, come back off the walls
 * and tremble over the floor, and what the llama of the night sky leaves with its hooves and its spit.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { blast } from "./sound/blast";
import { falls } from "./sound/falls";
import { flight } from "./sound/flight";
import { hoof } from "./sound/hoof";
import { humming } from "./sound/humming";
import { impact } from "./sound/impact";
import { rise } from "./sound/rise";
import { rung } from "./sound/rung";
import { sign } from "./sound/sign";
import { spit } from "./sound/spit";
import { splash } from "./sound/splash";

/** What every spell of sound shows. */
export const SOUND_ANIMATIONS = {
	"echo-wave": { flight, impact },
	boom: { sign, impact: blast(46), wide: blast(62) },
	resonance: { area: humming(62), wide: humming(82), impact: rung, explosion: blast(82) },
	"celestial-llama": { rise, falls, flight: spit, impact: splash, ring: hoof },
} as const;

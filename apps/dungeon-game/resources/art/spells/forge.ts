/**
 * What the spells of the forge show: the sparks of a weapon worked again, a shield that turns, swords that
 * come down and stay in the floor, and an armor that comes together and apart.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { dropping } from "./forge/dropping";
import { embers } from "./forge/embers";
import { falls } from "./forge/falls";
import { forging } from "./forge/forging";
import { landing } from "./forge/landing";
import { planted } from "./forge/planted";
import { rise } from "./forge/rise";
import { shield } from "./forge/shield";
import { sign } from "./forge/sign";

/** What every spell of the forge shows. */
export const FORGE_ANIMATIONS = {
	"enchanted-edge": { forging, embers },
	"floating-shield": { shield },
	"sword-rain": { sign, flight: dropping, impact: landing, planted },
	"living-armor": { rise, falls },
} as const;

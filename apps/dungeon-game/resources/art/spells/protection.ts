/**
 * What the spells of protection show: round shields of bronze and of light, the face of Medusa with her hair of
 * snakes, and a warrior who comes out of the marble. War and protection are the two that draw bronze.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { face } from "./protection/face";
import { falls } from "./protection/falls";
import { opening } from "./protection/opening";
import { rise } from "./protection/rise";
import { rising } from "./protection/rising";
import { shield } from "./protection/shield";
import { sinking } from "./protection/sinking";
import { standing } from "./protection/standing";
import { stared } from "./protection/stared";
import { struck } from "./protection/struck";

/** What every spell of protection shows. */
export const PROTECTION_ANIMATIONS = {
	barrier: { impact: opening, front: standing(1), edge: standing(0.42) },
	"shield-wall": { rise: rising, shield, ends: sinking, impact: struck },
	"medusa-gaze": { impact: stared, face },
	"marble-warrior": { rise, falls },
} as const;

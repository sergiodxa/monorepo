/**
 * The spells of water: a jet that flies and splashes, a column that bursts from floor that bubbles, the swells of
 * a wave from each side, and what comes with the cyclops, his rocks and the splash of his foot.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { STAMP } from "~/app/services/game/allies/kinds/cyclops";
import { GEYSER } from "~/app/services/game/magic/branches/water/balance";

import { bubbling } from "./water/bubbling";
import { column } from "./water/column";
import { crestOf } from "./water/crest-of";
import { flight } from "./water/flight";
import { rockBreaks } from "./water/rock-breaks";
import { rockFlight } from "./water/rock-flight";
import { sideOf } from "./water/side-of";
import { sinks } from "./water/sinks";
import { splash } from "./water/splash";
import { stamp } from "./water/stamp";
import { surfaces } from "./water/surfaces";

/** What every spell of water shows. */
export const WATER_ANIMATIONS = {
	"water-jet": { flight, impact: splash(13, 5, 18) },
	geyser: {
		sign: bubbling(GEYSER.radius),
		"wide-sign": bubbling(GEYSER.wider),
		impact: column(GEYSER.radius),
		wide: column(GEYSER.wider),
	},
	"tidal-wave": {
		right: sideOf(1),
		left: sideOf(-1),
		down: crestOf(1),
		up: crestOf(-1),
		impact: splash(20, 6, 16),
	},
	cyclops: {
		rise: surfaces,
		flight: rockFlight,
		impact: rockBreaks,
		slam: stamp(STAMP.radius),
		falls: sinks,
	},
} as const;

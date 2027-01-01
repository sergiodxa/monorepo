/**
 * The spells of darkness: a dart with its venom, a mist that lets whoever is inside be seen, and the
 * black sun of the eclipse with what it lets out at its end.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { claws } from "./darkness/claws";
import { cloud } from "./darkness/cloud";
import { ebb } from "./darkness/ebb";
import { flight } from "./darkness/flight";
import { pool } from "./darkness/pool";
import { splash } from "./darkness/splash";
import { sun } from "./darkness/sun";

/** The dart: it flies, and its venom splashes. */
const VENOM_DART = { flight, impact: splash };

/** The mist, at the size it starts with and at the one it grows to. */
const MIST = { area: cloud(40), wide: cloud(54) };

/** The eclipse: its sun, and the burst it ends with on each foe. */
const ECLIPSE = { sun, impact: ebb };

/** The shadow: a pool it comes out of, its claws, and the smoke it ends in. */
const SHADOW = {
	rise: pool(24, 9, 13),
	appear: pool(12, 6, 16),
	impact: claws,
	falls: pool(18, 7, 12),
};

/** What every spell of darkness shows. */
export const DARKNESS_ANIMATIONS = {
	"venom-dart": VENOM_DART,
	mist: MIST,
	eclipse: ECLIPSE,
	shadow: SHADOW,
} as const;

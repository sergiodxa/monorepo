/**
 * The spells of metal: a nail with a square head, a chain laid link by link behind its hook, the lines of a magnet
 * that run to its middle, the plates that shut on it, and the scrap a beast of iron is put together from.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { CLAMP, MAGNET } from "~/app/services/game/magic/branches/metal/balance";

import { clash } from "./metal/clash";
import { claw } from "./metal/claw";
import { dust } from "./metal/dust";
import { falls } from "./metal/falls";
import { field } from "./metal/field";
import { links } from "./metal/links";
import { magnet } from "./metal/magnet";
import { nail } from "./metal/nail";
import { prick } from "./metal/prick";
import { rise } from "./metal/rise";

/** What every spell of metal shows. */
export const METAL_ANIMATIONS = {
	nail: { flight: nail, impact: prick(12) },
	chains: { area: links, hook: claw(false), shut: claw(true), impact: prick(15) },
	magnet: {
		area: field(MAGNET.radius),
		wide: field(MAGNET.wider),
		body: magnet,
		impact: clash(CLAMP.radius),
		explosion: clash(CLAMP.wider),
	},
	"iron-beast": { rise, falls, dust },
} as const;

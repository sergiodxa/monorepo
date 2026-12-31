/**
 * The spells of portals: the doors that stay open, the flash of whoever goes through, the trail of a blink, the
 * wheel two places change by, and the feathers that come and go with the winged messenger.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Side } from "./portals/side";

import { door } from "./portals/door";
import { BLUE, feathers } from "./portals/feathers";
import { gate } from "./portals/gate";
import { prick } from "./portals/prick";
import { ripple } from "./portals/ripple";
import { trail } from "./portals/trail";
import { wheel } from "./portals/wheel";
import { whoosh } from "./portals/whoosh";

const ORANGE: Side = { light: "y", shade: "Y", glow: "G" };

/** What every spell of portals shows. */
export const PORTAL_ANIMATIONS = {
	blink: { impact: prick(8), leaves: gate(0.86, BLUE), arrives: gate(1, ORANGE), trail },
	swap: { impact: prick(9), wheel },
	"two-doors": {
		near: door(BLUE),
		far: door(ORANGE),
		opens: gate(1.15, BLUE),
		unfolds: gate(1.15, ORANGE),
		impact: ripple,
	},
	"winged-messenger": {
		rise: feathers({ count: 9, high: 34, out: 14, isDoor: true }),
		falls: feathers({ count: 11, high: 30, out: 16, isDoor: false }),
		appear: whoosh,
		impact: prick(9),
	},
} as const;

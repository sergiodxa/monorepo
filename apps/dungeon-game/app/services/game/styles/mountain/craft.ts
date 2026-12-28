/**
 * What the detail of the Oni Mountain does, and what its monsters do that no other one does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Foe } from "../../types";
import type { StyleCraft } from "../craft";

import { fullLifeOf } from "../../foes/state";

import { HEALING } from "./troll";

/** How long each troll has gone without a hit, and the life it had then. */
const UNHIT = new WeakMap<Foe, { life: number; since: number }>();

/** Gives a troll back some of its wounds and of its hide; a shield already broken stays broken. */
function mend(foe: Foe, seconds: number): void {
	let hide = HEALING.hide * seconds;
	foe.life = Math.min(fullLifeOf(foe), foe.life + HEALING.wounds * seconds);
	foe.armor.condition = Math.min(1, foe.armor.condition + hide);
	if (foe.shield !== null && foe.shield > 0) foe.shield = Math.min(1, foe.shield + hide);
}

/** What the style does. */
export const MOUNTAIN_CRAFT: StyleCraft = {
	monsters: {
		troll: {
			/** Closes its wounds and its hide while nobody hits it, unless it burns. */
			step(_game, foe, seconds) {
				let { life, since } = UNHIT.get(foe) ?? { life: foe.life, since: 0 };
				let isHurt = foe.life < life || foe.action.kind === "stagger" || foe.burning > 0;
				let next = isHurt ? 0 : since + seconds;
				if (next >= HEALING.after) mend(foe, seconds);
				UNHIT.set(foe, { life: foe.life, since: next });
				return false;
			},
		},
	},
};

/**
 * What the forge does as its spells leave: it works on the weapon, hangs a shield around the character, drops
 * swords on a place and stands up an empty armor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Aimed, Circle, Craft } from "../../craft";
import type { Crafts } from "../crafts";

import { isUnseen } from "../../../foes/state";
import { aimedOf, calling, landingOf } from "../../craft";

import { EDGE, FLOATING, PLANTED, RAIN } from "./balance";

/** How wide the ring is that shows a spell stays with the character. */
const OWN = 14;

/** The turn from one sword of the rain to the next, in radians, which never puts two in a line. */
const SCATTER = 2.4;

/** A spell that stays with the character for a while. */
function giving(of: (aimed: Pick<Aimed, "effects">) => { length: number; uses: number }): Craft {
	return {
		shapes: ({ hero: { x, y } }) => ({ circles: [{ x, y, radius: OWN }], foes: [], reach: 0 }),
		release: ({ cast, world }) => world.bestow({ ...cast, ...of(cast) }),
	};
}

/** Everything a rain covers, from the first sword to the last. */
function rainOf(aimed: Aimed): Circle {
	let spread = aimed.effects.has("reach") ? RAIN.wider : RAIN.spread;
	return { ...landingOf(aimed, RAIN.ahead), radius: spread + RAIN.radius };
}

/**
 * Swords that fall one after another, the first of them in the middle. Every other one goes for a foe inside
 * the area, each in turn, so the rain is worth its chant against a few as much as against many.
 */
const FALLING: Craft = {
	shapes: (aimed) => ({ circles: [rainOf(aimed)] }),
	release: (release) => {
		let { cast, field, world } = release;
		let { radius, x, y } = rainOf(aimedOf(release));
		let count = cast.effects.has("multiply") ? RAIN.more : RAIN.count;
		let inside = world.room.foes.filter(
			(foe) => !isUnseen(foe) && Math.hypot(foe.x - x, foe.y - y) <= radius,
		);
		for (let index = 0; index < count; index++) {
			let sought =
				index % 2 === 1 ? inside[((index - 1) / 2) % Math.max(1, inside.length)] : undefined;
			let far = (radius - RAIN.radius) * Math.sqrt(index / (count - 1));
			field.falls.push({
				kind: "sword",
				cast,
				x: sought?.x ?? x + Math.cos(index * SCATTER) * far,
				y: sought?.y ?? y + Math.sin(index * SCATTER) * far,
				time: 0,
				length: RAIN.fall + index * RAIN.between,
				radius: RAIN.radius,
			});
		}
	},
};

/** What the branch of the forge does. */
export const FORGE: Crafts<"forge"> = {
	spells: {
		"enchanted-edge": giving(({ effects }) => ({
			length: effects.has("endure") ? EDGE.longer : EDGE.time,
			uses: Infinity,
		})),
		"floating-shield": giving(({ effects }) => ({
			length: FLOATING.time,
			uses: effects.has("multiply") ? FLOATING.more : FLOATING.stops,
		})),
		"sword-rain": FALLING,
		"living-armor": calling("living-armor"),
	},
	zones: { planted: {} },
	falls: { sword: { leaves: { kind: "planted", ...PLANTED } } },
};

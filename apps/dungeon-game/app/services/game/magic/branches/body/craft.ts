/**
 * What the body does as its spells leave: it throws a fist across the room, or a one-two, and gives the character
 * a skin or a rhythm that lasts for a while.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Aimed, Craft } from "../../craft";
import type { Crafts } from "../crafts";

import { calling, openZone, throwBolts } from "../../craft";

import { FRENZY, JAB, SKIN } from "./balance";

/** How wide the ring is that shows a spell stays with the character. */
const OWN = 14;

/** A spell that stays with the character for a while, longer once it endures. */
function lasting({ longer, time }: { longer: number; time: number }): Craft {
	return {
		shapes: ({ hero: { x, y } }: Aimed) => ({
			circles: [{ x, y, radius: OWN }],
			foes: [],
			reach: 0,
		}),
		release: ({ cast, world }) => {
			let length = cast.effects.has("endure") ? longer : time;
			world.bestow({ ...cast, length, uses: Infinity });
		},
	};
}

/** Throws a fist straight ahead, and has the other one wait its moment once the spell knows a one-two. */
const PUNCH: Craft = {
	release: (release) => {
		let { cast, field, target, world } = release;
		throwBolts(release);
		if (!cast.effects.has("multiply")) return;
		openZone(
			{ cast: { ...cast, lasts: 1, power: cast.power * JAB.share }, field },
			{
				kind: "jab",
				x: world.hero.x,
				y: world.hero.y,
				half: target.direction,
				radius: 0,
				length: JAB.after,
				every: Infinity,
			},
		);
	},
};

/** What the branch of the body does. */
export const BODY: Crafts<"body"> = {
	spells: {
		"far-fist": PUNCH,
		"hard-skin": lasting(SKIN),
		frenzy: lasting(FRENZY),
		castor: calling("castor"),
	},
	zones: {
		jab: {
			isQuiet: true,
			end: (world, { cast, half }, field) =>
				throwBolts({ cast, field, world, target: { direction: half, foe: null } }),
		},
	},
	falls: {},
};

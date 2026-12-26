/**
 * What the illusions do as they leave: the decoy and the double rise where the aim shows, the invisibility
 * covers the character, and the confusion opens a place that turns whoever is inside against the rest.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Aimed, Circle, Craft } from "../../craft";
import type { SpellWorld, SpellZone } from "../../field";
import type { Crafts } from "../crafts";

import { confuse } from "../../../foes/stray";
import { aimedOf, calling, landingOf, openZone } from "../../craft";

import { CONFUSION } from "./balance";

/** Whom each place has already confused, so it takes hold of each foe once. */
const TURNED = new WeakMap<SpellZone, Set<number>>();

/** What a confusion covers. */
function whirlOf(aimed: Aimed): Circle {
	let radius = aimed.effects.has("reach") ? CONFUSION.wider : CONFUSION.radius;
	return { ...landingOf(aimed, CONFUSION.ahead), radius };
}

/** A place on the foe aimed at, or ahead, which touches each foe once. */
const WHIRL: Craft = {
	shapes: (aimed) => ({ circles: [whirlOf(aimed)] }),
	release: (release) => {
		let { cast, world } = release;
		let { stays } = CONFUSION;
		let whirl = whirlOf(aimedOf(release));
		openZone(release, {
			kind: "confusion",
			...whirl,
			length: cast.effects.has("area") ? stays.area : stays.plain,
			every: Infinity,
			power: cast.power * CONFUSION.touch,
			bite: CONFUSION.bite,
		});
		world.emit({ kind: "explosion", spell: cast.spell, ...whirl });
	},
};

/** Confuses whoever the place has touched and was not yet, so its touch never wakes them from it. */
function turnHeads({ room }: SpellWorld, zone: SpellZone): void {
	let { cast, next } = zone;
	let turned = TURNED.get(zone) ?? new Set<number>();
	TURNED.set(zone, turned);
	for (let foe of room.foes) {
		if (turned.has(foe.id) || !next.has(foe.id)) continue;
		turned.add(foe.id);
		confuse(foe, cast);
	}
}

/** What the branch of illusion does. */
export const ILLUSION: Crafts<"illusion"> = {
	spells: {
		decoy: calling("decoy"),
		invisibility: {
			shapes: () => ({ foes: [], reach: 0 }),
			release: ({ cast, world }) => {
				world.veil(cast);
				world.emit({ kind: "impact", spell: cast.spell, x: world.hero.x, y: world.hero.y });
			},
		},
		confusion: WHIRL,
		double: calling("double"),
	},
	zones: { confusion: { tend: turnHeads, opens: 0 } },
	falls: {},
};

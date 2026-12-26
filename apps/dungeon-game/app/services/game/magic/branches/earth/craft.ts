/**
 * What the earth does: a heavy stone that flies, a line of spikes that rises along the way the character
 * looks and stops where the floor does, and a giant who fights beside them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Aimed, Circle, Craft } from "../../craft";
import type { Crafts } from "../crafts";

import { isSolid } from "../../../floor";
import { aimedOf, calling, throwBolts } from "../../craft";

import { SPIKES } from "./balance";

/** The spikes of a line, from the closest to the furthest. The first thing in the way ends it. */
function spikesOf({ effects, hero, room, target }: Aimed): Circle[] {
	let { direction } = target;
	let spikes: Circle[] = [];
	for (let index = 1; index <= (effects.has("reach") ? SPIKES.more : SPIKES.count); index++) {
		let far = index * SPIKES.apart;
		let at = { x: hero.x + direction.x * far, y: hero.y + direction.y * far };
		if (isSolid(room, at.x, at.y)) break;
		spikes.push({ ...at, radius: SPIKES.radius });
	}
	return spikes;
}

/** A line of stone, which hits each foe once. */
const LINE_OF_SPIKES: Craft = {
	shapes: (aimed) => ({ circles: spikesOf(aimed) }),
	release: (release) => {
		let { cast, field, target } = release;
		let struck = new Set<number>();
		for (let [index, circle] of spikesOf(aimedOf(release)).entries()) {
			let length = SPIKES.rise + index * SPIKES.between;
			let way = target.direction;
			field.falls.push({ kind: "spike", cast, ...circle, time: 0, length, struck, way });
		}
	},
};

/** What the branch of earth does. */
export const EARTH: Crafts<"earth"> = {
	spells: {
		rock: { release: (release) => throwBolts(release) },
		spikes: LINE_OF_SPIKES,
		golem: calling("golem"),
	},
	zones: {},
	falls: { spike: {} },
};

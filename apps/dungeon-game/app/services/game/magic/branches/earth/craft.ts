/**
 * What the earth does: a heavy stone that flies, a line of spikes that rises along the way the character
 * looks and stops where the floor does, ground that shakes around them, and a giant who fights beside them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Aimed, Circle, Craft } from "../../craft";
import type { SpellField, SpellWorld, SpellZone } from "../../field";
import type { Crafts } from "../crafts";

import { stopsSpell } from "../../../floor";
import { aimedOf, calling, openZone, throwBolts } from "../../craft";

import { CRACKS, EARTHQUAKE, SPIKES } from "./balance";

/** The spikes of a line, from the closest to the furthest. The first thing in the way ends it. */
function spikesOf({ effects, hero, room, target }: Aimed): Circle[] {
	let { direction } = target;
	let spikes: Circle[] = [];
	for (let index = 1; index <= (effects.has("reach") ? SPIKES.more : SPIKES.count); index++) {
		let far = index * SPIKES.apart;
		let at = { x: hero.x + direction.x * far, y: hero.y + direction.y * far };
		if (stopsSpell(room, at.x, at.y)) break;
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

/** The ground an earthquake shakes as it starts. */
function quakeOf({ effects, hero }: Aimed): Circle {
	let radius = effects.has("reach") ? EARTHQUAKE.wider : EARTHQUAKE.radius;
	return { x: hero.x, y: hero.y, radius };
}

/** Ground that shakes where the character cast it, and stays there when they leave. */
const SHAKING: Craft = {
	shapes: (aimed) => ({ circles: [quakeOf(aimed)], foes: [], reach: 0 }),
	release: (release) => {
		let { every, time } = EARTHQUAKE;
		openZone(release, { kind: "quake", ...quakeOf(aimedOf(release)), length: time, every });
	},
};

/** Opens the cracks an earthquake leaves around its middle, once it has learned to. */
function crack(_world: SpellWorld, { cast, radius, x, y }: SpellZone, field: SpellField): void {
	if (!cast.effects.has("area")) return;
	let { bite, count, every, out, power, time } = CRACKS;
	for (let index = 0; index < count; index++) {
		let turn = ((index + 0.25) / count) * Math.PI * 2;
		openZone(
			{ cast, field },
			{
				kind: "crack",
				x: x + Math.cos(turn) * radius * out,
				y: y + Math.sin(turn) * radius * out,
				radius: CRACKS.radius,
				length: time,
				every,
				power: cast.power * power,
				bite,
			},
		);
	}
}

/** What the branch of earth does. */
export const EARTH: Crafts<"earth"> = {
	spells: {
		rock: { release: (release) => throwBolts(release) },
		spikes: LINE_OF_SPIKES,
		earthquake: SHAKING,
		golem: calling("golem"),
	},
	zones: { quake: { stuns: true, opens: EARTHQUAKE.opens, end: crack }, crack: {} },
	falls: { spike: {} },
};

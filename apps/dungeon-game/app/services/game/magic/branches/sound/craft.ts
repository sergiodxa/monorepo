/**
 * What sound does as its spells leave: a wave that comes back off the walls, a burst around the character, and a
 * place where every blow rings on the others.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Craft } from "../../craft";
import type { SpellEffect } from "../../spells";
import type { Crafts } from "../crafts";

import { aimedOf, calling, landingOf, openZone, throwBolts } from "../../craft";

import { BOOM, ECHO, RESONANCE } from "./balance";
import { burstOut, passBlows } from "./ringing";

/** How far something of sound reaches, by what its spell has learned. */
function spreadOf(
	effects: ReadonlySet<SpellEffect>,
	{ radius, wider }: { radius: number; wider: number },
): number {
	return effects.has("reach") ? wider : radius;
}

/** Throws a wave that goes through everybody and comes back off the walls, to hit them once more each time. */
const WAVE: Craft = {
	release: (release) => {
		throwBolts(release);
		let { cast, field } = release;
		let bounces = cast.effects.has("bounce") ? ECHO.more : ECHO.bounces;
		Object.assign(field.bolts.at(-1)!, { bounces, isEcho: true });
	},
};

/** Bursts around the character and stuns whoever is near, and once more a moment later when the spell repeats it. */
const BURST: Craft = {
	shapes: ({ effects, hero: { x, y } }) => ({
		circles: [{ x, y, radius: spreadOf(effects, BOOM) }],
		reach: 0,
	}),
	release: ({ cast, field, world }) => {
		let { x, y } = world.hero;
		let effects = new Set<SpellEffect>([...cast.effects, "stun"]);
		let radius = spreadOf(effects, BOOM);
		let burst = (length: number, share: number) =>
			field.falls.push({
				kind: "boom",
				cast: { ...cast, effects, power: cast.power * share },
				x,
				y,
				time: 0,
				length,
				radius,
			});
		burst(BOOM.falls, 1);
		if (effects.has("multiply")) burst(BOOM.falls + BOOM.again, BOOM.share);
	},
};

/** Opens a place where blows ring, with a first hit on whoever is inside. */
const RINGING: Craft = {
	shapes: (aimed) => {
		let radius = spreadOf(aimed.effects, RESONANCE);
		return { circles: [{ ...landingOf(aimed, RESONANCE.radius), radius }] };
	},
	release: (release) => {
		let { cast, field, world } = release;
		let radius = spreadOf(cast.effects, RESONANCE);
		let at = landingOf(aimedOf(release), RESONANCE.radius);
		let length = cast.effects.has("endure") ? RESONANCE.longer : RESONANCE.time;
		field.burst(world, cast, at, { power: cast.power, radius });
		openZone({ cast, field }, { kind: "resonance", ...at, radius, length, every: RESONANCE.every });
	},
};

/** What the branch of sound does. */
export const SOUND: Crafts<"sound"> = {
	spells: {
		"echo-wave": WAVE,
		boom: BURST,
		resonance: RINGING,
		"celestial-llama": calling("llama"),
	},
	zones: {
		resonance: {
			isQuiet: true,
			tend: (world, zone, _seconds, field) => passBlows(world, zone, field),
			end: burstOut,
		},
	},
	falls: { boom: {} },
};

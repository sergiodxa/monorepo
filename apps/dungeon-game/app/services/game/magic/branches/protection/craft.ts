/**
 * What protection does: a shield of light in front of the character, shields that rise side by side across the way
 * they aim, and a gaze that opens ahead and leaves of stone whoever it sees.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Aimed, Circle, Craft, Landing, Release } from "../../craft";
import type { Crafts } from "../crafts";

import { isUnseen } from "../../../foes/state";
import { petrify } from "../../../foes/stone";
import { pointAhead } from "../../aim";
import { aimedOf, calling, openZone } from "../../craft";

import { BARRIER, GAZE, SHIELDS } from "./balance";
import { gapTo } from "./line";

/** Where the shield of light opens: right in front of the character. */
function openingOf({ hero, room, target }: Aimed): Circle {
	return { ...pointAhead(room, hero, target.direction, BARRIER.ahead), radius: BARRIER.radius };
}

/** Raises the shield of light, which shoves whoever stands in front of the character as it opens. */
const RAISING: Craft = {
	shapes: (aimed) => ({ circles: [openingOf(aimed)], foes: [], reach: 0 }),
	release: (release) => {
		let { cast, field, target, world } = release;
		let opening = openingOf(aimedOf(release));
		let length = cast.effects.has("endure") ? BARRIER.longer : BARRIER.time;
		world.bestow({ ...cast, length, uses: BARRIER.stops });
		world.emit({ kind: "explosion", spell: cast.spell, ...opening });
		for (let foe of world.room.foes) {
			if (Math.hypot(foe.x - opening.x, foe.y - opening.y) > BARRIER.radius) continue;
			field.strike(world, cast, foe, { away: target.direction });
		}
	},
};

/** Where the shields rise: across the way the character aims, between them and the foe aimed at. */
function wallOf({ effects, hero, room, target }: Aimed): NonNullable<Landing["wall"]> {
	let { direction, foe } = target;
	let half = effects.has("reach") ? SHIELDS.longer : SHIELDS.half;
	let far = foe === null ? Infinity : Math.hypot(foe.x - hero.x, foe.y - hero.y) - SHIELDS.short;
	let ahead = Math.max(SHIELDS.short, Math.min(SHIELDS.ahead, far));
	return {
		...pointAhead(room, hero, direction, ahead),
		half: { x: -direction.y * half, y: direction.x * half },
		radius: SHIELDS.thick,
	};
}

/** Raises a wall in place of the last one, which shoves back whoever it rises under. */
function raise(release: Release): void {
	let { cast, field, target, world } = release;
	let wall = wallOf(aimedOf(release));
	field.zones = field.zones.filter((zone) => zone.kind !== "shields");
	for (let foe of world.room.foes) {
		if (gapTo(wall, foe) > SHIELDS.lands) continue;
		field.strike(world, cast, foe, { away: target.direction });
	}
	let length = cast.effects.has("endure") ? SHIELDS.lasting : SHIELDS.time;
	openZone(release, { kind: "shields", ...wall, length, every: Infinity });
}

/** Everything the gaze sees, from the nearest place to the furthest, as far as the walls let it. */
function seenBy({ effects, hero, room, target }: Aimed): Circle[] {
	let places = effects.has("reach") ? GAZE.places : GAZE.places.slice(0, -1);
	return places.map(({ ahead, radius }) => ({
		...pointAhead(room, hero, target.direction, ahead),
		radius,
	}));
}

/** Hurts whoever the gaze sees, once each, and leaves them of stone. */
function stare(release: Release): void {
	let { cast, field, world } = release;
	let seen = seenBy(aimedOf(release));
	for (let place of seen) world.emit({ kind: "explosion", spell: cast.spell, ...place });
	for (let foe of world.room.foes) {
		if (!seen.some(({ radius, x, y }) => Math.hypot(foe.x - x, foe.y - y) <= radius)) continue;
		if (isUnseen(foe)) continue;
		field.strike(world, cast, foe);
		petrify(foe, cast);
	}
}

/** What the branch of protection does. */
export const PROTECTION: Crafts<"protection"> = {
	spells: {
		barrier: RAISING,
		"shield-wall": { shapes: (aimed) => ({ wall: wallOf(aimed), foes: [] }), release: raise },
		"medusa-gaze": {
			shapes: (aimed) => ({ circles: seenBy(aimed), foes: [] }),
			release: stare,
		},
		"marble-warrior": calling("marble-warrior"),
	},
	zones: { shields: { isQuiet: true } },
	falls: {},
};

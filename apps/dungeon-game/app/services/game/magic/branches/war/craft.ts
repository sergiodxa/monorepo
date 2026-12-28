/**
 * What war does as its spells leave: a cry around the character, a banner in the floor, a dread that takes
 * hold of the foes of a place, and somebody who carries a standard.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Aimed, Circle, Craft, Release } from "../../craft";
import type { SpellWorld, SpellZone } from "../../field";
import type { Crafts } from "../crafts";

import { scare } from "../../../foes/fear";
import { isUnseen } from "../../../foes/state";
import { pointAhead } from "../../aim";
import { boonOf } from "../../boons";
import { aimedOf, calling, landingOf, openZone, turned } from "../../craft";

import { BANNER, CRY, TERROR } from "./balance";

/** Shouts: it shoves whoever is close, and leaves the next blows of the character stronger. */
const SHOUT: Craft = {
	shapes: ({ hero: { x, y } }) => ({
		circles: [{ x, y, radius: CRY.radius }],
		foes: [],
		reach: 0,
	}),
	release: ({ cast, field, world }) => {
		let { x, y } = world.hero;
		world.bestow({
			...cast,
			length: CRY.time,
			uses: cast.effects.has("endure") ? CRY.more : CRY.blows,
		});
		world.emit({ kind: "explosion", spell: cast.spell, x, y, radius: CRY.radius });
		field.burst(world, cast, { x, y }, { power: cast.power, radius: CRY.radius });
		let cry = boonOf(world.hero, "battle-cry");
		for (let id of cast.reached) cry?.met.add(id);
	},
};

/**
 * The ground a banner covers: around a point right ahead of the character, or to a side of it when they look
 * down, where the cloth would hang over them.
 */
function flownOver({ effects, hero, room, target }: Aimed): Circle {
	let radius = effects.has("reach") ? BANNER.wider : BANNER.radius;
	let { direction } = target;
	let way = direction.y > 0.5 ? turned(direction, BANNER.aside) : direction;
	return { ...pointAhead(room, hero, way, BANNER.ahead), radius };
}

/** Drives a banner into the floor, in place of the last one, which hits whoever it lands on. */
function plant(release: Release): void {
	let { cast, field, world } = release;
	let ground = flownOver(aimedOf(release));
	field.zones = field.zones.filter(
		(zone) => zone.kind !== "banner" || zone.cast.spell !== cast.spell,
	);
	let length = cast.effects.has("endure") ? BANNER.longer : BANNER.time;
	let { x, y } = ground;
	world.emit({ kind: "explosion", spell: cast.spell, x, y, radius: BANNER.lands });
	field.burst(world, cast, { x, y }, { power: cast.power, radius: BANNER.lands });
	openZone(release, { kind: "banner", ...ground, length, every: Infinity });
}

/** Gives stamina back to the character near a banner, once its spell has learned to. */
function rouse(world: SpellWorld, { cast, radius, x, y }: SpellZone, seconds: number): void {
	if (!cast.effects.has("stamina") || cast.spell !== "banner") return;
	let { hero } = world;
	if (Math.hypot(hero.x - x, hero.y - y) <= radius) world.refresh(BANNER.stamina * seconds);
}

/** What a terror takes hold of. */
function dreadOf(aimed: Aimed): Circle {
	let radius = aimed.effects.has("reach") ? TERROR.wider : TERROR.radius;
	return { ...landingOf(aimed, TERROR.ahead), radius };
}

/** Hurts the foes of a place and sends them running. */
function frighten(release: Release): void {
	let { cast, field, world } = release;
	let dread = dreadOf(aimedOf(release));
	world.emit({ kind: "explosion", spell: cast.spell, ...dread });
	field.burst(world, cast, dread, { power: cast.power, radius: dread.radius });
	for (let foe of world.room.foes) {
		let isInside = Math.hypot(foe.x - dread.x, foe.y - dread.y) <= dread.radius;
		if (isInside && !isUnseen(foe)) scare(foe, cast);
	}
}

/** What the branch of war does. */
export const WAR: Crafts<"war"> = {
	spells: {
		"battle-cry": SHOUT,
		banner: {
			shapes: (aimed) => ({ circles: [flownOver(aimed)], foes: [], reach: 0 }),
			release: plant,
		},
		terror: { shapes: (aimed) => ({ circles: [dreadOf(aimed)] }), release: frighten },
		"standard-bearer": calling("standard-bearer"),
	},
	zones: { banner: { isQuiet: true, tend: rouse } },
	falls: {},
};

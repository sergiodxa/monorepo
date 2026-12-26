/**
 * What light does, which looks after the character while it hurts foes: a quick ray, a circle that gives
 * stamina back, and a burst that treats a wound.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Aimed, Circle, Craft, Release } from "../../craft";
import type { SpellWorld, SpellZone } from "../../field";
import type { Crafts } from "../crafts";

import { aimedOf, calling, openZone, throwBolts } from "../../craft";

import { HEALING, SANCTUARY } from "./balance";

/** A circle around the character, larger once the spell reaches further. */
function around(
	{ effects, hero }: Aimed,
	{ radius, wider }: { radius: number; wider: number },
): Circle {
	return { x: hero.x, y: hero.y, radius: effects.has("reach") ? wider : radius };
}

/** A lit circle at the feet of the character. */
const LIT_CIRCLE: Craft = {
	shapes: (aimed) => ({ circles: [around(aimed, SANCTUARY)], foes: [], reach: 0 }),
	release: (release) =>
		openZone(release, {
			kind: "sanctuary",
			...around(aimedOf(release), SANCTUARY),
			length: SANCTUARY.time,
			every: SANCTUARY.every,
		}),
};

/** Hurts whoever is around every time, and treats what the character has when the floor still lets it. */
function heal(release: Release): void {
	let { cast, field, world } = release;
	let { radius, x, y } = around(aimedOf(release), HEALING);
	world.emit({ kind: "explosion", spell: cast.spell, x, y, radius });
	let mended = world.mend(cast.effects.has("multiply") ? HEALING.more : HEALING.wounds);
	if (mended > 0) world.emit({ kind: "mended", spell: cast.spell, x, y });
	if (cast.effects.has("stamina")) world.refresh(HEALING.stamina);
	field.burst(world, cast, { x, y }, { power: cast.power, radius });
}

/** A burst of light around the character. */
const HEALING_LIGHT: Craft = {
	shapes: (aimed) => ({ circles: [around(aimed, HEALING)], foes: [], reach: 0 }),
	release: heal,
};

/** Gives stamina to the character inside, and answers the mana it gives them too. */
function shelter(world: SpellWorld, { cast, radius, x, y }: SpellZone, seconds: number): number {
	let { hero } = world;
	if (Math.hypot(hero.x - x, hero.y - y) > radius) return 0;
	let stamina = cast.effects.has("stamina") ? SANCTUARY.more : SANCTUARY.stamina;
	world.refresh(stamina * seconds);
	return cast.effects.has("mana") ? SANCTUARY.mana * seconds : 0;
}

/** What the branch of light does. */
export const LIGHT: Crafts<"light"> = {
	spells: {
		"ray-of-light": { release: (release) => throwBolts(release) },
		sanctuary: LIT_CIRCLE,
		healing: HEALING_LIGHT,
		"light-elemental": calling("light-elemental"),
	},
	zones: { sanctuary: { tend: shelter } },
	falls: {},
};

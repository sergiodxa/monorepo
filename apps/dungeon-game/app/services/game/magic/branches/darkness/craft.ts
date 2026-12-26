/**
 * What darkness does, which wears foes out little by little: darts that poison, a mist where they lose
 * sight of the character, and an eclipse that takes strength from everyone in the room.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Aimed, Circle, Craft } from "../../craft";
import type { SpellField, SpellWorld, SpellZone } from "../../field";
import type { Crafts } from "../crafts";

import { mindOf } from "../../../foes/mind";
import { isUnseen } from "../../../foes/state";
import { aimedOf, calling, landingOf, openZone, throwBolts } from "../../craft";

import { ECLIPSE, MIST } from "./balance";

/** What a mist covers as it starts. */
function mistOf(aimed: Aimed): Circle {
	let radius = aimed.effects.has("reach") ? MIST.wider : MIST.radius;
	return { ...landingOf(aimed, MIST.ahead), radius };
}

/** A cloud on the foe aimed at, or ahead. */
const CLOUD: Craft = {
	shapes: (aimed) => ({ circles: [mistOf(aimed)] }),
	release: (release) =>
		openZone(release, {
			kind: "mist",
			...mistOf(aimedOf(release)),
			length: MIST.time,
			every: MIST.every,
			chase: release.cast.effects.has("chase") ? MIST.chase : 0,
		}),
};

/** The dark over the whole room. */
const DARK_SUN: Craft = {
	shapes: ({ room }) => ({ foes: room.foes.filter((foe) => !isUnseen(foe)), reach: 0 }),
	release: (release) => {
		let { x, y } = release.world.hero;
		openZone(release, {
			kind: "eclipse",
			x,
			y,
			radius: Infinity,
			length: ECLIPSE.time,
			every: ECLIPSE.every,
		});
	},
};

/** Hides the character from the foes inside, and for a moment from those who come out. */
function blind({ room }: SpellWorld, { radius, x, y }: SpellZone): void {
	for (let foe of room.foes) {
		if (Math.hypot(foe.x - x, foe.y - y) <= radius) mindOf(foe).lost = MIST.blinds;
	}
}

/** Lets the last strength of an eclipse out over the whole room, when it has it. */
function burst(world: SpellWorld, { cast, power, radius }: SpellZone, field: SpellField): void {
	if (!cast.effects.has("explode")) return;
	let { x, y } = world.hero;
	world.emit({ kind: "explosion", spell: cast.spell, x, y });
	let last = ECLIPSE.burst;
	field.burst(world, cast, { x, y }, { radius, power: power * last.power, bite: last.bite });
}

/** What the branch of darkness does. */
export const DARKNESS: Crafts<"darkness"> = {
	spells: {
		"venom-dart": { release: (release) => throwBolts(release) },
		mist: CLOUD,
		eclipse: DARK_SUN,
		shadow: calling("shadow"),
	},
	zones: { mist: { tend: blind }, eclipse: { end: burst } },
	falls: {},
};

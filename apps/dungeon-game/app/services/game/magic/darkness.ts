/**
 * The spells of darkness, which wear foes out little by little: darts that poison, a mist where they lose
 * sight of the character, and an eclipse that takes strength from everyone in the room.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isUnseen } from "../foes/state";

import type { Aimed, Circle, Craft } from "./craft";

import { ECLIPSE, MIST } from "./balance";
import { aimedOf, landingOf, openZone, throwBolts } from "./craft";

/** A dart with venom, or three. */
export const DART: Craft = { release: (release) => throwBolts(release, "venom-dart") };

/** What a mist covers as it starts. */
function mistOf(aimed: Aimed): Circle {
	let radius = aimed.effects.has("reach") ? MIST.wider : MIST.radius;
	return { ...landingOf(aimed, MIST.ahead), radius };
}

/** A cloud on the foe aimed at, or ahead. */
export const CLOUD: Craft = {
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
export const DARK_SUN: Craft = {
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

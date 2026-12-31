/**
 * The spells of energy: an orb with sparks that turn around it, a beam laid piece by piece, waves that open from
 * the character, and the light a being of energy comes from and goes back to.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { OVERFLOW } from "~/app/services/game/magic/branches/energy/balance";

import { dart } from "./energy/dart";
import { falls } from "./energy/falls";
import { flash } from "./energy/flash";
import { gathering } from "./energy/gathering";
import { gathers } from "./energy/gathers";
import { knot } from "./energy/knot";
import { orb } from "./energy/orb";
import { piece } from "./energy/piece";
import { rise } from "./energy/rise";
import { wave } from "./energy/wave";

/** What every spell of energy shows. */
export const ENERGY_ANIMATIONS = {
	"energy-orb": { flight: orb, impact: flash(17) },
	"energy-beam": {
		area: piece(8),
		wide: piece(12.5),
		start: knot(8, false),
		"wide-start": knot(12.5, false),
		end: knot(8, true),
		"wide-end": knot(12.5, true),
		impact: flash(12),
	},
	overflow: {
		impact: wave(OVERFLOW.radius, 9),
		explosion: wave(OVERFLOW.wider, 11),
		gathering,
	},
	"energy-spirit": { rise, falls, impact: flash(12), flight: dart, gathers },
} as const;

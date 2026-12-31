/**
 * A band of metal or leather with a forehead plate, from every side, which leaves the hairstyle in sight. Whoever
 * wears it gives it the tones of its material.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { sidesOf } from "../part";

/** The headband. `H` is the shadow it throws, on whatever is under it. */
export const HEADBAND = sidesOf({
	down: [
		5,
		[
			".......oo.......",
			"......onmo......",
			"onnnnnonmommmmMo",
			".HHHHHHoMoHHHHH.",
			"........o.......",
		],
	],
	side: [6, ["............oo..", "onnnnmmmmmmonmo.", ".HHHHHHHHHHHoMo.", ".............o.."]],
	up: [7, ["onnnnmmmmmmMMMMo", ".HHHHHHHHHHHHHH."]],
});

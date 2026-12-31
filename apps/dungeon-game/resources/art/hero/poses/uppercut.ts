/**
 * The arm of an uppercut from every side, which passes before the face. The body under it is the last moment of the
 * two fists.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { sidesOf } from "../part";

import { handed } from "./bodies";

/** The arm, from its fist down. */
export const UPPERCUT = sidesOf({
	down: [
		11,
		handed([".oo.............", "osso............", "oSSo............", "oTTo............"]),
	],
	side: [
		11,
		handed([".............oo.", "............osso", "............oSSo", "............oTTo"]),
	],
	up: [
		11,
		handed([".............oo.", "............osso", "............oSSo", "............oTTo"]),
	],
});

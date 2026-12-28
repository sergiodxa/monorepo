/**
 * The order the gods are offered in to a new character, from the way to fight that is easiest to understand
 * to the strangest one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { GodId } from "./types";

/** The gods in that order. */
const OFFERED = [
	"tyr",
	"athena",
	"ogun",
	"thor",
	"pollux",
	"hermes",
	"neith",
	"kagutsuchi",
	"amaterasu",
	"illapa",
	"skadi",
	"shu",
	"poseidon",
	"morrigan",
	"pachamama",
	"hephaestus",
	"hecate",
	"hades",
	"cernunnos",
	"odin",
	"loki",
] as const satisfies ReadonlyArray<GodId>;

/** The order of any list that has them all; one without a place in it is an error of its type, which names the god. */
type Whole = [Exclude<GodId, (typeof OFFERED)[number]>] extends [never]
	? ReadonlyArray<GodId>
	: Exclude<GodId, (typeof OFFERED)[number]>;

/** The gods in the order they are offered in. */
export const STYLE_ORDER: Whole = OFFERED;

/** The god some places away in that order, which goes around its ends. */
export function styleBeside(god: GodId, by: number): GodId {
	let count = STYLE_ORDER.length;
	return STYLE_ORDER[(STYLE_ORDER.indexOf(god) + by + count) % count]!;
}

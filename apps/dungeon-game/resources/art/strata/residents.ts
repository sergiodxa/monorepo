/**
 * Who waits below ground: the one who attends each service of a safe zone or a city, and the ones who tell what
 * they remember. The room draws them and the windows show their faces, so both name the same person.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { FragmentId, WorldFixture } from "~/app/services/game/world/types";

import type { PersonId } from "../people";

/** Who attends each service of a safe zone or a city. */
export const ATTENDANTS = {
	merchant: "neighbor-5",
	repairer: "neighbor-3",
	banker: "banker",
	clerk: "clerk",
	carrier: "carrier",
	shelter: "neighbor-6",
	inn: "neighbor-6",
} as const satisfies Partial<Record<WorldFixture["kind"], PersonId>>;

/** The looks of the ones who tell what they remember. */
export const TELLERS: ReadonlyArray<PersonId> = ["porter", "cook", "cobbler"];

/** The ones with a look of their own, by what they remember. */
export const NAMED: Readonly<Partial<Record<FragmentId, PersonId>>> = {
	"friend-1": "porter",
	"friend-2": "cook",
	"friend-3": "cobbler",
	"friend-4": "ema",
	"friend-5": "ilan",
	"friend-6": "ema",
};

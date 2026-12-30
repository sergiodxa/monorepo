/**
 * Who stands behind the counter that is open. The buildings of the town have a keeper each, and below ground the
 * same trades have somebody else, whom the room draws, so the face in the window is the one the player walked up to.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "~/app/services/game/engine";
import type { TradeId } from "~/app/services/game/types";
import type { EconomyKeeper } from "~/app/services/play/economy/visit";
import type { PersonId } from "~/resources/art/people";

import { ATTENDANTS } from "~/resources/art/strata/residents";

/** Who attends each counter of the town. */
const IN_TOWN = {
	guild: "keeper-guild",
	shop: "keeper-shop",
	smith: "keeper-smith",
	bank: "keeper-bank",
	armorer: "armorer",
	jeweler: "jeweler",
} as const satisfies Record<TradeId | EconomyKeeper, PersonId>;

/** Who attends each counter there is below ground. The rest are only in the town. */
const BELOW: Readonly<Partial<Record<TradeId | EconomyKeeper, PersonId>>> = {
	guild: ATTENDANTS.clerk,
	shop: ATTENDANTS.merchant,
	smith: ATTENDANTS.repairer,
	bank: ATTENDANTS.banker,
};

/** Who attends a counter, by where the character is. */
export function attending(counter: TradeId | EconomyKeeper, place: Game["place"]): PersonId {
	return (place === "floor" ? BELOW[counter] : undefined) ?? IN_TOWN[counter];
}

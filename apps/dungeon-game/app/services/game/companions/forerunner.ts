/**
 * The one who went before as a companion, with the weapon of the character's god as at the last door: hits in
 * a chain, and the turn that ends the patience of whoever stays close. Every number of theirs is here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { GodId } from "../types";

import { styleOf } from "../foes/adventurer";
import { GUILDMATES, WORSHIPS } from "../guildmates/cast";
import { godOfGuardian } from "../world/story";

import type { CompanionId, CompanionStyle, CompanionWeapon } from "./cast";

import { COMPANIONS } from "./cast";

/**
 * Their fight, in the units of the other ways: the hits of a chain and the seconds between two of them, and
 * for the signature move the seconds of its signal and the pixels it reaches all around.
 */
export const DUEL = {
	life: 3.7,
	speed: 66,
	draws: 0.9,
	presses: 55,
	windup: 0.36,
	strike: 0.16,
	rest: 1.25,
	share: 0.62,
	chain: { hits: 3, rest: 0.2 },
	signature: { windup: 0.52, around: 36 },
} as const;

/** Their style for each god, the same object every time. */
const STYLES = new Map<GodId, CompanionStyle>();

/** How they fight beside a character of a god, with the damage and the touch that god teaches in the Guild. */
function duelOf(god: GodId): CompanionStyle {
	let { shield, weapon } = styleOf(god);
	let follower = GUILDMATES.find((who) => WORSHIPS[who] === god) ?? GUILDMATES[0];
	let { damage, touch } = COMPANIONS[follower];
	let held = weapon === "fists" ? "cestus" : (weapon as CompanionWeapon);
	return { way: "duel", weapon: held, offhand: shield ? "shield" : null, damage, touch };
}

/** How somebody fights as a companion of a character who worships a god, or none. */
export function styleFor(who: CompanionId, own: GodId | null): CompanionStyle {
	if (who !== "noa") return COMPANIONS[who];
	let god = godOfGuardian(own);
	let style = STYLES.get(god) ?? duelOf(god);
	STYLES.set(god, style);
	return style;
}

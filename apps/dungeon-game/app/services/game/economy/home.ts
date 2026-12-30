/**
 * The character's home and what it gives: room in the chest, a better rest, a statue that blesses the next
 * trip, a yard to practice in and, in the two largest, a showcase. Homes are bought one after another, are never taken away, and cost
 * nothing to keep.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";

import type { Account, BankId, BlessingId, EconomyProgress, HomeStage, Outcome } from "./state";

import { HOMES, REST_MINUTES } from "./balance";
import { homeLimit, lend } from "./bank";
import { BLESSINGS, HOME_STAGES, refuse, settle, spend, withEconomy } from "./state";

/** The next home up from the character's, or null in the mansion. */
export function nextHome({ home }: EconomyProgress): HomeStage | null {
	return HOME_STAGES[HOME_STAGES.indexOf(home) + 1] ?? null;
}

/** The coins a home costs, the same for everybody and at any depth. */
export function homePrice(stage: HomeStage): number {
	return HOMES[stage].price;
}

/**
 * Moves to the next home, with part of its price lent by a bank or none. Fails with `owned` in the best
 * home, with the bank's own reasons for a loan, and `no-coins` when the rest cannot be paid.
 */
export function buyHome<A extends Account>(
	account: A,
	lent = 0,
	bank: BankId = "town",
): Outcome<A> {
	let stage = nextHome(account.economy);
	if (stage === null) return refuse("owned");
	let buyer = account;
	if (lent > 0) {
		let loan = lend(account, {
			bank,
			coins: lent,
			limit: homeLimit(account, stage, bank),
			purpose: { kind: "home" },
		});
		if (loan.status === "failure") return loan;
		buyer = loan.data.account;
	}
	let price = homePrice(stage);
	let paid = spend(buyer, price);
	if (paid === null) return refuse("no-coins");
	return settle(withEconomy(paid, { home: stage }), price);
}

/** The items the chest at home holds. */
export function chestSlots({ home }: EconomyProgress): number {
	return HOMES[home].chest;
}

/** Whether the home has a yard, with its dummy. */
export function hasYard({ home }: EconomyProgress): boolean {
	return HOMES[home].yard;
}

/** Whether the home has the showcase of the Collection. */
export function hasShowcase({ home }: EconomyProgress): boolean {
	return HOMES[home].showcase;
}

/** Sleeps in the character's own bed, which the next trip begins with. */
export function rest(economy: EconomyProgress): EconomyProgress {
	return { ...economy, isRested: true };
}

/** What a good rest multiplies stamina and mana by at the start of a trip, and the minutes it lasts. */
export function restBonus({ home, isRested }: EconomyProgress): {
	stamina: number;
	mana: number;
	minutes: number;
} {
	let more = 1 + (isRested ? HOMES[home].rest : 0);
	return { stamina: more, mana: more, minutes: more > 1 ? REST_MINUTES : 0 };
}

/** The blessings the statue offers today; the day and the seed decide them, and a better home offers more. */
export function blessingsToday(seed: number, { day, economy }: Account): BlessingId[] {
	let random = createRandom(seed).derive(`blessings-${day}`);
	return random.shuffle(BLESSINGS).slice(0, HOMES[economy.home].blessings);
}

/**
 * Takes one of today's blessings for the next trip. Fails with `busy` while one is waiting, and `nothing`
 * for one the statue does not offer today.
 */
export function takeBlessing<A extends Account>(
	account: A,
	seed: number,
	blessing: BlessingId,
): Outcome<A> {
	if (account.economy.blessing !== null) return refuse("busy");
	if (!blessingsToday(seed, account).includes(blessing)) return refuse("nothing");
	return settle(withEconomy(account, { blessing }), 0);
}

/** What the blessing in effect multiplies: the full bars, a weapon's power, wear, and the experience earned. */
export interface BlessingEffects {
	stamina: number;
	mana: number;
	power: number;
	wear: number;
	experience: number;
}

/** What a blessing gives in a home; without one everything stays as it is. */
export function blessingEffects(
	{ home }: EconomyProgress,
	blessing: BlessingId | null,
): BlessingEffects {
	let { strength } = HOMES[home];
	return {
		stamina: 1 + (blessing === "vigor" ? strength : 0),
		mana: 1 + (blessing === "focus" ? strength : 0),
		power: 1 + (blessing === "edge" ? strength : 0),
		wear: 1 - (blessing === "ward" ? strength : 0),
		experience: 1 + (blessing === "insight" ? strength : 0),
	};
}

/** The end of a trip, however it ended: its blessing and its rest are spent. */
export function endTrip(economy: EconomyProgress): EconomyProgress {
	return { ...economy, blessing: null, isRested: false };
}

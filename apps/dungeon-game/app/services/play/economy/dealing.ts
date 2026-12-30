/**
 * What the screen of the bank offers. Each offer is worked out from the rules of the
 * economy, tried on a copy of the playthrough first, so the menu shows the price and the refusal the
 * player will really get.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Result } from "@sdxc/result";

import { isFailure } from "@sdxc/result";

import type {
	Account,
	BankId,
	EconomyError,
	EconomyReason,
} from "~/app/services/game/economy/state";
import type { Progress } from "~/app/services/game/types";

import { keep } from "~/app/services/game/economy/state";

import type { Offer, Section } from "../trade-offers";

/** Why something could not be done here: the economy's own reasons, and a bag without room. */
export type Refusal = EconomyReason | "full";

/** What is asked before something that takes coins or an item for good. */
export interface Ask {
	title: string;
	note: string;
	confirm: string;
	cancel: string;
}

/** What pressing an offer does: it changes the playthrough, or answers why it did not. */
export interface Action {
	run: (patron: Progress) => Refusal | null;
	thanks: string;
	sound: "coins" | "buy";
	ask?: Ask;
}

/** An offer of the bank. */
export interface Dealing extends Offer {
	action: Action;
}

/** A part of the bank, with offers that can be carried out. */
export interface Desk extends Section {
	offers: ReadonlyArray<Dealing>;
}

/** What the offers are worked out from. */
export interface Visitor {
	t: I18n["t"];
	/** The seed of the playthrough, which decides what is on sale. */
	seed: number;
	patron: Progress;
	/** The bank that attends; the town's without it. */
	bank?: BankId;
	/** What a piece on sale costs here for each coin it costs in the town; the same without it. */
	priceRate?: number;
}

/** Why something cannot be done, in words. */
export function refusalText(t: I18n["t"], reason: Refusal): string {
	return t(`economy.reasons.${reason}`);
}

/** Keeps what a deal answered, or answers why there was none. */
export function carry(
	patron: Progress,
	outcome: Result<{ account: Account }, EconomyError>,
): Refusal | null {
	if (isFailure(outcome)) return outcome.error.reason;
	keep(patron, outcome.data.account);
	return null;
}

/** Finishes an offer that changes the playthrough: a rehearsal on a copy tells whether it can be done. */
export function dealing(
	{ patron, t }: Visitor,
	offer: Omit<Dealing, "reason" | "action">,
	action: Action,
): Dealing {
	let refusal = action.run(structuredClone(patron));
	return {
		...offer,
		reason: refusal === null ? null : refusalText(t, refusal),
		action,
	};
}

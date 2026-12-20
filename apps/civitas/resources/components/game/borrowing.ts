/**
 * The debt panel's figures and form reading: what the player owes, what the market would charge
 * for a new loan, and the borrow or repay command a submitted form makes. The engine prices the
 * quote and decides every command; the page converts units and words.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Command } from "~/app/services/simulation/commands";
import type { Loan } from "~/app/services/simulation/debt";

import { loansOf, quoteLoan, TERM_LIMITS } from "~/app/services/simulation/debt";
import { toCentavos, toUnits } from "~/app/services/simulation/money";
import { receivesSharing } from "~/app/services/simulation/sharing";

import type { WorldView } from "./view";

/** Terms the borrow form offers, in months, within the market's limits. */
export const TERMS: ReadonlyArray<number> = [12, 60, 120, 240, 360].filter(
	(months) => months >= TERM_LIMITS.min && months <= TERM_LIMITS.max,
);

/** What the player's government owes, in currency units, with its loans oldest first. */
export interface DebtSummary {
	loans: Loan[];
	outstanding: number;
	monthly: number;
	arrears: number;
}

/** The player's loans and their totals. */
export function debtOf(view: WorldView): DebtSummary {
	let loans = loansOf(view, view.player);
	let sum = (pick: (loan: Loan) => number) =>
		toUnits(loans.reduce((total, loan) => total + pick(loan), 0));
	return {
		loans,
		outstanding: sum((loan) => loan.outstanding),
		monthly: sum((loan) => loan.instalment),
		arrears: sum((loan) => loan.arrears),
	};
}

/** A quote as the panel shows it: the yearly rate in percent and the instalment in units. */
export interface QuoteFigures {
	ratePercent: number;
	instalment: number;
	/** Yearly debt service over yearly revenue, in percent; null before any revenue. */
	servicePercent: number | null;
}

/**
 * Whether the player's government receives a share of another's revenue, which it may pledge
 * to the lender for a lower rate. The engine refuses a pledge from any other government.
 */
export function canPledge(view: WorldView): boolean {
	return receivesSharing(view.revenueSharing, view.player);
}

/** What the market would charge the player for `amount` currency units over `termMonths`. */
export function quoteFor(
	view: WorldView,
	amount: number,
	termMonths: number,
	guarantee?: Loan["guarantee"],
): QuoteFigures | null {
	if (!(amount > 0)) return null;
	let quote = quoteLoan(view, view.player, toCentavos(amount), termMonths, guarantee);
	return {
		ratePercent: Math.round(quote.rate * 1000) / 10,
		instalment: toUnits(quote.instalment),
		servicePercent: Number.isFinite(quote.serviceShare)
			? Math.round(quote.serviceShare * 100)
			: null,
	};
}

/** The borrow command a submitted borrow form makes for `actor`, amounts in currency units. */
export function readBorrow(form: FormData, actor: string): Command {
	return {
		type: "borrow",
		actor,
		amount: Number(form.get("amount")),
		termMonths: Number(form.get("termMonths")),
		...(form.get("guarantee") === "shared-revenue" ? { guarantee: "shared-revenue" } : {}),
	};
}

/** The repay command a submitted repay form makes for `actor`, amounts in currency units. */
export function readRepay(form: FormData, actor: string): Command {
	let loan = form.get("loan");
	return {
		type: "repay",
		actor,
		loan: typeof loan === "string" ? loan : "",
		amount: Number(form.get("amount")),
	};
}

/**
 * The side panel's debt: what the city owes and pays each month, each loan with a form to repay
 * it early, and a form to borrow that quotes the market's rate as the player types. Every form
 * submits plainly, so the game reads it from the submit event and sends it to the engine.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { Button, Disclosure, Label, NumberField, PropertyList, Select } from "@sdxc/ui";
import { css, on } from "remix/component";

import type { Loan } from "~/app/services/simulation/debt";

import { formatCalendar } from "~/app/services/simulation/calendar";
import { toUnits } from "~/app/services/simulation/money";

import type { WorldView } from "./view";

import { debtOf, quoteFor, TERMS } from "./borrowing";

/** Whole currency units with thousands separators. */
const MONEY_FORMAT = new Intl.NumberFormat("en-US", {
	style: "currency",
	currency: "USD",
	maximumFractionDigits: 0,
});

/** The amount the borrow form starts at, in currency units. */
const DEFAULT_AMOUNT = 100_000;

/** The term the borrow form starts at, in months. */
const DEFAULT_TERM = 120;

/** What the player's government owes, its loans, and the borrow form. */
export function DebtPanel(handle: Handle<{ view: WorldView }>) {
	return () => {
		let { view } = handle.props;
		let debt = debtOf(view);
		return (
			<section mix={css({ display: "grid", gap: "0.375rem" })}>
				<h2 mix={css({ fontSize: "0.875rem", margin: "0" })}>Debt</h2>
				<PropertyList>
					<PropertyList.Item>
						<PropertyList.Label>Owed</PropertyList.Label>
						<PropertyList.Value>{MONEY_FORMAT.format(debt.outstanding)}</PropertyList.Value>
					</PropertyList.Item>
					<PropertyList.Item>
						<PropertyList.Label>Monthly instalments</PropertyList.Label>
						<PropertyList.Value>{MONEY_FORMAT.format(debt.monthly)}</PropertyList.Value>
					</PropertyList.Item>
					{debt.arrears === 0 ? null : (
						<PropertyList.Item>
							<PropertyList.Label>Past due</PropertyList.Label>
							<PropertyList.Value>{MONEY_FORMAT.format(debt.arrears)}</PropertyList.Value>
						</PropertyList.Item>
					)}
				</PropertyList>
				{debt.arrears === 0 ? null : (
					<p mix={css({ margin: "0", fontSize: "0.8125rem" })}>
						An instalment is past due, so the market lends nothing more until it is paid.
					</p>
				)}
				<Disclosure.Group>
					{debt.loans.map((loan) => (
						<LoanItem key={loan.id} loan={loan} />
					))}
					<BorrowForm view={view} />
				</Disclosure.Group>
			</section>
		);
	};
}

/** One loan: its terms when closed, and a form to repay some or all of it early when open. */
function LoanItem(handle: Handle<{ loan: Loan }>) {
	return () => {
		let { loan } = handle.props;
		let left = toUnits(loan.outstanding);
		let fieldId = `repay-${loan.id}`;
		return (
			<Disclosure>
				<Disclosure.Trigger>
					<span mix={css({ display: "grid", gap: "0.125rem" })}>
						<strong>
							{MONEY_FORMAT.format(toUnits(loan.principal))} at {percent(loan.rate)}
						</strong>
						<span mix={css({ fontSize: "0.8125rem", opacity: "0.8" })}>
							{MONEY_FORMAT.format(left)} left · {MONEY_FORMAT.format(toUnits(loan.instalment))} a
							month · taken {formatCalendar(loan.takenAt)}
						</span>
					</span>
				</Disclosure.Trigger>
				<Disclosure.Panel>
					<form mix={css({ display: "grid", gap: "0.5rem" })}>
						<input type="hidden" name="action" value="repay" />
						<input type="hidden" name="loan" value={loan.id} />
						<Label htmlFor={fieldId}>Repay early</Label>
						<div mix={css({ display: "flex", gap: "0.5rem", alignItems: "center" })}>
							<NumberField.Group mix={css({ inlineSize: "9rem" })}>
								<NumberField.Input
									id={fieldId}
									name="amount"
									required
									min={1}
									step="any"
									defaultValue={left}
								/>
							</NumberField.Group>
							<Button type="submit" size="sm">
								Repay
							</Button>
						</div>
					</form>
				</Disclosure.Panel>
			</Disclosure>
		);
	};
}

/**
 * The form to borrow, quoting the rate and instalment the market would charge for the amount
 * and term as they change. The engine prices the loan again when it is taken.
 */
function BorrowForm(handle: Handle<{ view: WorldView }>) {
	let amount = DEFAULT_AMOUNT;
	let term = DEFAULT_TERM;

	/** Follows the amount and term, so the quote matches what the form would borrow. */
	function follow(event: Event) {
		let data = new FormData(event.currentTarget as HTMLFormElement);
		amount = Number(data.get("amount"));
		term = Number(data.get("termMonths"));
		void handle.update();
	}

	return () => {
		let quote = quoteFor(handle.props.view, amount, term);
		return (
			<Disclosure>
				<Disclosure.Trigger>Borrow</Disclosure.Trigger>
				<Disclosure.Panel>
					<form
						mix={[
							css({ display: "grid", gap: "0.5rem" }),
							on("input", (event) => follow(event)),
							on("change", (event) => follow(event)),
						]}
					>
						<input type="hidden" name="action" value="borrow" />
						<div
							mix={css({
								display: "grid",
								gridTemplateColumns: "minmax(0, 1fr) 9rem",
								alignItems: "center",
								gap: "0.5rem",
							})}
						>
							<Label htmlFor="borrow-amount">Amount</Label>
							<NumberField.Group>
								<NumberField.Input
									id="borrow-amount"
									name="amount"
									required
									min={1}
									step="any"
									defaultValue={DEFAULT_AMOUNT}
								/>
							</NumberField.Group>
							<Label htmlFor="borrow-term">Repaid over</Label>
							<Select id="borrow-term" name="termMonths">
								{TERMS.map((months) => (
									<Select.Option
										key={months}
										value={String(months)}
										selected={months === DEFAULT_TERM}
									>
										{months / 12} {months === 12 ? "year" : "years"}
									</Select.Option>
								))}
							</Select>
						</div>
						<p role="status" mix={css({ margin: "0", fontSize: "0.8125rem" })}>
							{quote === null
								? "Enter an amount to see the market's rate."
								: `${quote.ratePercent}% a year, ${MONEY_FORMAT.format(quote.instalment)} a month. ${serviceLine(quote.servicePercent)}`}
						</p>
						<div>
							<Button type="submit" size="sm">
								Borrow
							</Button>
						</div>
					</form>
				</Disclosure.Panel>
			</Disclosure>
		);
	};
}

/** Why the rate is what it is: the share of revenue debt would take, which drives the spread. */
function serviceLine(servicePercent: number | null): string {
	if (servicePercent === null) {
		return "With no revenue on record yet, the market charges its highest spread.";
	}
	return `Debt would take ${servicePercent}% of yearly revenue; the more it takes, the higher the rate.`;
}

/** A yearly rate as a percentage with one decimal. */
function percent(rate: number): string {
	return `${Math.round(rate * 1000) / 10}%`;
}

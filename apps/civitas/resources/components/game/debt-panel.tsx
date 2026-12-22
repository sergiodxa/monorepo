/**
 * The side panel's debt: what the city owes and pays each month, each loan with a form to repay
 * it early, and a form to borrow that quotes the market's rate as the player types. Every form
 * submits plainly, so the game reads it from the submit event and sends it to the engine.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { Button, Checkbox, Disclosure, Label, NumberField, PropertyList, Select } from "@sdxc/ui";
import { css, on } from "remix/component";

import type { Loan } from "~/app/services/simulation/debt";

import { landPlansOf } from "~/app/services/simulation/agreements";
import { toUnits } from "~/app/services/simulation/money";

import type { Locale } from "./language";
import type { WorldView } from "./view";

import { canPledge, debtOf, quoteFor, TERMS } from "./borrowing";

/** The amount the borrow form starts at, in currency units. */
const DEFAULT_AMOUNT = 100_000;

/** The term the borrow form starts at, in months. */
const DEFAULT_TERM = 120;

/** What the player's government owes, its loans, and the borrow form. */
export function DebtPanel(handle: Handle<{ view: WorldView; locale: Locale }>) {
	return () => {
		let { view, locale } = handle.props;
		let { t, money } = locale;
		let debt = debtOf(view);
		let land = landPlansOf(view, view.player);
		return (
			<section mix={css({ display: "grid", gap: "0.375rem" })}>
				<h2 mix={css({ fontSize: "0.875rem", margin: "0" })}>{t("debt.title")}</h2>
				<PropertyList>
					<PropertyList.Item>
						<PropertyList.Label>{t("debt.owed")}</PropertyList.Label>
						<PropertyList.Value>{money(debt.outstanding)}</PropertyList.Value>
					</PropertyList.Item>
					<PropertyList.Item>
						<PropertyList.Label>{t("debt.monthly")}</PropertyList.Label>
						<PropertyList.Value>{money(debt.monthly)}</PropertyList.Value>
					</PropertyList.Item>
					{land.plans.length === 0 ? null : (
						<PropertyList.Item data-land-plans>
							<PropertyList.Label>
								{t("debt.land", { count: land.plans.length })}
							</PropertyList.Label>
							<PropertyList.Value>
								{t("debt.landTerms", {
									monthly: money(toUnits(land.monthly)),
									remaining: money(toUnits(land.remaining)),
								})}
							</PropertyList.Value>
						</PropertyList.Item>
					)}
					{debt.arrears === 0 ? null : (
						<PropertyList.Item>
							<PropertyList.Label>{t("debt.pastDue")}</PropertyList.Label>
							<PropertyList.Value>{money(debt.arrears)}</PropertyList.Value>
						</PropertyList.Item>
					)}
				</PropertyList>
				{debt.arrears === 0 ? null : (
					<p mix={css({ margin: "0", fontSize: "0.8125rem" })}>{t("debt.arrears")}</p>
				)}
				<Disclosure.Group>
					{debt.loans.map((loan) => (
						<LoanItem key={loan.id} loan={loan} locale={locale} />
					))}
					<BorrowForm view={view} locale={locale} />
				</Disclosure.Group>
			</section>
		);
	};
}

/** One loan: its terms when closed, and a form to repay some or all of it early when open. */
function LoanItem(handle: Handle<{ loan: Loan; locale: Locale }>) {
	return () => {
		let { loan, locale } = handle.props;
		let { t, money } = locale;
		let left = toUnits(loan.outstanding);
		let fieldId = `repay-${loan.id}`;
		return (
			<Disclosure>
				<Disclosure.Trigger>
					<span mix={css({ display: "grid", gap: "0.125rem" })}>
						<strong>
							{t("debt.loan", {
								principal: money(toUnits(loan.principal)),
								rate: yearlyRate(locale, loan.rate),
							})}
						</strong>
						<span mix={css({ fontSize: "0.8125rem", opacity: "0.8" })}>
							{t(loan.guarantee === "shared-revenue" ? "debt.loanPledged" : "debt.loanTerms", {
								left: money(left),
								instalment: money(toUnits(loan.instalment)),
								taken: locale.month(loan.takenAt),
							})}
						</span>
					</span>
				</Disclosure.Trigger>
				<Disclosure.Panel>
					<form mix={css({ display: "grid", gap: "0.5rem" })}>
						<input type="hidden" name="action" value="repay" />
						<input type="hidden" name="loan" value={loan.id} />
						<Label htmlFor={fieldId}>{t("debt.repayEarly")}</Label>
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
								{t("debt.repay")}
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
function BorrowForm(handle: Handle<{ view: WorldView; locale: Locale }>) {
	let amount = DEFAULT_AMOUNT;
	let term = DEFAULT_TERM;
	let pledged = false;

	/** Follows the amount and term, so the quote matches what the form would borrow. */
	function follow(event: Event) {
		let data = new FormData(event.currentTarget as HTMLFormElement);
		amount = Number(data.get("amount"));
		term = Number(data.get("termMonths"));
		pledged = data.get("guarantee") === "shared-revenue";
		void handle.update();
	}

	return () => {
		let { view, locale } = handle.props;
		let { t } = locale;
		let pledging = canPledge(view);
		let quote = quoteFor(view, amount, term, pledging && pledged ? "shared-revenue" : undefined);
		return (
			<Disclosure>
				<Disclosure.Trigger>{t("debt.borrow")}</Disclosure.Trigger>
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
							<Label htmlFor="borrow-amount">{t("debt.amount")}</Label>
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
							<Label htmlFor="borrow-term">{t("debt.term")}</Label>
							<Select id="borrow-term" name="termMonths">
								{TERMS.map((months) => (
									<Select.Option
										key={months}
										value={String(months)}
										selected={months === DEFAULT_TERM}
									>
										{t("debt.years", { years: months / 12 })}
									</Select.Option>
								))}
							</Select>
						</div>
						{pledging ? (
							<Checkbox name="guarantee" value="shared-revenue" defaultChecked={pledged}>
								{t("debt.pledge")}
							</Checkbox>
						) : null}
						<p role="status" mix={css({ margin: "0", fontSize: "0.8125rem" })}>
							{quote === null
								? t("debt.enterAmount")
								: `${t("debt.quote", {
										rate: yearlyRate(locale, quote.ratePercent / 100),
										instalment: locale.money(quote.instalment),
									})} ${serviceLine(locale, quote.servicePercent)}`}
						</p>
						<div>
							<Button type="submit" size="sm">
								{t("debt.borrow")}
							</Button>
						</div>
					</form>
				</Disclosure.Panel>
			</Disclosure>
		);
	};
}

/** Why the rate is what it is: the share of revenue debt would take, which drives the spread. */
function serviceLine(locale: Locale, servicePercent: number | null): string {
	if (servicePercent === null) return locale.t("debt.noRevenue");
	return locale.t("debt.service", { share: locale.percent(servicePercent / 100) });
}

/** A yearly rate as a percentage with one decimal, in the player's language. */
function yearlyRate(locale: Locale, rate: number): string {
	return rate.toLocaleString(locale.tag, { style: "percent", maximumFractionDigits: 1 });
}

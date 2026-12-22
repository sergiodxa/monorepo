/**
 * The card beside the parcel under the pointer while buying land: what it costs, who sells it,
 * how large it is, what it touches and what already stands on it, and whether the treasury can
 * pay, with the button that buys it, so a purchase is always a deliberate second step.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { Button } from "@sdxc/ui";
import { css } from "remix/component";

import type { LandPlan } from "~/app/services/simulation/agreements";
import type { ParcelOffer } from "~/app/services/simulation/land-sales";

import { toUnits } from "~/app/services/simulation/money";

import type { CardPlace } from "./card-place";
import type { Locale } from "./language";

import { cardStyle } from "./card-place";
import { DISPLAY_FONT, hudSurface } from "./hud";

/**
 * What already stands on a parcel in words, roads and buildings each counted only when there
 * are any, so the card never lists "0 buildings".
 */
function standingLine(locale: Locale, standing: ParcelOffer["standing"]): string {
	let { t } = locale;
	let parts = [
		standing.roads > 0 ? t("land.roads", { count: standing.roads }) : null,
		standing.buildings > 0 ? t("land.buildings", { count: standing.buildings }) : null,
	].filter((part): part is string => part !== null);
	let [first = "", second] = parts;
	return second === undefined ? first : t("land.and", { first, second });
}

/** Square metres in a hectare. */
const HECTARE = 10_000;

/** The ways the card offers to pay, in months: cash, then one, five and ten years of instalments. */
export const PAYMENT_MONTHS: ReadonlyArray<number> = [1, 12, 60, 120];

/** One way to pay a parcel, as the seller prices it, with what the treasury can do about it. */
export interface PaymentPlan extends LandPlan {
	/** Whether the treasury holds the first payment, which is due at once. */
	affordable: boolean;
	/** Whether a month's payment is more than the treasury had left last month. */
	overSurplus: boolean;
}

/**
 * The seller's `plans` with what the treasury's `balance` can pay at once and which monthly
 * payment exceeds `surplus`, last month's income less spending (null before a month closed).
 */
export function paymentPlans(
	plans: ReadonlyArray<LandPlan>,
	balance: number,
	surplus: number | null,
): PaymentPlan[] {
	return plans.map((plan) => ({
		...plan,
		affordable: plan.instalment <= balance,
		overSurplus: plan.months > 1 && surplus !== null && plan.instalment > surplus,
	}));
}

/** Shows `parcel` at `at`, with what the treasury's `balance` (centavos) leaves to buy it. */
export function ParcelCard(
	handle: Handle<{
		parcel: ParcelOffer;
		seller: string;
		/** The seller's terms for each of `PAYMENT_MONTHS`, cash first. */
		plans: ReadonlyArray<LandPlan>;
		balance: number;
		/** What the treasury had left last month, in centavos; null before a month has closed. */
		surplus: number | null;
		locale: Locale;
		at: CardPlace;
	}>,
) {
	return () => {
		let { at, balance, locale, parcel, seller, surplus } = handle.props;
		let { t } = locale;
		let plans = paymentPlans(handle.props.plans, balance, surplus);
		let chosen = plans.find((plan) => plan.affordable)?.months;
		let short = (plans.at(-1)?.instalment ?? parcel.price) - balance;
		let features = (["water", "highwayFrontage"] as const).filter(
			(feature) => parcel.features[feature],
		);
		return (
			<aside
				data-parcel-card
				aria-live="polite"
				style={cardStyle(at)}
				mix={[
					hudSurface(),
					css({
						position: "absolute",
						zIndex: "3",
						inlineSize: "16rem",
						padding: "0.625rem 0.75rem",
						borderRadius: "14px",
						display: "grid",
						gap: "0.375rem",
						fontSize: "0.8125rem",
						pointerEvents: "auto",
					}),
				]}
			>
				<header mix={css({ display: "grid", gap: "0.125rem" })}>
					<span mix={css({ fontSize: "0.75rem", color: "var(--hud-muted)" })}>
						{t("land.seller", { seller })}
					</span>
					<strong mix={css({ fontFamily: DISPLAY_FONT, fontSize: "1.125rem" })}>
						{locale.money(toUnits(parcel.price))}
					</strong>
					<span>
						{t("land.area", {
							hectares: (parcel.area / HECTARE).toLocaleString(locale.tag, {
								maximumFractionDigits: 1,
							}),
						})}
					</span>
				</header>
				{features.length === 0 ? null : (
					<ul
						mix={css({
							margin: "0",
							padding: "0",
							listStyle: "none",
							display: "flex",
							flexWrap: "wrap",
							gap: "0.25rem",
						})}
					>
						{features.map((feature) => (
							<li
								key={feature}
								data-feature={feature}
								mix={css({
									padding: "0.0625rem 0.5rem",
									borderRadius: "999px",
									background: "var(--hud-well)",
									fontSize: "0.75rem",
								})}
							>
								{t(`land.features.${feature}`)}
							</li>
						))}
					</ul>
				)}
				{parcel.standing.roads + parcel.standing.buildings === 0 ? (
					<p mix={css({ margin: "0", color: "var(--hud-muted)" })}>{t("land.empty")}</p>
				) : (
					<p mix={css({ margin: "0" })}>
						{t("land.standing", { what: standingLine(locale, parcel.standing) })}
					</p>
				)}
				<form
					data-parcel-action
					mix={css({
						margin: "0",
						paddingBlockStart: "0.375rem",
						borderBlockStart: "1px solid var(--hud-edge)",
						fontWeight: "700",
					})}
				>
					{chosen === undefined ? (
						<span style={{ color: "#c92a2a" }}>
							{t("land.short", { amount: locale.money(toUnits(short)) })}
						</span>
					) : (
						<div mix={css({ display: "grid", gap: "0.375rem" })}>
							<fieldset
								data-payment-plans
								mix={css({
									margin: "0",
									padding: "0",
									border: "0",
									display: "grid",
									gap: "0.125rem",
									fontWeight: "400",
								})}
							>
								<legend mix={css({ fontWeight: "700", paddingBlockEnd: "0.125rem" })}>
									{t("land.plans")}
								</legend>
								{plans.map((plan) => (
									<PlanChoice
										key={plan.months}
										plan={plan}
										price={parcel.price}
										checked={plan.months === chosen}
										locale={locale}
									/>
								))}
							</fieldset>
							{plans.some((plan) => plan.overSurplus) ? (
								<span
									data-over-surplus
									mix={css({ fontSize: "0.75rem", fontWeight: "400", color: "#b3261e" })}
								>
									{t("land.overSurplus")}
								</span>
							) : null}
							<Button type="submit" size="sm">
								{t("land.buyPlan")}
							</Button>
						</div>
					)}
				</form>
			</aside>
		);
	};
}

/**
 * One way to pay as a radio choice: cash names the price, a plan its monthly payment, marked when
 * that payment is more than the treasury had left; a payment the treasury cannot make is disabled.
 */
function PlanChoice(
	handle: Handle<{ plan: PaymentPlan; price: number; checked: boolean; locale: Locale }>,
) {
	return () => {
		let { checked, locale, plan, price } = handle.props;
		let { t } = locale;
		let label =
			plan.months === 1
				? t("land.cash", { price: locale.money(toUnits(price)) })
				: t("land.instalments", {
						months: plan.months,
						amount: locale.money(toUnits(plan.instalment)),
					});
		return (
			<label
				data-plan={plan.months}
				data-over={plan.overSurplus ? "" : undefined}
				title={plan.overSurplus ? t("land.overSurplus") : undefined}
				mix={css({
					display: "flex",
					alignItems: "center",
					gap: "0.375rem",
					fontVariantNumeric: "tabular-nums",
					"&[data-over]": { color: "#b3261e" },
					"&:has(input:disabled)": { color: "var(--hud-muted)" },
				})}
			>
				<input
					type="radio"
					name="months"
					value={String(plan.months)}
					defaultChecked={checked}
					disabled={!plan.affordable}
				/>
				<span mix={css({ display: "grid" })}>
					{label}
					{plan.months === 1 ? null : (
						<span data-plan-total mix={css({ fontSize: "0.75rem", opacity: "0.8" })}>
							{t("land.planTotal", {
								total: locale.money(toUnits(plan.total)),
								interest: locale.money(toUnits(plan.interest)),
								rate: locale.rate(plan.rate),
							})}
						</span>
					)}
				</span>
			</label>
		);
	};
}

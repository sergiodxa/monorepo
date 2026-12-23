/**
 * The city's own taxes in the Laws window: each tax the city levies with its rate and what it
 * raised last month, and a field to propose a new rate, which goes to the legislature as a bill
 * like any other tax change.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { Label, NumberField } from "@sdxc/ui";
import { css } from "remix/component";

import type { Command } from "~/app/services/simulation/commands";
import type { TaxKind } from "~/app/services/simulation/types";

import { toUnits } from "~/app/services/simulation/money";
import { MAX_TAX_RATE, TAX_REASONS } from "~/app/services/simulation/taxes";

import type { Locale } from "./language";
import type { WorldView } from "./view";

import { DISPLAY_FONT, GameButton } from "./hud";

/** One tax the city levies: its rate as a fraction and its receipts last month in centavos. */
export interface CityTax {
	kind: TaxKind;
	rate: number;
	receipts: number;
}

/** The taxes the player's government levies, in its own order; empty for a city that levies none. */
export function cityTaxes(view: WorldView): CityTax[] {
	let government = view.governments[view.player];
	if (government === undefined) return [];
	let book = view.ledger.previous[view.treasury] ?? {};
	return government.levies.map((kind) => ({
		kind,
		rate: government.taxRates[kind] ?? 0,
		receipts: book[TAX_REASONS[kind]] ?? 0,
	}));
}

/**
 * The `set-tax-rate` a tax row's form proposes, its percent read as a fraction; null for any other
 * form, a tax the city does not levy, or a rate outside 0 to `MAX_TAX_RATE`.
 */
export function readTaxCommand(
	data: FormData,
	intent: string | null,
	view: WorldView,
): Command | null {
	if (intent !== "set-tax") return null;
	let tax = data.get("tax");
	let rate = Number(data.get("rate")) / 100;
	let levied = cityTaxes(view).find((entry) => entry.kind === tax);
	if (levied === undefined || !Number.isFinite(rate) || rate < 0 || rate > MAX_TAX_RATE)
		return null;
	return { type: "set-tax-rate", actor: view.player, tax: levied.kind, rate };
}

/** The city's taxes, one form per tax the page reads with `readTaxCommand`; nothing when none. */
export function CityTaxes(handle: Handle<{ view: WorldView; locale: Locale }>) {
	return () => {
		let { locale, view } = handle.props;
		let { t } = locale;
		let taxes = cityTaxes(view);
		if (taxes.length === 0) return null;
		return (
			<section data-city-taxes mix={css({ display: "grid", gap: "0.5rem" })}>
				<h3 mix={css({ margin: "0", fontSize: "0.875rem" })}>{t("cityTaxes.title")}</h3>
				<p mix={css({ margin: "0", fontSize: "0.75rem", color: "var(--hud-muted)" })}>
					{t("cityTaxes.why")}
				</p>
				{taxes.map((tax) => (
					<form
						key={tax.kind}
						data-city-tax={tax.kind}
						mix={css({
							display: "flex",
							flexWrap: "wrap",
							alignItems: "end",
							gap: "0.375rem 0.75rem",
							margin: "0",
						})}
					>
						<input type="hidden" name="tax" value={tax.kind} />
						<div mix={css({ display: "grid", gap: "0.125rem", minInlineSize: "10rem" })}>
							<Label htmlFor={`tax:${tax.kind}`}>{t(`bills.taxes.${tax.kind}`)}</Label>
							<small mix={css({ color: "var(--hud-muted)", fontVariantNumeric: "tabular-nums" })}>
								{t("cityTaxes.receipts", { amount: locale.money(toUnits(tax.receipts)) })}
							</small>
						</div>
						<div mix={css({ display: "flex", alignItems: "center", gap: "0.25rem" })}>
							<NumberField.Group
								mix={css({
									inlineSize: "6rem",
									"&:not(#\\#)": {
										background: "var(--hud-well)",
										borderColor: "var(--hud-edge)",
										borderRadius: "8px",
									},
									"& input": {
										fontFamily: DISPLAY_FONT,
										fontWeight: "800",
										color: "var(--hud-ink)",
									},
								})}
							>
								<NumberField.Input
									id={`tax:${tax.kind}`}
									name="rate"
									required
									min={0}
									max={MAX_TAX_RATE * 100}
									step="any"
									defaultValue={Math.round(tax.rate * 1000) / 10}
								/>
							</NumberField.Group>
							<span mix={css({ fontSize: "0.8125rem" })}>%</span>
						</div>
						<GameButton name="intent" value="set-tax">
							{t("cityTaxes.propose")}
						</GameButton>
					</form>
				))}
			</section>
		);
	};
}

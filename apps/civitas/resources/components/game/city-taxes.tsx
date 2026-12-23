/**
 * The city's own taxes in the Laws window: each tax the city levies with its rate and what it
 * raised last month, and a field to propose a new rate, which goes to the legislature as a bill
 * like any other tax change. The property tax reads as one general rate with its five bands, by
 * the classes that pay each, in a detail beneath it.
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
import { SOCIAL_CLASSES } from "~/app/services/simulation/social-classes";
import {
	CLASS_BAND,
	MAX_TAX_RATE,
	PROPERTY_TAX_FULL,
	PROPERTY_TAX_START,
	TAX_REASONS,
	isPropertyBand,
	propertyLevel,
} from "~/app/services/simulation/taxes";

import type { Locale } from "./language";
import type { WorldView } from "./view";

import { DISPLAY_FONT, GameButton } from "./hud";

/**
 * One tax the city levies: its rate as a fraction and its receipts last month in centavos. The
 * general property tax carries its bands, its rate their mean and its receipts their sum.
 */
export interface CityTax {
	kind: TaxKind | "property";
	rate: number;
	receipts: number;
	bands?: CityTax[];
}

/**
 * The taxes the player's government levies, in its own order, with the property tax's bands
 * folded into one general row where the first band stood; empty for a city that levies none.
 */
export function cityTaxes(view: WorldView): CityTax[] {
	let government = view.governments[view.player];
	if (government === undefined) return [];
	let book = view.ledger.previous[view.treasury] ?? {};
	let rows: CityTax[] = [];
	let property: CityTax | null = null;
	for (let kind of government.levies) {
		let row = {
			kind,
			rate: government.taxRates[kind] ?? 0,
			receipts: book[TAX_REASONS[kind]] ?? 0,
		};
		if (!isPropertyBand(kind)) {
			rows.push(row);
			continue;
		}
		if (property === null) {
			property = {
				kind: "property",
				rate: propertyLevel(government.taxRates),
				receipts: 0,
				bands: [],
			};
			rows.push(property);
		}
		property.receipts += row.receipts;
		property.bands?.push(row);
	}
	return rows;
}

/** Every tax a form may name: the rows and the property tax's bands. */
function proposable(view: WorldView): CityTax[] {
	return cityTaxes(view).flatMap((row) => [row, ...(row.bands ?? [])]);
}

/** The classes that pay in `band`, named and joined as the locale lists them. */
export function bandPayers(locale: Locale, band: TaxKind | "property"): string {
	let names = SOCIAL_CLASSES.flatMap((id, index) =>
		CLASS_BAND[index] === band
			? [locale.t(`socialClasses.${id}`).toLocaleLowerCase(locale.tag)]
			: [],
	);
	return new Intl.ListFormat(locale.tag).format(names);
}

/**
 * Why the property tax collects less than its rates in a small town: nothing below
 * `PROPERTY_TAX_START` residents and a part until `PROPERTY_TAX_FULL`; null from then on.
 */
export function propertyPhaseNote(locale: Locale, residents: number): string | null {
	let start = locale.integer(PROPERTY_TAX_START);
	let full = locale.integer(PROPERTY_TAX_FULL);
	if (residents < PROPERTY_TAX_START) return locale.t("cityTaxes.propertyNotYet", { start, full });
	if (residents < PROPERTY_TAX_FULL) return locale.t("cityTaxes.propertyRising", { full });
	return null;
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
	let levied = proposable(view).find((entry) => entry.kind === tax);
	if (levied === undefined || !Number.isFinite(rate) || rate < 0 || rate > MAX_TAX_RATE)
		return null;
	return { type: "set-tax-rate", actor: view.player, tax: levied.kind, rate };
}

/** One tax's form: its name, last month's receipts, a note, and its rate to propose a change to. */
function TaxRow(
	handle: Handle<{ tax: CityTax; locale: Locale; label: string; note?: string | null }>,
) {
	return () => {
		let { label, locale, note, tax } = handle.props;
		let { t } = locale;
		return (
			<form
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
				<div mix={css({ display: "grid", gap: "0.125rem", minInlineSize: "10rem", flex: "1" })}>
					<Label htmlFor={`tax:${tax.kind}`}>{label}</Label>
					<small mix={css({ color: "var(--hud-muted)", fontVariantNumeric: "tabular-nums" })}>
						{t("cityTaxes.receipts", { amount: locale.money(toUnits(tax.receipts)) })}
					</small>
					{note == null ? null : (
						<small data-tax-note mix={css({ color: "var(--hud-muted)" })}>
							{note}
						</small>
					)}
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
		);
	};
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
				{taxes.map((tax) =>
					tax.bands === undefined ? (
						<TaxRow key={tax.kind} tax={tax} locale={locale} label={t(`bills.taxes.${tax.kind}`)} />
					) : (
						<div key={tax.kind} mix={css({ display: "grid", gap: "0.375rem" })}>
							<TaxRow
								tax={tax}
								locale={locale}
								label={t("cityTaxes.property")}
								note={propertyPhaseNote(locale, view.stats.population)}
							/>
							<details data-property-bands mix={css({ fontSize: "0.8125rem" })}>
								<summary>{t("cityTaxes.byBand")}</summary>
								<div mix={css({ display: "grid", gap: "0.375rem", marginBlockStart: "0.375rem" })}>
									{tax.bands.map((band) => (
										<TaxRow
											key={band.kind}
											tax={band}
											locale={locale}
											label={t(`bills.taxes.${band.kind}`)}
											note={t("cityTaxes.payers", { classes: bandPayers(locale, band.kind) })}
										/>
									))}
								</div>
							</details>
						</div>
					),
				)}
			</section>
		);
	};
}

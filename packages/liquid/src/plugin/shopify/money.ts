/**
 * Shopify's money filters over amounts in cents, formatted with the store's money
 * format. A format is store configuration and may hold HTML (`<span>${{amount}}</span>`,
 * `&euro;{{amount}}`), so the formatted amount is markup.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Liquid } from "../../index.js";

import { Markup, toText } from "../../lib/values.js";

/** How one placeholder writes an amount: decimal places, thousands and decimal separators. */
interface AmountStyle {
	decimals: number;
	thousands: string;
	decimal: string;
}

/** The placeholders a money format may hold, by name. */
const AMOUNT_STYLES: Record<string, AmountStyle> = {
	amount: { decimals: 2, thousands: ",", decimal: "." },
	amount_no_decimals: { decimals: 0, thousands: ",", decimal: "." },
	amount_with_comma_separator: { decimals: 2, thousands: ".", decimal: "," },
	amount_no_decimals_with_comma_separator: { decimals: 0, thousands: ".", decimal: "," },
	amount_with_apostrophe_separator: { decimals: 2, thousands: "'", decimal: "." },
	amount_no_decimals_with_space_separator: { decimals: 0, thousands: " ", decimal: "," },
	amount_with_space_separator: { decimals: 2, thousands: " ", decimal: "," },
	amount_with_period_and_space_separator: { decimals: 2, thousands: " ", decimal: "." },
};

/** A `{{ amount }}`-style placeholder inside a money format. */
const PLACEHOLDER = /\{\{\s*(\w+)\s*\}\}/g;

/** Reads cents: numbers as is, numeric strings parsed, anything else as 0. */
function toCents(value: unknown): number {
	if (typeof value === "number") return Number.isFinite(value) ? value : 0;
	let parsed = Number(toText(value).trim());
	return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Writes cents in one style. With `trimZeros`, a whole amount drops its decimals, as
 * `money_without_trailing_zeros` does.
 */
function formatAmount(cents: number, style: AmountStyle, trimZeros: boolean): string {
	let decimals = trimZeros && Math.round(cents) % 100 === 0 ? 0 : style.decimals;
	let fixed = (Math.abs(cents) / 100).toFixed(decimals);
	let [whole = "0", fraction] = fixed.split(".");
	let grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, style.thousands);
	let sign = cents < 0 && Number(fixed) !== 0 ? "-" : "";
	return fraction === undefined
		? `${sign}${grouped}`
		: `${sign}${grouped}${style.decimal}${fraction}`;
}

/** Fills every placeholder of a format; an unknown placeholder name stays as written. */
function applyFormat(format: string, cents: number, trimZeros: boolean): string {
	return format.replace(PLACEHOLDER, (placeholder, name: string) => {
		let style = AMOUNT_STYLES[name];
		return style && Object.hasOwn(AMOUNT_STYLES, name)
			? formatAmount(cents, style, trimZeros)
			: placeholder;
	});
}

/** The first placeholder style a format uses, for `money_without_currency`. */
function styleOf(format: string): AmountStyle {
	for (let [, name] of format.matchAll(PLACEHOLDER)) {
		if (name && Object.hasOwn(AMOUNT_STYLES, name)) return AMOUNT_STYLES[name]!;
	}
	return AMOUNT_STYLES.amount!;
}

/** The store's formats. */
export interface MoneyOptions {
	moneyFormat: string;
	moneyWithCurrencyFormat: string;
}

/** The money filters by name. */
export function moneyFilters({
	moneyFormat,
	moneyWithCurrencyFormat,
}: MoneyOptions): Record<string, Liquid.Filter> {
	return {
		money: (input) => new Markup(applyFormat(moneyFormat, toCents(input), false)),
		money_with_currency: (input) =>
			new Markup(applyFormat(moneyWithCurrencyFormat, toCents(input), false)),
		money_without_trailing_zeros: (input) =>
			new Markup(applyFormat(moneyFormat, toCents(input), true)),
		money_without_currency: (input) => formatAmount(toCents(input), styleOf(moneyFormat), false),
	};
}

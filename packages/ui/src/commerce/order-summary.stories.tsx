/**
 * The order beside a checkout, always in view and folded behind its total as a phone shows it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { CartLine } from "./cart-line.js";
import { FulfilmentNote } from "./fulfilment-note.js";
import { OrderSummary } from "./order-summary.js";

/** What the order adds up from, its total last. */
const CHARGES = [
	["Subtotal", "€84.00"],
	["Shipping", "€4.95"],
	["WALLS10", "−€4.80"],
	["Total", "€84.15"],
];

/** A framed print, drawn as a mount and a wash of color. */
function Print(handle: Handle<{ color: string }>) {
	return () => (
		<svg viewBox="0 0 40 50" aria-hidden="true" mix={css({ display: "block", inlineSize: "100%" })}>
			<rect x="2" y="2" width="36" height="46" fill="white" />
			<rect x="7" y="7" width="26" height="36" fill={handle.props.color} />
		</svg>
	);
}

/** What the summary holds under its heading: two prints, then what they add up to. */
function TwoPrints() {
	return () => (
		<>
			<OrderSummary.Heading>Order summary</OrderSummary.Heading>
			<OrderSummary.Lines>
				<ul>
					<CartLine>
						<CartLine.Media background="oklch(0.93 0.02 80)">
							<Print color="oklch(0.62 0.09 220)" />
						</CartLine.Media>
						<CartLine.Name>Tidepool</CartLine.Name>
						<CartLine.Details>50×70 · Oak frame</CartLine.Details>
						<CartLine.Price>€64.00</CartLine.Price>
					</CartLine>
					<CartLine>
						<CartLine.Media background="oklch(0.93 0.02 80)">
							<Print color="oklch(0.6 0.11 150)" />
						</CartLine.Media>
						<CartLine.Name>Fern study</CartLine.Name>
						<CartLine.Details>
							<FulfilmentNote kind="download">Instant download</FulfilmentNote>
						</CartLine.Details>
						<CartLine.Price>€20.00</CartLine.Price>
					</CartLine>
				</ul>
			</OrderSummary.Lines>
			<OrderSummary.Breakdown>
				<dl
					mix={css({
						display: "grid",
						gap: "0.5rem",
						margin: 0,
						fontSize: "0.875rem",
						"& > div": { display: "flex", justifyContent: "space-between" },
						"& > div:last-child": { fontSize: "1rem", fontWeight: 700 },
						"& dd": { margin: 0, fontVariantNumeric: "tabular-nums" },
					})}
				>
					{CHARGES.map(([label, amount]) => (
						<div key={label}>
							<dt>{label}</dt>
							<dd>{amount}</dd>
						</div>
					))}
				</dl>
			</OrderSummary.Breakdown>
		</>
	);
}

export default {
	inView: () => (
		<div mix={css({ maxInlineSize: "24rem" })}>
			<OrderSummary>
				<TwoPrints />
			</OrderSummary>
		</div>
	),
	foldsOnAPhone: () => (
		<div mix={css({ maxInlineSize: "24rem" })}>
			<OrderSummary collapsible>
				<OrderSummary.Toggle>
					Show order summary<OrderSummary.Total>€84.15</OrderSummary.Total>
				</OrderSummary.Toggle>
				<TwoPrints />
			</OrderSummary>
		</div>
	),
} satisfies Stories;

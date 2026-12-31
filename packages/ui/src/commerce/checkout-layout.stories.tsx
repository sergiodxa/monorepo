/**
 * The shipping step of a checkout, the form beside its order on a wide screen and under the
 * folded order on a narrow one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { Button } from "../components/button.js";
import { StepIndicator } from "../components/step-indicator.js";
import { TextField } from "../components/text-field.js";

import { CartLine } from "./cart-line.js";
import { CheckoutLayout } from "./checkout-layout.js";
import { OrderSummary } from "./order-summary.js";

/** What the order adds up from, its total last. */
const CHARGES = [
	["Subtotal", "€84.00"],
	["Shipping", "€4.95"],
	["WALLS10", "−€4.80"],
	["Total", "€84.15"],
];

export default {
	shippingStep: () => (
		<CheckoutLayout>
			<CheckoutLayout.Steps>
				<StepIndicator label="Checkout steps">
					<StepIndicator.Step number={1} state="complete" href="/checkout/contact">
						Contact
					</StepIndicator.Step>
					<StepIndicator.Step number={2} state="current">
						Shipping
					</StepIndicator.Step>
					<StepIndicator.Step number={3} state="upcoming">
						Payment
					</StepIndicator.Step>
				</StepIndicator>
			</CheckoutLayout.Steps>
			<CheckoutLayout.Summary>
				<OrderSummary collapsible>
					<OrderSummary.Toggle>
						Show order summary<OrderSummary.Total>€84.15</OrderSummary.Total>
					</OrderSummary.Toggle>
					<OrderSummary.Heading>Order summary</OrderSummary.Heading>
					<OrderSummary.Lines>
						<ul>
							<CartLine>
								<CartLine.Name>Tidepool</CartLine.Name>
								<CartLine.Details>50×70 · Oak frame</CartLine.Details>
								<CartLine.Price>€64.00</CartLine.Price>
							</CartLine>
							<CartLine>
								<CartLine.Name>Fern study</CartLine.Name>
								<CartLine.Details>Instant download</CartLine.Details>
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
				</OrderSummary>
				<p mix={css({ margin: 0, fontSize: "0.8125rem", color: "var(--ui-neutral-fg-muted)" })}>
					Free returns within 30 days.
				</p>
			</CheckoutLayout.Summary>
			<CheckoutLayout.Main>
				<form method="post" action="/checkout/shipping" mix={css({ display: "grid", gap: "1rem" })}>
					<TextField name="name">
						<TextField.Label>Full name</TextField.Label>
					</TextField>
					<TextField name="address">
						<TextField.Label>Address</TextField.Label>
					</TextField>
					<TextField name="city">
						<TextField.Label>City</TextField.Label>
					</TextField>
					<Button type="submit">Continue to payment</Button>
				</form>
			</CheckoutLayout.Main>
		</CheckoutLayout>
	),
} satisfies Stories;

/**
 * Live preview for `CheckoutLayout`: a checkout's steps and shipping form beside a sticky order
 * summary on a tinted band. Narrow the frame below 56rem and the folded summary leads instead.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { Button, Input, StepIndicator } from "@sdxc/ui";
import { CartLine } from "@sdxc/ui/commerce/cart-line";
import { CheckoutLayout } from "@sdxc/ui/commerce/checkout-layout";
import { OrderSummary } from "@sdxc/ui/commerce/order-summary";
import { PriceBreakdown } from "@sdxc/ui/travel/price-breakdown";

/** The source the page shows. */
const CODE = `<CheckoutLayout>
	<CheckoutLayout.Summary>
		<OrderSummary collapsible>…</OrderSummary>
		<p>Free returns within 30 days.</p>
	</CheckoutLayout.Summary>
	<CheckoutLayout.Steps>
		<StepIndicator label="Checkout steps">
			<StepIndicator.Step number={1} state="complete" href="/checkout/contact">Contact</StepIndicator.Step>
			<StepIndicator.Step number={2} state="current">Shipping</StepIndicator.Step>
			<StepIndicator.Step number={3} state="upcoming">Payment</StepIndicator.Step>
		</StepIndicator>
	</CheckoutLayout.Steps>
	<CheckoutLayout.Main>
		<form method="post" action="/checkout/shipping">…</form>
	</CheckoutLayout.Main>
</CheckoutLayout>`;

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={[raw({ inlineSize: "100%", paddingBlock: "1rem" })]}>
			<CheckoutLayout>
				<CheckoutLayout.Steps>
					<StepIndicator label="Checkout steps">
						<StepIndicator.Step number={1} state="complete" href="#contact">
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
							<PriceBreakdown>
								<PriceBreakdown.Lines>
									<PriceBreakdown.Line amount="€84.00">Subtotal</PriceBreakdown.Line>
									<PriceBreakdown.Line amount="€4.95">Shipping</PriceBreakdown.Line>
									<PriceBreakdown.Line amount="€4.80" tone="discount">
										WALLS10
									</PriceBreakdown.Line>
									<PriceBreakdown.Total amount="€84.15">Total</PriceBreakdown.Total>
								</PriceBreakdown.Lines>
							</PriceBreakdown>
						</OrderSummary.Breakdown>
					</OrderSummary>
					<p
						mix={[raw({ margin: "0", fontSize: "0.8125rem", color: "var(--ui-neutral-fg-muted)" })]}
					>
						Free returns within 30 days.
					</p>
				</CheckoutLayout.Summary>
				<CheckoutLayout.Main>
					<form action="#shipping" mix={[raw({ display: "grid", gap: "1rem" })]}>
						<label mix={[raw({ display: "grid", gap: "0.375rem", fontSize: "0.875rem" })]}>
							Full name
							<Input name="name" autocomplete="name" />
						</label>
						<label mix={[raw({ display: "grid", gap: "0.375rem", fontSize: "0.875rem" })]}>
							Address
							<Input name="address" autocomplete="street-address" />
						</label>
						<Button type="submit">Continue to payment</Button>
					</form>
				</CheckoutLayout.Main>
			</CheckoutLayout>
		</div>
	),
};

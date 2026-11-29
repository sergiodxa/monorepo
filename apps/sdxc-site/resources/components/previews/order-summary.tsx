/**
 * Live preview for `OrderSummary`: a checkout's two prints and the charges under them. Narrow
 * the frame below 56rem and it folds behind a row showing the total; wider, it stays open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { CartLine } from "@sdxc/ui/commerce/cart-line";
import { FulfilmentNote } from "@sdxc/ui/commerce/fulfilment-note";
import { OrderSummary } from "@sdxc/ui/commerce/order-summary";
import { PriceBreakdown } from "@sdxc/ui/travel/price-breakdown";

/** The source the page shows. */
const CODE = `<OrderSummary collapsible>
	<OrderSummary.Toggle>
		Show order summary<OrderSummary.Total>€84.15</OrderSummary.Total>
	</OrderSummary.Toggle>
	<OrderSummary.Heading>Order summary</OrderSummary.Heading>
	<OrderSummary.Lines>
		<ul>
			{cart.lines.map((line) => (
				<CartLine>
					<CartLine.Name>{line.title}</CartLine.Name>
					<CartLine.Details>{line.variant}</CartLine.Details>
					<CartLine.Price>{line.price}</CartLine.Price>
				</CartLine>
			))}
		</ul>
	</OrderSummary.Lines>
	<OrderSummary.Breakdown>
		<PriceBreakdown>
			<PriceBreakdown.Lines>
				<PriceBreakdown.Line amount="€84.00">Subtotal</PriceBreakdown.Line>
				<PriceBreakdown.Line amount="€4.95">Shipping</PriceBreakdown.Line>
				<PriceBreakdown.Line amount="€4.80" tone="discount">WALLS10</PriceBreakdown.Line>
				<PriceBreakdown.Total amount="€84.15">Total</PriceBreakdown.Total>
			</PriceBreakdown.Lines>
		</PriceBreakdown>
	</OrderSummary.Breakdown>
</OrderSummary>`;

/** A framed print, drawn as a mount and a wash of colour. */
function Print(handle: Handle<{ color: string }>) {
	return () => (
		<svg
			viewBox="0 0 40 50"
			aria-hidden="true"
			mix={[raw({ display: "block", inlineSize: "100%" })]}
		>
			<rect x="2" y="2" width="36" height="46" fill="white" />
			<rect x="7" y="7" width="26" height="36" fill={handle.props.color} />
		</svg>
	);
}

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={[raw({ inlineSize: "100%", maxInlineSize: "24rem" })]}>
			<OrderSummary collapsible>
				<OrderSummary.Toggle>
					Show order summary<OrderSummary.Total>€84.15</OrderSummary.Total>
				</OrderSummary.Toggle>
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
		</div>
	),
};

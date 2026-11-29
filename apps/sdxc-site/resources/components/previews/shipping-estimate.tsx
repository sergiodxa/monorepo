/**
 * Live preview for `ShippingEstimate`: a postcode already answered with three ways the order
 * could travel, each with its arrival date and price.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { ShippingEstimate } from "@sdxc/ui/commerce/shipping-estimate";

/** The source the page shows. */
const CODE = `<ShippingEstimate>
	<ShippingEstimate.Heading>Estimate shipping</ShippingEstimate.Heading>
	<ShippingEstimate.Form action="/cart">
		<ShippingEstimate.Label>Postcode</ShippingEstimate.Label>
		<ShippingEstimate.Input value={url.searchParams.get("postcode") ?? ""} />
		<ShippingEstimate.Submit>Estimate</ShippingEstimate.Submit>
	</ShippingEstimate.Form>
	<ShippingEstimate.Options>
		{rates.map((rate) => (
			<ShippingEstimate.Option>
				<ShippingEstimate.Method>{rate.name}</ShippingEstimate.Method>
				<ShippingEstimate.Arrives>Arrives {formatDay(rate.arrives)}</ShippingEstimate.Arrives>
				<ShippingEstimate.Price>{rate.price === 0 ? "Free" : formatAmount(rate.price, "GBP")}</ShippingEstimate.Price>
			</ShippingEstimate.Option>
		))}
	</ShippingEstimate.Options>
</ShippingEstimate>`;

/** The ways the preview's order could travel. */
const OPTIONS = [
	{ id: "standard", label: "Standard", arrives: "Arrives Tue 24 Nov", price: "£4.95" },
	{ id: "tracked", label: "Tracked 48", arrives: "Arrives Fri 20 Nov", price: "£6.50" },
	{ id: "express", label: "Express courier", arrives: "Arrives tomorrow", price: "£12.00" },
];

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={[raw({ inlineSize: "100%", maxInlineSize: "24rem" })]}>
			<ShippingEstimate>
				<ShippingEstimate.Heading>Estimate shipping</ShippingEstimate.Heading>
				<ShippingEstimate.Form action="#estimate">
					<ShippingEstimate.Label>Postcode</ShippingEstimate.Label>
					<ShippingEstimate.Input value="LS1 4AP" />
					<ShippingEstimate.Submit>Estimate</ShippingEstimate.Submit>
				</ShippingEstimate.Form>
				<ShippingEstimate.Options>
					{OPTIONS.map((option) => (
						<ShippingEstimate.Option data-option={option.id}>
							<ShippingEstimate.Method>{option.label}</ShippingEstimate.Method>
							<ShippingEstimate.Arrives>{option.arrives}</ShippingEstimate.Arrives>
							<ShippingEstimate.Price>{option.price}</ShippingEstimate.Price>
						</ShippingEstimate.Option>
					))}
				</ShippingEstimate.Options>
			</ShippingEstimate>
		</div>
	),
};

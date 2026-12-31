/**
 * The postcode field of a cart before it is asked, with the ways the order could travel, and
 * for a postcode the shop does not reach.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { ShippingEstimate } from "./shipping-estimate.js";

/** The ways the order could travel. */
const OPTIONS = [
	{ id: "standard", label: "Standard", arrives: "Arrives Tue 24 Nov", price: "£4.95" },
	{ id: "tracked", label: "Tracked 48", arrives: "Arrives Fri 20 Nov", price: "£6.50" },
	{ id: "express", label: "Express courier", arrives: "Arrives tomorrow", price: "£12.00" },
];

/** The estimate for one postcode, with what it answered as its children. */
function Estimate(handle: Handle<{ postcode?: string; invalid?: boolean; children?: RemixNode }>) {
	return () => (
		<div mix={css({ maxInlineSize: "24rem" })}>
			<ShippingEstimate invalid={handle.props.invalid}>
				<ShippingEstimate.Heading>Estimate shipping</ShippingEstimate.Heading>
				<ShippingEstimate.Form action="/cart">
					<ShippingEstimate.Label>Postcode</ShippingEstimate.Label>
					<ShippingEstimate.Input defaultValue={handle.props.postcode} />
					<ShippingEstimate.Submit>Estimate</ShippingEstimate.Submit>
				</ShippingEstimate.Form>
				{handle.props.children}
			</ShippingEstimate>
		</div>
	);
}

export default {
	ask: () => <Estimate />,
	options: () => (
		<Estimate postcode="LS1 4AP">
			<ShippingEstimate.Options>
				{OPTIONS.map((option) => (
					<ShippingEstimate.Option key={option.id}>
						<ShippingEstimate.Method>{option.label}</ShippingEstimate.Method>
						<ShippingEstimate.Arrives>{option.arrives}</ShippingEstimate.Arrives>
						<ShippingEstimate.Price>{option.price}</ShippingEstimate.Price>
					</ShippingEstimate.Option>
				))}
			</ShippingEstimate.Options>
		</Estimate>
	),
	outOfReach: () => (
		<Estimate postcode="ZZ9 9ZZ" invalid>
			<ShippingEstimate.Error>We can't deliver to ZZ9 9ZZ yet.</ShippingEstimate.Error>
		</Estimate>
	),
} satisfies Stories;

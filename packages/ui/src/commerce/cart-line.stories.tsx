/**
 * The lines of a cart: dishes with a picture, their picks and a stepper, then bare lines with a
 * name and a price, one of them long enough to wrap.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { CartLine } from "./cart-line.js";
import { QuantityStepper } from "./quantity-stepper.js";

/** A plate drawn in two circles, standing in for the dish's picture. */
function Plate() {
	return () => (
		<svg viewBox="0 0 40 40" aria-hidden="true" mix={css({ display: "block", inlineSize: "100%" })}>
			<circle cx="20" cy="20" r="17" fill="oklch(0.95 0.02 90)" />
			<circle cx="20" cy="20" r="11" fill="oklch(0.72 0.15 45)" />
		</svg>
	);
}

/** The dishes in the cart. */
const DISHES = [
	{ name: "Al pastor trio", picks: "Flour · Habanero mango · Guacamole", price: "$14.25", qty: 1 },
	{ name: "Horchata", picks: "", price: "$8.00", qty: 2 },
];

export default {
	withPictures: () => (
		<ul mix={css({ maxInlineSize: "26rem", margin: 0, padding: 0, listStyle: "none" })}>
			{DISHES.map((dish) => (
				<CartLine key={dish.name}>
					<CartLine.Media background="oklch(0.9 0.07 75)">
						<Plate />
					</CartLine.Media>
					<CartLine.Name>{dish.name}</CartLine.Name>
					{dish.picks === "" ? null : <CartLine.Details>{dish.picks}</CartLine.Details>}
					<CartLine.Price>{dish.price}</CartLine.Price>
					<CartLine.Action>
						<QuantityStepper
							action="/cart/line"
							value={dish.qty}
							labels={{
								fewer: `One fewer ${dish.name}`,
								more: `One more ${dish.name}`,
								remove: `Remove ${dish.name}`,
								count: `${dish.qty} of ${dish.name}`,
							}}
						/>
					</CartLine.Action>
				</CartLine>
			))}
		</ul>
	),
	wordsOnly: () => (
		<ul mix={css({ maxInlineSize: "20rem", margin: 0, padding: 0, listStyle: "none" })}>
			<CartLine>
				<CartLine.Name>Tidepool</CartLine.Name>
				<CartLine.Details>50×70 · Oak frame</CartLine.Details>
				<CartLine.Price>€64.00</CartLine.Price>
			</CartLine>
			<CartLine>
				<CartLine.Name>The lighthouse keeper's garden in late September</CartLine.Name>
				<CartLine.Details>
					70×100 · Walnut frame · Shatter-proof acrylic · Gift wrapped with a card
				</CartLine.Details>
				<CartLine.Price>€1,240.00</CartLine.Price>
			</CartLine>
		</ul>
	),
} satisfies Stories;

/**
 * The bag link in a shop's header and the drawer it opens: two prints under a free-shipping
 * meter, and the message an empty bag shows.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { attrs, css } from "@remix-run/component";

import { LinkButton } from "../components/link-button.js";

import { CartDrawer } from "./cart-drawer.js";
import { CartLine } from "./cart-line.js";
import { QuantityStepper } from "./quantity-stepper.js";

/** The prints in the bag. */
const LINES = [
	{ name: "Tidepool", details: "50×70 · Oak frame", price: "€64.00", qty: 1 },
	{ name: "Fern study", details: "Instant download", price: "€20.00", qty: 1 },
];

/** The end of a shop's header, with the bag link; `open` presses it as the story loads. */
function ShopBar(handle: Handle<{ count: number; open?: boolean; children: RemixNode }>) {
	return () => (
		<div
			mix={css({ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 })}
		>
			<strong>Paper Walls</strong>
			<CartDrawer.Trigger
				drawer="bag"
				href="/cart"
				count={handle.props.count}
				label="Bag"
				mix={handle.props.open ? attrs({ "data-story-press": "" }) : undefined}
			/>
			<CartDrawer id="bag" closeLabel="Close bag">
				<CartDrawer.Title>Your bag</CartDrawer.Title>
				{handle.props.children}
			</CartDrawer>
		</div>
	);
}

/** What the drawer holds with two prints in it: the lines, the meter and the ways out. */
function TwoPrints() {
	return () => (
		<>
			<CartDrawer.Lines>
				<ul>
					{LINES.map((line) => (
						<CartLine key={line.name}>
							<CartLine.Name>{line.name}</CartLine.Name>
							<CartLine.Details>{line.details}</CartLine.Details>
							<CartLine.Price>{line.price}</CartLine.Price>
							<CartLine.Action>
								<QuantityStepper
									action="/cart/line"
									value={line.qty}
									labels={{
										fewer: `One fewer ${line.name}`,
										more: `One more ${line.name}`,
										remove: `Remove ${line.name}`,
										count: `${line.qty} of ${line.name}`,
									}}
								/>
							</CartLine.Action>
						</CartLine>
					))}
				</ul>
			</CartDrawer.Lines>
			<CartDrawer.Footer>
				<CartDrawer.Note>
					<div mix={css({ display: "grid", gap: "0.375rem", fontSize: "0.8125rem" })}>
						<span>You're €16.00 away from free shipping.</span>
						<meter
							value={84}
							max={100}
							aria-label="Progress to free shipping"
							mix={css({ inlineSize: "100%" })}
						/>
					</div>
				</CartDrawer.Note>
				<CartDrawer.Subtotal>
					<span>Subtotal</span>
					<span>€84.00</span>
				</CartDrawer.Subtotal>
				<CartDrawer.Checkout href="/checkout">Checkout</CartDrawer.Checkout>
				<CartDrawer.ViewCart href="/cart">View bag</CartDrawer.ViewCart>
			</CartDrawer.Footer>
		</>
	);
}

export default {
	trigger: () => (
		<ShopBar count={2}>
			<TwoPrints />
		</ShopBar>
	),
	open: () => (
		<ShopBar count={2} open>
			<TwoPrints />
		</ShopBar>
	),
	openEmpty: () => (
		<ShopBar count={0} open>
			<CartDrawer.Empty>
				<p mix={css({ marginBlock: "0 1rem" })}>Your bag is empty.</p>
				<LinkButton href="/prints" variant="outline" color="neutral">
					Browse the prints
				</LinkButton>
			</CartDrawer.Empty>
		</ShopBar>
	),
} satisfies Stories;

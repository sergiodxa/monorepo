/**
 * The dialog that configures a dish before it joins the cart, behind the card that opens it and
 * open, and for a dish the kitchen ran out of. Its total follows every pick and the quantity.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { ItemOptionsDialog } from "./item-options-dialog.js";
import { MenuItemCard } from "./menu-item-card.js";
import { OptionGroup } from "./option-group.js";

/** A plate drawn in two circles, standing in for the dish's picture. */
function Plate() {
	return () => (
		<svg viewBox="0 0 40 40" aria-hidden="true" mix={css({ display: "block", inlineSize: "100%" })}>
			<circle cx="20" cy="20" r="17" fill="oklch(0.95 0.02 90)" />
			<circle cx="20" cy="20" r="11" fill="oklch(0.72 0.15 45)" />
		</svg>
	);
}

/** What the card and the dialog say about the dish. */
const DESCRIPTION = "Spit-roasted pork, charred pineapple, cilantro and onion.";

/**
 * A dish and its dialog; `open` presses the card as the story loads. The mark sits on the name,
 * since a press on anything inside the card is a press on the card.
 */
function Dish(handle: Handle<{ open?: boolean; soldOut?: boolean }>) {
	return () => {
		let { open, soldOut = false } = handle.props;
		return (
			<div mix={css({ maxInlineSize: "22rem" })}>
				<MenuItemCard dialog="al-pastor" unavailable={soldOut}>
					<MenuItemCard.Name data-story-press={open ? "" : undefined}>
						Al pastor trio
					</MenuItemCard.Name>
					<MenuItemCard.Description>{DESCRIPTION}</MenuItemCard.Description>
					<MenuItemCard.Meta>
						<MenuItemCard.Price>$11.50</MenuItemCard.Price>
					</MenuItemCard.Meta>
					<MenuItemCard.Media background="oklch(0.9 0.07 75)">
						<Plate />
					</MenuItemCard.Media>
				</MenuItemCard>
				<ItemOptionsDialog
					id="al-pastor"
					action="/cart/add"
					base={1150}
					currency="USD"
					locale="en-US"
					closeLabel="Close"
				>
					<ItemOptionsDialog.Body>
						<ItemOptionsDialog.Media background="oklch(0.9 0.07 75)">
							<Plate />
						</ItemOptionsDialog.Media>
						<ItemOptionsDialog.Content>
							<ItemOptionsDialog.Header>
								<ItemOptionsDialog.Title>Al pastor trio</ItemOptionsDialog.Title>
								<ItemOptionsDialog.Description>{DESCRIPTION}</ItemOptionsDialog.Description>
								<ItemOptionsDialog.Price>$11.50</ItemOptionsDialog.Price>
							</ItemOptionsDialog.Header>
							{soldOut ? null : <Picks />}
						</ItemOptionsDialog.Content>
					</ItemOptionsDialog.Body>
					<ItemOptionsDialog.Footer>
						{soldOut ? (
							<ItemOptionsDialog.Notice>Sold out until tomorrow at noon.</ItemOptionsDialog.Notice>
						) : null}
						<ItemOptionsDialog.Submit disabled={soldOut}>
							<span>
								Add <span data-options-qty="">1</span> to cart
							</span>
							<ItemOptionsDialog.Total>$11.50</ItemOptionsDialog.Total>
						</ItemOptionsDialog.Submit>
					</ItemOptionsDialog.Footer>
				</ItemOptionsDialog>
			</div>
		);
	};
}

/** What can be chosen about the dish: one tortilla, up to two extras and how many. */
function Picks() {
	return () => (
		<>
			<OptionGroup name="tortilla" required>
				<OptionGroup.Legend>
					<OptionGroup.Title>Tortilla</OptionGroup.Title>
					<OptionGroup.Hint>Pick one</OptionGroup.Hint>
					<OptionGroup.Required>Required</OptionGroup.Required>
				</OptionGroup.Legend>
				<OptionGroup.Choice value="corn" price={0}>
					Blue corn
				</OptionGroup.Choice>
				<OptionGroup.Choice value="flour" price={50}>
					Flour<OptionGroup.Cost>+$0.50</OptionGroup.Cost>
				</OptionGroup.Choice>
			</OptionGroup>
			<OptionGroup name="extras" max={2}>
				<OptionGroup.Legend>
					<OptionGroup.Title>Extras</OptionGroup.Title>
					<OptionGroup.Hint>Optional, up to 2</OptionGroup.Hint>
				</OptionGroup.Legend>
				<OptionGroup.Choice value="guac" price={150}>
					Guacamole<OptionGroup.Cost>+$1.50</OptionGroup.Cost>
				</OptionGroup.Choice>
				<OptionGroup.Choice value="queso" price={100}>
					Queso fresco<OptionGroup.Cost>+$1.00</OptionGroup.Cost>
				</OptionGroup.Choice>
				<OptionGroup.Choice value="onions" price={50}>
					Pickled onions<OptionGroup.Cost>+$0.50</OptionGroup.Cost>
				</OptionGroup.Choice>
			</OptionGroup>
			<ItemOptionsDialog.Quantity>Quantity</ItemOptionsDialog.Quantity>
		</>
	);
}

export default {
	behindItsCard: () => <Dish />,
	open: () => <Dish open />,
	openSoldOut: () => <Dish open soldOut />,
} satisfies Stories;

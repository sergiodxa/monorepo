/**
 * Live preview for `ItemOptionsDialog`: a dish's card that opens its options dialog, with a
 * required pick, extras and a quantity, and the add button following the price.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { ItemOptionsDialog } from "@sdxc/ui/commerce/item-options-dialog";
import { MenuItemCard } from "@sdxc/ui/commerce/menu-item-card";
import { OptionGroup } from "@sdxc/ui/commerce/option-group";

/** The source the page shows. */
const CODE = `<MenuItemCard dialog="item-al-pastor">…</MenuItemCard>
<ItemOptionsDialog
	id="item-al-pastor"
	action="/cart/add"
	base={1150}
	currency="USD"
	fields={{ item: "al-pastor" }}
	closeLabel="Close"
>
	<ItemOptionsDialog.Body>
		<ItemOptionsDialog.Media><img src={dish.picture} alt="" /></ItemOptionsDialog.Media>
		<ItemOptionsDialog.Content>
			<ItemOptionsDialog.Header>
				<ItemOptionsDialog.Title>Al pastor trio</ItemOptionsDialog.Title>
				<ItemOptionsDialog.Description>Spit-roasted pork, charred pineapple, cilantro and onion.</ItemOptionsDialog.Description>
			</ItemOptionsDialog.Header>
			<OptionGroup name="tortilla" required>…</OptionGroup>
			<OptionGroup name="extras" max={3}>…</OptionGroup>
			<ItemOptionsDialog.Quantity>Quantity</ItemOptionsDialog.Quantity>
		</ItemOptionsDialog.Content>
	</ItemOptionsDialog.Body>
	<ItemOptionsDialog.Footer>
		<ItemOptionsDialog.Submit>
			Add <span data-options-qty>1</span> to cart
			<ItemOptionsDialog.Total>$11.50</ItemOptionsDialog.Total>
		</ItemOptionsDialog.Submit>
	</ItemOptionsDialog.Footer>
</ItemOptionsDialog>`;

/** A plate drawn in two circles, standing in for the dish's picture. */
function Plate() {
	return () => (
		<svg
			viewBox="0 0 40 40"
			aria-hidden="true"
			mix={[raw({ display: "block", inlineSize: "100%" })]}
		>
			<circle cx="20" cy="20" r="17" fill="oklch(0.95 0.02 90)" />
			<circle cx="20" cy="20" r="11" fill="oklch(0.72 0.15 45)" />
		</svg>
	);
}

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={[raw({ inlineSize: "100%", maxInlineSize: "22rem" })]}>
			<MenuItemCard dialog="preview-item-options">
				<MenuItemCard.Name>Al pastor trio</MenuItemCard.Name>
				<MenuItemCard.Description>
					Spit-roasted pork, charred pineapple, cilantro and onion.
				</MenuItemCard.Description>
				<MenuItemCard.Meta>
					<MenuItemCard.Price>$11.50</MenuItemCard.Price>
				</MenuItemCard.Meta>
				<MenuItemCard.Media background="oklch(0.9 0.07 75)">
					<Plate />
				</MenuItemCard.Media>
			</MenuItemCard>
			<ItemOptionsDialog
				id="preview-item-options"
				action="#add"
				base={1150}
				currency="USD"
				closeLabel="Close"
			>
				<ItemOptionsDialog.Body>
					<ItemOptionsDialog.Media background="oklch(0.9 0.07 75)">
						<Plate />
					</ItemOptionsDialog.Media>
					<ItemOptionsDialog.Content>
						<ItemOptionsDialog.Header>
							<ItemOptionsDialog.Title>Al pastor trio</ItemOptionsDialog.Title>
							<ItemOptionsDialog.Description>
								Spit-roasted pork, charred pineapple, cilantro and onion.
							</ItemOptionsDialog.Description>
							<ItemOptionsDialog.Price>$11.50</ItemOptionsDialog.Price>
						</ItemOptionsDialog.Header>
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
					</ItemOptionsDialog.Content>
				</ItemOptionsDialog.Body>
				<ItemOptionsDialog.Footer>
					<ItemOptionsDialog.Submit>
						Add <span data-options-qty="">1</span> to cart
						<ItemOptionsDialog.Total>$11.50</ItemOptionsDialog.Total>
					</ItemOptionsDialog.Submit>
				</ItemOptionsDialog.Footer>
			</ItemOptionsDialog>
		</div>
	),
};

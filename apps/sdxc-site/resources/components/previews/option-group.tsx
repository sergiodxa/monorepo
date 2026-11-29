/**
 * Live preview for `OptionGroup`: a required tortilla as radios and extras as checkboxes up to
 * two, each pick with what it adds to the price.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { raw } from "@sdxc/u/general";
import { OptionGroup } from "@sdxc/ui/commerce/option-group";

/** The source the page shows. */
const CODE = `<form id="item-form" data-base="1150">
	<OptionGroup name="tortilla" required>
		<OptionGroup.Legend>
			<OptionGroup.Title>Tortilla</OptionGroup.Title>
			<OptionGroup.Hint>Pick one</OptionGroup.Hint>
			<OptionGroup.Required>Required</OptionGroup.Required>
		</OptionGroup.Legend>
		<OptionGroup.Choice value="corn" price={0} checked>Blue corn</OptionGroup.Choice>
		<OptionGroup.Choice value="flour" price={50}>Flour<OptionGroup.Cost>+$0.50</OptionGroup.Cost></OptionGroup.Choice>
	</OptionGroup>
	<OptionGroup name="extras" max={2}>
		<OptionGroup.Legend>
			<OptionGroup.Title>Extras</OptionGroup.Title>
			<OptionGroup.Hint>Optional, up to 2</OptionGroup.Hint>
		</OptionGroup.Legend>
		{extras.map((extra) => (
			<OptionGroup.Choice value={extra.value} price={extra.price}>
				{extra.label}<OptionGroup.Cost>{extra.priceLabel}</OptionGroup.Cost>
			</OptionGroup.Choice>
		))}
	</OptionGroup>
	<button type="submit">Add <output data-options-total>$11.50</output></button>
	<OptionsLive form="item-form" currency="USD" />
</form>`;

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<form
			action="#add"
			mix={[
				raw({
					display: "grid",
					gap: "1.5rem",
					inlineSize: "100%",
					maxInlineSize: "24rem",
					paddingBlock: "1rem",
				}),
			]}
		>
			<OptionGroup name="tortilla" required>
				<OptionGroup.Legend>
					<OptionGroup.Title>Tortilla</OptionGroup.Title>
					<OptionGroup.Hint>Pick one</OptionGroup.Hint>
					<OptionGroup.Required>Required</OptionGroup.Required>
				</OptionGroup.Legend>
				<OptionGroup.Choice value="corn" price={0} checked>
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
		</form>
	),
};

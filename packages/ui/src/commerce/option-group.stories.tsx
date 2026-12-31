/**
 * A required pick drawn as radios and an optional one that stops at two checkboxes, repricing
 * the button under them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { Button } from "../components/button.js";

import { OptionGroup, OptionsLive } from "./option-group.js";

export default {
	priced: () => (
		<form
			id="taco"
			method="post"
			action="/cart/add"
			data-base="1150"
			mix={css({ display: "grid", gap: "1.5rem", maxInlineSize: "24rem" })}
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
				<OptionGroup.Choice value="guac" price={150} checked>
					Guacamole<OptionGroup.Cost>+$1.50</OptionGroup.Cost>
				</OptionGroup.Choice>
				<OptionGroup.Choice value="queso" price={100} checked>
					Queso fresco<OptionGroup.Cost>+$1.00</OptionGroup.Cost>
				</OptionGroup.Choice>
				<OptionGroup.Choice value="onions" price={50}>
					Pickled onions<OptionGroup.Cost>+$0.50</OptionGroup.Cost>
				</OptionGroup.Choice>
			</OptionGroup>
			<Button type="submit">
				<span>Add to cart</span>
				<span data-options-total="">$14.00</span>
			</Button>
			<OptionsLive form="taco" currency="USD" locale="en-US" />
		</form>
	),
} satisfies Stories;

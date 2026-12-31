/**
 * One choice among a few: down the page, along a line, and as shipping cards with one unavailable.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { bg, border, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { vstack } from "@sdxc/u/layout";
import { m, maxIs, p } from "@sdxc/u/size";
import { has } from "@sdxc/u/state";
import { text, weight } from "@sdxc/u/typography";

import { Header } from "./header.js";
import { RadioGroup } from "./radio-group.js";

/** The ways an order ships, in the order the checkout lists them. */
const METHODS = [
	{ value: "standard", label: "Standard", price: "Free", eta: "Arrives in 5–7 days" },
	{ value: "express", label: "Express", price: "$12", eta: "Arrives in 2 days" },
	{ value: "overnight", label: "Overnight", price: "$28", eta: "Arrives tomorrow" },
	{
		value: "pickup",
		label: "Store pickup",
		price: "Free",
		eta: "Unavailable in your region",
		disabled: true,
	},
];

export default {
	vertical: () => (
		<RadioGroup aria-label="Gift wrapping" name="giftWrap">
			<RadioGroup.Radio value="none" defaultChecked>
				None
			</RadioGroup.Radio>
			<RadioGroup.Radio value="paper">Paper</RadioGroup.Radio>
			<RadioGroup.Radio value="box" disabled>
				Gift box
			</RadioGroup.Radio>
		</RadioGroup>
	),
	horizontal: () => (
		<RadioGroup aria-label="Instance size" name="size" orientation="horizontal">
			<RadioGroup.Radio value="sm">Small</RadioGroup.Radio>
			<RadioGroup.Radio value="md" defaultChecked>
				Medium
			</RadioGroup.Radio>
			<RadioGroup.Radio value="lg">Large</RadioGroup.Radio>
		</RadioGroup>
	),
	cards: () => (
		<div mix={[vstack({ gap: 2, align: "stretch" }), maxIs("22rem")]}>
			<Header mix={m(0)}>Shipping method</Header>
			<RadioGroup aria-label="Shipping method" name="shippingMethod">
				{METHODS.map((method) => (
					<RadioGroup.Radio
						key={method.value}
						value={method.value}
						required
						defaultChecked={method.value === "express"}
						disabled={method.disabled}
						mix={[
							p(3),
							rounded("md"),
							border({ color: "neutral.border", width: 1 }),
							has("input:checked", [border("brand.ring"), bg("brand.tint")]),
						]}
					>
						<span mix={vstack({ gap: 0.5, align: "start" })}>
							<span mix={[text("sm"), weight("medium"), fg("neutral.emphasis")]}>
								{`${method.label} · ${method.price}`}
							</span>
							<span mix={[text("xs"), fg("neutral.muted")]}>{method.eta}</span>
						</span>
					</RadioGroup.Radio>
				))}
			</RadioGroup>
		</div>
	),
} satisfies Stories;

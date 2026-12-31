/**
 * A cart that slides in from the right and adds up as its quantities change, a sheet of filters from
 * the bottom, and the drawer from each edge.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, on } from "@remix-run/component";
import { ListFilterIcon, ShoppingCartIcon } from "@sdxc/icons";
import { fg } from "@sdxc/u/color";
import { flexWrap, grow, hstack, vstack } from "@sdxc/u/layout";
import { overflowY } from "@sdxc/u/overflow";
import { is, mbs, minBs } from "@sdxc/u/size";
import { tabularNums, text, weight } from "@sdxc/u/typography";

import {
	NUMBER_FIELD_STEP_DOWN_COMMAND,
	NUMBER_FIELD_STEP_UP_COMMAND,
	stepper,
} from "../mixins/index.js";

import { Amount } from "./amount.js";
import { Button } from "./button.js";
import { Checkbox } from "./checkbox.js";
import { Drawer } from "./drawer.js";
import { Item } from "./item.js";
import { NumberField } from "./number-field.js";
import { Separator } from "./separator.js";
import { Text } from "./text.js";

/** The lines a returning shopper finds in the cart, priced in cents. */
const CART_LINES = [
	{
		id: "desk-mat",
		name: "Felt desk mat",
		variant: "Charcoal · 90 × 40 cm",
		unitPrice: 4_500,
		quantity: 1,
	},
	{
		id: "keycaps",
		name: "Low-profile keycaps",
		variant: "Warm grey · ISO",
		unitPrice: 6_900,
		quantity: 2,
	},
	{
		id: "cable",
		name: "Coiled USB-C cable",
		variant: "Aviator · 1.5 m",
		unitPrice: 3_200,
		quantity: 1,
	},
];

/** Shipping is free from this subtotal on, in cents. */
const FREE_SHIPPING_THRESHOLD = 15_000;

/** What shipping costs under the threshold, in cents. */
const SHIPPING = 1_200;

/** Every edge the drawer slides in from. */
const PLACEMENTS = ["left", "right", "top", "bottom"] as const;

/**
 * A cart hydrated so its quantities step and every total follows them; `open` presses the button
 * as the story loads.
 */
export const CartDrawer = clientEntry(
	import.meta.url,
	function CartDrawer(handle: Handle<{ open?: boolean }>) {
		let lines = CART_LINES.map((line) => ({ ...line }));

		return () => {
			let subtotal = lines.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);
			let count = lines.reduce((sum, line) => sum + line.quantity, 0);
			let isFree = subtotal >= FREE_SHIPPING_THRESHOLD;
			let total = subtotal + (isFree ? 0 : SHIPPING);

			return (
				<>
					<Button
						commandfor="cart"
						command="show-modal"
						data-story-press={handle.props.open ? "" : undefined}
					>
						<ShoppingCartIcon />
						Cart · {count}
					</Button>
					<Drawer id="cart" placement="right" aria-labelledby="cart-title">
						<Drawer.Header>
							<Drawer.Title id="cart-title">Your cart</Drawer.Title>
							<Drawer.Description>
								{isFree ? "Shipping is on us on this order." : "Spend $150 to get free shipping."}
							</Drawer.Description>
						</Drawer.Header>
						<div mix={[vstack({ gap: 4, align: "stretch" }), grow(), minBs(0), overflowY("auto")]}>
							{lines.map((line) => (
								<Item key={line.id}>
									<Item.Content>
										<Item.Title>{line.name}</Item.Title>
										<Item.Description>{line.variant}</Item.Description>
										<div mix={[hstack({ gap: 2, align: "center", justify: "between" }), mbs(1)]}>
											<NumberField.Group mix={[stepper(), is("7.5rem")]}>
												<NumberField.DecrementButton
													command={NUMBER_FIELD_STEP_DOWN_COMMAND}
													commandfor={`quantity-${line.id}`}
													aria-label={`One fewer ${line.name}`}
												/>
												<NumberField.Input
													id={`quantity-${line.id}`}
													name={`quantity[${line.id}]`}
													min={1}
													max={99}
													value={String(line.quantity)}
													aria-label={`Quantity of ${line.name}`}
													mix={on<HTMLInputElement, "input">("input", (event) => {
														line.quantity = Math.max(1, Number(event.currentTarget.value) || 1);
														void handle.update();
													})}
												/>
												<NumberField.IncrementButton
													command={NUMBER_FIELD_STEP_UP_COMMAND}
													commandfor={`quantity-${line.id}`}
													aria-label={`One more ${line.name}`}
												/>
											</NumberField.Group>
											<Amount
												value={line.unitPrice * line.quantity}
												currency="USD"
												mix={[text("sm"), weight("medium")]}
											/>
										</div>
									</Item.Content>
								</Item>
							))}
							<Separator />
							<div mix={vstack({ gap: 1, align: "stretch" })}>
								<div mix={hstack({ gap: 4, align: "baseline", justify: "between" })}>
									<Text>Subtotal</Text>
									<Text>
										<Amount value={subtotal} currency="USD" />
									</Text>
								</div>
								<div mix={hstack({ gap: 4, align: "baseline", justify: "between" })}>
									<Text>Shipping</Text>
									<Text>{isFree ? "Free" : <Amount value={SHIPPING} currency="USD" />}</Text>
								</div>
								<div
									mix={[
										hstack({ gap: 4, align: "baseline", justify: "between" }),
										text("sm"),
										weight("semibold"),
										tabularNums(),
										fg("neutral.emphasis"),
									]}
								>
									<span>Total</span>
									<Amount value={total} currency="USD" />
								</div>
							</div>
						</div>
						<Drawer.Footer>
							<Button commandfor="cart" command="close" variant="outline" color="neutral">
								Keep shopping
							</Button>
							<Button commandfor="cart" command="close">
								Checkout
							</Button>
						</Drawer.Footer>
						<Drawer.Close commandfor="cart" aria-label="Close the cart" />
					</Drawer>
				</>
			);
		};
	},
);

/** The filters of an issue list; `open` presses the button as the story loads. */
function FilterDrawer(handle: Handle<{ open?: boolean }>) {
	return () => (
		<>
			<Button
				commandfor="filters"
				command="show-modal"
				variant="outline"
				data-story-press={handle.props.open ? "" : undefined}
			>
				<ListFilterIcon />
				Filters
			</Button>
			<Drawer id="filters" placement="bottom" aria-labelledby="filters-title">
				<Drawer.Header>
					<Drawer.Title id="filters-title">Filter issues</Drawer.Title>
					<Drawer.Description>Show only the issues that match every choice.</Drawer.Description>
				</Drawer.Header>
				<div mix={vstack({ gap: 3, align: "start" })}>
					<Checkbox name="assigned" defaultChecked>
						Assigned to me
					</Checkbox>
					<Checkbox name="open">Open only</Checkbox>
					<Checkbox name="priority">High priority</Checkbox>
				</div>
				<Drawer.Footer>
					<Button commandfor="filters" command="close">
						Apply filters
					</Button>
				</Drawer.Footer>
			</Drawer>
		</>
	);
}

export default {
	cart: () => <CartDrawer />,
	open: () => <CartDrawer open />,
	bottomFilters: () => <FilterDrawer />,
	openFromTheBottom: () => <FilterDrawer open />,
	placements: () => (
		<div mix={[hstack({ gap: 3, align: "center" }), flexWrap()]}>
			{PLACEMENTS.map((placement) => (
				<div key={placement}>
					<Button commandfor={`drawer-${placement}`} command="show-modal" variant="outline">
						From the {placement}
					</Button>
					<Drawer
						id={`drawer-${placement}`}
						placement={placement}
						aria-labelledby={`drawer-${placement}-title`}
					>
						<Drawer.Header>
							<Drawer.Title id={`drawer-${placement}-title`}>Release notes</Drawer.Title>
							<Drawer.Description>
								Monitors now check every 30 seconds on every plan.
							</Drawer.Description>
						</Drawer.Header>
						<Drawer.Close commandfor={`drawer-${placement}`} aria-label="Close" />
					</Drawer>
				</div>
			))}
		</div>
	),
} satisfies Stories;

/**
 * A cart docked to the right edge and filters docked to the left. The cart's lines come out, down to
 * the empty cart, and ⌘B opens it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, css, on } from "@remix-run/component";
import { SlidersHorizontalIcon, TrashIcon } from "@sdxc/icons";
import { hstack, vstack } from "@sdxc/u/layout";
import { bs, is } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";

import { Empty } from "../app/empty.js";
import { hotkey } from "../mixins/index.js";

import { Badge } from "./badge.js";
import { Button } from "./button.js";
import { Checkbox } from "./checkbox.js";
import { Keyboard } from "./keyboard.js";
import { Separator } from "./separator.js";
import { Sheet } from "./sheet.js";
import { Text } from "./text.js";

/** One line of the cart. */
interface Line {
	id: string;
	name: string;
	detail: string;
	price: number;
}

/** The cart the sheet opens with. */
const LINES: Line[] = [
	{ id: "pro", name: "Pro plan", detail: "Annual · 5 seats", price: 480 },
	{ id: "monitors", name: "Extra monitors", detail: "20 monitors", price: 96 },
	{ id: "support", name: "Priority support", detail: "Business hours", price: 240 },
];

/** A cart whose lines come out, with its total and its button following. */
export const Cart = clientEntry(import.meta.url, function Cart(handle: Handle) {
	let lines = LINES;

	/** Draws the cart with another set of lines. */
	function show(next: Line[]) {
		lines = next;
		void handle.update();
	}

	return () => {
		let total = lines.reduce((sum, line) => sum + line.price, 0);

		return (
			<>
				<Button commandfor="cart" command="show-modal">
					Open cart
					<Badge variant="secondary">{lines.length}</Badge>
					<Keyboard>⌘B</Keyboard>
				</Button>
				<Sheet
					id="cart"
					side="right"
					aria-labelledby="cart-title"
					mix={[hotkey("mod+b"), bs("100%")]}
				>
					<Sheet.Header>
						<Sheet.Title id="cart-title">Your cart</Sheet.Title>
						<Sheet.Description>
							{lines.length} {lines.length === 1 ? "item" : "items"} · billed yearly
						</Sheet.Description>
					</Sheet.Header>
					<div mix={[vstack({ gap: 3, align: "stretch" }), is("full")]}>
						{lines.length === 0 ? (
							<Empty>
								<Empty.Title>Your cart is empty</Empty.Title>
								<Empty.Description>Put the lines back to look again.</Empty.Description>
								<Empty.Action>
									<Button
										size="sm"
										variant="outline"
										mix={on<HTMLButtonElement, "click">("click", () => show(LINES))}
									>
										Restore the cart
									</Button>
								</Empty.Action>
							</Empty>
						) : (
							lines.map((line) => (
								<div key={line.id} mix={vstack({ gap: 3, align: "stretch" })}>
									<div mix={hstack({ gap: 3, align: "center", justify: "between" })}>
										<span mix={[vstack({ gap: 0, align: "start" }), css({ flexGrow: "1" })]}>
											<span mix={[text("sm"), weight("medium")]}>{line.name}</span>
											<Text>{line.detail}</Text>
										</span>
										<span mix={[text("sm"), weight("medium")]}>${line.price}</span>
										<Button
											variant="ghost"
											size="sm"
											aria-label={`Remove ${line.name}`}
											mix={on<HTMLButtonElement, "click">("click", () =>
												show(lines.filter((entry) => entry.id !== line.id)),
											)}
										>
											<TrashIcon />
										</Button>
									</div>
									<Separator />
								</div>
							))
						)}
						<div mix={hstack({ gap: 2, align: "center", justify: "between" })}>
							<Text>Total</Text>
							<span mix={[text("lg"), weight("semibold")]}>${total}</span>
						</div>
					</div>
					<Sheet.Footer>
						<Button commandfor="cart" command="close" variant="outline">
							Keep shopping
						</Button>
						<Button commandfor="cart" command="close" disabled={lines.length === 0}>
							Check out
						</Button>
					</Sheet.Footer>
					<Sheet.Close commandfor="cart" aria-label="Close the cart" />
				</Sheet>
			</>
		);
	};
});

/** Filters in a sheet at the left, with the button that opens it. */
function FilterSheet() {
	return () => (
		<>
			<Button commandfor="filters" command="show-modal" variant="outline">
				<SlidersHorizontalIcon />
				Filters
			</Button>
			<Sheet id="filters" side="left" aria-labelledby="filters-title" mix={bs("100%")}>
				<Sheet.Header>
					<Sheet.Title id="filters-title">Filter monitors</Sheet.Title>
					<Sheet.Description>Narrow the list to the checks you care about.</Sheet.Description>
				</Sheet.Header>
				<div mix={vstack({ gap: 3, align: "start" })}>
					<Checkbox name="down" defaultChecked>
						Down right now
					</Checkbox>
					<Checkbox name="degraded">Degraded</Checkbox>
					<Checkbox name="paused">Paused</Checkbox>
				</div>
				<Sheet.Close commandfor="filters" aria-label="Close" />
			</Sheet>
		</>
	);
}

export default {
	cart: () => <Cart />,
	leftSide: () => <FilterSheet />,
	open: () => (
		<div data-story-press="[command=show-modal]">
			<Cart />
		</div>
	),
	openAtTheLeft: () => (
		<div data-story-press="[command=show-modal]">
			<FilterSheet />
		</div>
	),
} satisfies Stories;

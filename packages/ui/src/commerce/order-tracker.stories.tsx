/**
 * A food delivery to move forward step by step, and a parcel already delivered with the date
 * and place of each step.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, css, on } from "@remix-run/component";

import { Button } from "../components/button.js";

import { OrderSteps } from "./order-tracker.js";

/** A delivery's steps, each with the headline over it and how long is left. */
const DELIVERY = [
	{ id: "placed", label: "Order placed", headline: "We sent your order", left: "32 min" },
	{
		id: "accepted",
		label: "Restaurant accepted",
		headline: "The kitchen has your order",
		left: "28 min",
	},
	{
		id: "preparing",
		label: "Being prepared",
		headline: "Your food is being made",
		left: "18 min",
	},
	{
		id: "picked-up",
		label: "Courier picked it up",
		headline: "Your courier has the bag",
		left: "12 min",
	},
	{ id: "on-the-way", label: "On the way", headline: "Almost there", left: "5 min" },
	{ id: "delivered", label: "Delivered", headline: "Enjoy your meal", left: "On time" },
];

/** A parcel's steps, each with when and where it happened. */
const PARCEL = [
	{ id: "ordered", label: "Order confirmed", detail: "Mon 16 Nov, 09:12" },
	{ id: "packed", label: "Packed at the studio", detail: "Tue 17 Nov, 14:30 · Leeds" },
	{ id: "shipped", label: "Shipped", detail: "Wed 18 Nov, 07:45 · Leeds sorting center" },
	{ id: "delivered", label: "Delivered", detail: "Fri 20 Nov, 11:02 · Left with a neighbor" },
];

/** A delivery that moves one step on every press, starting over after the last. */
export const Delivery = clientEntry(import.meta.url, function Delivery(handle: Handle) {
	let reached = 2;
	return () => {
		let step = DELIVERY[reached];
		return (
			<div mix={css({ display: "grid", gap: "1.25rem", maxInlineSize: "20rem" })}>
				<div mix={css({ display: "flex", justifyContent: "space-between", alignItems: "end" })}>
					<strong mix={css({ fontSize: "1.125rem" })}>{step?.headline}</strong>
					<span mix={css({ display: "grid", justifyItems: "end", fontSize: "0.75rem" })}>
						{step?.id === "delivered" ? "Delivered" : "Arriving in"}
						<strong mix={css({ fontSize: "1.125rem" })}>{step?.left}</strong>
					</span>
				</div>
				<OrderSteps items={DELIVERY} stepOf={(item) => item.id} current={step?.id ?? "placed"}>
					{(item) => (
						<OrderSteps.Step key={item.id} step={item.id}>
							{item.label}
						</OrderSteps.Step>
					)}
				</OrderSteps>
				<Button
					variant="outline"
					color="neutral"
					mix={on("click", () => {
						reached = (reached + 1) % DELIVERY.length;
						void handle.update();
					})}
				>
					Next step
				</Button>
			</div>
		);
	};
});

export default {
	followADelivery: () => <Delivery />,
	arrivedWithDetails: () => (
		<div mix={css({ maxInlineSize: "20rem" })}>
			<OrderSteps items={PARCEL} stepOf={(item) => item.id} current="delivered">
				{(item) => (
					<OrderSteps.Step key={item.id} step={item.id}>
						{item.label}
						<OrderSteps.Detail>{item.detail}</OrderSteps.Detail>
					</OrderSteps.Step>
				)}
			</OrderSteps>
		</div>
	),
} satisfies Stories;

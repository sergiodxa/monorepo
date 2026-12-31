/**
 * The stepper at its ends: several of an item, a single one whose minus takes it out, and the
 * most the shop sells. The first counts as it is pressed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, css, on } from "@remix-run/component";

import { QuantityStepper } from "./quantity-stepper.js";

/** Tacos in a cart that counts in place, reading the amount each button would post. */
export const TacoStepper = clientEntry(import.meta.url, function TacoStepper(handle: Handle) {
	let count = 2;
	return () => (
		<QuantityStepper
			action="/cart/line"
			value={count}
			max={5}
			labels={{
				fewer: "One fewer taco",
				more: "One more taco",
				remove: "Remove taco",
				count: `${count} tacos`,
			}}
			mix={on("submit", (event) => {
				event.preventDefault();
				if (!(event.submitter instanceof HTMLButtonElement)) return;
				count = Number(event.submitter.value);
				void handle.update();
			})}
		/>
	);
});

export default {
	pressToCount: () => <TacoStepper />,
	atTheEnds: () => (
		<div mix={css({ display: "flex", gap: "1.5rem", alignItems: "center" })}>
			<QuantityStepper
				action="/cart/line"
				value={1}
				labels={{
					fewer: "One fewer soda",
					more: "One more soda",
					remove: "Remove soda",
					count: "1 soda",
				}}
			/>
			<QuantityStepper
				action="/cart/line"
				value={12}
				max={12}
				labels={{
					fewer: "One fewer churro",
					more: "One more churro",
					remove: "Remove churro",
					count: "12 churros",
				}}
			/>
		</div>
	),
} satisfies Stories;

/**
 * Live preview island for `DateField`. The field is the plain, labelled `input type="date"`
 * a form reaches for when the whole interaction is one day typed or picked from the
 * platform's own control — no popover, no month grid.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { systemTimeZone, toDayKey } from "@sdxc/dates";
import { is } from "@sdxc/u/size";
import { DateField } from "@sdxc/ui";
import { clientEntry, on } from "remix/component";

import { parseDayValue, quarterBounds, relativeDayHint } from "~/app/services/calendar-labels";

/** The source the page shows, matching the markup below apart from the preview's own sizing. */
const DATE_FIELD_CODE = `let today = new Date();
let { min, max } = quarterBounds(today);
let value = toDayKey(today, systemTimeZone());

function pickDate(event: Event) {
	if (event.target instanceof HTMLInputElement) value = event.target.value;
	void handle.update();
}

<DateField
	name="transactionDate"
	value={value}
	min={min}
	max={max}
	required
	autoComplete="off"
	mix={on("change", pickDate)}
>
	<DateField.Label>Transaction date</DateField.Label>
	<DateField.Description>{relativeDayHint(parseDayValue(value), today)}</DateField.Description>
</DateField>`;

/** A dated expense claim, hydrated so the field's own hint tracks the day it holds. */
export const DateFieldPreview = clientEntry(
	import.meta.url,
	function DateFieldPreview(handle: Handle) {
		let today = new Date();
		let { min, max } = quarterBounds(today);
		let value = toDayKey(today, systemTimeZone());

		/** Keeps the picked day so the description beneath the field can describe it. */
		function pickDate(event: Event) {
			if (event.target instanceof HTMLInputElement) value = event.target.value;
			void handle.update();
		}

		return () => (
			<DateField
				name="transactionDate"
				value={value}
				min={min}
				max={max}
				required
				autoComplete="off"
				mix={[is("18rem"), on<HTMLDivElement, "change">("change", pickDate)]}
			>
				<DateField.Label>Transaction date</DateField.Label>
				<DateField.Description>
					{relativeDayHint(parseDayValue(value), today)}
				</DateField.Description>
			</DateField>
		);
	},
);

/** What the preview registry reads: the source to show, and the island to draw. */
export default { code: DATE_FIELD_CODE, render: () => <DateFieldPreview /> };

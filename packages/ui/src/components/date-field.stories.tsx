/**
 * A date field whose hint answers the day it holds, one empty and bounded to a year, one with an
 * error and one disabled.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, on } from "@remix-run/component";
import { diffInDays, fromDayKey } from "@sdxc/dates";
import { iife } from "@sdxc/iife";
import { maxIs } from "@sdxc/u/size";

import { DateField } from "./date-field.js";

/** The zone the days are read in, fixed so the server and the browser count the same distance. */
const TIME_ZONE = "UTC";

/** The day the field opens on, which its hint counts from. */
const TODAY = "2026-09-15";

/** An expense's date, hydrated so the hint counts the days since. */
export const TransactionDate = clientEntry(
	import.meta.url,
	function TransactionDate(handle: Handle) {
		let value = TODAY;

		return () => {
			let hint = iife(() => {
				let picked = fromDayKey(value, TIME_ZONE);
				let today = fromDayKey(TODAY, TIME_ZONE);
				if (picked.status === "failure" || today.status === "failure") {
					return "Claims are accepted for dates in the current quarter.";
				}
				let distance = diffInDays(picked.data, today.data, TIME_ZONE);
				if (distance === 0) return "Today: this claim posts in the current period.";
				if (distance > 0) return `${distance} days from today.`;
				return `${Math.abs(distance)} days ago.`;
			});

			return (
				<DateField
					name="transactionDate"
					value={value}
					min="2026-07-01"
					max="2026-09-30"
					required
					autoComplete="off"
					mix={[
						maxIs("18rem"),
						on<HTMLDivElement, "change">("change", (event) => {
							if (event.target instanceof HTMLInputElement) value = event.target.value;
							void handle.update();
						}),
					]}
				>
					<DateField.Label>Transaction date</DateField.Label>
					<DateField.Description>{hint}</DateField.Description>
				</DateField>
			);
		};
	},
);

export default {
	hintFollowsTheDay: () => <TransactionDate />,
	emptyAndBounded: () => (
		<DateField name="startDate" min="2026-01-01" max="2026-12-31" mix={maxIs("18rem")}>
			<DateField.Label>Start date</DateField.Label>
			<DateField.Description>Your Acme plan can start on any day in 2026.</DateField.Description>
		</DateField>
	),
	invalid: () => (
		<DateField name="dueDate" defaultValue="2026-07-20" mix={maxIs("18rem")}>
			<DateField.Label>Due date</DateField.Label>
			<DateField.Error>Pick a due date after today.</DateField.Error>
		</DateField>
	),
	disabled: () => (
		<DateField name="renewalDate" defaultValue="2026-12-01" disabled mix={maxIs("18rem")}>
			<DateField.Label>Renewal date</DateField.Label>
			<DateField.Description>Only the billing owner can move the renewal.</DateField.Description>
		</DateField>
	),
} satisfies Stories;

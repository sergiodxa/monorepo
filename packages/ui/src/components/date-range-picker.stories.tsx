/**
 * The dates of a stay, with a hint that counts its nights as they change, and an empty range.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, on } from "@remix-run/component";
import { diffInDays, fromDayKey } from "@sdxc/dates";
import { iife } from "@sdxc/iife";
import { vstack } from "@sdxc/u/layout";
import { maxIs } from "@sdxc/u/size";

import { DateRangePicker } from "./date-range-picker.js";
import { Description } from "./description.js";
import { Input } from "./input.js";
import { Label } from "./label.js";

/** The zone the days are read in, fixed so the server and the browser count the same nights. */
const TIME_ZONE = "UTC";

/** The stay the range opens on. */
const STAY = { checkIn: "2026-09-18", checkOut: "2026-09-21" };

/** A booking's dates, hydrated so the hint counts the nights between them. */
export const DatesOfStay = clientEntry(import.meta.url, function DatesOfStay(handle: Handle) {
	let { checkIn, checkOut } = STAY;

	return () => {
		let hint = iife(() => {
			let start = fromDayKey(checkIn, TIME_ZONE);
			let end = fromDayKey(checkOut, TIME_ZONE);
			if (start.status === "failure" || end.status === "failure") {
				return "Pick both dates to see the length of the stay.";
			}
			let nights = diffInDays(end.data, start.data, TIME_ZONE);
			if (nights <= 0) return "Check-out has to come after check-in.";
			return nights === 1 ? "1 night" : `${nights} nights`;
		});

		return (
			<DateRangePicker
				mix={[
					vstack({ gap: 2, align: "stretch" }),
					maxIs("22rem"),
					on<HTMLDivElement, "change">("change", (event) => {
						if (!(event.target instanceof HTMLInputElement)) return;
						if (event.target.name === "checkIn") checkIn = event.target.value;
						else checkOut = event.target.value;
						void handle.update();
					}),
				]}
			>
				<Label htmlFor="check-in">Dates of stay</Label>
				<DateRangePicker.Group>
					<Input
						id="check-in"
						type="date"
						name="checkIn"
						defaultValue={STAY.checkIn}
						aria-label="Check in"
					/>
					<Input
						id="check-out"
						type="date"
						name="checkOut"
						defaultValue={STAY.checkOut}
						aria-label="Check out"
					/>
				</DateRangePicker.Group>
				<Description>{hint}</Description>
			</DateRangePicker>
		);
	};
});

export default {
	datesOfStay: () => <DatesOfStay />,
	empty: () => (
		<DateRangePicker mix={maxIs("22rem")}>
			<Label htmlFor="trip-start">Trip dates</Label>
			<DateRangePicker.Group>
				<Input id="trip-start" type="date" name="tripStart" aria-label="Departure" />
				<Input id="trip-end" type="date" name="tripEnd" aria-label="Return" />
			</DateRangePicker.Group>
		</DateRangePicker>
	),
} satisfies Stories;

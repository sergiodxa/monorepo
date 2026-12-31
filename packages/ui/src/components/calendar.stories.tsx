/**
 * A calendar to press and to move through with the arrow keys, over a month with past and
 * unavailable days. The story brings its own island, since the page around a calendar owns its
 * state.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, on } from "@remix-run/component";
import { monthGrid, toDayKey } from "@sdxc/dates";

import { CalendarModel } from "../behaviors/index.js";
import { calendarKeys } from "../mixins/index.js";

import { Calendar } from "./calendar.js";

/** Column headings, in the order the weeks are laid out. */
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** The zone the days are read in, fixed so the server and the browser draw the same grid. */
const TIME_ZONE = "UTC";

/** The day the story opens on. */
const TODAY = new Date(Date.UTC(2026, 8, 15));

/** Picks one day, with the days before {@link TODAY} disabled and Sundays unavailable. */
export const DayPicker = clientEntry(import.meta.url, function DayPicker(handle: Handle) {
	let model = new CalendarModel({ focusedDate: TODAY });
	let selected = toDayKey(TODAY, TIME_ZONE);
	model.addEventListener("change", () => void handle.update());

	return () => {
		let weeks = monthGrid(model.visibleMonth, { weekStartsOn: 0, timeZone: TIME_ZONE });
		let month = new Intl.DateTimeFormat("en", {
			month: "long",
			year: "numeric",
			timeZone: TIME_ZONE,
		}).format(model.visibleMonth);
		let focused = toDayKey(model.focusedDate, TIME_ZONE);

		return (
			<Calendar aria-label="Pick a check-in date">
				<Calendar.Header>
					<Calendar.PreviousButton
						aria-label="Previous month"
						mix={on("click", () => model.showPreviousMonth())}
					/>
					<Calendar.Heading>{month}</Calendar.Heading>
					<Calendar.NextButton
						aria-label="Next month"
						mix={on("click", () => model.showNextMonth())}
					/>
				</Calendar.Header>
				<Calendar.Grid aria-label={month} mix={calendarKeys(model)}>
					<Calendar.GridHeader>
						<Calendar.Row>
							{WEEKDAYS.map((weekday) => (
								<Calendar.HeaderCell key={weekday}>{weekday}</Calendar.HeaderCell>
							))}
						</Calendar.Row>
					</Calendar.GridHeader>
					<Calendar.GridBody>
						{weeks.map((week) => (
							<Calendar.Row key={week[0]?.key}>
								{week.map((day) => (
									<Calendar.Cell
										key={day.key}
										data-date={day.key}
										tabIndex={day.key === focused ? 0 : -1}
										aria-selected={day.key === selected ? "true" : undefined}
										aria-disabled={day.date < TODAY ? "true" : undefined}
										data-unavailable={day.date.getUTCDay() === 0 ? "" : undefined}
										data-outside-month={day.inMonth ? undefined : ""}
										mix={on("click", () => {
											if (day.date < TODAY) return;
											selected = day.key;
											void handle.update();
										})}
									>
										{day.date.getUTCDate()}
									</Calendar.Cell>
								))}
							</Calendar.Row>
						))}
					</Calendar.GridBody>
				</Calendar.Grid>
			</Calendar>
		);
	};
});

export default {
	pickOneDay: () => <DayPicker />,
} satisfies Stories;

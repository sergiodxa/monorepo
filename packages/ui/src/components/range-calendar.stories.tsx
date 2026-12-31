/**
 * A stay to pick by its two ends, with the days between them following the pointer until the second
 * one is pressed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, on } from "@remix-run/component";
import { monthGrid, systemTimeZone, toDayKey } from "@sdxc/dates";
import { bg, fg } from "@sdxc/u/color";
import { vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { text } from "@sdxc/u/typography";

import { CalendarModel } from "../behaviors/index.js";
import { calendarKeys, rangePreview } from "../mixins/index.js";

import { RangeCalendar } from "./range-calendar.js";

/** Column headings, in the order the weeks are laid out. */
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** The day the calendar opens on, a local midnight because that is what the model counts in. */
const OPENING_DAY = new Date(2026, 8, 14);

/** The local midnight of the day a cell's `data-date` names. */
function fromDayKey(key: string): Date {
	let [year = 1970, month = 1, day = 1] = key.split("-").map(Number);
	return new Date(year, month - 1, day);
}

/** Picks a range in two presses, in either order. */
export const StayPicker = clientEntry(import.meta.url, function StayPicker(handle: Handle) {
	let timeZone = systemTimeZone();
	let model = new CalendarModel({ focusedDate: OPENING_DAY });
	let range: { start: string; end: string } | null = { start: "2026-09-14", end: "2026-09-20" };
	let shownMonth = toDayKey(model.visibleMonth, timeZone);

	/** Only a new month redraws: `rangePreview` marks the cells itself, and a render would clear it. */
	function showMonth() {
		let month = toDayKey(model.visibleMonth, timeZone);
		if (month === shownMonth) return;
		shownMonth = month;
		void handle.update();
	}
	model.addEventListener("change", showMonth);

	/** The first press sets one end and the second the other. */
	function pick(key: string) {
		if (model.anchorDate === null) {
			model.beginRange(fromDayKey(key));
			range = null;
		} else {
			let picked = model.completeRange(fromDayKey(key));
			if (picked) {
				range = { start: toDayKey(picked.start, timeZone), end: toDayKey(picked.end, timeZone) };
			}
		}
		void handle.update();
	}

	return () => {
		let month = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(
			model.visibleMonth,
		);
		let focused = toDayKey(model.focusedDate, timeZone);

		return (
			<div mix={vstack({ gap: 3, align: "start" })}>
				<RangeCalendar aria-label="Stay dates">
					<RangeCalendar.Header>
						<RangeCalendar.PreviousButton
							aria-label="Previous month"
							mix={on("click", () => model.showPreviousMonth())}
						/>
						<RangeCalendar.Heading>{month}</RangeCalendar.Heading>
						<RangeCalendar.NextButton
							aria-label="Next month"
							mix={on("click", () => model.showNextMonth())}
						/>
					</RangeCalendar.Header>
					<RangeCalendar.Grid
						aria-label={month}
						mix={[
							calendarKeys(model),
							rangePreview(model),
							on("click", (event) => {
								if (!(event.target instanceof Element)) return;
								let key = event.target.closest("[data-date]")?.getAttribute("data-date");
								if (key) pick(key);
							}),
							on("keydown", (event) => {
								if (event.key !== "Enter" && event.key !== " ") return;
								event.preventDefault();
								pick(toDayKey(model.focusedDate, timeZone));
							}),
							when("& td[data-range-preview]", [bg("brand.tint"), fg("brand.emphasis")]),
							when("& td[data-range-anchor]", [bg("brand.solid"), fg("brand.onSolid")]),
						]}
					>
						<RangeCalendar.GridHeader>
							<RangeCalendar.Row>
								{WEEKDAYS.map((weekday) => (
									<RangeCalendar.HeaderCell key={weekday}>{weekday}</RangeCalendar.HeaderCell>
								))}
							</RangeCalendar.Row>
						</RangeCalendar.GridHeader>
						<RangeCalendar.GridBody>
							{monthGrid(model.visibleMonth, { weekStartsOn: 0, timeZone }).map((week) => (
								<RangeCalendar.Row key={week[0]?.key}>
									{week.map((day) => {
										let selected = range !== null && day.key >= range.start && day.key <= range.end;
										return (
											<RangeCalendar.Cell
												key={day.key}
												data-date={day.key}
												data-outside-month={day.inMonth ? undefined : ""}
												tabIndex={day.key === focused ? 0 : -1}
												aria-selected={selected ? "true" : undefined}
												data-selection-start={day.key === range?.start ? "" : undefined}
												data-selection-end={day.key === range?.end ? "" : undefined}
											>
												{day.date.getDate()}
											</RangeCalendar.Cell>
										);
									})}
								</RangeCalendar.Row>
							))}
						</RangeCalendar.GridBody>
					</RangeCalendar.Grid>
				</RangeCalendar>
				<p mix={[m(0), text("xs"), fg("neutral.muted")]}>
					{range
						? `Checking in ${range.start}, out ${range.end}`
						: "Pick the second date to finish the range"}
				</p>
			</div>
		);
	};
});

export default {
	pickAStay: () => <StayPicker />,
} satisfies Stories;

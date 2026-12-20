/**
 * Tests for the simulation calendar: the founding date, rollover across 30-day months and
 * 360-day years, and the fixed-width label indicators show.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { DAY, HOUR, MONTH, YEAR, formatCalendar, toCalendar } from "./calendar";

describe("toCalendar", () => {
	test("minute zero is year 1, month 1, day 1 at midnight", () => {
		expect(toCalendar(0)).toEqual({ year: 1, month: 1, day: 1, hour: 0, minute: 0 });
	});

	test("months are 30 days and years 360 days", () => {
		expect(MONTH).toBe(30 * DAY);
		expect(YEAR).toBe(360 * DAY);
	});

	test("the last minute of a month rolls into the next month's first day", () => {
		expect(toCalendar(MONTH - 1)).toEqual({ year: 1, month: 1, day: 30, hour: 23, minute: 59 });
		expect(toCalendar(MONTH)).toEqual({ year: 1, month: 2, day: 1, hour: 0, minute: 0 });
	});

	test("the last minute of a year rolls into the next year", () => {
		expect(toCalendar(YEAR - 1)).toEqual({ year: 1, month: 12, day: 30, hour: 23, minute: 59 });
		expect(toCalendar(YEAR)).toEqual({ year: 2, month: 1, day: 1, hour: 0, minute: 0 });
	});

	test("combines every unit", () => {
		expect(toCalendar(2 * YEAR + 3 * MONTH + 11 * DAY + 8 * HOUR + 5)).toEqual({
			year: 3,
			month: 4,
			day: 12,
			hour: 8,
			minute: 5,
		});
	});
});

describe("formatCalendar", () => {
	test("pads month, day, hour and minute to two digits", () => {
		expect(formatCalendar(0)).toBe("Y1 M01 D01 00:00");
		expect(formatCalendar(2 * YEAR + 3 * MONTH + 11 * DAY + 8 * HOUR)).toBe("Y3 M04 D12 08:00");
		expect(formatCalendar(YEAR - 1)).toBe("Y1 M12 D30 23:59");
	});
});

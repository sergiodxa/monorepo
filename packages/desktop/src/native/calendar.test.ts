/**
 * Tests for the calendar wrappers: dates sent as ISO strings, calendar and list ids sent
 * as `calendars`, and a refused calendar's `denied`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { stubNative } from "../test.js";

import * as calendar from "./calendar.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

/** An event as Swift sends it. */
const STANDUP: calendar.CalendarEvent = {
	id: "E1",
	title: "Standup",
	start: "2026-12-07T13:00:00.000Z",
	end: "2026-12-07T13:15:00.000Z",
	allDay: false,
	location: null,
	notes: null,
	url: null,
	calendar: "C1",
};

describe("calendar", () => {
	test("calendars asks for event calendars unless told reminders", async () => {
		let native = stubNative({ "calendar.calendars": { value: [] } });
		STUB.native = native;
		await calendar.calendars();
		await calendar.calendars("reminders");

		expect(native.calls.map((message) => message.args)).toEqual([
			{ type: "events" },
			{ type: "reminders" },
		]);
	});

	test("events sends Dates as ISO strings and answers the events", async () => {
		let native = stubNative({ "calendar.events": { value: [STANDUP] } });
		STUB.native = native;
		let result = await calendar.events({
			from: new Date("2026-12-07T00:00:00.000Z"),
			to: "2026-12-08",
			calendars: ["C1"],
		});

		expect(isSuccess(result) && result.data).toEqual([STANDUP]);
		expect(native.calls[0]?.args).toEqual({
			from: "2026-12-07T00:00:00.000Z",
			to: "2026-12-08",
			calendars: ["C1"],
		});
	});

	test("addEvent sends its calendar as the one id to save into", async () => {
		let native = stubNative({ "calendar.addEvent": { value: STANDUP } });
		STUB.native = native;
		await calendar.addEvent({
			title: "Standup",
			start: new Date("2026-12-07T13:00:00.000Z"),
			end: new Date("2026-12-07T13:15:00.000Z"),
			calendar: "C1",
		});

		expect(native.calls[0]?.args).toEqual({
			title: "Standup",
			start: "2026-12-07T13:00:00.000Z",
			end: "2026-12-07T13:15:00.000Z",
			calendars: ["C1"],
		});
	});

	test("reminders and addReminder send lists as calendars and due as an ISO string", async () => {
		let native = stubNative({
			"calendar.reminders": { value: [] },
			"calendar.addReminder": { value: { id: "R1" } },
		});
		STUB.native = native;
		await calendar.reminders();
		await calendar.reminders({ completed: true, lists: ["L1"] });
		await calendar.addReminder({
			title: "Buy milk",
			due: new Date("2026-12-08T09:00:00.000Z"),
			list: "L1",
		});

		expect(native.calls.map((message) => message.args)).toEqual([
			{},
			{ completed: true, calendars: ["L1"] },
			{ title: "Buy milk", due: "2026-12-08T09:00:00.000Z", calendars: ["L1"] },
		]);
	});

	test("a refused calendar fails with denied", async () => {
		STUB.native = stubNative({ "calendar.events": { error: { code: "denied" } } });
		let result = await calendar.events({ from: "2026-12-01", to: "2026-12-31" });

		expect(isFailure(result) && result.error.code).toBe("denied");
	});
});

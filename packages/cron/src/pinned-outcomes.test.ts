/**
 * Pins what parsing, `next`, `prev` and `matches` answer across a grid of expressions, zones
 * and starting instants, daylight saving edges, half-hour shifts, skipped days and local mean
 * time included, so a faster occurrence search must answer exactly as the one it replaced.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { Schedule } from "./schedule.js";

/** Expressions covering every walk: interval, pinned hours, both day fields, rare dates. */
const EXPRESSIONS = [
	"* * * * *",
	"*/7 * * * *",
	"0 * * * *",
	"30 * * * *",
	"0 */2 * * *",
	"30 2 * * *",
	"0 0 * * *",
	"59 23 * * *",
	"30 1 * * *",
	"0 9 * * 1-5",
	"15,45 8-18 * * mon-fri",
	"0 0 1 * *",
	"0 12 13 * 5",
	"0 0 29 2 *",
	"*/10 9-17 * jan-jun 1,3,5",
	"0 0 31 * *",
	"0 0 * * 0",
	"5 4 * dec sun",
];

/**
 * Zones with whole-hour, half-hour and quarter-hour offsets, DST at midnight, a two-hour
 * shift, a southern-hemisphere change and a zone that skipped a whole day.
 */
const ZONES = [
	"UTC",
	"America/New_York",
	"Europe/London",
	"Australia/Lord_Howe",
	"Asia/Kathmandu",
	"America/St_Johns",
	"America/Havana",
	"Asia/Beirut",
	"Antarctica/Troll",
	"America/Santiago",
	"Pacific/Apia",
	"Pacific/Chatham",
];

/** Starting instants: either side of 2026's changes, a skipped day, LMT, far years. */
const STARTS = [
	"2026-03-07T12:00:00.000Z",
	"2026-03-28T23:30:00.000Z",
	"2026-04-04T13:15:30.500Z",
	"2026-09-26T12:00:00.000Z",
	"2026-10-31T12:00:00.000Z",
	"2011-12-29T09:59:00.000Z",
	"1880-06-01T00:00:00.000Z",
	"2099-12-31T23:59:59.999Z",
	"0050-01-01T00:00:00.000Z",
];

/**
 * A short FNV-1a digest of every answer one expression gives in one zone, so the snapshot
 * stays small while still naming the expression and zone whose answers moved.
 */
function digest(text: string): string {
	let hash = 0x811c9dc5;
	for (let index = 0; index < text.length; index++) {
		hash = Math.imul(hash ^ text.charCodeAt(index), 0x01000193);
	}
	return (hash >>> 0).toString(16).padStart(8, "0");
}

/** An instant as ISO text, or `invalid` for the invalid `Date` an unknown zone yields. */
function iso(date: Date): string {
	return Number.isNaN(date.getTime()) ? "invalid" : date.toISOString();
}

describe("pinned outcomes", () => {
	test("next and prev answer the same runs across the grid", () => {
		let results: Record<string, string> = {};
		for (let expression of EXPRESSIONS) {
			let schedule = unwrap(Schedule.parse(expression));
			for (let timeZone of ZONES) {
				let answers = "";
				for (let start of STARTS) {
					let from = new Date(start);
					let next = schedule.next({ from, timeZone, count: 6 }).map(iso);
					let prev: string[] = [];
					let cursor = from;
					for (let step = 0; step < 3; step++) {
						cursor = schedule.prev({ from: cursor, timeZone });
						prev.push(iso(cursor));
						if (Number.isNaN(cursor.getTime())) break;
					}
					answers += `${start} next ${next.join(" ")} prev ${prev.join(" ")}\n`;
				}
				results[`${expression} | ${timeZone}`] = digest(answers);
			}
		}
		expect(results).toMatchSnapshot();
	});

	test("matches answers the same for every quarter hour of each change day", () => {
		let days = ["2026-03-08", "2026-03-29", "2026-04-05", "2026-09-27", "2026-11-01"];
		let results: Record<string, string> = {};
		for (let expression of EXPRESSIONS) {
			let schedule = unwrap(Schedule.parse(expression));
			for (let timeZone of ZONES) {
				let bits = "";
				for (let day of days) {
					let start = Date.parse(`${day}T00:00:00Z`) - 14 * 3_600_000;
					for (let quarter = 0; quarter < 4 * 40; quarter++) {
						let instant = new Date(start + quarter * 15 * 60_000 + 30_000);
						bits += schedule.matches(instant, { timeZone }) ? "1" : "0";
					}
				}
				results[`${expression} | ${timeZone}`] = digest(bits);
			}
		}
		expect(results).toMatchSnapshot();
	});

	test("an unknown zone and an invalid start answer an invalid date and no match", () => {
		let schedule = unwrap(Schedule.parse("0 9 * * *"));
		let from = new Date("2026-03-07T12:00:00Z");
		expect(iso(schedule.next({ from, timeZone: "Nowhere/Land" }))).toBe("invalid");
		expect(schedule.next({ from, timeZone: "Nowhere/Land", count: 3 })).toEqual([]);
		expect(iso(schedule.prev({ from, timeZone: "Nowhere/Land" }))).toBe("invalid");
		expect(schedule.matches(from, { timeZone: "Nowhere/Land" })).toBe(false);
		expect(iso(schedule.next({ from: new Date(Number.NaN), timeZone: "UTC" }))).toBe("invalid");
		expect(schedule.matches(new Date(Number.NaN), { timeZone: "UTC" })).toBe(false);
	});

	test("parsing answers the same schedule or the same failure", () => {
		let inputs = [
			...EXPRESSIONS,
			"@hourly",
			"@DAILY",
			"@midnight",
			"  0   9 * *   1-5  ",
			"\t*/15\t*\t*\t*\t*",
			"0 0 1-31/10 * *",
			"0 0 * * 7",
			"0 0 * * 5-7",
			"0 0 * * sun-sat",
			"0 0 * JAN-mar/2 *",
			"0,0,0 0 * * *",
			"1-1 * * * *",
			"0-59/60 * * * *",
			"",
			"   ",
			"@every",
			"@daily extra",
			"* * * * * *",
			"* * * *",
			"* * * * * * *",
			"60 * * * *",
			"* 24 * * *",
			"* * 0 * *",
			"* * 32 * *",
			"* * * 13 *",
			"* * * * 8",
			"5-1 * * * *",
			"*/0 * * * *",
			"*/x * * * *",
			"1/2/3 * * * *",
			"1-2-3 * * * *",
			"a * * * *",
			"* * * foo *",
			"* * * * funday",
			"L * * * *",
			"* * L * *",
			"* * 15W * *",
			"* * * * 5#3",
			"* * ? * *",
			"+1 * * * *",
			"1.5 * * * *",
			"0x1 * * * *",
			",1 * * * *",
			"1, * * * *",
			"- * * * *",
			"*/ * * * *",
			"0 0 30 2 *",
			"0 0 31 4,6,9,11 *",
			"0 0 30 2 1",
			"0 0 30,31 2 *",
		];
		let results: Record<string, string> = {};
		for (let input of inputs) {
			let parsed = Schedule.parse(input);
			if (isFailure(parsed)) {
				let { reason, field, position, message } = parsed.error;
				results[JSON.stringify(input)] = `${reason} ${field} ${position} ${message}`;
			} else {
				results[JSON.stringify(input)] =
					`${parsed.data.toString()} ${JSON.stringify(parsed.data.describe())}`;
			}
		}
		expect(results).toMatchSnapshot();
	});
});

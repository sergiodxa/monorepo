/**
 * Tests for when a note's reminder is due: nine in the morning of the next day, across a
 * month's end too.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { tomorrowMorning } from "~/app/services/note-actions";

test("a reminder is due at nine the next morning, the first of the month after the last day", () => {
	let due = tomorrowMorning(new Date(2026, 11, 31, 22, 15));

	expect([
		due.getFullYear(),
		due.getMonth(),
		due.getDate(),
		due.getHours(),
		due.getMinutes(),
	]).toEqual([2027, 0, 1, 9, 0]);
});

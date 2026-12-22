/**
 * The advisors' order and the rail's count: who speaks, with which lines in what order, and when
 * a matter counts as news again for the player.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { MatterId } from "~/app/services/advisors/matters";

import { MONTH, WEEK } from "~/app/services/simulation/calendar";

import type { Matters, OpenMatter } from "./advisors";

import { conversations, hear, quietLine, waiting } from "./advisors";
import { localeFor } from "./language";

/** An open matter opened at minute `opened`. */
function open(matter: MatterId, opened = 0, severe = false): OpenMatter {
	return { matter, severe, params: {}, opened, event: false };
}

/** The open matters of `entries`, by id. */
function matters(...entries: OpenMatter[]): Matters {
	return new Map(entries.map((entry) => [entry.matter, entry]));
}

describe("conversations", () => {
	test("an advisor with two matters speaks once, the more pressing line first", () => {
		let talks = conversations(
			matters(open("services.fewer-school", 0), open("services.school-too-far", 0, true)),
			0,
		);
		expect(talks).toHaveLength(1);
		expect(talks[0]?.advisor).toBe("services");
		expect(talks[0]?.matters.map((entry) => entry.matter)).toEqual([
			"services.school-too-far",
			"services.fewer-school",
		]);
	});

	test("at most three advisors speak, those with the most pressing matters", () => {
		let talks = conversations(
			matters(
				open("planning.building"),
				open("utilities.power-shortage", 0, true),
				open("streets.no-road", 0, true),
				open("treasury.in-the-red", 0, true),
				open("services.fewer-care", 0, true),
			),
			0,
		);
		expect(talks).toHaveLength(3);
		expect(talks.map((talk) => talk.advisor)).not.toContain("planning");
	});
});

describe("the rail's count", () => {
	test("counts advisors until read, and again once a week has passed", () => {
		let now = matters(open("streets.no-road"), open("treasury.in-the-red"));
		let talks = conversations(now, 0);
		expect(waiting(talks, new Map(), 0)).toBe(2);
		let heard = hear(new Map(), talks, 0);
		expect(waiting(talks, heard, 0)).toBe(0);
		expect(waiting(talks, heard, WEEK - 1)).toBe(0);
		expect(waiting(talks, heard, WEEK)).toBe(2);
	});

	test("a matter that turns severe counts again before the week is out", () => {
		let calm = matters(open("utilities.power-shortage"));
		let heard = hear(new Map(), conversations(calm, 0), 0);
		let worse = conversations(matters(open("utilities.power-shortage", 0, true)), 60);
		expect(waiting(worse, heard, 60)).toBe(1);
	});
});

describe("quietLine", () => {
	test("a quiet advisor says one of their calm lines, changing from month to month", () => {
		let locale = localeFor("es");
		let lines = new Set(
			Array.from({ length: 12 }, (_, month) => quietLine(locale, "treasury", month * MONTH)),
		);
		expect(lines.has(null)).toBe(false);
		expect(lines.size).toBeGreaterThan(1);
	});
});

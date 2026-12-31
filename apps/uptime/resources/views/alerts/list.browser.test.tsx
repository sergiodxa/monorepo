/**
 * Lays the alerts and their log out in a real browser: a long name or a long reason leaves room
 * for the columns after it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test, vi } from "vitest";

import { mountStory } from "~/app/test/mount-story";
import history from "~/resources/views/alerts/history.stories";
import list from "~/resources/views/alerts/list.stories";

/** Reading the request takes a server; a story mounted on its own never asks for one. */
vi.mock("remix/middleware/async-context", () => ({ getContext: vi.fn() }));

for (let [name, story] of [
	["the alerts", list.everyChannel],
	["the log of notices", history.everyStatus],
] as const) {
	test(`shows every column of ${name} on a desktop`, () => {
		let host = mountStory(story(), 1220);
		let table = host.querySelector("table")!;

		expect(table.getBoundingClientRect().width).toBeLessThanOrEqual(1220);
	});
}

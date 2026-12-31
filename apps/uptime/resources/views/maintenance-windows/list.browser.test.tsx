/**
 * Lays the maintenance windows out in a real browser: a long name, on the window or on the monitor
 * it covers, leaves room for when the window starts and ends.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test, vi } from "vitest";

import { mountStory } from "~/app/test/mount-story";
import list from "~/resources/views/maintenance-windows/list.stories";

/** Reading the request takes a server; a story mounted on its own never asks for one. */
vi.mock("remix/middleware/async-context", () => ({ getContext: vi.fn() }));

test("shows when every window starts and ends", () => {
	let host = mountStory(list.everyGroup(), 900);

	for (let table of host.querySelectorAll("table")) {
		expect(table.getBoundingClientRect().width).toBeLessThanOrEqual(900);
	}
});

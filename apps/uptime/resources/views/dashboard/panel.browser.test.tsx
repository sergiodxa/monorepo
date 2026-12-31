/**
 * Lays the dashboard's table out in a real browser: on a phone every tab fits, at the size the line
 * under the chosen one is measured by, and a long name leaves room for the columns after it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test, vi } from "vitest";
import { page } from "vitest/browser";

import { mountStory } from "~/app/test/mount-story";
import panel from "~/resources/views/dashboard/panel.stories";

/** Reading the request takes a server; a story mounted on its own never asks for one. */
vi.mock("remix/middleware/async-context", () => ({ getContext: vi.fn() }));

test("fits every tab on a phone, as wide as the line that marks the chosen one", async () => {
	await page.viewport(390, 800);
	let host = mountStory(panel.cronJobs(), 342);
	let tabs = [...host.querySelectorAll('[role="tab"]')].map((tab) => tab.getBoundingClientRect());

	for (let tab of tabs) expect(tab.width).toBeCloseTo(390 * 0.21, 0);
	expect(tabs.at(-1)!.right).toBeLessThanOrEqual(host.getBoundingClientRect().right);
});

test("cuts a long name so its status stays on the screen", async () => {
	await page.viewport(1280, 800);
	let host = mountStory(panel.http(), 720);
	let cells = [...host.querySelectorAll("tbody tr")].map((row) => row.children[1]!);

	for (let cell of cells) {
		expect(cell.getBoundingClientRect().right).toBeLessThan(host.getBoundingClientRect().right);
	}
});

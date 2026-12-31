/**
 * Lays the API keys out in a real browser: a key allowed everything lists its scopes side by side,
 * so its row stays short enough to compare with the others.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test, vi } from "vitest";

import { mountStory } from "~/app/test/mount-story";
import list from "~/resources/views/api-keys/list.stories";

/** Reading the request takes a server; a story mounted on its own never asks for one. */
vi.mock("remix/middleware/async-context", () => ({ getContext: vi.fn() }));

test("lists the scopes of a key side by side", () => {
	let host = mountStory(list.usual(), 1100);
	let rows = [...host.querySelectorAll("tbody tr")].map(
		(row) => row.getBoundingClientRect().height,
	);

	expect(rows[0]).toBeLessThan(60);
	expect(rows.at(-1)).toBeLessThan(500);
	expect(host.querySelector("table")?.getBoundingClientRect().width).toBeLessThanOrEqual(1100);
});

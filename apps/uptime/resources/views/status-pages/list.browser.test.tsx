/**
 * Lays the status pages out in a real browser: a long name and a long address leave room for how
 * many services each page reports on, who sees it, and the links that open it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test, vi } from "vitest";

import { mountStory } from "~/app/test/mount-story";
import list from "~/resources/views/status-pages/list.stories";

/** Reading the request takes a server; a story mounted on its own never asks for one. */
vi.mock("remix/middleware/async-context", () => ({ getContext: vi.fn() }));

test("shows who sees every status page", () => {
	let host = mountStory(list.usual(), 1000);

	expect(host.querySelector("table")?.getBoundingClientRect().width).toBeLessThanOrEqual(1000);
});

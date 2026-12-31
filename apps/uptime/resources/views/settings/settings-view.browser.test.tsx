/**
 * Lays the team settings out in a real browser: the id a team copies into its DNS records to verify
 * a domain is readable from its first character to its last.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test, vi } from "vitest";

import { mountStory } from "~/app/test/mount-story";
import settings from "~/resources/views/settings/settings-view.stories";

/** Reading the request takes a server; a story mounted on its own never asks for one. */
vi.mock("remix/middleware/async-context", () => ({ getContext: vi.fn() }));

test("shows the whole verification id of a pending domain", () => {
	let host = mountStory(settings.owner(), 1100);
	let cell = [...host.querySelectorAll("#domains td")].find((td) =>
		td.textContent?.startsWith("ping_"),
	);

	expect(cell).toBeDefined();
	for (let element of cell?.querySelectorAll<HTMLElement>("*") ?? []) {
		expect(element.scrollWidth).toBeLessThanOrEqual(element.clientWidth || Infinity);
	}
});

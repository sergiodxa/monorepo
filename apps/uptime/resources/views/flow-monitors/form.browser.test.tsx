/**
 * Reads the flow form's colors in a real browser: the line naming the domains a flow may reach
 * is as quiet as the help text around it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test, vi } from "vitest";

import { mountStory } from "~/app/test/mount-story";
import flow from "~/resources/views/flow-monitors/new-view.stories";

/** Reading the request takes a server; a story mounted on its own never asks for one. */
vi.mock("remix/middleware/async-context", () => ({ getContext: vi.fn() }));

test("mutes the domains a flow may reach", () => {
	let host = mountStory(flow.empty(), 640);
	let domains = [...host.querySelectorAll("p")].find((line) =>
		line.textContent.includes("acme.example.com"),
	)!;

	expect(getComputedStyle(domains).color).not.toBe(getComputedStyle(host).color);
});

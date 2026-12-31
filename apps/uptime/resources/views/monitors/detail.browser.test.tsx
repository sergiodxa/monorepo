/**
 * Lays a monitor's configuration out in a real browser: a long address wraps inside its own
 * column, beside the certificate on a laptop and above it on a phone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test, vi } from "vitest";

import { mountStory } from "~/app/test/mount-story";
import { STORY_INTL, STORY_LOCALE, STORY_NOW } from "~/app/test/stories";
import { monitor } from "~/app/test/story-records";
import { ConfigurationSection } from "~/resources/views/monitors/detail";

/** Reading the request takes a server; a story mounted on its own never asks for one. */
vi.mock("remix/middleware/async-context", () => ({ getContext: vi.fn() }));

const LONG_URL = `https://exports.internal.acme.example.com/v3/${"invoices".repeat(20)}`;

test.each([480, 340])("wraps a long address inside a column %i px wide", (width) => {
	let host = mountStory(
		<ConfigurationSection
			monitor={monitor({ url: LONG_URL })}
			intl={STORY_INTL}
			locale={STORY_LOCALE}
			now={STORY_NOW}
		/>,
		width,
	);

	expect(host.querySelector("code")!.textContent).toBe(LONG_URL);
	expect(host.scrollWidth).toBeLessThanOrEqual(width);
});

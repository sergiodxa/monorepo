/**
 * Holds a support request to the room its content takes: one without dates ends at its
 * permissions, and one with dates adds a line for them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { SettingsSection } from "@sdxc/ui/app";
import { render } from "remix/component/test";
import { afterEach, expect, test } from "vitest";

import { SupportRequestItem } from "~/resources/components/support-request-item";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
});

/** The part of the row carrying this marker. */
function part(name: string): HTMLElement {
	return mounted!.container.querySelector(`[data-settings-section-part="${name}"]`)!;
}

/** Mounts a request with these dates and returns what its text ends with. */
function lastLine(facts: string[]): Element {
	mounted = render(
		<SettingsSection.Card role="list">
			<SupportRequestItem
				request={{
					id: "request-1",
					app: "Reader",
					logoUrl: null,
					title: "Grace Hopper asked to open Reader as you",
					reason: "To see why two sites stopped updating.",
					permissions: ["Make changes"],
					facts,
					status: null,
				}}
			/>
		</SettingsSection.Card>,
	);
	return part("help").lastElementChild!;
}

test("ends at the permissions when it has no dates", () => {
	expect(lastLine([]).textContent).toContain("Make changes");
});

test("ends with its dates on one line", () => {
	expect(lastLine(["Open until Friday", "Never opened"]).textContent).toBe(
		"Open until Friday · Never opened",
	);
});

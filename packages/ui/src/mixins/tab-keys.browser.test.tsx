/**
 * Tests for {@link tabKeys} in a real browser: the arrow keys activate the tab next to the
 * current one on the side they point to, in both writing directions.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import * as tabs from "@remix-run/ui/tabs";
import { afterEach, describe, expect, test } from "vitest";
import { userEvent } from "vitest/browser";

import { rightToLeft } from "../test/direction.js";

import { tabKeys } from "./tab-keys.js";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
});

/** Mounts three tabs with the middle one active and focuses it. */
function mount(): RenderResult {
	mounted = render(
		<tabs.Context defaultActiveTab="activity">
			<div role="tablist" mix={[tabKeys()]}>
				{["overview", "activity", "settings"].map((name) => (
					<button type="button" mix={[tabs.tab({ name })]}>
						{name}
					</button>
				))}
			</div>
		</tabs.Context>,
	);
	mounted.container.querySelectorAll("button")[1]!.focus();
	return mounted;
}

/** The label of the active tab. */
function active(view: RenderResult): string | null | undefined {
	return view.container.querySelector('[aria-selected="true"]')?.textContent;
}

describe("tabKeys", () => {
	test("activates the next tab with → and the previous one with ←", async () => {
		let view = mount();
		await userEvent.keyboard("{ArrowRight}");
		await expect.poll(() => active(view)).toBe("settings");
		await userEvent.keyboard("{ArrowLeft}");
		await expect.poll(() => active(view)).toBe("activity");
	});

	test("activates the next tab with ← on a right-to-left page", async () => {
		rightToLeft();
		let view = mount();
		await userEvent.keyboard("{ArrowLeft}");
		await expect.poll(() => active(view)).toBe("settings");
		await userEvent.keyboard("{ArrowRight}");
		await expect.poll(() => active(view)).toBe("activity");
	});
});

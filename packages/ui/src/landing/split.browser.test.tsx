/**
 * Lays a split's checked copy out in a real browser, where its claim-row rules must
 * reach the copy's unordered list and leave an ordered list beside it to its own styles.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { css } from "@remix-run/component";
import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { Split } from "./split.js";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
});

/** The computed `padding-inline-start` of the element with `id`, in pixels. */
function paddingStart(id: string): number {
	return parseFloat(getComputedStyle(document.getElementById(id)!).paddingInlineStart);
}

describe("Split.Copy checks", () => {
	test("draws claim rows on an unordered list and leaves an ordered list's items alone", () => {
		mounted = render(
			<Split>
				<Split.Copy checks>
					<ul>
						<li id="claim">Claim</li>
					</ul>
					<ol>
						<li id="step" mix={css({ paddingInlineStart: "2rem" })}>
							Step
						</li>
					</ol>
				</Split.Copy>
			</Split>,
		);

		expect(paddingStart("claim")).toBe(28);
		expect(paddingStart("step")).toBe(32);
	});
});

/**
 * A stored docs page is rendered idle, so `?feedback=sent` has to reveal the thank-you in
 * the browser. These assertions mount the block the way a stored page holds it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type {} from "@vitest/browser-playwright";

import { render } from "remix/component/test";
import { afterEach, describe, expect, test } from "vitest";

import DocsFeedbackBlock from "~/resources/components/docs-feedback-block";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

let cleanup: (() => void) | undefined;

afterEach(() => {
	cleanup?.();
	cleanup = undefined;
	document.body.innerHTML = "";
	history.replaceState(null, "", "/");
});

describe("docsFeedbackSent", () => {
	test("leaves the vote form when the address has no sent flag", () => {
		history.replaceState(null, "", "/docs/sdxc/deploy");
		cleanup = render(<DocsFeedbackBlock path="/docs/sdxc/deploy" sent={false} />).cleanup;

		expect(document.querySelector("[data-slot=docs-feedback-form]")).not.toBeNull();
		expect(document.querySelector("[data-slot=docs-feedback-thanks]")?.textContent).toBe("");
	});

	test("replaces the vote form with the thank-you when the address carries ?feedback=sent", () => {
		history.replaceState(null, "", "/docs/sdxc/deploy?feedback=sent");
		cleanup = render(<DocsFeedbackBlock path="/docs/sdxc/deploy" sent={false} />).cleanup;

		expect(document.querySelector("[data-slot=docs-feedback-form]")).toBeNull();
		expect(document.querySelector("[data-slot=docs-feedback-thanks]")?.textContent).toBe(
			"Thanks for the feedback.",
		);
	});
});

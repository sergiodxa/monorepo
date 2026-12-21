/**
 * Resolves merged utilities through a real browser's cascade, where every class shares one
 * layer: a caller's utility must beat the component's own state rules and an ancestor's
 * descendant rule, whichever class the page used first.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { css } from "@remix-run/component";
import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { keyframes } from "../animation/keyframes.js";
import { supports } from "../responsive/supports.js";
import { when } from "../state/when.js";

import { mergeMix } from "./merge-mix.js";
import { raw } from "./raw.js";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
});

/** The computed `margin-block-start` of the element with `id`, in pixels. */
function marginTop(id: string): number {
	return parseFloat(getComputedStyle(document.getElementById(id)!).marginBlockStart);
}

describe("mergeMix", () => {
	test("lets a caller's utility beat an ancestor's more specific descendant rule", () => {
		mounted = render(
			<div mix={css({ "& > * + div[data-level] > :first-child": { marginBlockStart: "10px" } })}>
				<p>Before</p>
				<div data-level="2">
					<h2
						id="target"
						mix={mergeMix(raw({ marginBlockStart: "0" }), raw({ marginBlockStart: "44px" }))}
					>
						Heading
					</h2>
				</div>
			</div>,
		);

		expect(marginTop("target")).toBe(44);
	});

	test("lets a caller's utility beat the component's own state rule", () => {
		mounted = render(
			<p
				id="target"
				data-active
				mix={mergeMix(
					when("&[data-active]", raw({ marginBlockStart: "8px" })),
					raw({ marginBlockStart: "20px" }),
				)}
			>
				Body
			</p>,
		);

		expect(marginTop("target")).toBe(20);
	});

	test("keeps the component's own rules in force without a caller utility", () => {
		mounted = render(
			<p id="target" mix={mergeMix(raw({ marginBlockStart: "12px" }), undefined)}>
				Body
			</p>,
		);

		expect(marginTop("target")).toBe(12);
	});

	test("keeps the keyframes a caller's utility defines, even inside a feature query", () => {
		mounted = render(
			<p
				id="target"
				mix={mergeMix(
					raw({ opacity: "1" }),
					supports(
						"(animation-name: none)",
						keyframes("merge-mix-fade", { from: { opacity: 0 }, to: { opacity: 0 } }),
					),
				)}
				style="animation: merge-mix-fade 10s paused"
			>
				Body
			</p>,
		);

		expect(getComputedStyle(document.getElementById("target")!).opacity).toBe("0");
	});
});

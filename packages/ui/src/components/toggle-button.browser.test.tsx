/**
 * Compares a toggle button's two states in a real browser: every variant in every color fills
 * differently once pressed, and the solid one takes its color's solid fill.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { ToggleButton } from "./toggle-button.js";

import "../reset.css";
import "../theme.css";

/** Every variant a toggle button draws in. */
const VARIANTS = ["solid", "outline", "ghost"] as const;

/** Every color a toggle button draws in. */
const COLORS = ["brand", "neutral", "success", "warning", "danger"] as const;

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Mounts `node` in the page and returns its host. */
function mount(node: JSX.Element): HTMLElement {
	let host = document.createElement("div");
	document.body.appendChild(host);
	mounted = render(node, { container: host });
	return host;
}

describe("ToggleButton", () => {
	test.each(VARIANTS.flatMap((variant) => COLORS.map((color) => ({ variant, color }))))(
		"$variant $color fills differently once pressed",
		({ variant, color }) => {
			let host = mount(
				<div>
					<ToggleButton variant={variant} color={color} aria-pressed="false">
						Watch
					</ToggleButton>
					<ToggleButton variant={variant} color={color} aria-pressed="true">
						Watching
					</ToggleButton>
				</div>,
			);
			let tints = { "bg-tint": 1, "bg-tint-hover": 2, "bg-tint-pressed": 3, "bg-solid": 4 };
			for (let [name, step] of Object.entries(tints)) {
				host.style.setProperty(`--ui-${color}-${name}`, `rgb(${step}, 0, 0)`);
			}
			let [released, pressed] = [...host.querySelectorAll("button")].map((button) => {
				button.style.transition = "none";
				return getComputedStyle(button).backgroundColor;
			});

			expect(pressed).not.toBe(released);
			if (variant === "solid") expect(pressed).toBe("rgb(4, 0, 0)");
		},
	);

	test("keeps an icon-only button square in a crowded row", () => {
		let host = mount(
			<div style="display: flex; inline-size: 8rem">
				<ToggleButton aria-label="Mute" aria-pressed="false">
					<svg viewBox="0 0 16 16" />
				</ToggleButton>
				<span style="flex: 0 0 8rem">A long track name</span>
			</div>,
		);
		let { width, height } = host.querySelector("button")!.getBoundingClientRect();
		expect([width, height]).toEqual([40, 40]);
	});

	test("holds its icon at size however narrow its container", () => {
		let host = mount(
			<div style="inline-size: 0">
				<ToggleButton size="sm" aria-label="Mute" aria-pressed="false">
					<svg viewBox="0 0 16 16" />
				</ToggleButton>
			</div>,
		);
		let icon = host.querySelector("svg")!;
		expect(getComputedStyle(icon).maxInlineSize).toBe("none");
		expect(icon.getBoundingClientRect().width).toBeGreaterThan(0);
	});
});

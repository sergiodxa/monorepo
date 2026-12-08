/**
 * Mounts a file trigger in a real browser: the caller's `mix` lands on the visible label, so
 * a style reaches the pressable surface and a `change` listener hears the hidden input's
 * pick as it bubbles, while native attributes stay on the input.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { on } from "@remix-run/component";
import { render } from "@remix-run/component/test";
import { raw } from "@sdxc/u/general";
import { afterEach, describe, expect, test } from "vitest";

import { FileTrigger } from "./file-trigger.js";

import "../reset.css";
import "../theme.css";

afterEach(() => {
	document.body.replaceChildren();
});

describe("FileTrigger", () => {
	test("styles the visible label through mix and keeps native attributes on the input", () => {
		let { container } = render(
			<FileTrigger name="avatar" accept="image/png" mix={[raw({ inlineSize: "123px" })]}>
				Choose a file
			</FileTrigger>,
		);
		let label = container.querySelector("label")!;
		let input = container.querySelector("input")!;

		expect(label.getBoundingClientRect().width).toBe(123);
		expect(input.name).toBe("avatar");
		expect(input.accept).toBe("image/png");
	});

	test("hears the input's change on the label", () => {
		let heard: EventTarget | null = null;
		let { container } = render(
			<FileTrigger
				name="avatar"
				mix={[
					on<HTMLLabelElement, "change">("change", (event) => {
						heard = event.target;
					}),
				]}
			>
				Choose a file
			</FileTrigger>,
		);
		let input = container.querySelector("input")!;

		input.dispatchEvent(new Event("change", { bubbles: true }));

		expect(heard).toBe(input);
	});
});

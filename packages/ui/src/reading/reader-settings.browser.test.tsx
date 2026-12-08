/**
 * Renders `ReaderSettings` in a real browser: the form posts, each choice is a named radio
 * group with the reader's value checked, an option is named by its text and not its sample,
 * the chosen option is ringed, and submitting sends every choice.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "@remix-run/component";
import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { ReaderSettings } from "./reader-settings.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Mounts `node` 360px wide and returns the form. */
function mount(node: RemixNode): HTMLFormElement {
	let host = document.createElement("div");
	host.style.width = "360px";
	document.body.appendChild(host);
	mounted = render(node, { container: host });
	return host.querySelector("form")!;
}

/** Size and paper, with the reader on a large size and sepia paper. */
function settings() {
	return (
		<ReaderSettings
			action="/settings"
			style={{ "--ui-reader-settings-option-checked": "rgb(200, 0, 0)" }}
		>
			<ReaderSettings.Choice name="size" value="l">
				<ReaderSettings.Legend>Size</ReaderSettings.Legend>
				{["s", "m", "l"].map((size) => (
					<ReaderSettings.Option value={size}>
						<ReaderSettings.Sample>Aa</ReaderSettings.Sample>
						<span hidden>{`size ${size}`}</span>
					</ReaderSettings.Option>
				))}
			</ReaderSettings.Choice>
			<ReaderSettings.Choice name="paper" value="sepia">
				<ReaderSettings.Legend>Paper</ReaderSettings.Legend>
				<ReaderSettings.Option value="light">White</ReaderSettings.Option>
				<ReaderSettings.Option value="sepia" style={{ backgroundColor: "rgb(241, 231, 208)" }}>
					Sepia
				</ReaderSettings.Option>
			</ReaderSettings.Choice>
			<ReaderSettings.Actions>
				<button type="submit">Set the page</button>
			</ReaderSettings.Actions>
		</ReaderSettings>
	);
}

describe("ReaderSettings", () => {
	test("posts to its action", () => {
		let form = mount(settings());
		expect(form.method).toBe("post");
		expect(form.getAttribute("action")).toBe("/settings");
	});

	test("groups each choice's radios under one name with the reader's value checked", () => {
		let form = mount(settings());
		let data = new FormData(form);
		expect(data.get("size")).toBe("l");
		expect(data.get("paper")).toBe("sepia");
		let papers = [...form.querySelectorAll<HTMLInputElement>("input[name=paper]")];
		expect(papers.map((input) => input.value)).toEqual(["light", "sepia"]);
		expect(form.querySelector("fieldset legend")?.textContent).toBe("Size");
	});

	test("hides a sample from assistive tech and keeps the radio inside its label", () => {
		let form = mount(settings());
		let sample = form.querySelector("[data-slot=reader-settings-sample]")!;
		expect(sample.getAttribute("aria-hidden")).toBe("true");
		let option = form.querySelector<HTMLLabelElement>("[data-slot=reader-settings-option]")!;
		expect(option.control?.getAttribute("name")).toBe("size");
	});

	test("rings the chosen option, follows a click, and keeps a sample's look", () => {
		let form = mount(settings());
		let [white, sepia] = [
			...form.querySelectorAll<HTMLLabelElement>("fieldset:last-of-type label"),
		];
		expect(getComputedStyle(sepia!).borderColor).toBe("rgb(200, 0, 0)");
		expect(getComputedStyle(sepia!).backgroundColor).toBe("rgb(241, 231, 208)");
		expect(getComputedStyle(white!).borderColor).not.toBe("rgb(200, 0, 0)");
		white!.click();
		expect(new FormData(form).get("paper")).toBe("light");
		expect(getComputedStyle(white!).borderColor).toBe("rgb(200, 0, 0)");
	});

	test("wraps the options of a choice onto rows that fit the form", () => {
		let form = mount(settings());
		let fieldset = form.querySelector("fieldset")!;
		let options = [...fieldset.querySelectorAll("label")].map((label) =>
			label.getBoundingClientRect(),
		);
		expect(options[1]!.left).toBeGreaterThan(options[0]!.right);
		expect(Math.round(options[1]!.top)).toBe(Math.round(options[0]!.top));
		for (let rect of options)
			expect(rect.right).toBeLessThanOrEqual(fieldset.getBoundingClientRect().right + 0.5);
	});
});

/**
 * Renders `SpecimenLabel` in a real browser: the parts stack in the order written, the number
 * leads with a square of the tone's colour, and a caller's custom properties restyle the card.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { SpecimenLabel } from "./specimen-label.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

afterEach(() => {
	document.body.replaceChildren();
});

/** Mounts a full label, `style` set on its root, and returns the root. */
function mount(props: SpecimenLabel.Props = {}): HTMLElement {
	let host = document.createElement("div");
	host.style.width = "280px";
	host.style.setProperty("--ui-success-bg-solid", "rgb(20, 140, 70)");
	host.style.setProperty("--ui-brand-bg-solid", "rgb(30, 90, 200)");
	document.body.appendChild(host);
	render(
		<a href="/keys/diary">
			<SpecimenLabel {...props}>
				<SpecimenLabel.Number>KY·004</SpecimenLabel.Number>
				<SpecimenLabel.Title>The diary key</SpecimenLabel.Title>
				<SpecimenLabel.Meta>Brass · c. 1960</SpecimenLabel.Meta>
				<SpecimenLabel.Note>Found in a sewing tin.</SpecimenLabel.Note>
			</SpecimenLabel>
		</a>,
		{ container: host },
	);
	return host.querySelector<HTMLElement>("[data-slot=specimen-label]")!;
}

/** One part of the label by its slot. */
function part(root: HTMLElement, slot: string): HTMLElement {
	return root.querySelector<HTMLElement>(`[data-slot=specimen-label-${slot}]`)!;
}

describe("SpecimenLabel", () => {
	test("stacks number, title, meta and note in the order written", () => {
		let root = mount();
		let tops = ["number", "title", "meta", "note"].map(
			(slot) => part(root, slot).getBoundingClientRect().top,
		);
		expect(tops).toEqual([...tops].sort((a, b) => a - b));
		expect(new Set(tops).size).toBe(4);
		expect(root.closest("a")).not.toBeNull();
	});

	test("leads the number with a decorative square of the tone's colour", () => {
		let root = mount({ tone: "success" });
		let key = part(root, "key");
		expect(key.getAttribute("aria-hidden")).toBe("true");
		expect(getComputedStyle(key).backgroundColor).toBe("rgb(20, 140, 70)");
		expect(key.getBoundingClientRect().left).toBe(
			part(root, "number").getBoundingClientRect().left,
		);
	});

	test("keys the square with the brand colour by default", () => {
		let root = mount();
		expect(root.dataset.tone).toBe("brand");
		expect(getComputedStyle(part(root, "key")).backgroundColor).toBe("rgb(30, 90, 200)");
	});

	test("takes a key colour and a surface from its custom properties", () => {
		let root = mount({
			style: {
				"--ui-specimen-label-key": "rgb(200, 40, 30)",
				"--ui-specimen-label-bg": "rgb(250, 245, 230)",
				"--ui-specimen-label-note-font-family": "monospace",
			},
		});
		expect(getComputedStyle(part(root, "key")).backgroundColor).toBe("rgb(200, 40, 30)");
		expect(getComputedStyle(root).backgroundColor).toBe("rgb(250, 245, 230)");
		expect(getComputedStyle(part(root, "note")).fontFamily).toBe("monospace");
		expect(getComputedStyle(part(root, "note")).fontStyle).toBe("italic");
	});
});

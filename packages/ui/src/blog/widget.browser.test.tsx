/**
 * Renders `Widget` in a real browser: the section is named by its heading, the heading level
 * follows an ambient `HeadingScope` (h2 without one), and the brand rule sits above it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { HeadingScope } from "../components/heading-scope.js";

import { Widget } from "./widget.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Mounts `node` into a fresh host and returns the host. */
function mount(node: JSX.Element): HTMLElement {
	let host = document.createElement("div");
	host.style.width = "280px";
	document.body.appendChild(host);
	mounted = render(node, { container: host });
	return host;
}

describe("Widget", () => {
	test("names its section by an h2 heading by default", () => {
		let host = mount(
			<Widget>
				<Widget.Heading>Recent posts</Widget.Heading>
				<p>Body</p>
			</Widget>,
		);
		let section = host.querySelector("section")!;
		let heading = document.getElementById(section.getAttribute("aria-labelledby")!)!;
		expect(heading.tagName).toBe("H2");
		expect(heading.textContent).toBe("Recent posts");
		expect(section.querySelector("p")?.textContent).toBe("Body");
	});

	test("takes its level from the ambient heading scope or an explicit level", () => {
		let host = mount(
			<HeadingScope level={3}>
				<Widget>
					<Widget.Heading>Scoped</Widget.Heading>x
				</Widget>
				<Widget>
					<Widget.Heading level={4}>Explicit</Widget.Heading>y
				</Widget>
			</HeadingScope>,
		);
		expect([...host.querySelectorAll("h3, h4")].map((node) => node.tagName)).toEqual(["H3", "H4"]);
	});

	test("rules the heading in the brand colour and sets it uppercase", () => {
		let heading = mount(
			<Widget>
				<Widget.Heading>Tags</Widget.Heading>x
			</Widget>,
		).querySelector<HTMLElement>("[data-slot=widget-heading]")!;
		let style = getComputedStyle(heading);
		expect(style.borderTopWidth).toBe("3px");
		expect(style.borderTopStyle).toBe("solid");
		expect(style.textTransform).toBe("uppercase");
	});
});

describe("Widget.Heading", () => {
	test("keeps the widget named by the heading when the caller sets its own id", () => {
		let host = mount(
			<Widget>
				<Widget.Heading id="mine" data-slot="sidebar-title">
					Tags
				</Widget.Heading>
			</Widget>,
		);
		let section = host.querySelector("section")!;
		let heading = host.querySelector("[data-slot=sidebar-title]")!;
		expect(section.getAttribute("aria-labelledby")).toBe(heading.id);
		expect(getComputedStyle(heading).borderTopWidth).toBe("3px");
	});

	test("draws alone with its own id", () => {
		let heading = mount(<Widget.Heading id="solo">Tags</Widget.Heading>).querySelector("h2")!;
		expect(heading.id).toBe("solo");
	});
});

describe("Widget custom properties", () => {
	test("restyle the heading and its rule from the widget's root", () => {
		let host = mount(
			<Widget
				style={{
					"--ui-widget-heading-font-family": "serif",
					"--ui-widget-heading-font-size": "18px",
					"--ui-widget-heading-font-weight": "400",
					"--ui-widget-heading-letter-spacing": "2px",
					"--ui-widget-heading-text-transform": "none",
					"--ui-widget-heading-fg": "rgb(1, 2, 3)",
					"--ui-widget-rule-color": "rgb(4, 5, 6)",
					"--ui-widget-rule-width": "1px",
				}}
			>
				<Widget.Heading>Recent posts</Widget.Heading>
				<p>Body</p>
			</Widget>,
		);
		let style = getComputedStyle(host.querySelector("[data-slot=widget-heading]")!);
		expect(style.fontFamily).toBe("serif");
		expect(style.fontSize).toBe("18px");
		expect(style.fontWeight).toBe("400");
		expect(style.letterSpacing).toBe("2px");
		expect(style.textTransform).toBe("none");
		expect(style.color).toBe("rgb(1, 2, 3)");
		expect(style.borderTopColor).toBe("rgb(4, 5, 6)");
		expect(style.borderTopWidth).toBe("1px");
	});

	test("keep the uppercase heading under a 3px rule by default", () => {
		let style = getComputedStyle(
			mount(
				<Widget>
					<Widget.Heading>Recent posts</Widget.Heading>
				</Widget>,
			).querySelector("[data-slot=widget-heading]")!,
		);
		expect(style.textTransform).toBe("uppercase");
		expect(style.borderTopWidth).toBe("3px");
		expect(style.fontWeight).toBe("700");
	});
});

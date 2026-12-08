/**
 * Renders `ReadingProgress` in a real browser: the rule is fixed to the top, hidden from
 * assistive tech, and runs an animation on the page's scroll timeline (or the nearest
 * scroller's), so its fill follows the reader with no script.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "@remix-run/component";
import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { ReadingProgress } from "./reading-progress.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Mounts `node` and returns the rule. */
function mount(node: RemixNode): HTMLElement {
	let host = document.createElement("div");
	document.body.appendChild(host);
	mounted = render(node, { container: host });
	return host.querySelector<HTMLElement>("[data-slot=reading-progress]")!;
}

describe("ReadingProgress", () => {
	test("sits fixed across the top, hidden from assistive tech", () => {
		let rule = mount(<ReadingProgress />);
		let style = getComputedStyle(rule);
		expect(rule.getAttribute("aria-hidden")).toBe("true");
		expect(style.display).toBe("block");
		expect(style.position).toBe("fixed");
		expect(style.top).toBe("0px");
		expect(style.height).toBe("3px");
		expect(rule.getBoundingClientRect().width).toBe(document.documentElement.clientWidth);
	});

	test("animates on the page's scroll timeline", () => {
		let rule = mount(<ReadingProgress />);
		let style = getComputedStyle(rule);
		expect(style.animationTimeline).toBe("scroll(root)");
		expect(style.animationName).toBe("ui-reading-progress");
		expect(rule.getAnimations()).toHaveLength(1);
	});

	test("follows the nearest scroller and reads its look from custom properties", () => {
		let rule = mount(
			<ReadingProgress
				scroller="nearest"
				style={{ "--ui-reading-progress-size": "5px", "--ui-reading-progress-top": "40px" }}
			/>,
		);
		let style = getComputedStyle(rule);
		expect(style.animationTimeline).toBe("scroll()");
		expect(style.height).toBe("5px");
		expect(style.top).toBe("40px");
	});
});

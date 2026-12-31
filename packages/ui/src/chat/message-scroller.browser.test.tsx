/**
 * Places the message scroller's jump button in a real browser: over the middle of the log on
 * left-to-right and right-to-left pages, and filling a narrow log's width between its margins.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { rightToLeft } from "../test/direction.js";

import { MessageScroller } from "./message-scroller.js";

import "../reset.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
});

/** Mounts a log `width` pixels wide with its button shown, and measures both. */
function mount(width: number): { log: DOMRect; button: DOMRect } {
	mounted = render(
		<div style={`inline-size: ${width}px; block-size: 300px`}>
			<MessageScroller>
				<MessageScroller.Viewport>
					<MessageScroller.Content>Hello</MessageScroller.Content>
				</MessageScroller.Viewport>
				<MessageScroller.Button hidden={false}>Jump to latest</MessageScroller.Button>
			</MessageScroller>
		</div>,
	);
	let button = mounted.container.querySelector<HTMLElement>('[data-slot="jump-button"]')!;
	return {
		log: button.offsetParent!.getBoundingClientRect(),
		button: button.getBoundingClientRect(),
	};
}

describe("MessageScroller.Button", () => {
	test.each(["ltr", "rtl"])("floats over the middle of the log in %s", (dir) => {
		if (dir === "rtl") rightToLeft();
		let { log, button } = mount(600);
		expect(button.left + button.width / 2).toBeCloseTo(log.left + log.width / 2, 0);
	});

	test.each(["ltr", "rtl"])("fills a narrow log between its margins in %s", (dir) => {
		if (dir === "rtl") rightToLeft();
		let { log, button } = mount(300);
		expect(button.left - log.left).toBeCloseTo(log.right - button.right, 0);
		expect(button.width).toBeGreaterThan(log.width - 40);
	});
});

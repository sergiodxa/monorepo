/**
 * Lays a {@link StepList} timeline out in a real browser: a step's media sits beside its copy
 * in a wide list and under it in a narrow one, wherever the media part is written, and the
 * copy parts keep their reading order and spacing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { StepList } from "./step-list.js";

import "../reset.css";
import "../theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.innerHTML = "";
});

/** Mounts a one-step timeline whose media is written first, in a column `width` wide. */
function mount(width: number): HTMLElement {
	let host = document.createElement("div");
	host.style.inlineSize = `${width}px`;
	document.body.appendChild(host);
	mounted = render(
		<StepList variant="timeline">
			<StepList.Item>
				<StepList.Media>
					<div style={{ blockSize: "200px" }}>Probe map</div>
				</StepList.Media>
				<StepList.Meta>14:02 UTC</StepList.Meta>
				<StepList.Title>Detected</StepList.Title>
				<StepList.Body>Three regions agree.</StepList.Body>
			</StepList.Item>
		</StepList>,
		{ container: host },
	);
	return host;
}

/** The bounding box of the part whose `data-slot` is `slot`. */
function box(host: HTMLElement, slot: string): DOMRect {
	return host.querySelector(`[data-slot="${slot}"]`)!.getBoundingClientRect();
}

describe("StepList timeline", () => {
	test("sets the media beside the copy in a wide list", () => {
		let host = mount(1100);
		let title = box(host, "step-list-title");
		let media = box(host, "step-list-media");
		expect(media.left).toBeGreaterThan(title.right);
		expect(Math.abs(media.top - box(host, "step-list-meta").top)).toBeLessThan(1);
	});

	test("stacks the media under the copy in a narrow list", () => {
		let host = mount(360);
		let meta = box(host, "step-list-meta");
		let title = box(host, "step-list-title");
		let body = box(host, "step-list-body");
		let media = box(host, "step-list-media");
		expect(meta.bottom).toBeLessThanOrEqual(title.top);
		expect(title.bottom).toBeLessThanOrEqual(body.top);
		expect(media.top).toBeGreaterThanOrEqual(body.bottom + 15);
	});
});

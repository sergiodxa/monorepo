/**
 * Lays the drop zone out in a real browser: its icon stacks above the centred copy, the native file
 * input stays out of sight yet focusable, the whole surface reads as clickable, and a narrow zone
 * never overflows.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "@remix-run/component/test";
import type {} from "@vitest/browser-playwright";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";
import { userEvent } from "vitest/browser";

import { DragSession } from "./behaviors/drag-session.js";
import { DropZone } from "./drop-zone.js";
import { dropZone } from "./mixins/drop-zone.js";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** Mounts a media-library drop zone in a host `width` pixels wide and returns the zone. */
function mount(width = 960): HTMLLabelElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	mounted = render(
		<DropZone name="files" accept="image/png, image/jpeg" multiple>
			<svg data-testid="icon" width="20" height="20" aria-hidden="true" />
			<span data-testid="title">Drop images here, or click to choose</span>
			<span data-testid="hint">PNG or JPEG · up to 20 MB each</span>
		</DropZone>,
		{ container: host },
	);
	return host.querySelector<HTMLLabelElement>('[data-slot="zone"]')!;
}

describe("DropZone", () => {
	test("stacks its icon above the copy, centred on the zone", () => {
		let zone = mount();
		let box = zone.getBoundingClientRect();
		let icon = zone.querySelector('[data-testid="icon"]')!.getBoundingClientRect();
		let title = zone.querySelector('[data-testid="title"]')!.getBoundingClientRect();

		expect(icon.bottom).toBeLessThanOrEqual(title.top);
		expect(icon.left + icon.width / 2).toBeCloseTo(box.left + box.width / 2, 0);
		expect(title.left + title.width / 2).toBeCloseTo(box.left + box.width / 2, 0);
	});

	test("keeps the native file input out of sight while it stays focusable", async () => {
		let zone = mount();
		let input = zone.querySelector<HTMLInputElement>('input[type="file"]')!;
		let rect = input.getBoundingClientRect();

		expect(rect.width).toBeLessThanOrEqual(1);
		expect(rect.height).toBeLessThanOrEqual(1);

		await userEvent.tab();
		expect(document.activeElement).toBe(input);
	});

	test("reads as clickable across the whole surface", () => {
		let zone = mount();
		expect(getComputedStyle(zone).cursor).toBe("pointer");
	});

	test("dims a disabled zone and refuses the pointer", () => {
		mounted = render(
			<DropZone name="archive" disabled>
				Uploads are paused
			</DropZone>,
		);
		let zone = getComputedStyle(document.querySelector('[data-slot="zone"]')!);
		expect(zone.opacity).toBe("0.5");
		expect(zone.cursor).toBe("not-allowed");
	});

	test("fits a 320px column without overflowing", () => {
		let zone = mount(320);
		expect(zone.scrollWidth).toBeLessThanOrEqual(zone.clientWidth);
	});
});

/** Mounts an enhanced zone inside a fieldset and returns the zone with the names it was handed. */
function mountEnhanced(state: { disabled?: boolean; fieldset?: boolean } = {}) {
	let dropped: string[] = [];
	mounted = render(
		<fieldset disabled={state.fieldset}>
			<DropZone name="archive" disabled={state.disabled} mix={dropZone(new DragSession())}>
				Drop the archive here
			</DropZone>
		</fieldset>,
	);
	let zone = document.querySelector<HTMLLabelElement>('[data-slot="zone"]')!;
	zone.addEventListener("ui:drop-files", (event) => {
		dropped.push(...event.files.map((file) => file.name));
	});
	return { zone, dropped };
}

/** Dispatches one step of a file drag on `zone` and returns the event. */
function drag(zone: HTMLElement, type: "dragenter" | "dragover" | "drop"): DragEvent {
	let dataTransfer = new DataTransfer();
	dataTransfer.items.add(new File(["x"], "backup.zip"));
	let event = new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer });
	zone.dispatchEvent(event);
	return event;
}

describe("dropZone", () => {
	test("highlights the zone during a file drag and hands over the dropped files", () => {
		let { zone, dropped } = mountEnhanced();

		drag(zone, "dragenter");
		drag(zone, "dragover");
		expect(zone.hasAttribute("data-drop-target")).toBe(true);

		drag(zone, "drop");
		expect(dropped).toEqual(["backup.zip"]);
		expect(zone.hasAttribute("data-drop-target")).toBe(false);
	});

	for (let state of [{ disabled: true }, { fieldset: true }]) {
		test(`refuses files while disabled by its ${state.fieldset ? "fieldset" : "own prop"}`, () => {
			let { zone, dropped } = mountEnhanced(state);

			drag(zone, "dragenter");
			drag(zone, "dragover");
			expect(zone.hasAttribute("data-drop-target")).toBe(false);

			let drop = drag(zone, "drop");
			expect(dropped).toEqual([]);
			expect(drop.defaultPrevented).toBe(true);
		});
	}

	test("drops the highlight and the files when it is disabled during the drag", () => {
		let { zone, dropped } = mountEnhanced();

		drag(zone, "dragenter");
		zone.querySelector("input")!.disabled = true;
		drag(zone, "dragover");
		expect(zone.hasAttribute("data-drop-target")).toBe(false);

		drag(zone, "drop");
		expect(dropped).toEqual([]);
	});
});

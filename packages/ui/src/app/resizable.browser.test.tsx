/**
 * Drives a resizable group in a real browser: the handle announces the panel before it, moves
 * by arrow keys along its own axis within the panels' limits, and still drags.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type {} from "@vitest/browser-playwright";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";
import { userEvent } from "vitest/browser";

import { rightToLeft } from "../test/direction.js";

import { ResizeSession } from "./behaviors/resize-session.js";
import { resizeHandle } from "./mixins/resize-handle.js";
import { Resizable } from "./resizable.js";

import "../reset.css";
import "../theme.css";

/** Sizes the first panel of a group mounts with. */
interface First {
	size?: number;
	min?: number;
	disabled?: boolean;
}

/** Mounts a two-panel group 500 pixels square and returns its parts. */
async function mount(orientation: Resizable.Orientation, first: First = {}) {
	let host = document.createElement("div");
	host.style.cssText = "width: 500px; height: 500px";
	document.body.appendChild(host);
	let session = new ResizeSession();
	render(
		<Resizable
			orientation={orientation}
			aria-label="Panes"
			data-resizable-group
			style={{ height: "500px" }}
		>
			<Resizable.Panel
				defaultSize={first.size}
				data-resizable-panel
				data-resizable-min={first.min}
			/>
			<Resizable.Handle
				aria-label="Resize"
				aria-disabled={first.disabled ? "true" : undefined}
				data-resizable-handle
				mix={resizeHandle(orientation, session)}
			/>
			<Resizable.Panel
				defaultSize={first.size === undefined ? undefined : 100 - first.size}
				data-resizable-panel
			/>
		</Resizable>,
		{ container: host },
	);
	await new Promise((resolve) => setTimeout(resolve, 0));
	let handle = host.querySelector<HTMLElement>('[role="separator"]')!;
	return { host, handle, panel: handle.previousElementSibling as HTMLElement };
}

afterEach(() => {
	document.body.replaceChildren();
});

describe("Resizable.Handle", () => {
	test("announces the bar's own orientation, across the group's axis", async () => {
		let row = await mount("horizontal");
		let column = await mount("vertical");
		expect(row.handle.getAttribute("aria-orientation")).toBe("vertical");
		expect(column.handle.getAttribute("aria-orientation")).toBe("horizontal");
	});

	test("announces the size and limits of the panel before it from the start", async () => {
		let { handle } = await mount("horizontal", { size: 30, min: 20 });
		expect(handle.getAttribute("aria-valuenow")).toBe("30");
		expect(handle.getAttribute("aria-valuemin")).toBe("20");
		expect(handle.getAttribute("aria-valuemax")).toBe("100");
	});

	test("measures panels that declare no size", async () => {
		let { handle } = await mount("horizontal");
		expect(handle.getAttribute("aria-valuenow")).toBe("50");
	});

	test("moves with the arrows of its axis and settles the layout", async () => {
		let { host, handle, panel } = await mount("horizontal", { size: 50 });
		let settled: number[] = [];
		host.addEventListener("ui:resizable-layout-change", (event) => {
			settled.push(event.panels[0]!.size);
		});
		let before = panel.offsetWidth;

		handle.focus();
		await userEvent.keyboard("{ArrowRight}{ArrowRight}");
		expect(handle.getAttribute("aria-valuenow")).toBe("54");
		expect(panel.offsetWidth).toBeGreaterThan(before);

		await userEvent.keyboard("{ArrowLeft}{ArrowUp}{ArrowDown}");
		expect(handle.getAttribute("aria-valuenow")).toBe("52");
		expect(settled).toEqual([52, 54, 52]);
	});

	test("moves a stacked group with up and down", async () => {
		let { handle, panel } = await mount("vertical", { size: 50 });
		let before = panel.offsetHeight;
		handle.focus();
		await userEvent.keyboard("{ArrowDown}{ArrowRight}");
		expect(handle.getAttribute("aria-valuenow")).toBe("52");
		expect(panel.offsetHeight).toBeGreaterThan(before);
	});

	test("stops at the panel's minimum", async () => {
		let { handle } = await mount("horizontal", { size: 21, min: 20 });
		handle.focus();
		await userEvent.keyboard("{ArrowLeft}{ArrowLeft}");
		expect(handle.getAttribute("aria-valuenow")).toBe("20");
	});

	test("stays put while disabled, and when an earlier listener claims the key", async () => {
		let disabled = await mount("horizontal", { size: 50, disabled: true });
		disabled.handle.focus();
		await userEvent.keyboard("{ArrowRight}");
		expect(disabled.handle.getAttribute("aria-valuenow")).toBe("50");

		let claimed = await mount("horizontal", { size: 50 });
		claimed.host.addEventListener("keydown", (event) => event.preventDefault(), { capture: true });
		claimed.handle.focus();
		await userEvent.keyboard("{ArrowRight}");
		expect(claimed.handle.getAttribute("aria-valuenow")).toBe("50");
	});

	test("drags to a new size", async () => {
		let { handle } = await mount("horizontal", { size: 50 });
		let box = handle.getBoundingClientRect();
		let at = { clientX: box.left + 5, clientY: box.top + 50, pointerId: 1, isPrimary: true };
		handle.setPointerCapture = () => {};
		let fire = (type: string, clientX: number) =>
			handle.dispatchEvent(new PointerEvent(type, { ...at, clientX, bubbles: true, button: 0 }));
		fire("pointerdown", at.clientX);
		fire("pointermove", at.clientX + 50);
		fire("pointerup", at.clientX + 50);
		expect(handle.getAttribute("aria-valuenow")).toBe("60");
	});
});

describe("Resizable.Handle right to left", () => {
	test("moves a horizontal handle the way the arrow key points", async () => {
		rightToLeft();
		let { handle, panel } = await mount("horizontal", { size: 50 });
		let before = panel.offsetWidth;
		handle.focus();

		await userEvent.keyboard("{ArrowLeft}");
		expect(handle.getAttribute("aria-valuenow")).toBe("52");
		expect(panel.offsetWidth).toBeGreaterThan(before);
		await userEvent.keyboard("{ArrowRight}{ArrowRight}");
		expect(handle.getAttribute("aria-valuenow")).toBe("48");
	});

	test("keeps a horizontal handle under the pointer that drags it", async () => {
		rightToLeft();
		let { handle } = await mount("horizontal", { size: 50 });
		let box = handle.getBoundingClientRect();
		let fire = (type: string, clientX: number) =>
			handle.dispatchEvent(
				new PointerEvent(type, {
					pointerId: 1,
					isPrimary: true,
					buttons: type === "pointerup" ? 0 : 1,
					bubbles: true,
					clientX,
					clientY: box.top + 10,
				}),
			);
		fire("pointerdown", box.left);
		fire("pointermove", box.left - 50);
		fire("pointerup", box.left - 50);

		expect(handle.getAttribute("aria-valuenow")).toBe("60");
		expect(handle.getBoundingClientRect().left).toBeCloseTo(box.left - 50, -1);
	});
});

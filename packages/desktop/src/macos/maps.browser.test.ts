/**
 * Tests for live maps in a real page: what `attach` sends, that its signal removes the map,
 * that host events reach the element as bubbling DOM events, and that the element's frame
 * follows scrolling and resizing and hides under dialogs and popovers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test, vi } from "vitest";

import type { NativeStub } from "../test.js";

import { stubNative } from "../test.js";

import type { MapFrame } from "./map-frame.js";

import { followMap, measureMap } from "./map-frame.js";
import * as maps from "./maps.js";

/** What each test installs, undone after it. */
const STATE: { native?: NativeStub; controller?: AbortController } = {};

afterEach(() => {
	STATE.controller?.abort();
	STATE.native?.restore();
	document.body.replaceChildren();
});

/** A map pane of `width` by `height` CSS pixels at the top left of the page. */
function pane(width = 300, height = 200): HTMLElement {
	let element = document.createElement("div");
	element.style.cssText = `position: absolute; left: 10px; top: 20px; width: ${width}px; height: ${height}px`;
	document.body.append(element);
	return element;
}

/** A controller aborted after the test. */
function controller(): AbortController {
	let created = new AbortController();
	STATE.controller = created;
	return created;
}

/** Calls the global the host calls with a map's events. */
function hostEvent(id: string, type: string, detail: unknown): void {
	let deliver: unknown = Reflect.get(globalThis, "__sdxcMapEvent");
	if (typeof deliver === "function") Reflect.apply(deliver, undefined, [id, type, detail]);
}

describe("maps.attach", () => {
	test("sends the content with the element's frame and updates by id", async () => {
		let native = stubNative({ "maps.attach": { value: "map-1" }, "maps.update": {} });
		STATE.native = native;
		let element = pane();
		let markers = [{ latitude: 1, longitude: 2, id: "a", title: "A" }];

		let result = await maps.attach(element, { markers, signal: controller().signal });
		if (!isSuccess(result)) throw new Error("attach failed");
		let updated = await result.data.set({ radius: 500 });

		expect(isSuccess(updated)).toBe(true);
		expect(native.calls[0]?.method).toBe("attach");
		expect(native.calls[0]?.args).toMatchObject({
			markers,
			rect: { x: 10, y: 20, width: 300, height: 200 },
			clip: { x: 10, y: 20, width: 300, height: 200 },
			hidden: false,
			radius: 0,
		});
		expect(native.calls[1]).toEqual({
			module: "maps",
			method: "update",
			args: { id: "map-1", radius: 500 },
		});
	});

	test("aborting the signal cancels the attach call and stops updates and events", async () => {
		let native = stubNative({ "maps.attach": { value: "map-2" }, "maps.cancel": {} });
		STATE.native = native;
		let element = pane();
		let aborter = controller();
		let selected = vi.fn();
		element.addEventListener("map:select", selected);

		let result = await maps.attach(element, { signal: aborter.signal });
		if (!isSuccess(result)) throw new Error("attach failed");
		aborter.abort();
		let updated = await result.data.set({ radius: 10 });
		hostEvent("map-2", "map:select", { id: "a" });

		let callId = native.calls[0]?.args.callId;
		expect(typeof callId).toBe("string");
		expect(native.calls).toContainEqual({ module: "maps", method: "cancel", args: { callId } });
		expect(isFailure(updated) && updated.error.code).toBe("aborted");
		expect(selected).not.toHaveBeenCalled();
	});

	test("an aborted signal fails without reaching Swift", async () => {
		let native = stubNative();
		STATE.native = native;
		let aborter = controller();
		aborter.abort();

		let result = await maps.attach(pane(), { signal: aborter.signal });

		expect(isFailure(result) && result.error.code).toBe("aborted");
		expect(native.calls).toEqual([]);
	});

	test("host events bubble from the element as typed events", async () => {
		STATE.native = stubNative({ "maps.attach": { value: "map-3" } });
		let element = pane();
		let events: Event[] = [];
		document.body.addEventListener("map:select", (event) => events.push(event));
		document.body.addEventListener("map:region", (event) => events.push(event));

		await maps.attach(element, { signal: controller().signal });
		hostEvent("map-3", "map:select", { id: "cafe" });
		hostEvent("map-3", "map:region", { center: { latitude: 1, longitude: 2 }, radius: 300 });
		hostEvent("map-3", "map:region", { radius: "far" });

		expect(events).toHaveLength(2);
		expect(events[0]).toBeInstanceOf(maps.MapSelectEvent);
		expect(events[0]?.target).toBe(element);
		expect(events[0]).toMatchObject({ id: "cafe" });
		expect(events[1]).toBeInstanceOf(maps.MapRegionEvent);
		expect(events[1]).toMatchObject({ center: { latitude: 1, longitude: 2 }, radius: 300 });
	});

	test("fails with unavailable outside the app", async () => {
		let result = await maps.attach(pane(), { signal: controller().signal });

		expect(isFailure(result) && result.error.code).toBe("unavailable");
	});
});

describe("map frame", () => {
	test("a scrolling ancestor clips the frame and scrolling sends it again", async () => {
		let scroller = document.createElement("div");
		scroller.style.cssText =
			"position: absolute; left: 0; top: 0; width: 400px; height: 150px; overflow: auto";
		let spacer = document.createElement("div");
		spacer.style.height = "50px";
		let element = document.createElement("div");
		element.style.cssText = "width: 300px; height: 200px";
		let tail = document.createElement("div");
		tail.style.height = "500px";
		scroller.append(spacer, element, tail);
		document.body.append(scroller);
		let frames: MapFrame[] = [];

		let initial = measureMap(element);
		followMap(element, initial, controller().signal, (frame) => frames.push(frame));
		scroller.scrollTop = 100;

		expect(initial.rect).toEqual({ x: 0, y: 50, width: 300, height: 200 });
		expect(initial.clip).toEqual({ x: 0, y: 50, width: 300, height: 100 });
		await vi.waitFor(() => expect(frames.at(-1)?.rect.y).toBe(-50));
		expect(frames.at(-1)?.clip).toEqual({ x: 0, y: 0, width: 300, height: 150 });
	});

	test("resizing the element sends its new size", async () => {
		let element = pane();
		let frames: MapFrame[] = [];

		followMap(element, measureMap(element), controller().signal, (frame) => frames.push(frame));
		element.style.width = "120px";

		await vi.waitFor(() => expect(frames.at(-1)?.rect.width).toBe(120));
	});

	test("an aborted signal stops sending frames", async () => {
		let element = pane();
		let frames: MapFrame[] = [];
		let aborter = controller();

		followMap(element, measureMap(element), aborter.signal, (frame) => frames.push(frame));
		aborter.abort();
		element.style.width = "120px";
		await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

		expect(frames).toEqual([]);
	});

	test("an open popover over the element hides the map, and one elsewhere does not", () => {
		let element = pane();
		let popover = document.createElement("div");
		popover.popover = "manual";
		popover.style.cssText =
			"position: fixed; inset: auto; left: 50px; top: 50px; width: 40px; height: 40px; margin: 0";
		document.body.append(popover);

		popover.showPopover();
		let covered = measureMap(element).hidden;
		popover.style.left = "600px";
		let beside = measureMap(element).hidden;
		popover.hidePopover();

		expect(covered).toBe(true);
		expect(beside).toBe(false);
	});

	test("a modal dialog hides a map outside it and keeps one inside it", () => {
		let outside = pane();
		let dialog = document.createElement("dialog");
		let inside = document.createElement("div");
		inside.style.cssText = "width: 100px; height: 100px";
		dialog.append(inside);
		document.body.append(dialog);

		dialog.showModal();
		let frames = [measureMap(outside).hidden, measureMap(inside).hidden];
		dialog.close();

		expect(frames).toEqual([true, false]);
	});

	test("the frame carries the element's corner radius", () => {
		let element = pane();
		element.style.borderRadius = "12px";

		expect(measureMap(element).radius).toBe(12);
	});

	test("a detached or undisplayed element is hidden", () => {
		let element = pane();
		element.style.display = "none";
		let undisplayed = measureMap(element).hidden;
		element.remove();

		expect(undisplayed).toBe(true);
		expect(measureMap(element).hidden).toBe(true);
	});
});

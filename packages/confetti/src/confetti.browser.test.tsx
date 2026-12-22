/**
 * Tests confetti in a real page: the canvas sits above an open dialog and out of every click's
 * way, pieces show in the caller's colors around the element they come from, and the page is
 * left as it was once they are gone, cleared, or a shape fails.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { Color } from "@sdxc/color";
import { createRandom } from "@sdxc/random";
import { afterEach, describe, expect, test, vi } from "vitest";
import { cdp, page } from "vitest/browser";

import { confetti, MAX_COUNT } from "./confetti.js";
import { defineShape } from "./shapes.js";

let controller = new AbortController();

afterEach(async () => {
	controller.abort();
	controller = new AbortController();
	document.body.innerHTML = "";
	await media("no-preference");
});

/** Sets the page's motion preference as the visitor's system would. */
async function media(value: "no-preference" | "reduce"): Promise<void> {
	let session = cdp() as unknown as {
		send: (method: string, params: object) => Promise<unknown>;
	};
	await session.send("Emulation.setEmulatedMedia", {
		features: [{ name: "prefers-reduced-motion", value }],
	});
}

/** Every open confetti canvas. */
function canvases(): HTMLCanvasElement[] {
	return [...document.querySelectorAll<HTMLCanvasElement>("canvas[data-confetti]")];
}

/** Resolves after `count` frames were drawn. */
async function frames(count: number): Promise<void> {
	for (let drawn = 0; drawn < count; drawn++) {
		await new Promise((resolve) => requestAnimationFrame(resolve));
	}
}

/** The pixels drawn so far: how many, their average place in CSS pixels, and one solid color. */
function ink(canvas: HTMLCanvasElement) {
	let { data } = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height);
	let density = canvas.width / canvas.clientWidth;
	let total = { count: 0, x: 0, y: 0, solid: [] as number[][] };
	for (let index = 0; index < data.length; index += 4) {
		if (data[index + 3] === 0) continue;
		total.count += 1;
		total.x += ((index / 4) % canvas.width) / density;
		total.y += Math.floor(index / 4 / canvas.width) / density;
		if (data[index + 3] === 255) total.solid.push(Array.from(data.slice(index, index + 3)));
	}
	return { ...total, x: total.x / total.count, y: total.y / total.count };
}

/** A button placed at a known spot of the page. */
function button(): HTMLButtonElement {
	let node = document.createElement("button");
	node.textContent = "Celebrate";
	Object.assign(node.style, { position: "fixed", left: "120px", top: "240px", width: "80px" });
	document.body.append(node);
	return node;
}

describe("confetti", () => {
	test("bursts out of an element, in the caller's color and its darker back", async () => {
		let node = button();
		void confetti({
			from: node,
			colors: Color.rgb(1, 0, 0),
			shapes: "rectangle",
			random: createRandom("red"),
			signal: controller.signal,
		});
		await frames(4);

		let { count, x, y, solid } = ink(canvases()[0]!);
		let box = node.getBoundingClientRect();
		expect(count).toBeGreaterThan(100);
		expect(Math.abs(x - (box.left + box.width / 2))).toBeLessThan(40);
		expect(y).toBeLessThan(box.bottom);
		expect(solid.every(([red, green, blue]) => red! > green! && red! > blue!)).toBe(true);
	});

	test("fills the page from both sides with no origin", async () => {
		void confetti({ random: createRandom("page"), signal: controller.signal });
		await frames(30);
		let canvas = canvases()[0]!;
		let { x } = ink(canvas);
		expect(Math.abs(x - canvas.clientWidth / 2)).toBeLessThan(canvas.clientWidth / 5);
	});

	test("shows above a dialog that opened after the first burst, and lets clicks through", async () => {
		let dialog = document.createElement("dialog");
		let clicked = vi.fn();
		dialog.append(button());
		dialog.addEventListener("click", clicked);
		document.body.append(dialog);
		void confetti({ signal: controller.signal });
		dialog.showModal();
		void confetti({ from: dialog, signal: controller.signal });
		await frames(1);

		let canvas = canvases()[0]!;
		expect(canvases()).toHaveLength(1);
		expect(canvas.matches(":popover-open")).toBe(true);
		expect(getComputedStyle(canvas).pointerEvents).toBe("none");
		let { left, top } = dialog.getBoundingClientRect();
		expect(document.elementFromPoint(left + 5, top + 5)).toBe(dialog);
		canvas.style.pointerEvents = "auto";
		dialog.close();
		expect(document.elementFromPoint(5, 5)).toBe(canvas);
	});

	test("covers the viewport whatever the page's own canvas and popover styles say", async () => {
		let style = document.createElement("style");
		style.textContent = "canvas, [popover] { max-width: 50px; border: 9px solid; margin: 20px }";
		document.body.append(style);
		void confetti({ signal: controller.signal });
		let box = canvases()[0]!.getBoundingClientRect();
		expect([box.x, box.y]).toEqual([0, 0]);
		expect(box.width).toBe(document.documentElement.clientWidth);
		expect(box.height).toBe(innerHeight);
	});

	test("follows the viewport as it resizes", async () => {
		let { innerWidth: width, innerHeight: height } = window;
		void confetti({ from: { x: 200, y: 200 }, signal: controller.signal });
		await page.viewport(500, 300);
		await frames(2);
		let canvas = canvases()[0]!;
		expect(canvas.width).toBe(500 * Math.min(devicePixelRatio, 2));
		expect(ink(canvas).count).toBeGreaterThan(0);
		await page.viewport(width, height);
	});

	test("resolves and removes the canvas once every piece is gone", async () => {
		await confetti({ from: { x: 50, y: innerHeight - 5 }, count: 5 });
		expect(canvases()).toHaveLength(0);
	});

	test("clears one burst when its signal aborts and leaves the other flying", async () => {
		let first = new AbortController();
		let cleared = confetti({ signal: first.signal });
		void confetti({ signal: controller.signal });
		first.abort();
		await cleared;
		expect(canvases()).toHaveLength(1);
		controller.abort();
		expect(canvases()).toHaveLength(0);
	});

	test("draws a custom shape in the piece's color", async () => {
		let sizes: number[] = [];
		let shape = defineShape((context, size) => {
			sizes.push(size);
			context.fillRect(-size, -size, size * 2, size * 2);
		});
		let from = { x: 200, y: 300 };
		void confetti({ from, shapes: shape, colors: Color.rgb(0, 0, 1), signal: controller.signal });
		await frames(4);
		let { solid } = ink(canvases()[0]!);
		expect(Math.min(...sizes)).toBeGreaterThan(0);
		expect(solid.length).toBeGreaterThan(0);
		expect(solid.every(([red, , blue]) => blue! > 100 && red! < 50)).toBe(true);
	});

	test("takes CSS colors, and refuses one CSS does not know", async () => {
		let from = { x: 200, y: 300 };
		void confetti({ from, colors: ["#00f", "oklch(0.45 0.31 264)"], signal: controller.signal });
		await frames(4);
		let { solid } = ink(canvases()[0]!);
		expect(solid.length).toBeGreaterThan(0);
		expect(solid.every(([red, , blue]) => blue! > 100 && red! < 60)).toBe(true);
		expect(() => confetti({ colors: "blurple" })).toThrow('"blurple" is not a CSS color');
	});

	test("rejects with a shape's error and still finishes the other bursts", async () => {
		let broken = defineShape(() => {
			throw new Error("no such shape");
		});
		let fine = confetti({ from: { x: 50, y: innerHeight - 5 }, count: 5 });
		await expect(confetti({ shapes: broken })).rejects.toThrow("no such shape");
		await fine;
		expect(canvases()).toHaveLength(0);
	});

	test("drops the oldest burst when quick taps pass the limit on pieces in flight", async () => {
		let settled = vi.fn();
		let burst = { count: MAX_COUNT, signal: controller.signal };
		let oldest = confetti(burst).then(settled);
		void confetti(burst);
		await frames(2);
		expect(settled).not.toHaveBeenCalled();
		void confetti(burst);
		await oldest;
		expect(canvases()).toHaveLength(1);
	});

	test("shows nothing to a visitor who prefers reduced motion", async () => {
		await media("reduce");
		await confetti();
		expect(canvases()).toHaveLength(0);
		expect(() => confetti({ count: -1 })).toThrow(RangeError);
	});

	test("throws nothing from an element the page is not showing", async () => {
		await confetti({ from: document.createElement("button") });
		await confetti({ count: 0 });
		expect(canvases()).toHaveLength(0);
	});
});

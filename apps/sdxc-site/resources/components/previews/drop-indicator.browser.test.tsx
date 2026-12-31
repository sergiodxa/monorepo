/**
 * Drags a row of the drop indicator's preview in a real browser and checks that both halves
 * of every row it passes light the one bar in the gap the row would land in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { render } from "remix/component/test";
import { afterEach, expect, test } from "vitest";

import dropIndicator from "~/resources/components/previews/drop-indicator";

import "@sdxc/ui/reset.css";
import "@sdxc/ui/theme.css";

let cleanup: (() => void) | undefined;

afterEach(() => {
	cleanup?.();
	cleanup = undefined;
});

/** Resolves once the island has listened or redrawn. */
function settle(): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, 50));
}

test("marks the gap a drag points at from either half of a row", async () => {
	let mounted = render(dropIndicator.render());
	cleanup = () => mounted.cleanup();
	await settle();
	let list = mounted.container.querySelector("ol")!;
	list.setPointerCapture = () => {};
	let rows = [...list.children];
	let bars = [...list.querySelectorAll('[aria-hidden="true"]:not(svg)')];
	expect(bars).toHaveLength(rows.length + 1);

	/** Moves the held pointer to a fraction of a row's height and returns the lit bars. */
	async function litAt(row: number, fraction: number): Promise<number[]> {
		let box = rows[row]!.getBoundingClientRect();
		fire(list, "pointermove", box.left + box.width / 2, box.top + box.height * fraction);
		await settle();
		return bars.flatMap((bar, index) => (bar.hasAttribute("data-drop-target") ? [index] : []));
	}

	fire(rows[0]!.querySelector("button")!, "pointerdown", 0, 0);
	expect(await litAt(1, 0.75)).toEqual([2]);
	expect(await litAt(2, 0.25)).toEqual([2]);
	expect(await litAt(2, 0.75)).toEqual([3]);
	expect(await litAt(3, 0.25)).toEqual([3]);
	expect(await litAt(3, 0.75)).toEqual([4]);
});

/** Dispatches a primary pointer event on `target` at a viewport position. */
function fire(target: Element, type: string, clientX: number, clientY: number): void {
	target.dispatchEvent(
		new PointerEvent(type, { bubbles: true, isPrimary: true, pointerId: 1, clientX, clientY }),
	);
}

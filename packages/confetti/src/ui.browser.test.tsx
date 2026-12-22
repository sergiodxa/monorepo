/**
 * Tests the component from the server's HTML to the burst: the colors travel as CSS, hydrating
 * throws once, rendering again keeps quiet, and leaving the page clears it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { AppRuntime, Handle } from "@remix-run/component";
import type { RenderResult } from "@remix-run/component/test";

import { run } from "@remix-run/component";
import { renderToString } from "@remix-run/component/server";
import { render } from "@remix-run/component/test";
import { Color } from "@sdxc/color";
import { afterEach, describe, expect, test, vi } from "vitest";

import { Confetti, ConfettiMount } from "./ui.js";

let app: AppRuntime | undefined;
let mounted: RenderResult | undefined;

/** How many confetti canvases are open. */
function open(): number {
	return document.querySelectorAll("canvas[data-confetti]").length;
}

afterEach(() => {
	app?.dispose();
	mounted?.cleanup();
	app = undefined;
	mounted = undefined;
	document.body.innerHTML = "";
});

describe("Confetti", () => {
	test("throws a burst when the server's page hydrates", async () => {
		document.body.innerHTML = await renderToString(
			<Confetti colors={Color.rgb(1, 0, 0)} shapes="star" count={30} gravity={0.5} size={2} />,
		);
		expect(open()).toBe(0);
		expect(document.documentElement.innerHTML).toContain('"gravity":0.5');
		app = run({ loadModule: () => ConfettiMount, resolveFrame: async () => "" });
		await app.ready();
		await vi.waitFor(() => expect(open()).toBe(1));
	});

	test("keeps quiet when its parent renders again", async () => {
		let update = async () => {};
		function Page(handle: Handle) {
			update = async () => void (await handle.update());
			return () => <Confetti count={1} />;
		}
		let thrown = vi.spyOn(HTMLElement.prototype, "showPopover");
		mounted = render(<Page />);
		await vi.waitFor(() => expect(open()).toBe(1));
		await update();
		await update();
		expect(thrown).toHaveBeenCalledTimes(1);
		thrown.mockRestore();
	});

	test("draws in a worker when asked to, and clears it when it leaves the page", async () => {
		mounted = render(<Confetti worker />);
		await vi.waitFor(() => expect(open()).toBe(1));
		let canvas = document.querySelector<HTMLCanvasElement>("canvas[data-confetti]")!;
		expect(() => canvas.getContext("2d")).toThrow();
		mounted.cleanup();
		mounted = undefined;
		expect(open()).toBe(0);
	});

	test("clears the burst when it leaves the page", async () => {
		mounted = render(<Confetti colors={[Color.rgb(1, 0, 0), Color.rgb(0, 0, 1)]} />);
		await vi.waitFor(() => expect(open()).toBe(1));
		mounted.cleanup();
		mounted = undefined;
		expect(open()).toBe(0);
	});
});

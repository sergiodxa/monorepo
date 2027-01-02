/**
 * Opens a showcase demo's page in a window of its own inside a browser test, laid out at the
 * width asked for, so a test measures what a visitor on that screen sees rather than the width
 * of the test's own page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToStream } from "remix/component/server";
import { onTestFinished } from "vitest";

import type { DemoPages } from "~/app/test/demo-stories";

/** How wide the phone a page is laid out on is. */
export const PHONE = 390;

/** How wide a small laptop's window is. */
export const LAPTOP = 1280;

/**
 * Lays one page's whole server render out in a window of `width` and returns its document. The
 * window closes with the test, and its page reads the stylesheets the test file imports.
 */
export async function openDemo(pages: DemoPages, path: string, width = PHONE): Promise<Document> {
	let resolveFrame = (src: string) => {
		let url = new URL(src, location.origin);
		return renderToStream(pages.frames[url.pathname]?.(url) ?? null, { resolveFrame });
	};
	let window = document.createElement("iframe");
	window.style.cssText = `border: 0; max-width: none; width: ${width}px; height: 844px`;
	window.srcdoc = await new Response(renderToStream(pages.page(path), { resolveFrame })).text();
	let loaded = new Promise((resolve) => window.addEventListener("load", resolve, { once: true }));
	document.body.appendChild(window);
	onTestFinished(() => {
		window.remove();
	});
	await loaded;
	let screen = window.contentDocument!;
	for (let sheet of [...document.head.querySelectorAll("style")].reverse()) {
		screen.head.insertBefore(sheet.cloneNode(true), screen.head.firstChild);
	}
	return screen;
}

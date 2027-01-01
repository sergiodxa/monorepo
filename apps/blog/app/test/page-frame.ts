/**
 * Opens a whole page view in an iframe of a chosen width, so a browser test can measure a
 * document the app only ever renders on the server, under the stylesheets the test imported.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "remix/component";

import { renderToStream } from "remix/component/server";

/** A page opened for one test. */
export interface PageFrame {
	document: Document;
	/** Removes the page, for the test to call when it ends. */
	close: () => void;
}

/**
 * Renders a page and waits until it is laid out. Scripts stay out and each `<Frame>` is empty,
 * so what a test measures is the page as it first arrives.
 *
 * @param page A page view with its model, such as a story of one.
 * @param width The width of the window, in CSS pixels.
 * @example let { document, close } = await openPage(stories.english(), 1280);
 */
export async function openPage(page: RemixNode, width: number): Promise<PageFrame> {
	let stream = renderToStream(page, {
		resolveFrame: () => "",
		resolveClientEntry: (_id, component) => ({
			href: "data:text/javascript,",
			exportName: component.name,
		}),
	});
	let html = await new Response(stream).text();
	let iframe = document.createElement("iframe");
	iframe.style.cssText = `border: 0; max-inline-size: none; inline-size: ${width}px; block-size: 900px`;
	let loaded = Promise.withResolvers<Event>();
	iframe.addEventListener("load", loaded.resolve, { once: true });
	iframe.srcdoc = withTestStyles(html);
	document.body.appendChild(iframe);
	await loaded.promise;
	return { document: iframe.contentDocument!, close: () => iframe.remove() };
}

/** The page without its scripts and links, under the stylesheets the test imported. */
function withTestStyles(html: string): string {
	let page = new DOMParser().parseFromString(html, "text/html");
	for (let element of page.querySelectorAll("script, link")) element.remove();
	page.head.insertAdjacentHTML("afterbegin", pageStyles());
	let doctype = page.doctype ? "<!doctype html>" : "";
	return `${doctype}${page.documentElement.outerHTML}`;
}

/** The stylesheets the test imported, as markup for the start of another document's `<head>`. */
function pageStyles(): string {
	return Array.from(document.head.querySelectorAll('style, link[rel="stylesheet"]'))
		.map((sheet) => sheet.outerHTML)
		.join("");
}

/**
 * The elements that reach past the right edge of the window, leaving out what a box around them
 * scrolls or clips.
 *
 * @param page The document to measure.
 */
export function overflowing(page: Document): Element[] {
	let edge = page.documentElement.clientWidth;
	return Array.from(page.body.querySelectorAll("*")).filter(
		(element) => element.getBoundingClientRect().right > edge + 0.5 && !isClipped(element),
	);
}

/** Whether a box around `element` scrolls or clips what crosses its edges. */
function isClipped(element: Element): boolean {
	for (let box = element.parentElement; box; box = box.parentElement) {
		if (box === box.ownerDocument.body) return false;
		if (box.ownerDocument.defaultView!.getComputedStyle(box).overflowX !== "visible") return true;
	}
	return false;
}

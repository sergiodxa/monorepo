/**
 * Renders on Chromium's Web Workers, compared with the same renders inline: the page is not
 * cross-origin isolated, and the pixels come back in an ordinary `ArrayBuffer`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { describeThreadedRender } from "./render-expectations.cases.js";
import { observe } from "./render.cases.js";

/** A font fixture of `@sdxc/font`, fetched from the test server by the URL Vite gives it. */
async function fixture(url: URL): Promise<Uint8Array> {
	let response = await fetch(url);
	return new Uint8Array(await response.arrayBuffer());
}

describeThreadedRender("renders on threads in a browser", async () =>
	observe({
		sans: await fixture(new URL("../../font/src/fixtures/inter-regular.ttf", import.meta.url)),
		serif: await fixture(
			new URL(
				"../../font/src/fixtures/PlayfairDisplay/PlayfairDisplay-Regular.otf",
				import.meta.url,
			),
		),
	}),
);

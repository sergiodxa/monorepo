/**
 * Mounts a story in a browser test inside a box of a chosen width, with the stylesheets the pages
 * ship, so a test can measure the same state a person looks at in the stories.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "remix/component";
import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach } from "vitest";

import "@sdxc/ui/reset.css";
import "@sdxc/ui/theme.css";

/** Every story mounted by the running test. */
let mounted: RenderResult[] = [];

afterEach(() => {
	for (let result of mounted.splice(0)) result.cleanup();
	document.body.replaceChildren();
});

/**
 * Renders `story` in a box `width` pixels wide, removed when the test ends.
 * @returns The box, to query and measure inside.
 */
export function mountStory(story: RemixNode, width: number): HTMLElement {
	let host = document.createElement("div");
	host.style.inlineSize = `${width}px`;
	document.body.appendChild(host);
	mounted.push(render(story, { container: host }));
	return host;
}

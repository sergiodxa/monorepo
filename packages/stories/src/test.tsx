/**
 * Mounts a story in a Vitest browser test, in a box of the width a person looked at it in, so the
 * test measures and uses the same state the stories show. The box goes away when the test ends.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "@remix-run/component";

import { render } from "@remix-run/component/test";
import { onTestFinished } from "vitest";

/**
 * Renders a story on the page, where its islands work and the test can press and type. The test
 * imports the stylesheets the view needs, as `.config/stories.tsx` does.
 *
 * @param story - What the story returns, such as `stories.overdue()`.
 * @param width - Width of the box in CSS pixels; as wide as the page when left out.
 * @returns The box the story is in.
 * @example let list = mountStory(stories.overdue(), 390);
 */
export function mountStory(story: RemixNode, width?: number): HTMLElement {
	let box = document.createElement("div");
	if (width !== undefined) box.style.inlineSize = `${width}px`;
	document.body.append(box);
	let { cleanup } = render(story, { container: box });
	onTestFinished(() => {
		cleanup();
		box.remove();
	});
	return box;
}

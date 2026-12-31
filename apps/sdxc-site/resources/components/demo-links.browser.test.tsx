/**
 * Lays a demo's card out in a real browser: the arrow that says it opens keeps its size however
 * long the title beside it is.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { render } from "remix/component/test";
import { afterEach, expect, test } from "vitest";

import DemoLinks from "~/resources/components/demo-links";

import "@sdxc/ui/reset.css";
import "@sdxc/ui/theme.css";

let cleanups: Array<() => void> = [];

afterEach(() => {
	for (let cleanup of cleanups) cleanup();
	cleanups = [];
	document.body.replaceChildren();
});

test("keeps the arrow its full size beside a title of several lines", () => {
	let host = document.createElement("div");
	host.style.width = "240px";
	document.body.appendChild(host);
	let title = "A magazine with a title long enough to take a second line in its card";
	let { cleanup } = render(
		<DemoLinks links={[{ href: "/demos/plinth", title, description: "Essays." }]} />,
		{ container: host },
	);
	cleanups.push(cleanup);

	expect(host.querySelector("svg")!.getBoundingClientRect().width).toBe(16);
});

/**
 * Guards the repo's patch to `@remix-run/component`: a style the server rendered, or one mounted in
 * the browser, reaches the page from the text it was written in, so hydrating keeps every
 * declaration. Fails when an upgrade installs a copy the patch misses.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "remix/component";

import { css } from "remix/component";
import { renderToString } from "remix/component/server";
import { render } from "remix/component/test";
import { describe, expect, onTestFinished, test } from "vitest";

/** A `var()` shorthand followed by one of its longhands, which `cssText` writes out empty. */
const FADE = {
	transition: "opacity var(--probe-fade, 200ms) ease",
	transitionBehavior: "allow-discrete",
};

/** {@link FADE} in a style that expands to several rules, as `@starting-style` makes it. */
const FADE_IN = {
	...FADE,
	"@keyframes probe-hold": { from: { opacity: "0.5" }, to: { opacity: "0.5" } },
	"@starting-style": { opacity: "0" },
};

/** Mounts `node` in `container` and returns the element marked as the probe. */
function mount(
	node: RemixNode,
	container = document.body.appendChild(document.createElement("div")),
) {
	let mounted = render(node, { container });
	onTestFinished(() => mounted.cleanup());
	return mounted;
}

/** Renders `node` as the server does, then hydrates it, returning the probe on both sides. */
async function hydrate(node: RemixNode) {
	let container = document.body.appendChild(document.createElement("div"));
	container.innerHTML = await renderToString(node);
	let served = getComputedStyle(container.querySelector("[data-probe]")!).transition;
	mount(node, container);
	expect(container.querySelector("style[data-rmx-style]")).toBeNull();
	return {
		served,
		hydrated: getComputedStyle(container.querySelector("[data-probe]")!).transition,
	};
}

describe("styles across hydration", () => {
	test("a server rule keeps a var() shorthand that a longhand follows", async () => {
		let { served, hydrated } = await hydrate(<p data-probe mix={css({ ...FADE, order: "1" })} />);

		expect(served).toContain("0.2s");
		expect(hydrated).toBe(served);
	});

	test("a server style of several rules keeps it too", async () => {
		let { served, hydrated } = await hydrate(
			<p data-probe mix={css({ ...FADE_IN, order: "2" })} />,
		);

		expect(served).toContain("0.2s");
		expect(hydrated).toBe(served);
	});

	test("a style of several rules mounted in the browser keeps every one", () => {
		let { container } = mount(
			<p data-probe mix={css({ ...FADE_IN, order: "3", animation: "probe-hold 1s infinite" })} />,
		);
		let style = getComputedStyle(container.querySelector("[data-probe]")!);

		expect(style.transition).toContain("0.2s");
		expect(style.opacity).toBe("0.5");
	});

	test("removing a style of several rules leaves the ones added after it", () => {
		let first = render(<p mix={css({ ...FADE_IN, order: "4" })} />);
		let { container } = mount(<p data-probe mix={css({ order: "5" })} />);
		first.cleanup();

		expect(getComputedStyle(container.querySelector("[data-probe]")!).order).toBe("5");
	});
});

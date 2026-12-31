/**
 * Lays the hub's search field out in a real browser as narrow as the smallest phone, where its
 * hint takes two lines.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { render } from "remix/component/test";
import { afterEach, expect, test } from "vitest";

import HubHeader from "~/resources/views/docs/hub/header";

import "@sdxc/ui/reset.css";
import "@sdxc/ui/theme.css";

let cleanups: Array<() => void> = [];

afterEach(() => {
	for (let cleanup of cleanups) cleanup();
	cleanups = [];
	document.body.replaceChildren();
});

test("keeps the hint clear of the field's edges when it wraps", () => {
	let host = document.createElement("div");
	host.style.width = "256px";
	document.body.appendChild(host);
	let { cleanup } = render(<HubHeader description="Every guide." appleKeyboard={false} />, {
		container: host,
	});
	cleanups.push(cleanup);

	let field = host.querySelector("a")!.getBoundingClientRect();
	let hint = host.querySelector("a > span")!.getBoundingClientRect();
	expect(hint.height).toBeGreaterThan(40);
	expect(hint.top - field.top).toBeGreaterThanOrEqual(8);
	expect(field.bottom - hint.bottom).toBeGreaterThanOrEqual(8);
});

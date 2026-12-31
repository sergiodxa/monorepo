/**
 * Wakes a server-rendered avatar and logo whose picture had already failed to load: both show the
 * initials, with nothing left of the broken picture.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AppRuntime, RemixNode } from "remix/component";

import { run } from "remix/component";
import { renderToString } from "remix/component/server";
import { afterEach, expect, test } from "vitest";

import { Avatar } from "~/resources/components/avatar";
import { Logo } from "~/resources/components/logo";

/** A picture that can never be drawn. */
const BROKEN = "data:image/png;base64,AAAA";

let app: AppRuntime | undefined;

afterEach(() => {
	app?.dispose();
	app = undefined;
	document.body.replaceChildren();
});

/** Puts `node` in the page as the server does, waits for its picture to fail, then wakes it. */
async function wakeAfterFailure(node: RemixNode, component: Function) {
	document.body.innerHTML = await renderToString(node);
	await document
		.querySelector("img")!
		.decode()
		.catch(() => {});
	app = run({ loadModule: () => component, resolveFrame: () => "" });
	await app.ready();
}

test("shows the initials of a person whose picture failed before the page woke up", async () => {
	await wakeAfterFailure(<Avatar src={BROKEN} name="Ana Torres" />, Avatar);

	expect(document.body.textContent).toContain("AT");
	expect(document.querySelector("img")!.checkVisibility()).toBe(false);
});

test("shows the initials of a team whose picture failed before the page woke up", async () => {
	await wakeAfterFailure(<Logo src={BROKEN} name="Acme" />, Logo);

	await expect.poll(() => document.querySelector("img")).toBeNull();
	expect(document.body.textContent).toContain("AC");
});

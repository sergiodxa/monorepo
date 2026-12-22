/**
 * Tests which thread a page ends up with: the reader's own when the browser holds the signed-in
 * cookie, also when the cookie arrives after the thread, and the shared one for everyone else.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AppRuntime } from "remix/component";

import { Frame, run } from "remix/component";
import { renderToStream } from "remix/component/server";
import { afterEach, describe, expect, test, vi } from "vitest";

import { SIGNED_IN_COOKIE } from "~/config/signed-in";

import { CommentReader } from "./comment-reader";

/** The shared thread, and the reader's version of it. */
const SHARED = "/stories/test/comments?frame";
const OWN = `${SHARED}&you`;

let app: AppRuntime | undefined;

/** The shared thread's markup, as the edge caches it. */
function sharedHtml(): Promise<string> {
	return new Response(
		renderToStream(
			<section>
				<p>Shared</p>
				<CommentReader src={OWN} />
			</section>,
		),
	).text();
}

/** Hydrates a page framing the shared thread. */
async function mount(): Promise<void> {
	document.body.innerHTML = await new Response(
		renderToStream(<Frame src={SHARED} />, { resolveFrame: sharedHtml }),
	).text();
	app = run({
		loadModule: () => CommentReader,
		resolveFrame: (src) => (src.endsWith("&you") ? "<button>Delete</button>" : sharedHtml()),
	});
	await app.ready();
}

afterEach(() => {
	app?.dispose();
	app = undefined;
	document.body.innerHTML = "";
	document.cookie = `${SIGNED_IN_COOKIE}=; path=/; max-age=0`;
});

describe("CommentReader", () => {
	test("brings the reader's own thread when they are signed in", async () => {
		document.cookie = `${SIGNED_IN_COOKIE}=1; path=/`;
		await mount();
		await vi.waitFor(() => expect(document.querySelector("button")).not.toBeNull());
	});

	test("keeps the shared thread until the cookie arrives", async () => {
		await mount();
		await new Promise((resolve) => setTimeout(resolve, 100));
		expect(document.querySelector("button")).toBeNull();

		document.cookie = `${SIGNED_IN_COOKIE}=1; path=/`;
		await vi.waitFor(() => expect(document.querySelector("button")).not.toBeNull());
	});
});

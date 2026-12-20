/**
 * Tests the comment form sent through its thread's frame: a posted comment leaves an empty box,
 * which once kept the sent text because a frame reload leaves a textarea's typed value alone,
 * and a refused comment comes back with its text.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AppRuntime, Handle } from "remix/component";

import { http, HttpResponse } from "msw";
import { setupWorker } from "msw/browser";
import { Frame, run } from "remix/component";
import { renderToStream } from "remix/component/server";
import { afterAll, afterEach, beforeAll, describe, expect, test, vi } from "vitest";

import { CommentFormFrame } from "./comment-form-frame";

/** Where the form posts, which the frame reloads from. */
const ACTION = "/stories/test/1-one/comments";

let worker = setupWorker(http.post(`*${ACTION}`, () => new HttpResponse(null, { status: 204 })));

let app: AppRuntime | undefined;

/** A thread whose comment box starts with `draft`, as the server renders it after a write. */
function Thread(handle: Handle<{ draft: string }>) {
	return () => (
		<form method="post" action={ACTION}>
			<CommentFormFrame busyLabel="Posting…" />
			<textarea name="body" required defaultValue={handle.props.draft}></textarea>
			<button type="submit">Post comment</button>
		</form>
	);
}

/** The thread's markup as the frame receives it. */
function threadHtml(draft: string): Promise<string> {
	return new Response(renderToStream(<Thread draft={draft} />)).text();
}

beforeAll(() => worker.start({ onUnhandledRequest: "error", quiet: true }));

afterEach(() => {
	app?.dispose();
	app = undefined;
	document.body.innerHTML = "";
});

afterAll(() => worker.stop());

/** Hydrates a page framing the thread, whose reloads answer with a box holding `answer`. */
async function mount(answer: string): Promise<HTMLTextAreaElement> {
	document.body.innerHTML = await new Response(
		renderToStream(<Frame src={ACTION} />, { resolveFrame: () => threadHtml("") }),
	).text();
	app = run({
		loadModule: () => CommentFormFrame,
		resolveFrame: () => threadHtml(answer),
	});
	await app.ready();
	return document.querySelector("textarea") as HTMLTextAreaElement;
}

describe("CommentFormFrame", () => {
	test("empties the box once the comment is posted", async () => {
		let box = await mount("");
		box.value = "A comment just sent";
		box.form?.requestSubmit(box.form.querySelector("button"));

		await vi.waitFor(() => expect(document.querySelector("textarea")?.value).toBe(""));
		expect(document.querySelector("button")?.disabled).toBe(false);
	});

	test("keeps the text of a comment the thread sent back", async () => {
		let box = await mount("Refused text");
		box.value = "Refused text";
		box.form?.requestSubmit(box.form.querySelector("button"));

		await vi.waitFor(() =>
			expect(document.querySelector("button")?.textContent).toBe("Post comment"),
		);
		expect(document.querySelector("textarea")?.value).toBe("Refused text");
	});
});

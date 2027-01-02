/**
 * Guards the repo's patch to `@remix-run/component`: a frame answered with streamed HTML keeps
 * the page's own `<template id>` elements, which the demos copy forms from, and still lifts the
 * templates the server marks with `data-rmx-frame` for nested frames. Fails when an upgrade
 * installs a copy the patch misses.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Frame } from "remix/component";
import { renderToStream } from "remix/component/server";
import { render } from "remix/component/test";
import { describe, expect, onTestFinished, test } from "vitest";

/** Streams `html` one piece at a time, so a template can arrive split across reads. */
function streamOf(...pieces: string[]): ReadableStream<Uint8Array> {
	let encoder = new TextEncoder();
	return new ReadableStream({
		start(controller) {
			for (let piece of pieces) controller.enqueue(encoder.encode(piece));
			controller.close();
		},
	});
}

/** Mounts a frame whose answer is `stream`, and waits until `ready` holds in the page. */
async function mountFrame(
	stream: () => ReadableStream<Uint8Array>,
	ready: (container: HTMLElement) => boolean,
): Promise<HTMLElement> {
	let mounted = render(<Frame name="probe" src="/probe" />, {
		frameInit: { resolveFrame: () => stream() },
	});
	onTestFinished(() => mounted.cleanup());
	for (let pass = 0; pass < 200 && !ready(mounted.container); pass++) {
		await new Promise((resolve) => setTimeout(resolve, 10));
	}
	return mounted.container;
}

describe("a frame answered with streamed HTML", () => {
	test("keeps the page's own template with its id and content", async () => {
		let container = await mountFrame(
			() =>
				streamOf(
					'<p id="before">Before</p><template id="form-tem',
					'plate"><form><input name="body"></form></template><p id="after">After</p>',
				),
			(node) => node.querySelector("#after") !== null,
		);
		let template = container.querySelector<HTMLTemplateElement>("template#form-template");

		expect(container.querySelector("#before")).not.toBeNull();
		expect(template).not.toBeNull();
		expect(template!.content.querySelector('input[name="body"]')).not.toBeNull();
	});

	test("still fills a nested frame from the template the server streams for it", async () => {
		function Nested() {
			return () => (
				<div>
					<template id="kept">
						<b>kept</b>
					</template>
					<Frame name="inner" src="/inner" fallback={<p>Loading</p>} />
				</div>
			);
		}
		let container = await mountFrame(
			() =>
				renderToStream(<Nested />, {
					resolveFrame: async () => '<p id="inner">Inner</p>',
				}),
			(node) => node.querySelector("#inner") !== null,
		);

		expect(container.querySelector("#inner")?.textContent).toBe("Inner");
		expect(container.querySelector("template#kept")).not.toBeNull();
	});
});

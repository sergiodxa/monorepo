/**
 * Tests the kudos button through its frame: the heart fills on the tap, before the server
 * answers, a second tap on its way is ignored, a failed send empties the heart again, and a
 * full hold gives one kudos with a burst and never takes one back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AppRuntime } from "remix/component";

import { Frame, run } from "remix/component";
import { renderToStream } from "remix/component/server";
import { afterEach, describe, expect, test, vi } from "vitest";

import { KudosForm } from "./kudos-form";
import { KudosFormFrame } from "./kudos-form-frame";

/** Where the form posts, which the frame reloads from. */
const ACTION = "/stories/test/1-one/kudos";

let app: AppRuntime | undefined;

/** The fragment as the server renders it for a reader who has given kudos or not. */
function fragment(count: number, given: boolean): Promise<string> {
	return new Response(
		renderToStream(
			<KudosForm action={ACTION} count={count} given={given}>
				<KudosFormFrame />
			</KudosForm>,
		),
	).text();
}

/** Hydrates a page framing the button, whose reloads `answer` resolves. */
async function mount(answer: () => Promise<string>): Promise<HTMLButtonElement> {
	document.body.innerHTML = await new Response(
		renderToStream(<Frame src={ACTION} />, { resolveFrame: () => fragment(4, false) }),
	).text();
	app = run({ loadModule: () => KudosFormFrame, resolveFrame: answer });
	await app.ready();
	return document.querySelector("button")!;
}

afterEach(() => {
	app?.dispose();
	app = undefined;
	document.body.innerHTML = "";
});

describe("KudosFormFrame", () => {
	test("fills the heart at once, sends one tap, and takes the count the server answers", async () => {
		let release = Promise.withResolvers<void>();
		let answer = vi.fn(async () => {
			await release.promise;
			return fragment(5, true);
		});
		let button = await mount(answer);
		button.click();
		button.click();
		expect(button.getAttribute("aria-pressed")).toBe("true");
		release.resolve();

		await vi.waitFor(() => expect(document.querySelector(".kudos-count")?.textContent).toBe("5"));
		expect(answer).toHaveBeenCalledTimes(1);
		expect(document.querySelector("button")?.getAttribute("aria-pressed")).toBe("true");
		expect(document.querySelector("input")?.value).toBe("remove");
	});

	test("empties the heart again when the send fails", async () => {
		let button = await mount(() => Promise.reject(new Error("offline")));
		button.click();
		expect(button.getAttribute("aria-pressed")).toBe("true");
		await vi.waitFor(() => expect(button.getAttribute("aria-pressed")).toBe("false"));
	});

	/** Presses the button for `ms`, then lets go and clicks as a browser does. */
	async function hold(button: HTMLButtonElement, ms: number) {
		let init = { bubbles: true, isPrimary: true, button: 0 };
		button.dispatchEvent(new PointerEvent("pointerdown", init));
		await new Promise((resolve) => setTimeout(resolve, ms));
		button.dispatchEvent(new PointerEvent("pointerup", init));
		button.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }));
	}

	test("gives one kudos and bursts into hearts when held until full", async () => {
		let answer = vi.fn(() => fragment(5, true));
		let button = await mount(answer);
		let bursts = 0;
		let watcher = new MutationObserver(() => {
			bursts += document.querySelectorAll(".kudos-burst").length;
		});
		watcher.observe(document.body, { childList: true });
		await hold(button, 1000);
		await vi.waitFor(() => expect(document.querySelector(".kudos-count")?.textContent).toBe("5"));
		watcher.disconnect();
		expect(bursts).toBeGreaterThan(0);
		expect(answer).toHaveBeenCalledTimes(1);

		await hold(document.querySelector("button")!, 1000);
		await hold(document.querySelector("button")!, 400);
		expect(answer).toHaveBeenCalledTimes(1);
		await vi.waitFor(() => expect(document.querySelector(".kudos-burst")).toBeNull(), 3000);

		await hold(document.querySelector("button")!, 50);
		expect(answer).toHaveBeenCalledTimes(2);
	});
});

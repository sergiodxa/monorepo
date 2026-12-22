/**
 * Tests the kudos button through its frame: the heart fills on the tap, before the server
 * answers, a second tap on its way is ignored, a failed send puts everything back, and a hold
 * counts up with every small heart, sends its total once, and never takes kudos back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AppRuntime } from "remix/component";

import { Frame, run } from "remix/component";
import { renderToStream } from "remix/component/server";
import { afterEach, describe, expect, test, vi } from "vitest";

import { READER_KUDOS_MAX } from "~/config/kudos";
import STYLES from "~/resources/css/stories.css?raw";

import { KudosForm } from "./kudos-form";
import { KudosFormFrame } from "./kudos-form-frame";

/** Where the form posts, which the frame reloads from. */
const ACTION = "/stories/test/1-one/kudos";

let app: AppRuntime | undefined;

/** The fragment as the server renders it for a reader who gave `given` of them. */
function fragment(count: number, given: number): Promise<string> {
	return new Response(
		renderToStream(
			<KudosForm action={ACTION} count={count} given={given}>
				<KudosFormFrame />
			</KudosForm>,
		),
	).text();
}

/** Hydrates a page framing the button, whose reloads `answer` resolves. */
async function mount(answer: (body: FormData) => Promise<string>): Promise<HTMLButtonElement> {
	document.body.innerHTML = await new Response(
		renderToStream(
			<section class="chapter-kudos">
				<Frame src={ACTION} />
			</section>,
			{ resolveFrame: () => fragment(4, 0) },
		),
	).text();
	app = run({
		loadModule: () => KudosFormFrame,
		resolveFrame: (_, options) => answer(options!.formData!),
	});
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
			return fragment(7, 1);
		});
		let button = await mount(answer);
		button.click();
		button.click();
		expect(button.getAttribute("aria-pressed")).toBe("true");
		expect(document.querySelector(".kudos-count")?.textContent).toBe("5");
		release.resolve();

		await vi.waitFor(() => expect(document.querySelector(".kudos-count")?.textContent).toBe("7"));
		expect(answer).toHaveBeenCalledTimes(1);
		expect(document.querySelector("button")?.getAttribute("aria-pressed")).toBe("true");
		expect(document.querySelector("input")?.value).toBe("remove");
	});

	test("lets small hearts out on a tap that gives kudos, and none on one that takes them", async () => {
		let button = await mount((body) => {
			let given = body.get("kudos") === "give" ? 1 : 0;
			return fragment(4 + given, given);
		});
		let hearts = () => document.querySelectorAll(".kudos-hearts span").length;
		await hold(button, 50);
		expect(hearts()).toBe(3);
		await vi.waitFor(() => expect(document.querySelector("form")?.dataset.given).toBe("1"));
		await vi.waitFor(() => expect(hearts()).toBe(0), 4000);

		await hold(document.querySelector("button")!, 50);
		await vi.waitFor(() => expect(document.querySelector("form")?.dataset.given).toBe("0"));
		expect(hearts()).toBe(0);
	});

	test("moves a small heart through one list of transform functions, as Safari needs", async () => {
		let button = await mount(() => fragment(5, 1));
		await hold(button, 50);
		let [flight] = document.querySelector(".kudos-hearts span")!.getAnimations();
		let steps = (flight!.effect as KeyframeEffect).getKeyframes();
		let functions = steps.map((step) =>
			String(step.transform)
				.match(/[a-z]+(?=\()/g)
				?.join(" "),
		);
		expect(steps.length).toBeGreaterThan(2);
		expect(new Set(functions)).toEqual(new Set(["translate translate rotate scale"]));
	});

	test("bursts into confetti once, with the last kudos the reader can give", async () => {
		let bursts = () => document.querySelectorAll("canvas[data-confetti]").length;
		let shown = vi.spyOn(HTMLCanvasElement.prototype, "showPopover");
		let button = await mount((body) => {
			let total = Number(body.get("total"));
			return fragment(4 + total, total);
		});
		await hold(button, 600);
		expect(shown).not.toHaveBeenCalled();
		await vi.waitFor(() =>
			expect(Number(document.querySelector("form")?.dataset.given)).toBeGreaterThan(0),
		);

		await hold(document.querySelector("button")!, 2300);
		expect(bursts()).toBe(1);
		await vi.waitFor(() =>
			expect(document.querySelector("form")?.dataset.given).toBe(String(READER_KUDOS_MAX)),
		);
		await hold(document.querySelector("button")!, 600);
		expect(shown).toHaveBeenCalledTimes(1);
		await vi.waitFor(() => expect(bursts()).toBe(0), 4000);
		shown.mockRestore();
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

	test("gives one kudos per small heart while held, sent together on release", async () => {
		let answer = vi.fn((body: FormData) => {
			let total = Number(body.get("total"));
			return fragment(4 + total, total);
		});
		let button = await mount(answer);
		await hold(button, 800);
		expect(answer).toHaveBeenCalledTimes(1);
		let total = Number(answer.mock.calls[0]![0].get("total"));
		expect(total).toBeGreaterThan(1);
		expect(total).toBeLessThan(READER_KUDOS_MAX);
		expect(document.querySelectorAll(".kudos-hearts span")).toHaveLength(total);
		expect(document.querySelector(".kudos-count")?.textContent).toBe(String(4 + total));
		await vi.waitFor(() =>
			expect(document.querySelector("form")?.dataset.given).toBe(String(total)),
		);

		await hold(document.querySelector("button")!, 2200);
		expect(answer).toHaveBeenCalledTimes(2);
		expect(answer.mock.calls[1]![0].get("total")).toBe(String(READER_KUDOS_MAX));
		await vi.waitFor(() =>
			expect(document.querySelector("form")?.dataset.given).toBe(String(READER_KUDOS_MAX)),
		);

		await hold(document.querySelector("button")!, 600);
		expect(answer).toHaveBeenCalledTimes(2);
		await hold(document.querySelector("button")!, 50);
		expect(answer.mock.calls[2]![0].get("kudos")).toBe("remove");
		await vi.waitFor(() => expect(document.querySelector(".kudos-hearts")).toBeNull(), 4000);
	});

	test.each([0, 95])("keeps the heart in place as a hold counts up from %i", async (count) => {
		document.body.innerHTML = await new Response(
			renderToStream(<KudosForm action={ACTION} count={count} given={0} />),
		).text();
		let styles = document.createElement("style");
		styles.textContent = STYLES;
		document.body.appendChild(styles);
		let label = document.querySelector(".kudos-count")!;
		let heart = document.querySelector(".kudos-heart")!;
		let places = [1, 9, 10].map((given) => {
			label.textContent = String(count + given);
			return heart.getBoundingClientRect().x;
		});
		expect(new Set(places).size).toBe(1);
	});

	test("keeps the small hearts beside the button as the page scrolls", async () => {
		let button = await mount(() => fragment(5, 1));
		let styles = document.createElement("style");
		styles.textContent = STYLES;
		document.body.appendChild(styles);
		document.body.style.paddingBlock = "2000px";
		scrollTo(0, 1800);
		await hold(button, 600);
		let layer = document.querySelector(".kudos-hearts")!;
		let apart = () =>
			layer.getBoundingClientRect().top -
			document.querySelector(".kudos-heart")!.getBoundingClientRect().top;
		let before = apart();
		let top = layer.getBoundingClientRect().top;
		scrollBy(0, 200);
		expect(layer.getBoundingClientRect().top).toBeCloseTo(top - 200, 0);
		expect(apart()).toBeCloseTo(before, 0);
		document.body.style.paddingBlock = "";
	});

	test("puts the count back when the kudos of a hold fail to send", async () => {
		let button = await mount(() => Promise.reject(new Error("offline")));
		await hold(button, 600);
		await vi.waitFor(() => expect(document.querySelector(".kudos-count")?.textContent).toBe("4"));
		expect(button.getAttribute("aria-pressed")).toBe("false");
	});
});

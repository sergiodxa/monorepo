/**
 * Measures Encore's landing in a real browser under its own theme: at 320px nothing reaches
 * past the page's edge in any of its languages, except inside the rows that scroll sideways
 * by design, and the drawn cards keep the app's 320 × 460 proportions.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { render } from "remix/component/test";
import { afterEach, describe, expect, test, vi } from "vitest";

import { EncoreLandingContent } from "~/resources/views/encore/landing";

import "@sdxc/ui/reset.css";
import "@sdxc/ui/theme.css";
import "~/resources/css/colors.css";
import "~/resources/css/encore.css";

/** What the current test mounted, unmounted after it. */
let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.documentElement.className = "";
	document.documentElement.lang = "";
});

/** Whether `element` sits inside a box that scrolls or clips its own overflow. */
function insideScroller(element: Element, host: Element): boolean {
	for (
		let parent = element.parentElement;
		parent && parent !== host;
		parent = parent.parentElement
	) {
		let overflow = getComputedStyle(parent).overflowX;
		if (["auto", "scroll", "hidden", "clip"].includes(overflow)) return true;
	}
	return false;
}

/** Mounts the landing in `language` inside a host `width` pixels wide. */
function mount(width: number, language: "en" | "es-AR" | "ja" = "en"): HTMLElement {
	document.documentElement.className = "system encore";
	document.documentElement.lang = language;
	let host = document.createElement("div");
	host.style.inlineSize = `${width}px`;
	document.body.appendChild(host);
	mounted = render(<EncoreLandingContent locale={language} />, { container: host });
	for (let section of Array.from(host.querySelectorAll<HTMLElement>("section"))) {
		section.style.contentVisibility = "visible";
	}
	return host;
}

describe("The questions", () => {
	test("stay open together, so a phone reader sees one list that behaves like one", () => {
		let host = mount(375);

		let questions = Array.from(host.querySelectorAll<HTMLDetailsElement>("#faq details"));
		expect(questions).toHaveLength(12);
		for (let question of questions.slice(0, 2)) question.querySelector("summary")?.click();
		questions[6]?.querySelector("summary")?.click();

		expect(questions.filter((question) => question.open)).toHaveLength(3);
		host.remove();
	});
});

describe("Drawn cards", () => {
	test("stretch each line of text across the card, which WebKit needs to size cqi type", () => {
		let host = mount(1200);

		let lines = Array.from(host.querySelectorAll<HTMLElement>("#nights li > div p"));
		expect(lines.length).toBeGreaterThan(0);
		for (let line of lines) {
			expect(getComputedStyle(line).alignSelf).toBe("stretch");
			expect(line.offsetWidth).toBeGreaterThan(line.parentElement!.clientWidth * 0.6);
		}
		host.remove();
	});

	test("keep a deck card's face hidden until it is flipped, without relying on backface culling", () => {
		let host = mount(1200);

		let flipper = host.querySelector<HTMLElement>("#deck li label > span[aria-hidden]");
		let [back, face] = Array.from(flipper?.children ?? []) as Array<HTMLElement>;
		expect(getComputedStyle(face!).visibility).toBe("hidden");
		expect(getComputedStyle(back!).visibility).toBe("visible");

		host.querySelector<HTMLLabelElement>("#deck li label")?.click();
		for (let child of [back!, face!]) {
			child.getAnimations().forEach((animation) => animation.finish());
		}
		expect(getComputedStyle(face!).visibility).toBe("visible");
		host.remove();
	});
});

describe("The deck", () => {
	test("turns a card over when the reader taps it", () => {
		let host = mount(1200);

		let label = host.querySelector<HTMLLabelElement>("#deck li label");
		let flipper = label?.querySelector<HTMLElement>(":scope > span[aria-hidden]");
		expect(flipper && getComputedStyle(flipper).transform).toBe("none");
		label?.click();
		expect(label?.querySelector("input")?.checked).toBe(true);
		flipper?.getAnimations().forEach((animation) => animation.finish());
		expect(flipper && getComputedStyle(flipper).transform).not.toBe("none");
		host.remove();
	});
});

describe("EncoreLandingContent", () => {
	test.each(["en", "es-AR", "ja"] as const)(
		"keeps every box inside a 320px page in %s",
		(language) => {
			let host = mount(320, language);

			let edge = host.getBoundingClientRect().right;
			let escaping = Array.from(host.querySelectorAll("*"))
				.filter((element) => !insideScroller(element, host))
				.filter((element) => element.getBoundingClientRect().right > edge + 1)
				.map((element) => `${element.tagName.toLowerCase()} ${element.textContent?.slice(0, 40)}`);

			expect(escaping).toEqual([]);
			expect(host.scrollWidth).toBeLessThanOrEqual(320);
			host.remove();
		},
	);

	test("draws its cards in the app's 320 × 460 proportions", () => {
		let host = mount(1200);

		let cards = Array.from(
			host.querySelectorAll<HTMLElement>("#deck li label > span > span > div"),
		);
		expect(cards).toHaveLength(10);
		for (let card of cards) {
			expect(card.offsetHeight / card.offsetWidth).toBeCloseTo(460 / 320, 2);
		}
		host.remove();
	});

	test("hides the drawn stage cards on a phone, where they would cover the screens", () => {
		let host = mount(375);

		let stageCards = Array.from(
			host.querySelectorAll<HTMLElement>("#top div[aria-hidden='true']"),
		).filter((element) => getComputedStyle(element).rotate !== "none");
		expect(stageCards).toHaveLength(2);
		expect(stageCards.map((card) => getComputedStyle(card).display)).toEqual(["none", "none"]);
		host.remove();
	});
});

/** A computed color's relative luminance, from its painted sRGB channels. */
function luminance(color: string): number {
	let canvas = new OffscreenCanvas(1, 1).getContext("2d")!;
	canvas.fillStyle = color;
	canvas.fillRect(0, 0, 1, 1);
	let [red, green, blue] = [...canvas.getImageData(0, 0, 1, 1).data]
		.map((channel) => channel / 255)
		.map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
	return 0.2126 * red! + 0.7152 * green! + 0.0722 * blue!;
}

describe("The closing band", () => {
	test("sets the support link apart from its plum ground, even in light", () => {
		let host = mount(375);
		let band = host.querySelector("#download")!;
		let link = band.querySelector<HTMLElement>('a[href*="support"]')!;
		let text = luminance(getComputedStyle(link).color);
		let ground = luminance(getComputedStyle(band).backgroundColor);

		expect((Math.max(text, ground) + 0.05) / (Math.min(text, ground) + 0.05)).toBeGreaterThan(4.5);
		host.remove();
	});
});

describe("The privacy band", () => {
	test("draws every check at one size, beside a promise that wraps too", () => {
		let host = mount(375, "es-AR");
		let checks = Array.from(host.querySelectorAll("#privacy li svg"));

		expect(checks.length).toBeGreaterThan(0);
		expect(checks.map((check) => check.getBoundingClientRect().width)).toEqual(
			checks.map(() => 16),
		);
		host.remove();
	});
});

describe("The card back", () => {
	test("gives each of its strokes a key of its own", () => {
		let warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		let host = mount(375);

		expect(warn.mock.calls.flat().filter((text) => String(text).includes("Duplicate"))).toEqual([]);
		warn.mockRestore();
		host.remove();
	});
});

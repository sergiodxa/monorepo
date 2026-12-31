/**
 * The last screen of an only life on every page it is seen on: its words and choices fit whole and leave the
 * scene in sight, the choices answer from the first moment, and the scene holds still for whoever asks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { css, on, ref } from "remix/component";
import { render } from "remix/component/test";
import { afterEach, beforeAll, describe, expect, test, vi } from "vitest";
import { page } from "vitest/browser";

import type { FarewellStage } from "~/app/services/play/farewell";
import type { Arms } from "~/resources/art/artwork";

import { DEFAULT_LOOK } from "~/app/services/game/look";
import { drawFarewellPictures, spanOf } from "~/app/services/play/farewell";
import { steerMenuWithKey } from "~/app/services/play/focus";
import { translatorFor } from "~/app/services/play/language";
import { fitPage } from "~/app/services/play/page";
import { FRAME } from "~/resources/art/farewell/scene";
import { EM, FONT_FAMILY, LINE, loadFont } from "~/resources/art/pixel-font";
import { Tilesheet } from "~/resources/art/room";
import { drawn } from "~/resources/art/tileset";

import { px } from "./pixel-icon";
import { RunOver } from "./run-over";

/** The pages the game is played on, and whether fingers play on them. */
const PAGES = [
	["a laptop", 1440, 900, false],
	["an iPad held sideways", 1180, 820, true],
	["an iPad held upright", 820, 1180, true],
	["an iPhone held upright", 390, 844, true],
	["an iPhone held sideways", 844, 390, true],
] as const;

let stage: FarewellStage;
let mounted: RenderResult | undefined;
let chosen: string[] = [];

beforeAll(async () => {
	await loadFont();
	let gear = { right: null, left: null, head: null, body: null, feet: null, accessory: null };
	let face = drawn(Array(32).fill("a".repeat(32)), { a: "#808080" });
	let sheet = await Tilesheet.create({ "face-0-lower": face });
	let night = "#06050f";
	stage = {
		look: DEFAULT_LOOK,
		gear,
		god: "neith",
		seed: 7,
		floor: 9,
		arms: {} as Arms,
		sheet,
		night,
	};
});

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	chosen = [];
	vi.restoreAllMocks();
});

/** Opens the screen as the game does, with the largest numbers it can tell. */
function open(
	locale: "en" | "es",
	isTouch: boolean,
	shown: FarewellStage | null,
): HTMLDialogElement {
	mounted = render(
		<div
			mix={[
				css({
					position: "fixed",
					inset: "0",
					fontFamily: `"${FONT_FAMILY}", monospace`,
					fontSize: px(EM),
					lineHeight: px(LINE.above + LINE.below),
					"& :is(h2, button)": { font: "inherit" },
				}),
				ref((node: HTMLDivElement) => fitPage(node, isTouch)),
				on("click", ({ target }) => {
					let button = target instanceof Element ? target.closest("button") : null;
					if (button !== null) chosen.push(button.value);
				}),
			]}
		>
			<RunOver
				id="run-over"
				t={translatorFor(locale)}
				ending={{ seed: 4_294_967_295, floor: 89, day: 1234, hasGrave: true }}
				stage={shown}
			/>
		</div>,
	);
	let dialog = document.querySelector("dialog")!;
	dialog.showModal();
	return dialog;
}

/** Waits until the scene has been drawn, and answers what is on it. */
async function drawnOn(dialog: HTMLDialogElement): Promise<string> {
	let canvas = dialog.querySelector("canvas")!;
	await vi.waitFor(() => expect(canvas.style.inlineSize).not.toBe(""));
	return canvas.toDataURL();
}

/** Waits some frames. */
async function wait(milliseconds: number): Promise<void> {
	await new Promise((resolve) => setTimeout(resolve, milliseconds));
}

describe.each(PAGES)("on %s", (_, width, height, isTouch) => {
	test.each(["en", "es"] as const)("everything fits in %s, clear of the scene", async (locale) => {
		await page.viewport(width, height);
		let dialog = open(locale, isTouch, stage);
		await document.fonts.ready;
		let words = dialog.querySelector("[data-words]")!;
		for (let part of [words, ...words.querySelectorAll("h2, p, button")]) {
			let box = part.getBoundingClientRect();
			expect(box.left, part.textContent).toBeGreaterThanOrEqual(0);
			expect(box.top, part.textContent).toBeGreaterThanOrEqual(0);
			expect(box.right, part.textContent).toBeLessThanOrEqual(width);
			expect(box.bottom, part.textContent).toBeLessThanOrEqual(height);
			if (isTouch && part.matches("button")) expect(box.height).toBeGreaterThanOrEqual(44);
		}
		let scene = dialog.querySelector("[data-scene]")!.getBoundingClientRect();
		let box = words.getBoundingClientRect();
		expect(scene.bottom <= box.top + 1 || scene.right <= box.left + 1).toBe(true);
		let { pixel } = spanOf(dialog.getBoundingClientRect(), scene, 1);
		expect(FRAME.width * pixel).toBeLessThanOrEqual(scene.width);
		expect(FRAME.height * pixel).toBeLessThanOrEqual(scene.height);
	});
});

test("the first choice is ready at once, and both answer before the scene is even drawn", () => {
	let dialog = open("en", false, stage);
	let [leave, again] = dialog.querySelectorAll("button");
	expect(document.activeElement).toBe(leave);
	leave!.click();
	again!.click();
	expect(chosen).toEqual(["back", "again"]);
});

test("the arrows go from one choice to the other the way they are on the page", async () => {
	for (let [width, height, there, back] of [
		[1440, 900, "ArrowRight", "ArrowLeft"],
		[844, 390, "ArrowDown", "ArrowUp"],
	] as const) {
		await page.viewport(width, height);
		let dialog = open("es", false, null);
		let [leave, again] = dialog.querySelectorAll("button");
		steerMenuWithKey(dialog, there);
		expect(document.activeElement, there).toBe(again);
		steerMenuWithKey(dialog, back);
		expect(document.activeElement, back).toBe(leave);
		mounted?.cleanup();
	}
});

test("Escape is left to the game, which answers it as any way back", () => {
	let dialog = open("en", false, null);
	let event = new Event("cancel", { cancelable: true });
	dialog.dispatchEvent(event);
	expect(event.defaultPrevented).toBe(true);
	expect(dialog.open).toBe(true);
});

test("the scene moves, and holds its last image for a player who asks for stillness", async () => {
	let moving = open("en", false, stage);
	let first = await drawnOn(moving);
	await wait(900);
	expect(await drawnOn(moving)).not.toBe(first);
	mounted?.cleanup();

	vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList);
	let still = open("en", false, stage);
	await drawnOn(still);
	await wait(50);
	let last = await drawnOn(still);
	await wait(400);
	expect(await drawnOn(still)).toBe(last);
});

test("the character lies in the clothes they had, with a spirit of their size", async () => {
	let pictures = (await drawFarewellPictures(stage))!;
	expect(pictures.belongings).toEqual([]);
	expect([pictures.body.width, pictures.body.height]).toEqual([48, 32]);
	expect([pictures.spirit.width, pictures.spirit.height]).toEqual([36, 52]);
});

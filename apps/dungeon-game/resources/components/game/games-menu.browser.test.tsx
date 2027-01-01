/**
 * The list of the games with many of them, in a browser: it fills the page on every screen, moves with the focus
 * of a pad, a finger has room on it, and it draws only the faces near what is in sight.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { css, ref } from "remix/component";
import { render } from "remix/component/test";
import { afterEach, expect, test } from "vitest";
import { page } from "vitest/browser";

import type { Place } from "~/app/services/play/games";

import { DEFAULT_LOOK } from "~/app/services/game/look";
import { newProgress } from "~/app/services/game/start";
import { scrollMenu, steerMenu } from "~/app/services/play/focus";
import { PAD } from "~/app/services/play/input";
import { translatorFor } from "~/app/services/play/language";
import { fitPage } from "~/app/services/play/page";
import { EM, FONT_FAMILY, LINE, loadFont } from "~/resources/art/pixel-font";

import { GamesMenu } from "./games-menu";
import { px } from "./pixel-icon";

/** The screen the current test mounted, unmounted after it. */
let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
});

/** A number of games, each as new as the next. */
function gamesOf(count: number): Place[] {
	return Array.from({ length: count }, (_, index) => ({
		slot: index + 1,
		kept: { seed: index, look: DEFAULT_LOOK, progress: newProgress(), trip: null },
	}));
}

/** Opens the list on a page of a size. */
async function openList(
	count: number,
	{ height, isTouch = false, width }: { width: number; height: number; isTouch?: boolean },
) {
	await page.viewport(width, height);
	await loadFont();
	mounted = render(
		<div
			mix={[
				css({
					position: "fixed",
					inset: "0",
					fontFamily: `"${FONT_FAMILY}", monospace`,
					fontSize: px(EM),
					lineHeight: px(LINE.above + LINE.below),
					"& button": { font: "inherit" },
				}),
				ref((node: HTMLDivElement) => fitPage(node, isTouch)),
			]}
		>
			<GamesMenu
				id="games"
				t={translatorFor("es")}
				places={gamesOf(count)}
				last={1}
				purpose="play"
				isFull={false}
			/>
		</div>,
	);
	let dialog = mounted.container.querySelector("dialog")!;
	dialog.showModal();
	let list = dialog.querySelector<HTMLElement>("[data-games]")!;
	let faces = () => list.querySelectorAll("[data-face]").length;
	await expect.poll(faces).toBeGreaterThan(0);
	return { dialog, faces, list };
}

/** Whether an element is whole inside the part of the list in sight. */
function isInSight(element: Element, list: HTMLElement): boolean {
	let [box, room] = [element.getBoundingClientRect(), list.getBoundingClientRect()];
	return box.top >= room.top - 1 && box.bottom <= room.bottom + 1;
}

test.each([
	{ width: 320, height: 568, isTouch: true },
	{ width: 390, height: 844, isTouch: true },
	{ width: 844, height: 390, isTouch: true },
	{ width: 1024, height: 768, isTouch: true },
	{ width: 1280, height: 800 },
	{ width: 2560, height: 1080 },
])("fills a page of $width by $height, and only the list scrolls", async (size) => {
	let { dialog, list } = await openList(30, size);
	let box = dialog.getBoundingClientRect();

	expect(box.width).toBeGreaterThan(size.width * 0.9);
	expect(box.height).toBeGreaterThan(size.height - 2);
	expect(dialog.scrollHeight).toBeLessThanOrEqual(dialog.clientHeight + 1);
	expect(list.scrollWidth).toBeLessThanOrEqual(list.clientWidth);
	expect(list.scrollHeight).toBeGreaterThan(list.clientHeight);
	for (let button of dialog.querySelectorAll('button[value="new"], button[value="back"]')) {
		let { bottom, right } = button.getBoundingClientRect();
		expect(bottom).toBeLessThan(list.getBoundingClientRect().top + 1);
		expect(right).toBeLessThanOrEqual(size.width);
	}
	if (size.isTouch !== true) return;
	for (let button of dialog.querySelectorAll("button")) {
		let { height, width } = button.getBoundingClientRect();
		expect(Math.min(height, width)).toBeGreaterThanOrEqual(44);
	}
});

test("the pad goes down the whole list, which follows it, and back up to the new game", async () => {
	let { dialog, list } = await openList(30, { width: 390, height: 844 });
	let place = () => document.activeElement?.getAttribute("data-place");
	expect(place()).toBe("1");
	for (let step = 2; step <= 30; step++) {
		steerMenu(dialog, new Set([PAD.down]));
		expect(place()).toBe(String(step));
		expect(isInSight(document.activeElement!, list)).toBe(true);
	}
	steerMenu(dialog, new Set([PAD.right]));
	expect(document.activeElement?.getAttribute("data-erases")).toBe("30");
	steerMenu(dialog, new Set([PAD.left]));
	for (let step = 0; step < 30; step++) steerMenu(dialog, new Set([PAD.up]));
	expect(document.activeElement?.closest("[data-games]")).toBeNull();
	expect(document.activeElement?.getAttribute("name")).toBe("intent");
});

test("says that there is more below until the end is in sight", async () => {
	let { list } = await openList(30, { width: 1280, height: 800 });
	let more = list.querySelector<HTMLElement>("[data-more]")!;
	await expect.poll(() => more.hidden).toBe(false);

	list.scrollTo({ top: list.scrollHeight, behavior: "instant" });
	await expect.poll(() => more.hidden).toBe(true);
});

test("the right stick moves the list", async () => {
	let { dialog, list } = await openList(30, { width: 1280, height: 800 });
	scrollMenu(dialog, { axes: [0, 0, 0, 1], buttons: [] }, 1);
	expect(list.scrollTop).toBeGreaterThan(100);
});

test("draws the faces near what is in sight, and the rest as they come", async () => {
	let { faces, list } = await openList(50, { width: 390, height: 844 });
	let height = list.scrollHeight;
	expect(faces()).toBeLessThan(25);

	list.scrollTo({ top: list.scrollHeight, behavior: "instant" });
	let last = list.querySelector('[data-place="50"]')!;
	await expect.poll(() => last.querySelector("[data-face]")).not.toBeNull();
	expect(faces()).toBeLessThan(50);
	expect(list.scrollHeight).toBe(height);
});

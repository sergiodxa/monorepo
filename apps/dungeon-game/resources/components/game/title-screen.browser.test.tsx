/**
 * The first screen of the game: however many choices its menu has, they are all on the page, and one
 * more of them, as when there is an update, makes the menu grow upwards from the same lower edge.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { css, ref } from "remix/component";
import { render } from "remix/component/test";
import { afterEach, expect, test } from "vitest";
import { page } from "vitest/browser";

import { translatorFor } from "~/app/services/play/language";
import { fitPage } from "~/app/services/play/page";
import { EM, FONT_FAMILY, LINE, loadFont } from "~/resources/art/pixel-font";

import { px } from "./pixel-icon";
import { TitleScreen } from "./title-screen";

/** The screen the current test mounted, unmounted before the next one. */
let mounted: RenderResult | undefined;

/** Takes the screen out of the page. */
function clear(): void {
	mounted?.cleanup();
	mounted = undefined;
}

afterEach(clear);

/** Opens the screen with games to continue, and measures its menu and the line about the sound. */
async function measure(isBehind: boolean, isTouch: boolean) {
	clear();
	await loadFont();
	let t = translatorFor("es");
	mounted = render(
		<div
			mix={[
				css({
					position: "fixed",
					inset: "0",
					fontFamily: `"${FONT_FAMILY}", monospace`,
					fontSize: px(EM),
					lineHeight: px(LINE.above + LINE.below),
				}),
				ref((node: HTMLDivElement) => fitPage(node, isTouch)),
			]}
		>
			<TitleScreen
				id="title"
				t={t}
				figure={null}
				hasSave
				optionsId="options"
				hasGames
				silent={t(isTouch ? "title.silentTouch" : "title.silent")}
				version="1"
				isUpdated={false}
				isBehind={isBehind}
				updatesHref="/wiki"
				isTouch={isTouch}
			/>
		</div>,
	);
	let dialog = mounted.container.querySelector("dialog")!;
	dialog.showModal();
	await expect.poll(() => dialog.style.getPropertyValue("--foot")).not.toBe("");
	let buttons = [...dialog.querySelectorAll("button")];
	return {
		count: buttons.length,
		top: buttons[0]!.getBoundingClientRect().top,
		bottom: buttons.at(-1)!.getBoundingClientRect().bottom,
		sound: dialog.querySelector('p[role="status"]')!.getBoundingClientRect(),
	};
}

test.each([
	[1280, 800, false],
	[1440, 900, false],
	[1024, 640, false],
	[844, 390, true],
	[640, 320, true],
])("shows every choice on a page of %i by %i", async (width, height, isTouch) => {
	await page.viewport(width, height);
	let usual = await measure(false, isTouch);
	let behind = await measure(true, isTouch);
	expect([usual.count, behind.count]).toEqual([4, 5]);
	expect(behind.bottom).toBeCloseTo(usual.bottom, 0);
	expect(behind.top).toBeLessThan(usual.top);
	for (let { bottom, sound, top } of [usual, behind]) {
		expect(top).toBeGreaterThanOrEqual(0);
		expect(bottom).toBeLessThanOrEqual(height);
		expect(sound.top).toBeGreaterThanOrEqual(0);
		expect(sound.bottom).toBeLessThanOrEqual(height);
	}
});

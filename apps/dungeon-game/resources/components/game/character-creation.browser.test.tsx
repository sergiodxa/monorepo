/**
 * Creating a character on a phone held sideways: whatever part of the look is open and however short
 * the page, the choices that begin the game and leave the screen are in sight without scrolling.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { css, ref } from "remix/component";
import { render } from "remix/component/test";
import { afterEach, expect, test } from "vitest";
import { page } from "vitest/browser";

import { DEFAULT_LOOK } from "~/app/services/game/look";
import { translatorFor } from "~/app/services/play/language";
import { fitPage } from "~/app/services/play/page";
import { createWardrobe } from "~/resources/art/artwork";
import { EM, FONT_FAMILY, LINE, loadFont } from "~/resources/art/pixel-font";

import { CharacterCreation } from "./character-creation";
import { LOOK_PARTS } from "./look-editor";
import { px } from "./pixel-icon";

/** The screen the current test mounted, unmounted after it. */
let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
});

/** Opens the screen as a phone shows it, in the game's letters and with its rows tall enough for a finger. */
async function openCreation(): Promise<HTMLDialogElement> {
	await loadFont();
	let wardrobe = await createWardrobe(DEFAULT_LOOK);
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
				ref((node: HTMLDivElement) => fitPage(node, true)),
			]}
		>
			<CharacterCreation
				id="creation"
				t={translatorFor("es")}
				look={DEFAULT_LOOK}
				facing={null}
				hasPast
				wardrobe={wardrobe}
			/>
		</div>,
	);
	let dialog = mounted.container.querySelector("dialog")!;
	dialog.showModal();
	return dialog;
}

test.each([
	[844, 390],
	[750, 342],
	[667, 331],
	[640, 320],
])("begins the game without scrolling on a page of %i by %i", async (width, height) => {
	await page.viewport(width, height);
	let dialog = await openCreation();
	for (let part of LOOK_PARTS) {
		dialog.querySelector<HTMLInputElement>(`input[name="section"][value="${part}"]`)!.click();
		await expect
			.poll(() => dialog.querySelector(`input[name="section"]:checked`))
			.toHaveProperty("value", part);
		expect(dialog.scrollHeight).toBe(dialog.clientHeight);
		for (let intent of ["shuffle", "restore", "begin", "back"]) {
			let box = dialog.querySelector(`button[value="${intent}"]`)!.getBoundingClientRect();
			expect(box.height).toBeGreaterThanOrEqual(44);
			expect(box.bottom).toBeLessThanOrEqual(height);
			expect(box.right).toBeLessThanOrEqual(width);
		}
	}
});

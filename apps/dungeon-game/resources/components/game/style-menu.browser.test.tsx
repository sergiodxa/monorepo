/**
 * The choice of a god on every page it has to fit in: each style is whole with nothing to scroll, in
 * every language, and the keys of a menu go through the row.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { css, on, ref } from "remix/component";
import { render } from "remix/component/test";
import { afterEach, describe, expect, test } from "vitest";
import { page } from "vitest/browser";

import type { GodId } from "~/app/services/game/types";
import type { Language } from "~/app/services/play/language";

import { STYLE_ORDER } from "~/app/services/game/fighting-styles";
import { steerMenuWithKey } from "~/app/services/play/focus";
import { translatorFor } from "~/app/services/play/language";
import { fitPage } from "~/app/services/play/page";
import { EM, FONT_FAMILY, LINE, loadFont } from "~/resources/art/pixel-font";

import { px } from "./pixel-icon";
import { StyleMenu } from "./style-menu";

/** The window the current test mounted, unmounted after it. */
let mounted: RenderResult | undefined;

/** The answers the page got from the menu, in order. */
let answers: string[] = [];

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	answers = [];
});

/** Opens a style on the page. */
async function open(
	god: GodId,
	{ hasChance, language, isTouch }: { hasChance?: boolean; language: Language; isTouch: boolean },
): Promise<HTMLDialogElement> {
	await loadFont();
	mounted?.cleanup();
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
				on("click", ({ target }) => {
					let button = target instanceof Element ? target.closest("button") : null;
					if (button !== null) answers.push(button.value);
				}),
			]}
		>
			<StyleMenu
				id="menu"
				t={translatorFor(language)}
				god={god}
				artwork={null}
				pictures={null}
				hasChance={hasChance}
			/>
		</div>,
	);
	let dialog = document.querySelector("dialog")!;
	dialog.showModal();
	await document.fonts.ready;
	return dialog;
}

describe.each([
	{ width: 1512, height: 944, isTouch: false },
	{ width: 1440, height: 900, isTouch: false },
	{ width: 1280, height: 800, isTouch: false },
	{ width: 390, height: 844, isTouch: true },
	{ width: 844, height: 390, isTouch: true },
])("on a page of $width by $height", ({ height, isTouch, width }) => {
	test.each([
		["en", false],
		["es", false],
		["en", true],
		["es", true],
	] as const)("every style is whole in %s, with chance: %s", async (language, hasChance) => {
		await page.viewport(width, height);
		let arrows = new Set<number>();
		for (let god of STYLE_ORDER) {
			let dialog = await open(god, { hasChance, language, isTouch });
			expect(dialog.scrollHeight, god).toBeLessThanOrEqual(dialog.clientHeight);
			let title = dialog.querySelector("h2")!;
			expect(title.scrollWidth, god).toBeLessThanOrEqual(title.clientWidth);
			for (let part of dialog.querySelectorAll("h2, p, li, dd, button")) {
				let box = part.getBoundingClientRect();
				expect(box.top, `${god}: ${part.textContent}`).toBeGreaterThanOrEqual(0);
				expect(box.bottom, `${god}: ${part.textContent}`).toBeLessThanOrEqual(height);
				expect(box.left, `${god}: ${part.textContent}`).toBeGreaterThanOrEqual(0);
				expect(box.right, `${god}: ${part.textContent}`).toBeLessThanOrEqual(width);
			}
			arrows.add(dialog.querySelector("[data-beside]")!.getBoundingClientRect().top);
		}
		expect(arrows.size, "places of the arrows").toBe(1);
	});
});

test("left and right go along the row from any button, and up and down never land on the arrows", async () => {
	await page.viewport(1280, 800);
	let dialog = await open("tyr", { language: "en", isTouch: false });
	let choose = dialog.querySelector<HTMLButtonElement>('button[value="style-ask"]')!;
	choose.focus();
	steerMenuWithKey(dialog, "ArrowRight");
	steerMenuWithKey(dialog, "ArrowLeft");

	expect(answers).toEqual(["style-next", "style-last"]);
	expect(document.activeElement).toBe(choose);
	for (let code of ["ArrowUp", "ArrowDown", "ArrowDown", "ArrowUp"]) {
		steerMenuWithKey(dialog, code);
		expect(document.activeElement?.matches("[data-beside]")).toBe(false);
	}
});

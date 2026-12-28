/**
 * The menus of the pause with the most to tell, on the pages of a laptop and of a monitor: they fit whole, with
 * their longest texts, whatever the player holds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "remix/component";
import type { RenderResult } from "remix/component/test";

import { css, ref } from "remix/component";
import { render } from "remix/component/test";
import { afterEach, describe, expect, test } from "vitest";
import { page } from "vitest/browser";

import type { SpellId } from "~/app/services/game/magic/spells";

import { newProgress } from "~/app/services/game/engine";
import { noMagic } from "~/app/services/game/magic/progress";
import { SPELLBOOK, SPELLS } from "~/app/services/game/magic/spells";
import { translatorFor } from "~/app/services/play/language";
import { nextText, spellName } from "~/app/services/play/magic-texts";
import { DEFAULT_OPTIONS } from "~/app/services/play/options";
import { fitPage } from "~/app/services/play/page";
import { EM, FONT_FAMILY, LINE, loadFont } from "~/resources/art/pixel-font";

import { LibraryMenu } from "./library-menu";
import { OptionsMenu } from "./options-menu";
import { px } from "./pixel-icon";
import { SpellsMenu } from "./spells-menu";

/** The window the current test mounted, unmounted after it. */
let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
});

/** Opens a menu on the page and answers how much of it is out of sight, down or to a side. */
async function hiddenOf(menu: RemixNode): Promise<number> {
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
					"& :is(h2, button)": { font: "inherit" },
				}),
				ref((node: HTMLDivElement) => fitPage(node, false)),
			]}
		>
			{menu}
		</div>,
	);
	let dialog = document.querySelector("dialog")!;
	dialog.showModal();
	await document.fonts.ready;
	let board = dialog.querySelector("[data-grid]");
	let aside = board === null ? 0 : board.scrollWidth - board.clientWidth;
	return Math.max(0, dialog.scrollHeight - dialog.clientHeight, aside);
}

describe.each([
	[1512, 944],
	[1440, 789],
	[1280, 720],
	[1920, 1080],
])("on a page of %i by %i", (width, height) => {
	test.each(["en", "es"] as const)("the library fits in %s", async (locale) => {
		await page.viewport(width, height);
		let t = translatorFor(locale);
		let progress = newProgress();
		progress.library.got = SPELLS.map((spell) => ({ spell, from: { kind: "shop" } }));
		let says = t("belongings.library.greeting");
		let heights = new Set<number>();
		for (let spell of [null, ...SPELLS]) {
			let menu = (
				<LibraryMenu
					id="library"
					t={t}
					progress={progress}
					says={says}
					branch={spell === null ? "fire" : SPELLBOOK[spell].element}
					spell={spell}
					device="keyboard"
				/>
			);
			expect(await hiddenOf(menu), String(spell)).toBe(0);
			heights.add(document.querySelector("dialog")!.clientHeight);
		}
		expect(heights.size, "it stays as tall whatever book the pointer is on").toBe(1);
	});

	test.each(["en", "es"] as const)("the spells fit in %s, longest texts first", async (locale) => {
		await page.viewport(width, height);
		let t = translatorFor(locale);
		let lengthOf = (spell: SpellId) =>
			nextText(t, { spell, level: 1, uses: 0 }).length + spellName(t, spell).length;
		let longest = [...SPELLS].sort((one, other) => lengthOf(other) - lengthOf(one)).slice(0, 2);
		let magic = noMagic();
		magic.slots = [...longest, "healing" as const].map((spell) => ({ spell, level: 1, uses: 0 }));
		for (let device of ["keyboard", "gamepad"] as const) {
			let menu = <SpellsMenu id="menu" t={t} device={device} magic={magic} mends />;
			expect(await hiddenOf(menu), device).toBe(0);
		}
	});

	test.each(["en", "es"] as const)(
		"the options fit in %s with a gamepad or keys",
		async (locale) => {
			await page.viewport(width, height);
			for (let device of ["keyboard", "gamepad"] as const) {
				let menu = (
					<OptionsMenu
						id="menu"
						t={translatorFor(locale)}
						device={device}
						options={DEFAULT_OPTIONS}
						language={locale}
						vibration={device === "gamepad" ? true : null}
						fullScreenWay="switch"
						isFullScreen
						isRefused={false}
						installId="install"
					/>
				);
				expect(await hiddenOf(menu), device).toBe(0);
			}
		},
	);
});

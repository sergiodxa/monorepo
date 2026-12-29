/**
 * The pause in the game's own letters, on pages as short as it is laid out for: everything in it is in
 * sight at once, and the right stick moves it on a page where it cannot be.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { css, ref } from "remix/component";
import { render } from "remix/component/test";
import { afterEach, expect, test } from "vitest";
import { page } from "vitest/browser";

import type { FoeSpecies } from "~/app/services/game/types";

import { newProgress } from "~/app/services/game/start";
import { SPECIES } from "~/app/services/game/types";
import { scrollMenu } from "~/app/services/play/focus";
import { translatorFor } from "~/app/services/play/language";
import { fitPage } from "~/app/services/play/page";
import { EM, FONT_FAMILY, LINE, loadFont } from "~/resources/art/pixel-font";

import { PauseMenu } from "./pause-menu";
import { px } from "./pixel-icon";

/** The window the current test mounted, unmounted after it. */
let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
});

/** Opens the pause with every choice it can have, a job with a long name and large numbers. */
async function openPause(locale: "en" | "es"): Promise<HTMLDialogElement> {
	await loadFont();
	let t = translatorFor(locale);
	let nameOf = (species: FoeSpecies) => t(`economy.species.${species}.many`);
	let longest = [...SPECIES].sort((a, b) => nameOf(b).length - nameOf(a).length)[0]!;
	let progress = Object.assign(newProgress(), {
		day: 365,
		coins: 12_345_678,
		crystals: 1_234_567,
		deepest: 100,
		god: "hephaestus",
	});
	progress.cheats.used = true;
	progress.jobs.taken = {
		id: "job",
		goal: { kind: "hunt", species: longest, count: 12 },
		pay: 100,
		done: 3,
		due: 372,
	};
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
				ref((node: HTMLDivElement) => fitPage(node, false)),
			]}
		>
			<PauseMenu
				id="pause"
				t={t}
				progress={progress}
				isTouch={false}
				muted
				pictures={null}
				growthId="growth"
				optionsId="options"
				jobsId="jobs"
				journalId="journal"
				spellsId="spells"
				lettersId="letters"
				cheatsId="cheats"
				leaveId="leave"
				saved="failed"
				hasMap
			/>
		</div>,
	);
	let dialog = mounted.container.querySelector("dialog")!;
	dialog.showModal();
	return dialog;
}

test.each([
	["the smallest page it is laid out for", 640, 480],
	["a window", 1000, 760],
	["a desktop", 1280, 800],
	["a wide and short window", 1440, 700],
])("shows everything at once on %s", async (_, width, height) => {
	await page.viewport(width, height);
	for (let locale of ["en", "es"] as const) {
		let dialog = await openPause(locale);
		let box = dialog.getBoundingClientRect();
		expect(dialog.scrollHeight).toBeLessThanOrEqual(dialog.clientHeight + 1);
		expect(dialog.scrollWidth).toBeLessThanOrEqual(dialog.clientWidth + 1);
		expect(box.top).toBeGreaterThanOrEqual(0);
		expect(box.right).toBeLessThanOrEqual(width);
		for (let told of dialog.querySelectorAll("dd")) {
			let edge = told.closest("dl")!.getBoundingClientRect().right;
			expect(told.getBoundingClientRect().right).toBeLessThanOrEqual(edge + 1);
		}
		mounted?.cleanup();
	}
});

test("the right stick moves it on a page too short for it, and stops at the end", async () => {
	await page.viewport(400, 420);
	let dialog = await openPause("es");
	let lean = (y: number) => ({ axes: [0, 0, 0, y], buttons: [] });
	expect(dialog.scrollHeight).toBeGreaterThan(dialog.clientHeight + 1);

	scrollMenu(dialog, lean(0.1), 1);
	expect(dialog.scrollTop).toBe(0);
	for (let step = 0; step < 20; step++) scrollMenu(dialog, lean(1), 0.5);
	expect(dialog.scrollTop + dialog.clientHeight).toBeGreaterThanOrEqual(dialog.scrollHeight - 1);
	scrollMenu(dialog, lean(-1), 60);
	expect(dialog.scrollTop).toBe(0);
});

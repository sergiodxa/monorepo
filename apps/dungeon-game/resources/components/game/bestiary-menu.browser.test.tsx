/**
 * The bestiary in the game's own letters: every kind has its drawing or only its shape, nothing goes out of
 * its window on a desktop or on a phone held each way, and the page has room of its own on the upright one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import RESET from "@sdxc/ui/reset.css?inline";
import { css, ref } from "remix/component";
import { render } from "remix/component/test";
import { afterEach, expect, test, vi } from "vitest";
import { page } from "vitest/browser";

import type { GuidePart } from "~/app/services/play/field-guide";

import { askFor, meetSpecies, noteFallen } from "~/app/services/game/bestiary/state";
import { newProgress } from "~/app/services/game/start";
import { SPECIES } from "~/app/services/game/types";
import {
	bestiaryCount,
	bestiaryGroups,
	kindPage,
	namedEntries,
} from "~/app/services/play/bestiary-words";
import { scrollMenu, steerMenu } from "~/app/services/play/focus";
import { PAD } from "~/app/services/play/input";
import { translatorFor } from "~/app/services/play/language";
import { fitPage } from "~/app/services/play/page";
import { EM, FONT_FAMILY, LINE, loadFont } from "~/resources/art/pixel-font";

import { BestiaryMenu } from "./bestiary-menu";
import { px } from "./pixel-icon";

/** The window the current test mounted, unmounted after it. */
let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
});

/** Opens the bestiary of a playthrough that met skeletons and was asked for wolves. */
async function openBestiary(part: GuidePart, isTouch: boolean): Promise<HTMLDialogElement> {
	await loadFont();
	let t = translatorFor("es");
	let progress = Object.assign(newProgress(), { deepest: 12 });
	Object.assign(meetSpecies(progress.bestiary, "skeleton", 3), { beaten: 30 });
	askFor(progress.bestiary, "wolf");
	let told = { species: "skeleton", by: "neighbor-6", day: 1 } as const;
	progress.bestiary.told = [
		{ ...told, claim: { kind: "resists", damage: "darkness" }, standing: "rumor" },
		{ ...told, claim: { kind: "weak", damage: "lightning" }, standing: "wrong" },
	];
	noteFallen(progress.bestiary, {
		kind: "wanted",
		name: "Un nombre tan largo como los de la gente del pueblo",
		species: "hydra",
		floor: 40,
		wins: 12,
		day: 340,
	});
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
			<BestiaryMenu
				id="bestiary"
				t={t}
				part={part}
				count={bestiaryCount(progress)}
				groups={bestiaryGroups(t, 7, progress)}
				named={namedEntries(t, progress, 7)}
				page={kindPage(t, 7, progress, "skeleton")}
			/>
		</div>,
	);
	let dialog = mounted.container.querySelector("dialog")!;
	dialog.showModal();
	return dialog;
}

/** The colors a drawing uses. */
function colorsOf(button: Element): Set<string> {
	let canvas = button.querySelector("canvas")!;
	let { data } = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height);
	let colors = new Set<string>();
	for (let i = 0; i < data.length; i += 4) {
		if (data[i + 3] !== 0) colors.add(data.slice(i, i + 3).join());
	}
	return colors;
}

test("shows the known in their colors and everyone else as one dark shape", async () => {
	await page.viewport(1280, 800);
	let dialog = await openBestiary("kinds", false);
	let places = [...dialog.querySelectorAll("[data-species]")];
	expect(places.length).toBe(SPECIES.length - 1);
	await vi.waitFor(
		() => {
			for (let place of places) expect(colorsOf(place).size).toBeGreaterThan(0);
		},
		{ timeout: 30_000 },
	);
	for (let place of places) {
		let isKnown = ["skeleton", "wolf"].includes((place as HTMLElement).dataset["species"]!);
		if (isKnown) expect(colorsOf(place).size).toBeGreaterThan(3);
		else {
			expect(colorsOf(place).size).toBe(1);
			expect(place.getAttribute("aria-label")).toBe("???");
		}
	}
	expect(document.activeElement).toBe(dialog.querySelector('[data-species="skeleton"]'));
}, 45_000);

test.each([
	["a desktop", 1280, 800, false],
	["a phone held upright", 390, 844, true],
	["a phone held sideways", 844, 390, true],
])("keeps everything inside the window on %s", async (_, width, height, isTouch) => {
	await page.viewport(width, height);
	for (let part of ["kinds", "named"] as const) {
		let dialog = await openBestiary(part, isTouch);
		let box = dialog.getBoundingClientRect();
		expect(box.left).toBeGreaterThanOrEqual(0);
		expect(box.right).toBeLessThanOrEqual(width);
		expect(dialog.scrollHeight).toBeLessThanOrEqual(dialog.clientHeight + 1);
		for (let button of dialog.querySelectorAll("button")) {
			let { left, right } = button.getBoundingClientRect();
			expect(left).toBeGreaterThanOrEqual(box.left);
			expect(right).toBeLessThanOrEqual(box.right);
			expect(button.scrollWidth).toBeLessThanOrEqual(button.clientWidth + 1);
		}
		let beaten = [...dialog.querySelectorAll("p")].find(
			(one) => one.textContent === "Victorias: 30",
		);
		if (part === "kinds") expect(beaten!.checkVisibility()).toBe(width > height);
		mounted?.cleanup();
	}
});

test("the border of the chosen kind of the first column is whole", async () => {
	await page.viewport(1180, 820);
	let sheet = document.createElement("style");
	sheet.textContent = RESET;
	document.head.appendChild(sheet);
	try {
		let dialog = await openBestiary("kinds", true);
		let list = dialog.querySelector("[data-grid]")!;
		let place = list.querySelector<HTMLElement>("[data-species]")!;
		place.focus({ focusVisible: true } as FocusOptions);
		expect(place.matches(":focus-visible")).toBe(true);
		let { outlineOffset, outlineWidth } = getComputedStyle(place);
		let border = Number.parseFloat(outlineWidth) + Number.parseFloat(outlineOffset);
		expect(border).toBeGreaterThan(0);
		let { left } = place.getBoundingClientRect();
		expect(left - border).toBeGreaterThanOrEqual(list.getBoundingClientRect().left);
	} finally {
		sheet.remove();
	}
});

test("a gamepad goes through the list by its rows and down to the way out", async () => {
	await page.viewport(1280, 800);
	let dialog = await openBestiary("kinds", false);
	let at = () => document.activeElement as HTMLElement;
	let start = at().getBoundingClientRect();
	steerMenu(dialog, new Set([PAD.right]));
	expect(at().getBoundingClientRect().top).toBe(start.top);
	expect(at().getBoundingClientRect().left).toBeGreaterThan(start.left);
	steerMenu(dialog, new Set([PAD.left]));
	steerMenu(dialog, new Set([PAD.down]));
	expect(at().getBoundingClientRect().left).toBe(start.left);
	for (let i = 0; i < 200 && at().getAttribute("value") !== "back"; i++) {
		steerMenu(dialog, new Set([PAD.down]));
	}
	expect(at().getAttribute("value")).toBe("back");
	for (let i = 0; i < 200 && at().getAttribute("name") !== "section"; i++) {
		steerMenu(dialog, new Set([PAD.up]));
	}
	expect(at().getAttribute("name")).toBe("section");
});

test("a gamepad goes down through the whole list before it leaves it, and its right stick moves it", async () => {
	await page.viewport(1280, 700);
	let dialog = await openBestiary("kinds", false);
	let at = () => document.activeElement as HTMLElement;
	let kinds = [...dialog.querySelectorAll<HTMLElement>("[data-species]")];
	for (let i = 0; i < 200 && at().getAttribute("value") !== "back"; i++) {
		let before = at();
		steerMenu(dialog, new Set([PAD.down]));
		if (at().getAttribute("value") === "back") {
			let { bottom } = before.getBoundingClientRect();
			let below = kinds.filter((kind) => kind.getBoundingClientRect().top >= bottom);
			expect(below).toEqual([]);
		}
	}
	expect(at().getAttribute("value")).toBe("back");

	let list = kinds[0]!.parentElement!;
	while (list.scrollHeight <= list.clientHeight + 1) list = list.parentElement!;
	let end = list.scrollTop;
	expect(end).toBeGreaterThan(0);
	dialog.querySelector("[data-page]")!.replaceChildren();
	scrollMenu(dialog, { axes: [0, 0, 0, -1], buttons: [] }, 0.2);
	expect(list.scrollTop).toBeLessThan(end);
});

test("the right stick reads a page longer than its place while the pointer stays in the list", async () => {
	await page.viewport(1000, 620);
	let dialog = await openBestiary("kinds", false);
	let words = dialog.querySelector("[data-page]")!;
	let pointed = document.activeElement;
	expect(words.scrollHeight).toBeGreaterThan(words.clientHeight + 1);

	scrollMenu(dialog, { axes: [0, 0, 0, 1], buttons: [] }, 5);
	expect(words.scrollTop + words.clientHeight).toBeGreaterThanOrEqual(words.scrollHeight - 1);
	expect(document.activeElement).toBe(pointed);
});

test("a gamepad skips what a closed page of a menu holds", () => {
	mounted = render(
		<dialog>
			<details>
				<summary>One</summary>
				<button type="button">Inside</button>
			</details>
			<button type="button">After</button>
		</dialog>,
	);
	let dialog = mounted.container.querySelector("dialog")!;
	dialog.showModal();
	let details = dialog.querySelector("details")!;
	let stops = () => {
		details.querySelector("summary")!.focus();
		steerMenu(dialog, new Set([PAD.down]));
		return document.activeElement!.textContent;
	};
	expect(stops()).toBe("After");
	details.open = true;
	expect(stops()).toBe("Inside");
});

test("a rumor says it is one, and one found wrong is struck out under whoever told it", async () => {
	await page.viewport(1280, 800);
	let dialog = await openBestiary("kinds", false);
	let lines = [...dialog.querySelectorAll("[data-page] li")].map((line) => line.textContent);
	expect(lines).toContain("Rumor de Flora: resiste la oscuridad");
	expect(lines).toContain("Flora se equivocaba: no soporta el rayo");
	expect(dialog.querySelector("[data-page] s")!.textContent).toBe("no soporta el rayo");
});

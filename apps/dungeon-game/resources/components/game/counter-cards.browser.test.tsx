/**
 * The cards of a counter on every page the game is played on: none covers another or leaves the page, the
 * detail tells all of what is never sold, and the arrows, the way back and a finger get around them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";
import type { RenderResult } from "remix/component/test";

import { css, on, ref } from "remix/component";
import { render } from "remix/component/test";
import { afterEach, describe, expect, test } from "vitest";
import { page } from "vitest/browser";

import type { Progress, TradeId } from "~/app/services/game/types";
import type { Play } from "~/app/services/play/play";

import { plainShield, plainWeapon } from "~/app/services/game/gear";
import { DEFAULT_LOOK } from "~/app/services/game/look";
import { makeSetPiece } from "~/app/services/game/loot";
import { Browsing } from "~/app/services/play/economy/browsing";
import { steerMenu } from "~/app/services/play/focus";
import { PAD } from "~/app/services/play/input";
import { translatorFor } from "~/app/services/play/language";
import { fitPage } from "~/app/services/play/page";
import { countersOf } from "~/app/services/play/trade-offers";
import { readyProgress } from "~/app/test/game";
import { pieceNamed } from "~/app/test/named";
import { EM, FONT_FAMILY, LINE, loadFont } from "~/resources/art/pixel-font";

import { px } from "./pixel-icon";
import { TradeMenu } from "./trade-menu";

/** The pages the game is played on, and whether a finger plays there. */
const PAGES = [
	["a computer", 1280, 720, false],
	["an old square screen", 1024, 768, false],
	["an iPad", 1180, 820, true],
	["an iPhone held sideways", 844, 390, true],
	["a small phone held sideways", 667, 375, true],
	["an iPhone", 390, 844, true],
	["a small phone", 375, 667, true],
] as const;

/** The counter the current test mounted, unmounted after it. */
let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
});

/** A character with a full bag, which has what nobody buys and a sword of a set. */
function traveler(): Progress {
	let progress = readyProgress();
	progress.coins = 900;
	progress.crystals = 12;
	progress.economy.guildDebt = 40;
	progress.belt.potions = 2;
	progress.bag.items = [
		plainShield("one", "iron"),
		plainWeapon("two", "steel", "short-sword"),
		plainShield("three", "wood"),
		pieceNamed("mjolnir"),
		makeSetPiece(1, "tiamat-head", 20),
		makeSetPiece(1, "tiamat-hand", 20),
	];
	return progress;
}

namespace CounterStage {
	export interface Props {
		building: TradeId;
		section: string;
		locale: "en" | "es";
		isTouch: boolean;
		/** Gets the way around the counter once it is up. */
		onReady: (browsing: Browsing) => void;
	}
}

/** A counter with real offers whose bar and parts answer the pointer as they do in the game. */
function CounterStage(handle: Handle<CounterStage.Props>) {
	let play = {
		update: () => handle.update(),
		sounds: { play: () => {} },
	} as unknown as Play;
	let browsing = new Browsing(play, handle.props.section, () => {});
	handle.props.onReady(browsing);
	return () => {
		let { building, isTouch, locale } = handle.props;
		let t = translatorFor(locale);
		let sections = countersOf(building, {
			t,
			seed: 1,
			progress: traveler(),
			look: DEFAULT_LOOK,
			color: null,
		});
		return (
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
					on("focusin", ({ target }) => {
						if (target instanceof HTMLButtonElement) browsing.follow(target);
					}),
					on("click", ({ target }) => {
						let button = target instanceof Element ? target.closest("button") : null;
						if (button?.value === "counter-part") void browsing.enter(button.dataset.part ?? "");
						if (button?.dataset.marks !== undefined) browsing.toggle(button.value.slice(6));
					}),
				]}
			>
				<TradeMenu
					id="counter"
					t={t}
					keeper="Bruno"
					says={locale === "es" ? "A ver qué me trajiste. Se nota." : "Let me see. It shows."}
					standing={locale === "es" ? "Más barato: tenés buen nombre" : "Cheaper: a good name"}
					coins={900}
					crystals={building === "guild" ? 12 : undefined}
					sections={sections}
					section={browsing.section}
					isInside={browsing.isInside}
					marks={browsing.marks}
				/>
			</div>
		);
	};
}

/** Opens a counter as the game does, with the pointer on the bar. */
async function openCounter(
	building: TradeId,
	section: string,
	{ isTouch = false, locale = "es" }: { isTouch?: boolean; locale?: "en" | "es" } = {},
): Promise<{ browsing: Browsing; dialog: HTMLDialogElement }> {
	await loadFont();
	mounted?.cleanup();
	let browsing: Browsing | undefined;
	mounted = render(
		<CounterStage
			building={building}
			section={section}
			locale={locale}
			isTouch={isTouch}
			onReady={(one) => (browsing = one)}
		/>,
	);
	let dialog = mounted.container.querySelector("dialog")!;
	dialog.showModal();
	await document.fonts.ready;
	return { browsing: browsing!, dialog };
}

/** Lets what the last press changed reach the page. */
async function settle(): Promise<void> {
	await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
}

/** Presses some buttons of the gamepad one after the other, as the arrow keys do too. */
async function press(dialog: HTMLElement, ...buttons: number[]): Promise<string> {
	for (let button of buttons) {
		steerMenu(dialog, new Set([button]));
		await settle();
	}
	let control = document.activeElement as HTMLButtonElement;
	return control.dataset.part ?? control.value;
}

/** The detail in sight. */
function shownFoot(dialog: HTMLElement): HTMLElement[] {
	return [...dialog.querySelectorAll<HTMLElement>("[data-foot]")].filter(
		(foot) => getComputedStyle(foot).visibility === "visible" && foot.offsetParent !== null,
	);
}

/** Whether two boxes share more than a pixel. */
function isOver(one: DOMRect, other: DOMRect): boolean {
	let aside = Math.min(one.right, other.right) - Math.max(one.left, other.left);
	let down = Math.min(one.bottom, other.bottom) - Math.max(one.top, other.top);
	return aside > 1 && down > 1;
}

describe.each(PAGES)("a counter on %s", (_, width, height, isTouch) => {
	test.each(["en", "es"] as const)(
		"keeps its cards apart and on the page in %s",
		async (locale) => {
			await page.viewport(width, height);
			for (let [building, section] of [
				["shop", "sale"],
				["smith", "repair"],
				["guild", "jobs"],
			] as const) {
				let { browsing, dialog } = await openCounter(building, section, { isTouch, locale });
				for (let isInside of [false, true]) {
					if (isInside) await browsing.enter(section);
					await settle();
					expect(dialog.scrollWidth).toBeLessThanOrEqual(dialog.clientWidth);
					let bar = dialog.querySelector("nav")!.getBoundingClientRect();
					let list = dialog.querySelector("section")!.getBoundingClientRect();
					let feet = shownFoot(dialog).map((foot) => foot.getBoundingClientRect());
					let cards = [bar, list, ...feet].filter((box) => box.width > 0);
					for (let [index, card] of cards.entries()) {
						expect(card.left).toBeGreaterThanOrEqual(0);
						expect(card.right).toBeLessThanOrEqual(width);
						expect(card.bottom).toBeLessThanOrEqual(height);
						for (let other of cards.slice(index + 1)) expect(isOver(card, other)).toBe(false);
					}
				}
			}
		},
	);

	test("tells all about what nobody buys", async () => {
		await page.viewport(width, height);
		let { browsing, dialog } = await openCounter("smith", "sale", { isTouch });
		await browsing.enter("sale");
		let kept = [...dialog.querySelectorAll<HTMLElement>("[data-offer][aria-disabled]")];
		expect(kept).toHaveLength(3);
		for (let slot of kept) {
			slot.focus();
			await settle();
			let [foot] = shownFoot(dialog);
			expect(slot.getAttribute("aria-label")).toContain("No se vende");
			expect(foot!.scrollHeight, foot!.textContent).toBeLessThanOrEqual(foot!.clientHeight + 1);
		}
	});
});

describe("the way around", () => {
	test("the bar brings each part in sight, and the way right goes to its first thing", async () => {
		await page.viewport(1280, 720);
		let { browsing, dialog } = await openCounter("smith", "repair");
		dialog.querySelector<HTMLElement>("[data-part=repair]")!.focus();

		expect(await press(dialog, PAD.down, PAD.down)).toBe("sale");
		expect(browsing.section).toBe("sale");
		expect(browsing.isInside).toBe(false);
		expect(shownFoot(dialog)).toHaveLength(1);

		expect(await press(dialog, PAD.right)).toBe("trade:sell:one");
		expect(browsing.isInside).toBe(true);
		expect(browsing.stepOut()).toBe(true);
		await settle();
		expect((document.activeElement as HTMLElement).dataset.part).toBe("sale");
		expect(browsing.stepOut()).toBe(false);
	});

	test("the button that sells is reached once something is marked, and says the total", async () => {
		await page.viewport(1280, 720);
		let { dialog } = await openCounter("smith", "sale");
		dialog.querySelector<HTMLElement>("[data-part=sale]")!.focus();

		expect(await press(dialog, PAD.right, PAD.down)).toMatch(/^trade:/);
		dialog.querySelector<HTMLElement>("[data-offer]")!.focus();
		await press(dialog, PAD.cross, PAD.right, PAD.cross);
		expect(dialog.querySelectorAll("[aria-pressed=true]")).toHaveLength(2);
		expect(await press(dialog, PAD.down)).toBe("counter-sell");
		expect(document.activeElement!.textContent).toMatch(/Vender 2 cosas por \d+/);
		expect(shownFoot(dialog)[0]!.textContent).toContain("Todo por");
	});

	test("what nobody buys takes no mark", async () => {
		await page.viewport(1280, 720);
		let { browsing, dialog } = await openCounter("smith", "sale");
		await browsing.enter("sale");
		for (let slot of dialog.querySelectorAll<HTMLElement>("[data-offer][aria-disabled]")) {
			slot.click();
		}
		await settle();
		expect(browsing.marks.size).toBe(0);
	});

	test("the padlock goes over the drawing of what nobody buys", async () => {
		await page.viewport(1280, 720);
		let { browsing, dialog } = await openCounter("smith", "sale");
		await browsing.enter("sale");
		let slot = dialog.querySelector<HTMLElement>("[data-offer][aria-disabled]")!;
		let [face, lock] = slot.children as unknown as [HTMLElement, HTMLElement];
		expect(Number(getComputedStyle(face).opacity)).toBeLessThan(1);
		expect(getComputedStyle(lock).position).toBe("relative");
	});

	test("on a phone held upright the bar gives its place to the part, and comes back", async () => {
		await page.viewport(390, 844);
		let { browsing, dialog } = await openCounter("shop", "shop", { isTouch: true });
		let bar = dialog.querySelector("nav")!;
		let list = dialog.querySelector("section")!;
		expect([bar.offsetParent === null, list.offsetParent === null]).toEqual([false, true]);

		await browsing.enter("shop");
		await settle();
		expect([bar.offsetParent === null, list.offsetParent === null]).toEqual([true, false]);
		expect(dialog.querySelector<HTMLElement>("[data-back] button")!.offsetParent).not.toBeNull();
	});
});

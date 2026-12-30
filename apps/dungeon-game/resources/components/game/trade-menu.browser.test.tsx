/**
 * The list of a counter in the game's own letters: a name as long as the longest favor stays apart from
 * its price and inside its own line, on a desktop and on a phone held each way.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { css, ref } from "remix/component";
import { render } from "remix/component/test";
import { afterEach, expect, test } from "vitest";
import { page } from "vitest/browser";

import type { Offer } from "~/app/services/play/trade-offers";

import { translatorFor } from "~/app/services/play/language";
import { fitPage } from "~/app/services/play/page";
import { EM, FONT_FAMILY, LINE, loadFont } from "~/resources/art/pixel-font";

import { px } from "./pixel-icon";
import { TradeMenu } from "./trade-menu";

/** The counter the current test mounted, unmounted after it. */
let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
});

/** Offers from a short name to one that needs several lines, with a price of every length. */
const OFFERS: ReadonlyArray<Offer> = [
	{ id: "short", name: "Traer 5 cristales", pays: 20 },
	{ id: "favor", name: "Ragnar te pide un favor: Cazar 7 gigantes de cenizas", pays: 1255 },
	{
		id: "mark",
		name: "Una espada larga de acero ancestral de los gigantes",
		price: null,
		mark: "Mañana",
	},
	{ id: "dear", name: "Una espada larga de acero ancestral de los gigantes", price: 125_500 },
].map((offer) => ({ price: 0, note: "Una nota.", reason: null, ...offer }));

/** Opens the counter as the game shows it, in its letters and with rows tall enough for a finger if one plays. */
async function openCounter(isTouch: boolean): Promise<HTMLDialogElement> {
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
			<TradeMenu
				id="counter"
				t={translatorFor("es")}
				keeper="Evaristo"
				says="Hola."
				standing={null}
				coins={900}
				sections={[{ id: "jobs", name: "Trabajos", offers: [...OFFERS] }]}
				section="jobs"
				isInside
				marks={new Set()}
			/>
		</div>,
	);
	let dialog = mounted.container.querySelector("dialog")!;
	dialog.showModal();
	return dialog;
}

test.each([
	[1280, 768, false],
	[844, 390, true],
	[390, 844, true],
	[320, 568, true],
])("keeps a long name apart from its price at %i by %i", async (width, height, isTouch) => {
	await page.viewport(width, height);
	let dialog = await openCounter(isTouch);
	let rows = [...dialog.querySelectorAll<HTMLElement>("button[data-offer]")].slice(
		0,
		OFFERS.length,
	);
	let bottom = 0;
	for (let row of rows) {
		let line = row.getBoundingClientRect();
		let [, , name, price] = [...row.children].map((part) => {
			let range = document.createRange();
			range.selectNodeContents(part);
			return range.getBoundingClientRect();
		});
		expect(name!.right).toBeLessThan(price!.left);
		expect(price!.right).toBeLessThanOrEqual(line.right);
		expect(name!.top).toBeGreaterThanOrEqual(line.top);
		expect(name!.bottom).toBeLessThanOrEqual(line.bottom);
		expect(line.top).toBeGreaterThanOrEqual(bottom);
		bottom = line.bottom;
	}
});

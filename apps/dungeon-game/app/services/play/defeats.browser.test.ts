/**
 * The place of the message as a foe with a name falls, measured on a page the size of a phone: clear of the
 * map and of the character, and kept for later while the character is in the way of every place.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { afterEach, expect, test } from "vitest";

import { Game, newProgress } from "~/app/services/game/engine";

import type { Play } from "./play";

import { DEFEAT_TIME, Defeats } from "./defeats";
import { layHud } from "./hud-layout";

/** The window of the game over the buttons of a phone, in CSS pixels, and how many of them a unit takes. */
const PHONE = { width: 390, height: 550, unit: 2 } as const;

/** A message about to show on a phone, that takes some pixels down, over a floor with a map. */
function messageOf(height: number): { defeats: Defeats; engine: Game } {
	let engine = new Game(1, newProgress());
	engine.travelTo(1);
	let root = document.createElement("main");
	let node = document.createElement("div");
	Object.assign(node.style, { height: `${height}px`, width: "376px" });
	root.appendChild(node);
	document.body.appendChild(root);
	let { unit, width } = PHONE;
	let play = {
		engine,
		renderer: {
			hudOf: () => layHud("upright", width / unit),
			hudUnit: unit,
			originOf: () => ({ x: 0, y: 0 }),
		},
		stage: { root, view: { box: new DOMRect(0, 0, width, PHONE.height), unit } },
		update: () => Promise.resolve(),
	};
	let defeats = new Defeats(play as unknown as Play);
	defeats.node = node;
	defeats.react([{ kind: "boss-gone", species: "talos", x: 0, y: 0 }]);
	return { defeats, engine };
}

/** Puts the feet of the character some pixels down the page, in the middle. */
function stand({ hero }: Game, y: number): void {
	Object.assign(hero, { x: PHONE.width / 2 / PHONE.unit, y: y / PHONE.unit });
}

afterEach(() => document.body.replaceChildren());

test("it goes under the map, and at the bottom while the character is there", () => {
	let { defeats, engine } = messageOf(90);
	stand(engine, 500);
	defeats.pass(0.1);
	let high = defeats.top!;
	expect(high).toBeGreaterThan(33 * PHONE.unit);
	stand(engine, high + 80);
	defeats.pass(0.1);
	expect(defeats.top).toBe(PHONE.height - 4 - 90);
});

test("it waits for the character to move when no place is free, and then has all of its time", () => {
	let { defeats, engine } = messageOf(300);
	stand(engine, 300);
	for (let time = 0; time < 9; time++) defeats.pass(1);
	expect(defeats.current).not.toBeNull();
	expect(defeats.top).toBeNull();
	expect(defeats.isBrief).toBe(true);
	stand(engine, 540);
	defeats.pass(0.1);
	expect(defeats.top).not.toBeNull();
	defeats.pass(DEFEAT_TIME.stays - 0.5);
	expect(defeats.current).not.toBeNull();
	defeats.pass(0.5);
	expect(defeats.current).toBeNull();
});

/**
 * The controls of a touch screen: every button is large, apart from the next one and on the screen at
 * each size the game is played at, and the fingers walk, run, press and slide as thumbs do.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { startGame } from "~/app/test/game";

import type { Spot, TouchControl } from "./touch";

import { fitGame } from "./fit";
import { layHud, statusOf } from "./hud-layout";
import { EDGE, holdOf, isUpright, layTouch, panelHeight, TouchPad } from "./touch";

/** Phones and tablets held both ways, and the room Safari's bars leave on a phone. */
const SCREENS = [
	[667, 375],
	[844, 390],
	[734, 340],
	[756, 272],
	[390, 844],
	[375, 553],
	[1180, 820],
	[820, 1180],
] as const;

/** The status on a screen of a size, on a floor of five rooms by four. */
function statusAt(width: number, height: number, density: number) {
	let hold = holdOf(width, height);
	let box = { width, height: height - (hold === "upright" ? panelHeight(width, height) : 0) };
	let { hud } = fitGame(box, { density, hasFingers: true, phone: hold });
	let rooms = Array.from({ length: 20 }, (_, id) => ({
		...startGame(7).room,
		id,
		at: { x: id % 5, y: Math.floor(id / 5) },
	}));
	let layout = layHud(hud.shape, Math.floor(width / hud.unit));
	return statusOf({ place: "floor", room: rooms[0]!, rooms }, layout, hud.unit);
}

/** The controls on a screen of a size. */
function layoutOf(
	width: number,
	height: number,
	peaceful = false,
	spells = [true, true, true],
	density = 3,
	aims: ReadonlyArray<"attack" | "block"> = [],
) {
	let status = statusAt(width, height, density);
	let upright = isUpright(width, height);
	return layTouch({ width, height, upright, peaceful, status, spells, aims });
}

/** Fingers on a phone held sideways, with everything in its place. */
function phone(peaceful = false) {
	let layout = layoutOf(667, 375, peaceful);
	let pad = new TouchPad();
	pad.arrange(layout);
	return { pad, layout, at: (button: TouchControl) => layout.buttons.get(button)! };
}

/** The space between two round places. */
function gap(one: Spot, other: Spot): number {
	return Math.hypot(one.x - other.x, one.y - other.y) - one.radius - other.radius;
}

describe.each(SCREENS)("on a screen of %i by %i", (width, height) => {
	let layout = layoutOf(width, height);
	let spots = [...layout.buttons.values()];

	test("every button is at least 48 pixels wide", () => {
		expect(Math.min(...spots.map(({ radius }) => radius * 2))).toBeGreaterThanOrEqual(48);
	});

	test("the buttons are apart from each other, with the three spells known", () => {
		let gaps = spots.flatMap((spot, index) =>
			spots.slice(index + 1).map((other) => gap(spot, other)),
		);
		expect(Math.min(...gaps)).toBeGreaterThanOrEqual(11);
	});

	test("everything is on the screen, away from the sides Safari swipes from", () => {
		for (let { radius, x, y } of spots) {
			expect(x - radius).toBeGreaterThanOrEqual(EDGE);
			expect(x + radius).toBeLessThanOrEqual(width - EDGE);
			expect(y - radius).toBeGreaterThanOrEqual(0);
			expect(y + radius).toBeLessThanOrEqual(height - 8);
		}
	});

	test("the buttons stay off the place where the stick waits", () => {
		if (!isUpright(width, height)) return;
		let stick = { ...layout.rest, radius: layout.ring };
		expect(Math.min(...spots.map((spot) => gap(spot, stick)))).toBeGreaterThanOrEqual(8);
	});

	test("the right thumb's buttons are on the right half, but for the row of spells", () => {
		let inRow = isUpright(width, height) ? "spell" : "none";
		for (let [name, { radius, x }] of layout.buttons) {
			let isAside = name === "swap" && height < 300;
			if (name !== "pause" && !isAside && !name.startsWith(inRow))
				expect(x - radius).toBeGreaterThan(width / 2 - 12);
		}
	});

	test.each([2, 3])(
		"nothing lies over the status of the game with %i pixels in each",
		(density) => {
			let { buttons, zones } = layoutOf(width, height, false, undefined, density);
			let isBelow = isUpright(width, height);
			for (let { radius, x, y } of buttons.values()) {
				for (let { bottom, left, right } of zones.values()) {
					let isBeside = x + radius <= left || x - radius >= right;
					expect(isBelow || isBeside || y - radius >= bottom).toBe(true);
				}
			}
		},
	);

	test("held upright, the controls stay in their own area", () => {
		if (!isUpright(width, height)) return;
		let top = height - panelHeight(width, height);
		for (let { radius, y } of spots) expect(y - radius).toBeGreaterThanOrEqual(top);
		expect(layout.rest.y - layout.ring).toBeGreaterThanOrEqual(top);
	});
});

test("only the buttons that do something are there while the weapons are put away", () => {
	let { at, layout, pad } = phone(true);
	expect([...layout.buttons.keys()]).toEqual(["dodge", "pause"]);

	pad.press(1, phone().at("attack"));
	expect(pad.controls.right).toBe(false);
	pad.press(2, at("dodge"));
	expect(pad.controls.dodge).toBe(true);
});

test("a spell has its button only while its place holds one", () => {
	let names = (spells: boolean[]) =>
		[...layoutOf(667, 375, false, spells).buttons.keys()].filter((name) =>
			name.startsWith("spell"),
		);
	expect(names([false, false, false])).toEqual([]);
	expect(names([true, false, true])).toEqual(["spell-1", "spell-3"]);
});

test("a finger holds a spell for as long as its chant needs", () => {
	let { at, pad } = phone();
	pad.press(1, at("spell-2"));
	pad.consume();
	expect(pad.controls.spells).toEqual([false, true, false]);
	pad.lift(1);
	expect(pad.controls.spells).toEqual([false, false, false]);
});

describe("dragging from a button that aims", () => {
	test("points away from it, however far and over any other button", () => {
		let { at, pad } = phone();
		let { x, y } = at("spell-2");
		pad.press(1, at("spell-2"));
		pad.consume();
		expect(pad.controls).toMatchObject({ aim: { x: 0, y: 0 }, cancel: false });
		pad.move(1, { x: x - 90, y });
		expect(pad.controls).toMatchObject({
			aim: { x: -1, y: 0 },
			cancel: false,
			spells: [false, true, false],
		});
		pad.move(1, at("dodge"));
		expect(pad.controls).toMatchObject({ dodge: false, spells: [false, true, false] });
		pad.lift(1);
		expect(pad.controls).toMatchObject({ cancel: false, spells: [false, false, false] });
	});

	test("back on it cancels, until the next step has seen it", () => {
		let { at, pad } = phone();
		let { x, y } = at("spell-1");
		pad.press(1, at("spell-1"));
		pad.move(1, { x, y: y - 80 });
		pad.move(1, { x, y: y - 4 });
		pad.consume();
		expect(pad.controls).toMatchObject({ aim: { x: 0, y: 0 }, cancel: true });
		pad.lift(1);
		expect(pad.controls).toMatchObject({ cancel: true, spells: [false, false, false] });
		pad.consume();
		expect(pad.controls.cancel).toBe(false);
	});

	test("a finger that trembles on the button is still a tap", () => {
		let { at, pad } = phone();
		let { radius, x, y } = at("spell-1");
		pad.press(1, at("spell-1"));
		pad.move(1, { x: x + radius + 4, y });
		pad.move(1, { x, y });
		expect(pad.controls).toMatchObject({ aim: { x: 0, y: 0 }, cancel: false });
	});

	test("aims from the button of each hand that shoots, and from no other", () => {
		let aimed = (aims: ReadonlyArray<"attack" | "block">) => {
			let layout = layoutOf(667, 375, false, undefined, 3, aims);
			let pad = new TouchPad();
			pad.arrange(layout);
			let { x, y } = layout.buttons.get("attack")!;
			pad.press(1, { x, y });
			pad.move(1, { x: x - 200, y });
			return pad.controls;
		};
		expect(aimed(["attack", "block"])).toMatchObject({ right: true, aim: { x: -1, y: 0 } });
		expect(aimed(["block"]).aim).toEqual({ x: 0, y: 0 });
	});
});

test("a spell keeps its place when the ones before it are free", () => {
	let alone = layoutOf(667, 375, false, [false, false, true]).buttons.get("spell-3");
	expect(alone).toEqual(phone().at("spell-3"));
});

describe("the stick", () => {
	test("appears where the thumb lands and walks inside of its ring", () => {
		let { layout, pad } = phone();
		pad.press(1, { x: 140, y: 250 });
		expect(pad.stick?.origin).toEqual({ x: 140, y: 250 });
		expect(pad.controls.move).toEqual({ x: 0, y: 0 });

		pad.move(1, { x: 140 + layout.ring * 0.8, y: 250 });
		expect(pad.controls).toMatchObject({ move: { x: 1, y: 0 }, run: false });
	});

	test("goes slower the less it leans", () => {
		let { layout, pad } = phone();
		pad.press(1, { x: 140, y: 250 });
		pad.move(1, { x: 140, y: 250 - layout.ring * 0.3 });
		expect(pad.controls.move.y).toBeCloseTo(-0.5);
	});

	test("runs past the ring, and keeps running until the thumb is clearly back", () => {
		let { layout, pad } = phone();
		pad.press(1, { x: 140, y: 250 });
		pad.move(1, { x: 140 + layout.ring * 1.1, y: 250 });
		expect(pad.controls.run).toBe(true);
		pad.move(1, { x: 140 + layout.ring * 0.95, y: 250 });
		expect(pad.controls.run).toBe(true);
		pad.move(1, { x: 140 + layout.ring * 0.7, y: 250 });
		expect(pad.controls.run).toBe(false);
	});

	test("follows a thumb that goes far, so turning around is short", () => {
		let { layout, pad } = phone();
		pad.press(1, { x: 140, y: 250 });
		pad.move(1, { x: 140 + layout.ring * 3, y: 250 });
		let { at, origin } = pad.stick!;
		expect(at.x - origin.x).toBeCloseTo(layout.ring * 1.35);
		pad.move(1, { x: at.x - layout.ring * 2, y: 250 });
		expect(pad.controls.move.x).toBe(-1);
	});

	test("never leans more than one unit in a diagonal", () => {
		let { layout, pad } = phone();
		pad.press(1, { x: 140, y: 200 });
		pad.move(1, { x: 140 + layout.ring, y: 200 + layout.ring });
		let { x, y } = pad.controls.move;
		expect(Math.hypot(x, y)).toBeCloseTo(1);
	});

	test("leaves the sides of the screen to the browser", () => {
		let { pad } = phone();
		expect(pad.press(1, { x: EDGE - 4, y: 250 })).toBe(false);
		expect(pad.stick).toBeNull();
	});
});

describe("the buttons", () => {
	test("press as soon as they are touched, and hold until the finger leaves", () => {
		let { at, pad } = phone();
		pad.press(1, at("attack"));
		pad.consume();
		expect(pad.controls.right).toBe(true);
		pad.lift(1);
		expect(pad.controls.right).toBe(false);
	});

	test("a tap shorter than a frame counts once", () => {
		let { at, pad } = phone();
		pad.press(1, at("dodge"));
		pad.lift(1);
		expect(pad.controls.dodge).toBe(true);
		pad.consume();
		expect(pad.controls.dodge).toBe(false);
	});

	test("a finger that slides to another one presses the new one only", () => {
		let { at, pad } = phone();
		pad.press(1, at("attack"));
		pad.consume();
		pad.move(1, at("block"));
		expect(pad.controls).toMatchObject({ right: false, left: true });
	});

	test("a finger that slips a little keeps its button, and one that leaves lets it go", () => {
		let { at, pad } = phone();
		let { radius, x, y } = at("item");
		pad.press(1, at("item"));
		pad.consume();
		pad.move(1, { x: x + radius * 0.4, y: y - radius * 0.95 });
		expect(pad.controls.item).toBe(true);
		pad.move(1, { x: 340, y: 40 });
		expect(pad.controls.item).toBe(false);
	});

	test("walking, holding the shield and attacking work at once", () => {
		let { at, layout, pad } = phone();
		pad.press(1, { x: 140, y: 250 });
		pad.move(1, { x: 140, y: 250 + layout.ring * 0.8 });
		pad.press(2, at("block"));
		pad.press(3, at("attack"));
		pad.consume();
		expect(pad.controls).toMatchObject({ move: { x: 0, y: 1 }, left: true, right: true });
		pad.lift(3);
		expect(pad.controls).toMatchObject({ move: { x: 0, y: 1 }, left: true, right: false });
	});

	test("touching the belt over the game changes its item", () => {
		let { layout, pad } = phone();
		pad.press(1, { x: layout.zones.get("swap")!.left + 5, y: 10 });
		expect(pad.controls.swap).toBe(true);
	});

	test("the pause answers once, and only to a finger that lands on it", () => {
		let { at, pad } = phone();
		pad.press(1, at("pause"));
		expect(pad.take("pause")).toBe(true);
		expect(pad.take("pause")).toBe(false);
		pad.clear();
		pad.press(2, at("attack"));
		pad.move(2, at("pause"));
		expect(pad.take("pause")).toBe(false);
	});

	test("the map answers a finger that lands on it, and no other", () => {
		let { at, layout, pad } = phone();
		let { bottom, left } = layout.zones.get("map")!;
		pad.press(1, { x: left + 20, y: bottom - 20 });
		expect(pad.take("map")).toBe(true);
		pad.clear();
		pad.press(2, at("item"));
		pad.move(2, { x: left + 20, y: bottom - 20 });
		expect(pad.take("map")).toBe(false);
	});

	test("a button that goes away lets go of the finger on it", () => {
		let { at, pad } = phone();
		pad.press(1, at("block"));
		pad.consume();
		pad.arrange(layoutOf(667, 375, true));
		expect(pad.controls.left).toBe(false);
	});
});

test("letting go of everything stops a thumb that is still on the screen", () => {
	let { at, layout, pad } = phone();
	pad.press(1, { x: 140, y: 250 });
	pad.move(1, { x: 140 + layout.ring, y: 250 });
	pad.press(2, at("attack"));
	pad.clear();
	pad.move(1, { x: 140 + layout.ring, y: 260 });
	expect(pad.controls).toMatchObject({ move: { x: 0, y: 0 }, right: false, run: false });
});

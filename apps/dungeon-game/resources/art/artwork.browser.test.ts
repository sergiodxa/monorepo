/**
 * A character drawn again in the middle of a fight, when a piece of its armor breaks, asks the browser for few
 * canvases at once: a browser stops for a moment to make dozens of them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { afterEach, expect, test, vi } from "vitest";

import { Game } from "~/app/services/game/engine";
import { DEFAULT_LOOK } from "~/app/services/game/look";
import { Playthrough } from "~/app/services/play/playthrough";
import { readyProgress } from "~/app/test/game";

import { createWardrobe } from "./artwork";
import { KEEPER } from "./keeper";

/** The most canvases that drawing a character may ask for before any of its frames is used. */
const FEW = 6;

afterEach(() => {
	document.body.replaceChildren();
	vi.restoreAllMocks();
});

test("paints each frame of a character the first time it is used, and only then", async () => {
	let picture = vi.spyOn(KEEPER, "picture");
	let { armored } = await createWardrobe(DEFAULT_LOOK);
	let made = picture.mock.calls.length;
	expect(made).toBeLessThanOrEqual(FEW);

	let frame = armored.walk.down[1]!;
	expect(picture).toHaveBeenCalledTimes(made + 1);
	let { data } = frame.getContext("2d")!.getImageData(0, 0, frame.width, frame.height);
	expect(data.some((part) => part !== 0)).toBe(true);
	expect(armored.walk.down[1]).toBe(frame);
	expect(picture).toHaveBeenCalledTimes(made + 1);
	expect(armored.walk.down).toHaveLength(4);
});

test("a piece of armor that breaks changes the character without rendering the page, unless a menu shows it", async () => {
	let engine = new Game(3, readyProgress());
	let update = vi.fn(async () => {});
	let playthrough = new Playthrough({ signal: new AbortController().signal, update });
	playthrough.engine = engine;
	playthrough.status = "playing";
	await playthrough.keepDressed();
	let before = playthrough.wardrobe;
	expect(before).not.toBeNull();

	engine.progress.gear.head = null;
	engine.progress.gear.body = null;
	await playthrough.keepDressed();
	expect(playthrough.wardrobe).not.toBe(before);
	expect(update).not.toHaveBeenCalled();

	let menu = document.createElement("dialog");
	document.body.appendChild(menu);
	menu.showModal();
	engine.progress.gear.feet = null;
	engine.progress.gear.body = readyProgress().gear.body;
	await playthrough.keepDressed();
	expect(update).toHaveBeenCalledOnce();
});

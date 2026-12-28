/**
 * Creating a character keeps every look the player had: a random one can be undone step by step, and
 * turning the character changes nothing else.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { DEFAULT_LOOK } from "~/app/services/game/look";

import type { Play } from "./play";

import { Dresser } from "./dresser";
import { Entrance } from "./entrance";

/** An entrance with a character ready to be created, in a page that shows nothing. */
async function creating(): Promise<Entrance> {
	let play = { dresser: new Dresser(), update: () => Promise.resolve() } as unknown as Play;
	let entrance = new Entrance(play);
	expect(await entrance.prepare()).toBe(true);
	return entrance;
}

test("goes back from the random looks to the one the player had made", async () => {
	let entrance = await creating();
	let made = { ...DEFAULT_LOOK, beard: "goatee" } as const;
	await entrance.change(made);
	await entrance.shuffle();
	let first = entrance.draft?.look;
	await entrance.shuffle();
	expect(entrance.draft?.past).toEqual([made, first]);

	await entrance.restore();
	expect(entrance.draft?.look).toEqual(first);
	await entrance.restore();
	await entrance.restore();

	expect(entrance.draft).toMatchObject({ look: made, past: [] });
});

test("keeps the side the player turned the character to while the look changes", async () => {
	let entrance = await creating();
	expect(entrance.draft?.facing).toBeNull();
	entrance.turn("up");
	await entrance.change({ ...DEFAULT_LOOK, hair: "braids" });

	expect(entrance.draft).toMatchObject({ facing: "up", look: { hair: "braids" } });
});

test("draws the character in what it tries on, and in the look kept once the pointer leaves", async () => {
	let entrance = await creating();
	let plain = entrance.draft!.pictures;
	await entrance.tryOn("hair", "braids");
	let tried = entrance.draft!.pictures;

	expect(entrance.draft).toMatchObject({
		look: DEFAULT_LOOK,
		tried: { hair: "braids" },
		isOpen: true,
	});
	expect(tried).not.toBe(plain);
	await entrance.point("hairColor");
	expect(entrance.draft).toMatchObject({
		look: DEFAULT_LOOK,
		tried: null,
		part: "hairColor",
		isOpen: false,
	});
	expect(entrance.draft!.pictures).not.toBe(tried);
});

test("shows the last option of several tried on in a row", async () => {
	let entrance = await creating();
	void entrance.tryOn("hair", "braids");
	void entrance.tryOn("hair", "afro");
	await entrance.tryOn("hair", "tousled");
	let last = entrance.draft!.pictures;
	await entrance.change({ ...DEFAULT_LOOK, hair: "tousled" });

	expect(entrance.draft).toMatchObject({ look: { hair: "tousled" }, tried: null });
	expect(entrance.draft!.pictures).toBe(last);
});

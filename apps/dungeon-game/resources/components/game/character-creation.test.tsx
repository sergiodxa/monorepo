/**
 * Creating a character opens on the parts of its look, and goes down through the choices of the open one
 * before it reaches the one that begins the game.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "remix/component/server";
import { describe, expect, test } from "vitest";

import type { Look } from "~/app/services/game/look";
import type { HeroPictures } from "~/resources/art/artwork";

import { PLAIN } from "~/app/services/game/look";
import { translatorFor } from "~/app/services/play/language";

import { CharacterCreation } from "./character-creation";
import { LookEditor, pickLook } from "./look-editor";

const LOOK: Look = {
	...PLAIN,
	hair: "long",
	hairColor: "red",
	skin: "light",
	eyes: "green",
	cloth: "sky",
	paint: "sky",
};

/** The controls in the order the arrows go through them: the picked value of each row, and buttons. */
async function stops(): Promise<Array<{ name: string; hasFocus: boolean }>> {
	let html = await renderToString(
		<CharacterCreation
			id="creation"
			t={translatorFor("en")}
			look={LOOK}
			facing={null}
			hasPast={false}
			wardrobe={{
				bare: {} as HeroPictures,
				armored: {} as HeroPictures,
				flash: {} as HeroPictures,
			}}
		/>,
	);
	return Array.from(html.matchAll(/<(?:input|button)\b[^>]*>/g), ([tag]) => tag)
		.filter((tag) => tag.startsWith("<button") || /\schecked\b/.test(tag))
		.map((tag) => ({
			name: [/\sname="([^"]*)"/, /\svalue="([^"]*)"/].map((part) => part.exec(tag)?.[1]).join("="),
			hasFocus: /\sautofocus\b/.test(tag),
		}));
}

/** The switches of the details of a look, as they are written on the page. */
async function streakOf(look: Look): Promise<string> {
	let html = await renderToString(
		<LookEditor look={look} part="details" t={translatorFor("en")} />,
	);
	return /<input\b[^>]*name="streak"[^>]*>/.exec(html)?.[0] ?? "";
}

describe("CharacterCreation", () => {
	test("goes down from the parts through the open one to the choices that leave the screen", async () => {
		expect((await stops()).map(({ name }) => name)).toEqual([
			"section=hair",
			"hair=long",
			"hairColor=red",
			"facing=down",
			"intent=shuffle",
			"intent=restore",
			"intent=begin",
			"intent=back",
		]);
	});

	test("opens with the focus on the first part, and nowhere else", async () => {
		let focused = (await stops()).filter(({ hasFocus }) => hasFocus);

		expect(focused.map(({ name }) => name)).toEqual(["section=hair"]);
	});
});

describe("the details", () => {
	test("offer a white streak only where it would show", async () => {
		expect(await streakOf({ ...LOOK, streak: true })).toMatch(/\schecked\b/);
		expect(await streakOf({ ...LOOK, hair: "bald", streak: true })).toMatch(/\sdisabled\b/);
		expect(await streakOf({ ...LOOK, hair: "bald", streak: true })).not.toMatch(/\schecked\b/);
	});
});

describe("pickLook", () => {
	test("changes one thing and leaves the rest", () => {
		expect(pickLook(LOOK, "beard", "goatee")).toEqual({ ...LOOK, beard: "goatee" });
		expect(pickLook(LOOK, "earrings", true)).toEqual({ ...LOOK, earrings: true });
	});

	test("paints the first armor in the color of the clothes, and ignores what is no part of a look", () => {
		expect(pickLook(LOOK, "cloth", "red")).toEqual({ ...LOOK, cloth: "red", paint: "red" });
		expect(pickLook(LOOK, "section", "face")).toBe(LOOK);
	});
});

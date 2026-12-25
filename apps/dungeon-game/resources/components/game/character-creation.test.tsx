/**
 * Creating a character opens with the focus on its hair, and goes down through every choice before it
 * reaches the one that begins the game.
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

describe("CharacterCreation", () => {
	test("goes down from the hair to the choices that leave the screen", async () => {
		expect((await stops()).map(({ name }) => name)).toEqual([
			"hair=long",
			"hairColor=red",
			"skin=light",
			"eyes=green",
			"cloth=sky",
			"intent=begin",
			"intent=back",
		]);
	});

	test("opens with the focus on the hairstyle picked, and nowhere else", async () => {
		let focused = (await stops()).filter(({ hasFocus }) => hasFocus);

		expect(focused.map(({ name }) => name)).toEqual(["hair=long"]);
	});
});

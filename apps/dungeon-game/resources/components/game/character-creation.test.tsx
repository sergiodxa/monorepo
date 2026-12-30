/**
 * What the screen of a new character says to whoever does not see it: the list of parts with what each one
 * has now, the options of a part as a group to pick one from, and only one way in for the keyboard.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "remix/component/server";
import { describe, expect, test } from "vitest";

import type { Look } from "~/app/services/game/look";
import type { Device } from "~/app/services/play/input";
import type { LookPart } from "~/app/services/play/look-parts";
import type { StandPictures } from "~/resources/art/artwork";

import { PLAIN } from "~/app/services/game/look";
import { LANGUAGES, translatorFor } from "~/app/services/play/language";
import { LOOK_PARTS, pickLook } from "~/app/services/play/look-parts";

import { CharacterCreation } from "./character-creation";
import { Choice } from "./menu";

const LOOK: Look = {
	...PLAIN,
	hair: "long",
	hairColor: "red",
	skin: "light",
	eyes: "green",
	cloth: "sky",
	paint: "sky",
};

/** What a test shows the screen with. */
interface Shown {
	look?: Look;
	tried?: Look;
	part?: LookPart;
	isOpen?: boolean;
	device?: Device;
	language?: (typeof LANGUAGES)[number];
}

/** The page as it is written. */
function write(shown: Shown = {}): Promise<string> {
	let { device = "gamepad", isOpen = false, language = "en", look = LOOK, part = "hair" } = shown;
	let t = translatorFor(language);
	return renderToString(
		<CharacterCreation
			id="creation"
			t={t}
			title={t("create.title")}
			note={t("create.note")}
			parts={LOOK_PARTS}
			look={look}
			tried={shown.tried ?? null}
			pictures={{} as StandPictures}
			part={part}
			isOpen={isOpen}
			facing={null}
			device={device}
		>
			<Choice intent="shuffle">{t("create.random")}</Choice>
			<Choice intent="restore" isIdle>
				{t("create.previous")}
			</Choice>
			<Choice intent="begin">{t("create.begin")}</Choice>
			<Choice intent="back">{t("title.cancel")}</Choice>
		</CharacterCreation>,
	);
}

/** The buttons of the page with some of their attributes, in order. */
function buttonsOf(html: string): Array<(name: string) => string | undefined> {
	return Array.from(html.matchAll(/<button\b[^>]*>/g), ([tag]) => (name: string) => {
		return new RegExp(`\\s${name}(?:="([^"]*)")?(?=[\\s>])`).exec(tag)?.slice(1)[0];
	});
}

/** The words of the page. */
function wordsOf(html: string): string {
	return html
		.replace(/<style[\s\S]*?<\/style>/g, "")
		.replace(/<[^>]*>/g, " ")
		.replace(/\s+/g, " ");
}

describe("the list", () => {
	test("has a row for each part and then what is done with all of it", async () => {
		let buttons = buttonsOf(await write()).filter((read) => read("role") === undefined);

		expect(buttons.map((read) => read("value"))).toEqual([
			...LOOK_PARTS.map((part) => `look-part:${part}`),
			"shuffle",
			"restore",
			"begin",
			"back",
			"look-list",
		]);
	});

	test("says what each part has now, and which one is open", async () => {
		let buttons = buttonsOf(await write({ part: "hairColor", isOpen: true }));

		expect(buttons.slice(0, 3).map((read) => read("aria-label"))).toEqual([
			"Hairstyle: Long",
			"Hair color: Red",
			"Skin color: Light",
		]);
		expect(buttons.slice(0, 3).map((read) => read("aria-expanded"))).toEqual([
			"false",
			"true",
			"false",
		]);
	});

	test("opens with the focus on the first part, and nowhere else", async () => {
		let html = await write();

		expect(html.match(/\sautofocus\b/g)).toHaveLength(1);
		expect(/<button[^>]*\sautofocus\b[^>]*>/.exec(html)?.[0]).toContain('"look-part:hair"');
	});
});

describe("the options", () => {
	test("tell the one in use, which is the only one the tab key stops at once they are open", async () => {
		let options = buttonsOf(await write({ isOpen: true })).filter(
			(read) => read("role") === "radio",
		);
		let kept = options.filter((read) => read("aria-checked") === "true");

		expect(kept.map((read) => read("data-value"))).toEqual(["long"]);
		expect(options.filter((read) => read("tabindex") === "0")).toEqual(kept);
		let resting = buttonsOf(await write()).filter((read) => read("role") === "radio");
		expect(resting.every((read) => read("tabindex") === "-1")).toBe(true);
	});

	test("name the one tried on without checking it", async () => {
		let html = await write({ isOpen: true, tried: pickLook(LOOK, "hair", "afro") });

		expect(wordsOf(html)).toContain("Afro");
		expect(wordsOf(html)).not.toContain("Long");
		expect(/<button[^>]*data-value="afro"[^>]*>/.exec(html)?.[0]).toContain('aria-checked="false"');
	});

	test.each(LANGUAGES)("are all written in %s", async (language) => {
		for (let part of LOOK_PARTS) {
			let labels = buttonsOf(await write({ part, isOpen: true, language })).map((read) =>
				read("aria-label"),
			);
			expect(labels.join(" "), part).not.toMatch(/look\.|\{\$/);
		}
	});

	test("offer a white streak only where it would show", async () => {
		let streakOf = async (look: Look) =>
			/<input\b[^>]*name="streak"[^>]*>/.exec(await write({ look, part: "mark" }))?.[0] ?? "";

		expect(await streakOf({ ...LOOK, streak: true })).toMatch(/\schecked\b/);
		expect(await streakOf({ ...LOOK, hair: "bald", streak: true })).toMatch(/\sdisabled\b/);
		expect(await streakOf({ ...LOOK, hair: "bald", streak: true })).not.toMatch(/\schecked\b/);
	});
});

describe("the foot", () => {
	test("says what the buttons of the device do on the list and among the options", async () => {
		expect(wordsOf(await write({ device: "keyboard" }))).toMatch(/Enter Open Esc Leave/);
		expect(wordsOf(await write({ device: "keyboard", isOpen: true }))).toMatch(
			/Enter Choose Esc Back to the list/,
		);
		let pad = await write({ device: "gamepad" });
		expect(pad).toContain('aria-label="✕"');
		expect(pad).toContain('aria-label="○"');
	});

	test("is not there under a finger", async () => {
		expect(wordsOf(await write({ device: "touch" }))).not.toMatch(/Open|Leave/);
	});
});

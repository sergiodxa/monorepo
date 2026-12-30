/**
 * Everybody in the town has three things to say, in both languages, and each fits in the window.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "remix/component/server";
import { describe, expect, test } from "vitest";

import type { PersonId, Speech } from "~/app/services/game/types";

import { translatorFor } from "~/app/services/play/language";

import en from "../../locales/en";

import { lineOf, SpeechWindow } from "./speech";

const SPEAKERS = Object.keys(en.people) as PersonId[];

/** The window as the page gets it. */
function windowOf(speech: Speech | null): Promise<string> {
	return renderToString(
		<SpeechWindow t={translatorFor("es")} speech={speech} raised={false} device="keyboard" />,
	);
}

describe.each(["en", "es"] as const)("lines in %s", (language) => {
	let t = translatorFor(language);

	test.each(SPEAKERS)("%s says three different things, and then starts again", (person) => {
		let lines = [0, 1, 2].map((line) => lineOf(t, { person, line }));

		expect(new Set(lines).size).toBe(3);
		expect(lineOf(t, { person, line: 3 })).toBe(lines[0]);
	});

	test.each(SPEAKERS)("%s talks in short lines", (person) => {
		for (let line of [0, 1, 2]) {
			expect(lineOf(t, { person, line }).length).toBeLessThanOrEqual(125);
		}
	});
});

describe("SpeechWindow", () => {
	test("reads out the name and the line without taking the focus", async () => {
		let html = await windowOf({ person: "neighbor-3", line: 0 });

		expect(html).toMatch(/role="status"[\s\S]*Pipa[\s\S]*Es la tapa de la olla/);
		expect(html).not.toMatch(/autofocus|tabindex|<button/);
	});

	test("shows the face of whoever talks, and nobody else's", async () => {
		let [pipa, noa] = await Promise.all([
			windowOf({ person: "neighbor-3", line: 0 }),
			windowOf({ person: "noa", line: 0 }),
		]);

		expect(pipa.match(/data-face/g)).toHaveLength(1);
		expect(pipa).toMatch(/aria-hidden="true"[^>]*data-face/);
		expect(noa).toContain("data-face");
	});

	test("stays on the page, empty, while nobody talks", async () => {
		let html = await windowOf(null);

		expect(html).toContain('role="status"');
		expect(html).not.toContain("<p");
	});
});

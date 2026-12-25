/**
 * The window of the glow that joins the character, in every language.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "remix/component/server";
import { describe, expect, test } from "vitest";

import { LANGUAGES, translatorFor } from "~/app/services/play/language";

import { MeetingWindow } from "./meeting";

describe.each(LANGUAGES)("in %s", (language) => {
	test("it tells what the glow does, and what it looks like when something does not fit", async () => {
		let t = translatorFor(language);
		let html = await renderToString(<MeetingWindow id="w" t={t} />);

		for (let key of ["title", "joins", "gathers", "full", "go"] as const)
			expect(html).toContain(t(`glow.${key}`));
	});
});

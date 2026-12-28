/**
 * What the choice of a way to fight says of each style, in every language: its name, the god, everything a
 * playthrough begins with, the branch of magic and the warning of a hard start.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "remix/component/server";
import { describe, expect, test } from "vitest";

import { STYLE_ORDER } from "~/app/services/game/fighting-styles";
import { GIFTS, GOD_BRANCHES } from "~/app/services/game/gifts";
import { hardStartOf } from "~/app/services/game/gods";
import { itemName } from "~/app/services/play/items";
import { LANGUAGES, translatorFor } from "~/app/services/play/language";
import { spellName } from "~/app/services/play/magic-texts";

import { StyleMenu } from "./style-menu";

describe.each(LANGUAGES)("in %s", (language) => {
	let t = translatorFor(language);

	test.each(STYLE_ORDER)("the style of %s tells all it gives", async (god) => {
		let html = await renderToString(
			<StyleMenu id="styles" t={t} god={god} artwork={null} pictures={null} />,
		);
		let words = html
			.replace(/<style[\s\S]*?<\/style>/g, "")
			.replace(/<[^>]*>/g, " ")
			.replace(/\s+/g, " ");
		let { left, right, spells } = GIFTS[god];

		expect(words).toContain(t(`fighting.names.${god}`));
		expect(words).toContain(t(`gods.${god}.name`));
		expect(words).toContain(t(`gods.${god}.blessing`));
		expect(words).toContain(t(`magic.elements.${GOD_BRANCHES[god]}`));
		for (let item of [right, left]) if (item !== null) expect(words).toContain(itemName(t, item));
		for (let spell of spells) expect(words).toContain(spellName(t, spell));
		let hard = hardStartOf(god);
		if (hard !== null) expect(words).toContain(t(`gods.hard.${hard}`));
		expect(words).not.toMatch(/[a-z]\.[a-z]|\{\$/);
	});

	test("no two styles have the same name", () => {
		let names = new Set(STYLE_ORDER.map((god) => t(`fighting.names.${god}`)));
		expect(names.size).toBe(STYLE_ORDER.length);
	});
});

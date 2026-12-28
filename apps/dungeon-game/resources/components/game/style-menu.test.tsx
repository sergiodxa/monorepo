/**
 * What the choice of a god says of each god, in every language: their name, the gear, the branch of
 * magic and how hard the start is, in the order a screen reader tells them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "remix/component/server";
import { describe, expect, test } from "vitest";

import { STYLE_ORDER } from "~/app/services/game/fighting-styles";
import { GIFTS, GOD_BRANCHES } from "~/app/services/game/gifts";
import { START_LEVELS } from "~/app/services/game/gods";
import { pieceName } from "~/app/services/play/items";
import { LANGUAGES, translatorFor } from "~/app/services/play/language";

import { StyleMenu } from "./style-menu";

describe.each(LANGUAGES)("in %s", (language) => {
	let t = translatorFor(language);

	test.each(STYLE_ORDER)(
		"%s tells the god, the gear, the branch and the start, in that order",
		async (god) => {
			let html = await renderToString(
				<StyleMenu id="styles" t={t} god={god} artwork={null} pictures={null} />,
			);
			let words = html
				.replace(/<style[\s\S]*?<\/style>/g, "")
				.replace(/<[^>]*>/g, " ")
				.replace(/\s+/g, " ");
			let { left, right } = GIFTS[god];
			let gear = [right, left].filter((item) => item !== null);
			let told = [
				t(`gods.${god}.name`),
				...gear.map((item) => pieceName(t, item, null)),
				t(`magic.elements.${GOD_BRANCHES[god]}`),
				t(`fighting.levels.${START_LEVELS[god]}`),
				t("fighting.choose"),
			];

			let from = 0;
			for (let part of told) {
				let at = words.indexOf(part, from);
				expect(at, part).toBeGreaterThanOrEqual(from);
				from = at + part.length;
			}
			expect(words).not.toMatch(/[a-z]\.[a-z]|\{\$/);
		},
	);
});

/**
 * The windows about gems, in both languages: the choice between two properties, with the numbers the player
 * needs before spending, and what the smith explains the first time.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "remix/component/server";
import { expect, test } from "vitest";

import { plainWeapon } from "~/app/services/game/gear";
import { improvementOf } from "~/app/services/game/gems";
import { improvementNote } from "~/app/services/play/gem-words";
import { translatorFor } from "~/app/services/play/language";

import { GemMenu } from "./gem-menu";
import { GemsWindow } from "./screens/gems";

test.each(["en", "es"] as const)("the choice says all that changes, in %s", async (locale) => {
	let t = translatorFor(locale);
	let item = { ...plainWeapon("blade", "iron", "long-sword"), rarity: "rare" as const };
	let step = improvementOf(3, { deepest: 12 }, item)!;
	let html = await renderToString(<GemMenu id="gems" t={t} item={item} step={step} />);

	for (let { effect } of [...step.choices, ...step.sure]) {
		expect(html).toContain(t(`items.effects.${effect}`));
		expect(html).toContain(t(`items.about.${effect}`));
	}
	expect(html).toContain(t("items.rarities.epic"));
	expect(html).toContain("12");
	expect(html.match(/value="gem-\d"/g)).toEqual(['value="gem-0"', 'value="gem-1"']);
	expect(html).not.toMatch(/gems\.|items\.|\{\$/);

	let note = improvementNote(t, item, { step, pick: step.choices[1]!, has: 5 });
	expect(note).toContain(t(`items.effects.${step.choices[1]!.effect}`));
	expect(note).toContain("5");
});

test.each(["en", "es"] as const)("the smith tells what each step takes, in %s", async (locale) => {
	let html = await renderToString(<GemsWindow id="lesson" t={translatorFor(locale)} />);

	expect(html).toMatch(locale === "es" ? /Con 1, .*con 2 más.*con 4 más/ : /1 to .*2 more.*4 more/);
	expect(html).not.toMatch(/gems\.|\{\$/);
	expect(html).toContain('value="back"');
});

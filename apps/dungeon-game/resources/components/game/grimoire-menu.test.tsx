/**
 * A grimoire opens on closing it, teaches when there is room, and asks twice before anything the
 * character trained is lost.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "remix/component/server";
import { expect, test } from "vitest";

import type { MagicProgress } from "~/app/services/game/magic/progress";
import type { SpellId } from "~/app/services/game/magic/spells";

import { learnSpell, noMagic } from "~/app/services/game/magic/progress";
import { costAt } from "~/app/services/game/magic/spells";
import { translatorFor } from "~/app/services/play/language";
import EN from "~/resources/locales/magic/en";

import { GrimoireMenu } from "./grimoire-menu";
import { SpellsMenu } from "./spells-menu";

/** The magic of somebody who knows some spells. */
function knowing(...spells: SpellId[]): MagicProgress {
	let magic = noMagic();
	for (let spell of spells) learnSpell(magic, spell);
	return magic;
}

/** A grimoire of Storm as the page gets it. */
function open(magic: MagicProgress): Promise<string> {
	return renderToString(
		<GrimoireMenu id="book" t={translatorFor("en")} spell="storm" magic={magic} bar={40} />,
	);
}

/** The buttons of the page, in order, as their tags. */
function buttonsOf(html: string): string[] {
	return html.match(/<button[^>]*>/g) ?? [];
}

test("opens on closing the book, and teaches in one press with a free place", async () => {
	let html = await open(knowing("spark"));
	let buttons = buttonsOf(html);

	expect(buttons).toHaveLength(2);
	expect(buttons[0]).toMatch(/value="close-book".*autofocus/);
	expect(buttons[1]).toMatch(/value="learn"/);
	expect(html).toContain("It takes time to chant. A roll or a wound cuts it short.");
	expect(html).toContain("Wait");
	expect(html).not.toMatch(/\{\$|magic\./);
});

test("teaches nothing twice", async () => {
	let html = await open(knowing("storm"));
	expect(buttonsOf(html)).toHaveLength(1);
	expect(html).toContain("You already know Storm.");
});

test("with the three places taken, forgetting any of them is asked about first", async () => {
	let html = await open(knowing("spark", "shard", "fireball"));
	let [book, ...questions] = html.split("</dialog>");

	expect(book).not.toMatch(/value="(learn|forget-\d)"/);
	expect(book).toContain("Forget Shard, level 1");
	for (let slot of [1, 2, 3]) {
		expect(book).toContain(`commandfor="book-forget-${slot}"`);
		let [stay, go] = buttonsOf(questions[slot - 1]!);
		expect(stay).toMatch(/autofocus/);
		expect(go).toContain(`value="forget-${slot}"`);
	}
});

test("the pause lists each spell beside the button that casts it", async () => {
	let magic = knowing("spark", "storm");
	let html = await renderToString(
		<SpellsMenu id="spells" t={translatorFor("es")} device="keyboard" magic={magic} bar={40} />,
	);
	expect(html.match(/<kbd[^>]*>\w/g)?.map((key) => key.at(-1))).toEqual(["W", "E", "R"]);
	expect(html).toContain("Chispa");
	expect(html).toContain("Libre");
	expect(html).not.toMatch(/magic\./);
});

test("the seconds of a cooldown are written as each language writes them", () => {
	expect(translatorFor("en")("magic.cooldown", { seconds: 1.3 })).toBe("Wait 1.3 s");
	expect(translatorFor("es")("magic.cooldown", { seconds: 1.3 })).toBe("Espera 1,3 s");
});

test("the pause says whether Healing can still treat a wound on this floor, and only in the dungeon", async () => {
	let noteOf = async (mends: boolean | null) =>
		renderToString(
			<SpellsMenu
				id="spells"
				t={translatorFor("en")}
				device="keyboard"
				bar={40}
				magic={knowing("healing", "sanctuary")}
				mends={mends}
			/>,
		);
	let [ready, used] = [EN.mends.ready, EN.mends.used];

	expect(await noteOf(true)).toContain(ready);
	expect(await noteOf(false)).toContain(used);
	let town = await noteOf(null);
	expect(town).not.toContain(ready);
	expect(town).not.toContain(used);
});

test("a basic spell shows what it costs whoever has the bar they have", async () => {
	let shown = async (bar: number) =>
		renderToString(
			<SpellsMenu
				id="spells"
				t={translatorFor("en")}
				device="keyboard"
				bar={bar}
				magic={knowing("fireball")}
			/>,
		);
	let costOf = (bar: number) =>
		translatorFor("en")("magic.cost", { mana: Math.round(costAt("fireball", 1, bar)) });
	expect(costOf(140)).not.toBe(costOf(40));
	expect(await shown(40)).toContain(costOf(40));
	expect(await shown(140)).toContain(costOf(140));
});

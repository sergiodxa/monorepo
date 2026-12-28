/**
 * The board of the library: a place for each spell, which tells what is in it and keeps the name of one
 * never got to itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "remix/component/server";
import { describe, expect, test } from "vitest";

import type { SpellId } from "~/app/services/game/magic/spells";
import type { Progress } from "~/app/services/game/types";

import { noteSpell } from "~/app/services/game/library";
import { SPELLBOOK, SPELLS } from "~/app/services/game/magic/spells";
import { translatorFor } from "~/app/services/play/language";
import { readyProgress } from "~/app/test/game";

import { GrimoireMenu } from "./grimoire-menu";
import { LibraryMenu } from "./library-menu";

/** The library of a playthrough, as the page gets it. */
function show(progress: Progress, language: "en" | "es" = "en"): Promise<string> {
	return renderToString(
		<LibraryMenu id="library" t={translatorFor(language)} progress={progress} says="Hello." />,
	);
}

/** The button of a spell, as its tag. */
function placeIn(html: string, spell: SpellId): string {
	return html.match(new RegExp(`<button[^>]*value="trade:${spell}"[^>]*>`))?.[0] ?? "";
}

/** A playthrough with a book kept, one read, one in the bag and a second one in the chest. */
function collector(): Progress {
	let progress = readyProgress();
	noteSpell(progress.library, "spark", { kind: "chest", floor: 12 });
	noteSpell(progress.library, "shard", { kind: "shop" });
	noteSpell(progress.library, "gust", null);
	progress.library.books = [{ type: "grimoire", id: "a", spell: "spark" }];
	progress.chest.items = [{ type: "grimoire", id: "b", spell: "spark" }];
	progress.bag.items = [{ type: "grimoire", id: "c", spell: "gust" }];
	return progress;
}

describe.each(["en", "es"] as const)("the board in %s", (language) => {
	test("has a place for every spell, starts on the first and misses no text", async () => {
		let html = await show(collector(), language);
		for (let spell of SPELLS) expect(placeIn(html, spell), spell).not.toBe("");
		expect(html.match(/autofocus/g)).toHaveLength(1);
		expect(placeIn(html, SPELLS[0]!)).toContain("autofocus");
		expect(html).not.toMatch(/\{\$|belongings\.|magic\./);
	});

	test("never names a spell that was not got yet", async () => {
		let t = translatorFor(language);
		let html = await show(readyProgress(), language);
		for (let spell of SPELLS) {
			let { element, rank } = SPELLBOOK[spell];
			expect(html).not.toContain(t(`magic.spells.${spell}.about`));
			expect(placeIn(html, spell)).toContain(
				`${t(`magic.elements.${element}`)}, ${t(`magic.ranks.${rank}`)}`,
			);
		}
	});
});

test("tells where the first one came from and where its book is", async () => {
	let html = await show(collector());
	expect(placeIn(html, "spark")).toMatch(/floor 12.*chest stays/);
	expect(placeIn(html, "shard")).toMatch(/shop.*don(&#39;|&#x27;|')t have its book/);
	expect(placeIn(html, "gust")).toMatch(/Nobody wrote.*in your bag/);
	expect(html).toContain(`3 of ${SPELLS.length} collected`);
});

test("marks a branch once its four spells were got", async () => {
	let progress = readyProgress();
	for (let spell of SPELLS) {
		if (SPELLBOOK[spell].element === "ice") noteSpell(progress.library, spell, null);
	}
	let html = await show(progress);
	expect(html).toContain("Ice, complete");
	expect(html.match(/, complete/g)).toHaveLength(1);
});

test("only a book of the library can go to the bag, and it still opens on closing it", async () => {
	let { magic } = readyProgress();
	let open = (isShelved: boolean) =>
		renderToString(
			<GrimoireMenu
				id="book"
				t={translatorFor("en")}
				spell="storm"
				magic={magic}
				isShelved={isShelved}
			/>,
		);
	let shelved = await open(true);
	expect(shelved).toContain('value="take-book"');
	expect(shelved.match(/<button[^>]*autofocus[^>]*>/)?.[0]).toContain('value="close-book"');
	expect(await open(false)).not.toContain("take-book");
});

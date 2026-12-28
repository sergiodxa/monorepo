/**
 * The library: its shelves with every branch, and the books of one, which tell what is in each place and
 * keep the name of one never got to themselves.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "remix/component/server";
import { describe, expect, test } from "vitest";

import type { SpellElement, SpellId } from "~/app/services/game/magic/spells";
import type { Progress } from "~/app/services/game/types";

import { noteSpell } from "~/app/services/game/library";
import { SPELL_ELEMENTS, SPELLBOOK, SPELLS } from "~/app/services/game/magic/spells";
import { translatorFor } from "~/app/services/play/language";
import { readyProgress } from "~/app/test/game";

import { GrimoireMenu } from "./grimoire-menu";
import { LibraryMenu } from "./library-menu";

/** The library of a playthrough, as the page gets it, on the shelves or on one of the books. */
function show(
	progress: Progress,
	{ branch = "fire", language = "en", spell = null }: Partial<Shown> = {},
): Promise<string> {
	return renderToString(
		<LibraryMenu
			id="library"
			t={translatorFor(language)}
			progress={progress}
			says="Hello."
			branch={branch}
			spell={spell}
			device="keyboard"
		/>,
	);
}

/** What the library shows, and in which language. */
interface Shown {
	branch: SpellElement;
	spell: SpellId | null;
	language: "en" | "es";
}

/** The library with the pointer on a book. */
function showBook(progress: Progress, spell: SpellId): Promise<string> {
	return show(progress, { branch: SPELLBOOK[spell].element, spell });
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

describe.each(["en", "es"] as const)("the library in %s", (language) => {
	test("has every branch on its shelves, starts on the first and misses no text", async () => {
		let html = await show(collector(), { language });
		for (let element of SPELL_ELEMENTS)
			expect(html, element).toContain(`value="branch:${element}"`);
		expect(html.match(/<button[^>]*autofocus[^>]*>/g)).toHaveLength(1);
		expect(html.match(/<button[^>]*autofocus[^>]*>/)?.[0]).toContain("branch:fire");
		expect(html).not.toMatch(/\{\$|belongings\.|magic\./);
	});

	test("shows the four books of each branch, and never names one that was not got yet", async () => {
		let t = translatorFor(language);
		for (let branch of SPELL_ELEMENTS) {
			let spells = SPELLS.filter((spell) => SPELLBOOK[spell].element === branch);
			let html = await show(readyProgress(), { branch, language, spell: spells[0]! });
			expect(html.match(/data-offer/g)).toHaveLength(spells.length);
			for (let spell of spells) {
				expect(html).not.toContain(t(`magic.spells.${spell}.about`));
				expect(placeIn(html, spell)).toContain(
					`${t(`magic.elements.${branch}`)}, ${t(`magic.ranks.${SPELLBOOK[spell].rank}`)}`,
				);
			}
		}
	});
});

test("tells where the first one came from and where its book is", async () => {
	let progress = collector();
	expect(placeIn(await showBook(progress, "spark"), "spark")).toMatch(/floor 12.*chest stays/);
	expect(placeIn(await showBook(progress, "shard"), "shard")).toMatch(
		/shop.*don(&#39;|&#x27;|')t have its book/,
	);
	let html = await showBook(progress, "gust");
	expect(placeIn(html, "gust")).toMatch(/Nobody wrote.*in your bag/);
	expect(html).toContain(`3 of ${SPELLS.length} collected`);
});

test("only the pointer among the books lets it move there, and only on the shelves along them", async () => {
	let resting = (html: string) => html.match(/<div[^>]*data-resting[^>]*>/g)!.join();
	expect(resting(await show(collector()))).toContain('id="library-books"');
	expect(resting(await showBook(collector(), "spark"))).not.toContain('id="library-books"');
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

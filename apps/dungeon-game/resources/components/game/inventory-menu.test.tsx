/**
 * The windows with slots say in words everything that their drawings show, in both languages.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "remix/component/server";
import { expect, test } from "vitest";

import { plainWeapon } from "~/app/services/game/gear";
import { createGems } from "~/app/services/game/items";
import { translatorFor } from "~/app/services/play/language";
import { startGame } from "~/app/test/game";
import { pieceNamed } from "~/app/test/named";

import { ChestMenu } from "./chest-menu";
import { CollectionMenu } from "./collection-menu";
import { InventoryMenu } from "./inventory-menu";

test.each(["en", "es"] as const)("every place has a name, in %s", async (locale) => {
	let t = translatorFor(locale);
	let progress = startGame(7).progress;
	progress.bag.items = [
		{ ...plainWeapon("knife", "iron", "dagger"), rarity: "rare", condition: 0.1 },
		createGems(12),
	];
	let inventory = await renderToString(
		<InventoryMenu id="inv" t={t} progress={progress} shards={40} pictures={null} paint={null} />,
	);
	let chest = await renderToString(<ChestMenu id="chest" t={t} progress={progress} says="" />);

	for (let html of [inventory, chest]) {
		expect(html).toContain(t("items.rarities.rare"));
		expect(html).toContain('value="trade:knife"');
		expect(html).not.toMatch(/belongings\.|items\./);
	}
	expect(inventory.match(/value="trade:/g)).toHaveLength(8);
	expect(inventory).toContain("40/200");
	expect(chest).toContain('value="store-all"');
	expect(chest).toContain('value="take-coins"');
});

test.each(["en", "es"] as const)(
	"the Collection has a place for every piece of a set begun and no button to empty it, in %s",
	async (locale) => {
		let t = translatorFor(locale);
		let progress = startGame(7).progress;
		progress.chest.items = [pieceNamed("typhon-head"), pieceNamed("gram"), createGems(12)];
		progress.bag.items = [pieceNamed("typhon-body")];
		let html = await renderToString(
			<CollectionMenu id="collection" t={t} progress={progress} says="" />,
		);
		expect(html.match(/value="trade:[^"]+"/g)).toEqual([
			'value="trade:typhon-head"',
			'value="trade:place:typhon-body"',
			'value="trade:place:typhon-feet"',
			'value="trade:gram"',
		]);
		for (let [state, piece] of [
			["bag", "typhon-body"],
			["missing", "typhon-feet"],
		] as const) {
			let item = t(`items.uniques.${piece}`);
			expect(html).toContain(t(`belongings.collection.places.${state}`, { item }));
		}
		expect(html).not.toContain("take-all");
		expect(html).not.toMatch(/belongings\.|items\./);
	},
);

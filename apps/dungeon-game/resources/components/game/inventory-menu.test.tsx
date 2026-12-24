/**
 * The windows with slots say in words everything that their drawings show, in both languages.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { renderToString } from "remix/component/server";
import { expect, test } from "vitest";

import { Game } from "~/app/services/game/engine";
import { plainWeapon } from "~/app/services/game/gear";
import { createPart } from "~/app/services/game/items";
import { translatorFor } from "~/app/services/play/language";

import { ChestMenu } from "./chest-menu";
import { InventoryMenu } from "./inventory-menu";

test.each(["en", "es"] as const)("every place has a name, in %s", async (locale) => {
	let t = translatorFor(locale);
	let progress = new Game(7).progress;
	progress.bag.items = [
		{ ...plainWeapon("knife", "iron", "dagger"), rarity: "rare", condition: 0.1 },
		createPart("wing", 12),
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

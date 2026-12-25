/**
 * What lies on the floor of a room for the character to take: the crystals that jump out of a foe, items,
 * bags, chests, and the adventurers who did not come back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Fixture, Item, Vector } from "~/app/services/game/types";
import type { Artwork } from "~/resources/art/artwork";
import type { Picture } from "~/resources/art/sprite";

import { isEquipment, isStack } from "~/app/services/game/items";
import { SPELLBOOK } from "~/app/services/game/magic/spells";
import { place, sizeOf, snap } from "~/resources/art/sprite";

import { iconFor } from "../items";

import type { Brush, Scene } from "./scene";

import { castShadow } from "./brush";

/** A name for everything that is drawn like an item, so each picture is made once. */
export function nameOf(item: Item): string {
	if (isStack(item)) return item.id;
	if (item.type === "grimoire") return `grimoire-${SPELLBOOK[item.spell].element}`;
	if (item.type === "accessory") return item.shape;
	let kind = item.type === "weapon" ? item.weapon : item.type;
	return `${kind}-${item.type === "armor" ? item.slot : ""}-${item.material}`;
}

/** Draws an item where it lies, with a glint now and then over a gem and the pieces above the common. */
function drawItem(brush: Brush, artwork: Artwork, item: Item, at: Vector, time: number): void {
	let picture = artwork.dropped(nameOf(item), () => iconFor(item));
	if (picture === null) return;
	let { height, width } = sizeOf(picture);
	place(brush.context, picture, snap(at.x - width / 2), snap(at.y - height + 1));
	let isBright = isEquipment(item) ? item.rarity !== "common" : item.type === "gem";
	if (!isBright) return;
	let glint = artwork.glints[Math.floor((time * 6 + at.x * 0.1) % 12)];
	if (glint !== undefined) place(brush.context, glint, snap(at.x), snap(at.y - height));
}

/** Draws a dropped bag, a chest or an item by the middle of its foot. */
export function drawLoot(brush: Brush, artwork: Artwork, fixture: Fixture, time: number): void {
	let { item, kind, x, y } = fixture;
	if (kind === "loot" && item !== undefined) {
		drawItem(brush, artwork, item, { x, y }, time);
		return;
	}
	let isChest = kind === "chest";
	castShadow(brush, x, y, isChest ? 1.4 : 1);
	let picture = artwork.items.BAG;
	if (isChest) picture = artwork.chests[fixture.isOpen === true ? "empty" : "closed"];
	let { height, width } = sizeOf(picture);
	place(brush.context, picture, snap(x - width / 2), y - height);
}

/** Draws a fallen adventurer by the middle of its foot; the same number is always the same person. */
export function drawFallen(
	{ context }: Brush,
	{ fallen }: Artwork,
	{ x, y }: Vector,
	who: { index: number; isSearched: boolean },
): void {
	let victim = fallen[who.index % fallen.length]!;
	drawLying({ context }, who.isSearched ? victim.searched : victim.untouched, { x, y });
}

/** Draws somebody lying on the floor by the middle of their foot. */
export function drawLying(
	{ context }: Pick<Brush, "context">,
	picture: Picture,
	{ x, y }: Vector,
): void {
	let { height, width } = sizeOf(picture);
	place(context, picture, snap(x - width / 2), snap(y - height + 2));
}

/** Draws the crystals on the floor, under everything that stands: they jump out and then float. */
export function drawCrystals(brush: Brush, { artwork, game, time }: Scene): void {
	for (let crystal of game.room.crystals) {
		let picture = artwork.crystals[crystal.size]!;
		let jump = crystal.time < 0.35 ? Math.sin((crystal.time / 0.35) * Math.PI) * 12 : 0;
		let { height, width } = sizeOf(picture);
		let y = crystal.y - height + Math.sin(time * 4) * 1.5 - jump;
		castShadow(brush, crystal.x, crystal.y + 2);
		place(brush.context, picture, snap(crystal.x - width / 2), snap(y));
	}
}

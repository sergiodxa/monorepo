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

/** The rays behind a piece that luck made better: how many, their near and far ends in units, and the turns they make in a second. */
const RAYS = { count: 8, from: 7, long: 14, short: 11, turns: 0.06 } as const;

/** What rises from it: how many sparks, how high in units, and how many times in a second. */
const SPARKS = { count: 5, high: 20, pace: 0.7 } as const;

/** The gold of luck, and the green of a clover. */
const LUCKY_PAINTS = ["#fff6c0", "#ffd35a", "#8ef07c"] as const;

/** Whether a fixture is a piece that luck made better, which nobody has picked up yet. */
export function isLucky({ item }: Pick<Fixture, "item">): boolean {
	return item !== undefined && isEquipment(item) && item.isLucky === true;
}

/** Draws the rays and the sparks of a lucky piece around its middle; for somebody who asked for less motion they stay still. */
function drawLuck({ context }: Brush, { x, y }: Vector, time: number): void {
	for (let ray = 0; ray < RAYS.count; ray++) {
		let turn = (ray / RAYS.count + time * RAYS.turns) * Math.PI * 2;
		let far = ray % 2 === 0 ? RAYS.long : RAYS.short;
		context.fillStyle = LUCKY_PAINTS[ray % 2]!;
		for (let along = RAYS.from; along < far; along++) {
			context.globalAlpha = 1 - (along - RAYS.from) / (far - RAYS.from + 1);
			context.fillRect(snap(x + Math.cos(turn) * along), snap(y + Math.sin(turn) * along), 1, 1);
		}
	}
	for (let spark = 0; spark < SPARKS.count; spark++) {
		let risen = (time * SPARKS.pace + spark / SPARKS.count) % 1;
		context.globalAlpha = 1 - risen;
		context.fillStyle = LUCKY_PAINTS[spark % LUCKY_PAINTS.length]!;
		let across = ((spark * 7) % 17) - 8;
		context.fillRect(snap(x + across), snap(y + 4 - risen * SPARKS.high), 1.5, 1.5);
	}
	context.globalAlpha = 1;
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
export function drawLoot(brush: Brush, scene: Scene, fixture: Fixture): void {
	let { artwork, effects, time } = scene;
	let { item, kind, x, y } = fixture;
	if (kind === "loot" && item !== undefined) {
		if (isLucky(fixture)) drawLuck(brush, { x, y: y - 6 }, effects.calm ? 0 : time);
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

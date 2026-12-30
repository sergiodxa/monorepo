/**
 * What makes the things on the floor easy to find: the column of light over a great find, and the glint of
 * what else waits in the dark for the character to pick it up.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { GreatRarity } from "~/app/services/game/finds";
import type { Loot } from "~/app/services/game/pack";
import type { Picture } from "~/resources/art/sprite";

import { isGreat } from "~/app/services/game/finds";
import { isAwake } from "~/app/services/game/foes";
import { isEquipment } from "~/app/services/game/items";
import { waitingIn } from "~/app/services/game/pack";
import { KEEPER } from "~/resources/art/keeper";
import { RARITY_COLORS } from "~/resources/art/loot-icons";
import { DETAIL, place, snap } from "~/resources/art/sprite";

import type { Brush, Scene } from "./scene";

/** The size of a column in units: how wide it is at its foot, and how high it reaches. */
const COLUMN = { width: 16, height: 84 } as const;

/**
 * How much of a column shows: whole while nothing threatens, and faint in a fight, so whatever a foe is
 * about to do is read through it.
 */
const SHOWS = { calm: 0.85, fight: 0.3 } as const;

/**
 * The bright threads inside the column of each rank, in units from its middle, so each is told apart
 * without its color.
 */
const THREADS: Readonly<Record<GreatRarity, ReadonlyArray<number>>> = {
	legendary: [0],
	mythic: [-3, 3],
	trophy: [-5, 5],
	set: [-4, 0, 4],
};

/** What rises inside a column: how many motes, and how many times in a second each one goes up. */
const MOTES = { count: 5, pace: 0.45 } as const;

/** How the glint of what lies in the dark comes and goes: its seconds, and the share of them it shows. */
const GLINT = { every: 1.8, lasts: 0.45 } as const;

/** The color of the glint of what has no rank. */
const PLAIN = "#ffffff";

/** The column of each rank, drawn once. */
const COLUMNS = new Map<GreatRarity, Picture>();

/** Paints a column: strong at its foot and gone at its top, in steps of whole pixels. */
function paintColumn(context: CanvasRenderingContext2D, rarity: GreatRarity): void {
	let [light, middle] = RARITY_COLORS[rarity];
	let { height, width } = COLUMN;
	context.setTransform(DETAIL, 0, 0, DETAIL, 0, 0);
	for (let up = 0; up < height; up += 2) {
		let left = 1 - up / height;
		let y = height - up - 2;
		for (let [inset, strength] of [
			[0, 0.14],
			[2, 0.16],
			[5, 0.2],
		] as const) {
			context.globalAlpha = strength * left;
			context.fillStyle = middle;
			context.fillRect(inset, y, width - inset * 2, 2);
		}
		context.globalAlpha = 0.8 * left * left;
		context.fillStyle = light;
		for (let across of THREADS[rarity]) context.fillRect(width / 2 + across - 0.5, y, 1, 2);
	}
	context.globalAlpha = 1;
}

/** The column of a rank. */
function columnOf(rarity: GreatRarity): Picture {
	let known = COLUMNS.get(rarity);
	if (known !== undefined) return known;
	let picture = KEEPER.picture(COLUMN.width * DETAIL, COLUMN.height * DETAIL, (context) =>
		paintColumn(context, rarity),
	);
	COLUMNS.set(rarity, picture);
	return picture;
}

/** Draws the ring of light around the foot of a column. */
function drawFoot({ context }: Brush, { x, y }: Loot, paint: string): void {
	context.fillStyle = paint;
	for (let dot = 0; dot < 16; dot++) {
		let turn = (dot / 16) * Math.PI * 2;
		context.fillRect(snap(x + Math.cos(turn) * 11), snap(y - 1 + Math.sin(turn) * 5), 1.5, 1);
	}
}

/** Draws the column over a great find; its motes stay where they are for who asks for less motion. */
function drawColumn(brush: Brush, scene: Scene, loot: Loot, rarity: GreatRarity): void {
	let { context } = brush;
	let { effects, game, time } = scene;
	let whole = game.room.foes.some(isAwake) ? SHOWS.fight : SHOWS.calm;
	let breath = effects.calm ? 1 : 0.92 + 0.08 * Math.sin(time * 2);
	let [light] = RARITY_COLORS[rarity];
	context.save();
	context.globalAlpha = whole * breath;
	drawFoot(brush, loot, light);
	place(
		context,
		columnOf(rarity),
		snap(loot.x - COLUMN.width / 2),
		snap(loot.y - COLUMN.height + 1),
	);
	context.fillStyle = light;
	for (let mote = 0; mote < MOTES.count; mote++) {
		let risen = ((effects.calm ? 0 : time * MOTES.pace) + mote / MOTES.count) % 1;
		context.globalAlpha = whole * (1 - risen);
		let across = ((mote * 5) % 11) - 5;
		context.fillRect(snap(loot.x + across), snap(loot.y - 4 - risen * COLUMN.height * 0.7), 1, 1.5);
	}
	context.restore();
}

/** Draws the glint of something that waits, a small cross of the color of its rank. */
function drawGlint({ context }: Brush, { effects, time }: Scene, loot: Loot): void {
	let phase = effects.calm ? 0.5 : ((time + loot.x * 0.013) % GLINT.every) / GLINT.lasts;
	if (phase >= 1) return;
	let { item, x, y } = loot;
	let strength = Math.sin(phase * Math.PI) * (effects.calm ? 0.5 : 0.9);
	let long = strength > 0.6 ? 2 : 1;
	context.save();
	context.globalAlpha = strength;
	context.fillStyle = isEquipment(item) ? RARITY_COLORS[item.rarity][0] : PLAIN;
	context.fillRect(snap(x - long), snap(y - 7), long * 2 + 1, 1);
	context.fillRect(snap(x), snap(y - 7 - long), 1, long * 2 + 1);
	context.restore();
}

/**
 * Draws over the dark what waits in the room for the character. It goes under every warning of an attack,
 * and nothing shows while the view moves between two rooms.
 */
export function drawFinds(brush: Brush, scene: Scene): void {
	let { game } = scene;
	if (game.place !== "floor" || game.travel !== null) return;
	for (let loot of waitingIn(game.room)) {
		let { item } = loot;
		if (isGreat(item)) drawColumn(brush, scene, loot, item.rarity);
		else if (loot.isLeft !== true) drawGlint(brush, scene, loot);
	}
}

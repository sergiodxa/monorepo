/**
 * The equipment a cheat makes: a piece to measure, as an artisan would work it, or one with a name, as the
 * dungeon gives it. What can be asked for comes from the same lists, so whatever joins them can be made.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";

import type { CommissionRequest } from "../economy/state";
import type { Game } from "../engine";
import type { KindOfPiece, Shape } from "../loot";
import type { Equipment, Material, Rarity, UniqueId } from "../types";

import { LOOT, RARITY } from "../balance";
import { MADE, makeOrder } from "../economy/artisans";
import { weaponOfGod } from "../gifts";
import { UNIQUE_PIECES } from "../items";
import { effectsFor, kindOf, makeNamed, materialsFor, materialWeights } from "../loot";
import { namesInUse, objectsInUse } from "../magic/objects";
import { takenIn } from "../named/having";
import { isFang } from "../sets/reforge";
import { RARITIES, WEAPON_KINDS } from "../types";

import { DEEPEST } from "./balance";

/** A piece with a name, for a floor and of a material, which is null for an accessory. */
export interface NamedRequest {
	unique: UniqueId;
	level: number;
	material: Material | null;
}

/** The kinds of piece that go together in a list. */
export type PieceGroup = "weapons" | "armor" | "magic" | "accessories";

/** Every kind of piece there is, by the group it goes in. */
export function piecesByGroup(): Readonly<Record<PieceGroup, ReadonlyArray<Shape>>> {
	return {
		weapons: WEAPON_KINDS.map((weapon) => ({ type: "weapon", weapon })),
		armor: [
			{ type: "shield" },
			{ type: "armor", slot: "head" },
			{ type: "armor", slot: "body" },
			{ type: "armor", slot: "feet" },
		],
		magic: objectsInUse().map((focus) => ({ type: "focus", focus })),
		accessories: [
			{ type: "accessory", shape: "ring" },
			{ type: "accessory", shape: "amulet" },
		],
	};
}

/** The pieces with a name of each kind that has any, the most common of them first. */
export function namesByKind(): { kind: KindOfPiece; names: UniqueId[] }[] {
	let rank = (name: UniqueId) => RARITIES.indexOf(UNIQUE_PIECES[name].rarity);
	let names = namesInUse().sort((one, other) => rank(one) - rank(other));
	return Object.values(piecesByGroup())
		.flat()
		.map((shape) => {
			let kind = kindOf(shape);
			return { kind, names: names.filter((name) => kindOf(UNIQUE_PIECES[name]) === kind) };
		})
		.filter((group) => group.names.length > 0);
}

/** The rarities a kind of piece can be made with to measure; an accessory is nothing without a property. */
export function raritiesFor({ type }: Shape): Rarity[] {
	return MADE.filter((rarity) => type !== "accessory" || RARITY[rarity].properties.to > 0);
}

/** The materials a piece with a name can be found in on a floor. */
export function materialsAt(unique: UniqueId, level: number): Material[] {
	return materialWeights(materialsFor(UNIQUE_PIECES[unique]), level)
		.filter(([, weight]) => weight > 0)
		.map(([material]) => material);
}

/** A floor a piece can be made for, from the one given. */
function levelFrom(level: number, least = 1): number {
	return Math.min(DEEPEST, Math.max(least, Math.round(level) || least));
}

/** The material asked for when it is one of some, or else the best of them; null when there are none. */
function materialAmong(
	materials: ReadonlyArray<Material>,
	asked: Material | null,
	other: Material | undefined,
): Material | null {
	if (asked !== null && materials.includes(asked)) return asked;
	return other ?? null;
}

/** A request with only what its kind of piece can have, which keeps every other choice as it was. */
export function fitCraft(request: CommissionRequest): CommissionRequest {
	let { chosen, level, material, piece, properties } = request;
	let materials = materialsFor(piece);
	let effects = effectsFor(piece);
	let counts = raritiesFor(piece).map((rarity) => RARITY[rarity].properties.to);
	let count = Math.min(Math.max(...counts), Math.max(Math.min(...counts), Math.round(properties)));
	return {
		piece,
		material: materialAmong(materials, material, materials[0]),
		level: levelFrom(level),
		properties: count,
		chosen: [...new Set(chosen)].filter((effect) => effects.includes(effect)).slice(0, count),
	};
}

/** A piece with a name from a floor names are found on, in a material that floor gives. */
export function fitNamed({ level, material, unique }: NamedRequest): NamedRequest {
	let floor = levelFrom(level, LOOT.named);
	let materials = materialsAt(unique, floor);
	return {
		unique,
		level: floor,
		material: materialAmong(materials, material, materials.at(-1)),
	};
}

/** The id of the next piece of a playthrough. */
function nextId({ progress }: Game): string {
	return `cheat-${progress.made + 1}`;
}

/** The piece to measure that would be made now, exactly as it will be until another one is. */
export function craftedFor(game: Game, request: CommissionRequest): Equipment {
	return makeOrder(game.seed, nextId(game), fitCraft(request));
}

/** The piece with a name that would be made now. A playthrough gets the same properties for a name every time. */
export function namedFor(game: Game, request: NamedRequest): Equipment {
	let id = nextId(game);
	let { level, material, unique } = fitNamed(request);
	let made = makeNamed(createRandom(game.seed).derive(`cheat-${unique}`), id, unique, {
		level,
		material,
	});
	return isFang(made) ? { ...made, weapon: weaponOfGod(game.progress.god) } : made;
}

/** Whether a name is already somewhere in the playthrough, so there is no second one of it. */
export function isHad(game: Game, unique: UniqueId): boolean {
	return takenIn(game)().has(unique);
}

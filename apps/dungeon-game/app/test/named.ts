/**
 * The pieces with a name for tests: each one as good as new, and the gear of a character who has it in use, so
 * a test asks for a piece by its name alone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Equipment, Gear, UniqueId } from "../services/game/types";

import { WEAPONS } from "../services/game/balance";
import { plainArmor, plainFocus, plainShield, plainWeapon } from "../services/game/gear";
import { UNIQUE_PIECES } from "../services/game/items";

/** A piece with a name, as good as new and without properties. */
export function pieceNamed(unique: UniqueId, id: string = unique): Equipment {
	let piece = UNIQUE_PIECES[unique];
	let made = { rarity: piece.rarity, unique, level: 1 };
	switch (piece.type) {
		case "weapon":
			return { ...plainWeapon(id, "iron", piece.weapon), ...made };
		case "shield":
			return { ...plainShield(id, "iron"), ...made };
		case "armor":
			return { ...plainArmor(id, "leather", piece.slot), ...made };
		case "focus":
			return { ...plainFocus(id, "wood", piece.focus), ...made };
		case "accessory":
			return {
				id,
				type: "accessory",
				shape: piece.shape,
				properties: [],
				...made,
			};
	}
}

/** The same piece without its name, to compare what the name adds. */
export function unnamed(unique: UniqueId): Equipment {
	return { ...pieceNamed(unique), unique: null };
}

/** What wearing a piece changes of the gear: its own place, and the other hand for what fills both. */
export function wearing(piece: Equipment): Partial<Gear> {
	switch (piece.type) {
		case "weapon":
			return WEAPONS[piece.weapon].hands === 2 ? { right: piece, left: null } : { right: piece };
		case "shield":
		case "focus":
			return { left: piece };
		case "armor":
			return { [piece.slot]: piece };
		case "accessory":
			return { accessory: piece };
	}
}

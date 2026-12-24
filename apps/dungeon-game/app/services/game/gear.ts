/**
 * What the character wears and carries: what a new playthrough starts with, what weight and material
 * change in a fight, and the pieces the smith makes to order.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Effects } from "./progress";
import type {
	ArmorItem,
	ArmorSlot,
	Belt,
	EffectId,
	Gear,
	GearKind,
	GearMaterials,
	GearPiece,
	Material,
	Property,
	Protection,
	ShieldItem,
	Slot,
	UniqueId,
	WeaponItem,
	WeaponKind,
} from "./types";
import type { HitEffects } from "./weapons/effects";

import { BELT, BLADE, FISTS, HEAVY_FROM, WEAPONS, WEIGHT, WORN_FROM } from "./balance";
import { armorOf, powerOf, protectionOfItem, shieldOf } from "./items";
import { SLOTS } from "./types";

/** The pieces the smith makes to order, in the order the menus show them. */
export const GEAR_KINDS = ["sword", "armor", "shield"] as const satisfies ReadonlyArray<GearKind>;

/** The materials the smith makes each piece in, from the starting one to the best. */
export const MATERIALS = {
	sword: ["iron", "steel", "orichalcum"],
	armor: ["leather", "iron", "steel"],
	shield: ["wood", "iron", "steel"],
} as const satisfies { [K in GearKind]: ReadonlyArray<GearMaterials[K]> };

/** The slot each of those pieces goes in. */
export const SLOT_OF = { sword: "main", armor: "body", shield: "off" } as const satisfies Record<
	GearKind,
	Slot
>;

/** The slots of armor, in the order it is worn from top to bottom. */
const ARMOR_SLOTS = ["head", "body", "feet"] as const satisfies ReadonlyArray<ArmorSlot>;

/** A plain weapon, as the smith makes it. */
export function plainWeapon(id: string, material: Material, weapon: WeaponKind): WeaponItem {
	return { ...plain(id, material), type: "weapon", weapon };
}

/** A plain shield, as the smith makes it. */
export function plainShield(id: string, material: Material): ShieldItem {
	return { ...plain(id, material), type: "shield" };
}

/** A plain piece of armor, as the smith makes it. */
export function plainArmor(id: string, material: Material, slot: ArmorSlot): ArmorItem {
	return { ...plain(id, material), type: "armor", slot };
}

/** What every piece without properties shares. */
function plain(id: string, material: Material) {
	return {
		id,
		rarity: "common" as const,
		level: 1,
		properties: [],
		unique: null,
		material,
		condition: 1,
	};
}

/** The gear of a new character, whole. */
export function startingGear(): Gear {
	return {
		main: plainWeapon("start-main", "iron", "long-sword"),
		off: plainShield("start-off", "wood"),
		head: null,
		body: plainArmor("start-body", "leather", "body"),
		feet: null,
		accessory: null,
	};
}

/** The belt of a new character. */
export function startingBelt(): Belt {
	return { potions: BELT.start, stones: 0, selected: "potion" };
}

/** Whether armor of a material is heavy; one piece of it still leaves the character light. */
export function isHeavy(material: Material): boolean {
	return armorOf(material).heavy;
}

/** Whether the armor worn slows the character down: at least two of its three pieces are heavy. */
export function isBurdened(gear: Gear): boolean {
	let heavy = ARMOR_SLOTS.filter((slot) => {
		let piece = gear[slot];
		return piece !== null && isHeavy(piece.material);
	});
	return heavy.length >= HEAVY_FROM;
}

/** Whether a piece is close to breaking, which the page warns about. */
export function isWorn(condition: number): boolean {
	return condition <= WORN_FROM;
}

/**
 * The armor worn as one: the three pieces add their protection, and each counts for its own part of it
 * in what is left and in how fast it wears.
 */
export function protectionOf(gear: Gear): Protection {
	let pieces = armorShares(gear);
	let protection = pieces.reduce((sum, { stops }) => sum + stops, 0);
	if (protection === 0) return { protection: 0, condition: 0 };
	let condition = 0;
	let wear = 0;
	for (let { piece, share } of pieces) {
		condition += piece.condition * share;
		wear += armorOf(piece.material).wear * share;
	}
	return { protection, condition, wear };
}

/** Each piece of armor worn, with the hit it stops when whole and its share of all of them together. */
export function armorShares(gear: Gear): { piece: ArmorItem; stops: number; share: number }[] {
	let pieces = ARMOR_SLOTS.flatMap((slot) => gear[slot] ?? []);
	let total = pieces.reduce((sum, piece) => sum + protectionOfItem(piece), 0);
	return pieces.map((piece) => {
		let stops = protectionOfItem(piece);
		return { piece, stops, share: stops / total };
	});
}

/** The condition a mythic shield still guards with once it is fully worn. */
const MYTHIC_GUARD = 0.05;

/** The shield in the off hand, as a guard measures it; without one its condition is zero. */
export function guardOf(gear: Gear): { condition: number; wear?: number; cost?: number } {
	let { off } = gear;
	if (off?.type !== "shield") return { condition: 0 };
	let least = off.rarity === "mythic" ? MYTHIC_GUARD : 0;
	let { cost, wear } = shieldOf(off.material);
	return {
		condition: Math.max(least, off.condition),
		cost: off.unique === "svalinn" ? 0 : cost,
		wear,
	};
}

/** Whether a piece with a name is worn. */
export function hasUnique(gear: Gear, unique: UniqueId): boolean {
	return SLOTS.some((slot) => gear[slot]?.unique === unique);
}

/** The properties that go with every hit, whichever hand lands it: those of all but the weapons. */
export function propertiesWorn(gear: Gear): Property[] {
	let pieces = SLOTS.map((slot) => gear[slot]);
	return pieces.flatMap((piece) =>
		piece === null || piece.type === "weapon" ? [] : piece.properties,
	);
}

/** How much of an effect some properties give together. */
export function amountOf(properties: ReadonlyArray<Property>, effect: EffectId): number {
	return properties.reduce((sum, one) => sum + (one.effect === effect ? one.amount : 0), 0);
}

/** What a hit carries with what the rest of the gear adds to it. */
export function joinEffects(own: HitEffects = {}, more: HitEffects): HitEffects {
	let sum = { ...own };
	for (let [name, amount] of Object.entries(more) as [keyof HitEffects, number][]) {
		sum[name] = (sum[name] ?? 0) + amount;
	}
	return sum;
}

/** The weapon in the main hand as a hit measures it, or the bare fists. */
export function bladeOf({ main }: Gear): { power: number; wear: number; bite: number } {
	if (main === null) return { power: FISTS, wear: 0, bite: 1 };
	let { bite, wear } = BLADE[main.material];
	return { power: powerOf(main), wear: wear * WEAPONS[main.weapon].wear, bite };
}

/** The character's effects under the weight of the armor worn, with any others they come with as they were. */
export function weigh<E extends Effects>(effects: E, gear: Gear): E {
	let worn = hasUnique(gear, "talaria") ? { ...effects, rollCost: 0 } : effects;
	if (!isBurdened(gear)) return worn;
	return {
		...worn,
		speed: effects.speed * WEIGHT.speed,
		cost: effects.cost * WEIGHT.cost,
		roll: effects.roll * WEIGHT.roll,
	};
}

/** The closest material a piece the smith makes to order comes in, for one made of something else. */
const DRAWN_AS: { [K in GearKind]: Readonly<Record<Material, GearMaterials[K]>> } = {
	sword: { wood: "iron", leather: "iron", iron: "iron", steel: "steel", orichalcum: "orichalcum" },
	armor: { wood: "leather", leather: "leather", iron: "iron", steel: "steel", orichalcum: "steel" },
	shield: { wood: "wood", leather: "wood", iron: "iron", steel: "steel", orichalcum: "steel" },
};

/**
 * The weapon, the body armor and the shield as the sword, armor and shield there are drawings and names
 * for, whatever they are; null for an empty slot or an off hand without a shield.
 */
export function gearShown({ body, main, off }: Gear): { [K in GearKind]: GearPiece<K> | null } {
	let shield = off?.type === "shield" ? off : null;
	return {
		sword: main && { material: DRAWN_AS.sword[main.material], condition: main.condition },
		armor: body && { material: DRAWN_AS.armor[body.material], condition: body.condition },
		shield: shield && { material: DRAWN_AS.shield[shield.material], condition: shield.condition },
	};
}

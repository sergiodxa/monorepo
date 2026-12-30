/**
 * What the character wears and carries: what a new playthrough starts with, what weight and material
 * change in a fight, and the pieces the smith makes to order.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Focus } from "./items";
import type { Effects } from "./progress";
import type {
	ArmorItem,
	ArmorSlot,
	Belt,
	EffectId,
	Equipment,
	FocusItem,
	FocusKind,
	Gear,
	GearKind,
	GearMaterials,
	Hand,
	HeldItem,
	Item,
	Material,
	Property,
	Protection,
	ShieldItem,
	Slot,
	WeaponItem,
	WeaponKind,
} from "./types";
import type { HitEffects } from "./weapons/effects";

import { BELT, BLADE, FISTS, FOCUS, HEAVY_FROM, WEAPONS, WEIGHT, WORN_FROM } from "./balance";
import {
	armorOf,
	focusOf,
	HANDS,
	isBroken,
	isForSpells,
	isTwoHanded,
	powerOf,
	protectionOfItem,
	shieldOf,
} from "./items";
import { SLOTS } from "./types";

/** The pieces the smith makes to order, in the order the menus show them. */
export const GEAR_KINDS = ["sword", "armor", "shield"] as const satisfies ReadonlyArray<GearKind>;

/** The materials the smith makes each piece in, from the starting one to the best. */
export const MATERIALS = {
	sword: ["iron", "steel", "orichalcum"],
	armor: ["leather", "iron", "steel"],
	shield: ["wood", "iron", "steel"],
} as const satisfies { [K in GearKind]: ReadonlyArray<GearMaterials[K]> };

/** Which of those pieces an item stands for, or null for one that is none of them. */
export function pieceOf(item: Item): GearKind | null {
	if (item.type === "weapon") return "sword";
	if (item.type === "shield") return "shield";
	return item.type === "armor" && item.slot === "body" ? "armor" : null;
}

/** The hand that is not this one. */
export function otherHand(hand: Hand): Hand {
	return hand === "right" ? "left" : "right";
}

/** What a slot has that is of any use: nothing when the piece in it is broken, though it is still there. */
export function usableIn<S extends Slot>(gear: Gear, slot: S): Gear[S] {
	let item = gear[slot];
	return item !== null && isBroken(item) ? (null as Gear[S]) : item;
}

/** The weapon a hand holds by itself, or null. */
export function weaponIn(gear: Gear, hand: Hand): WeaponItem | null {
	let item = usableIn(gear, hand);
	return item?.type === "weapon" ? item : null;
}

/** The weapons held, from the right hand to the left. */
export function weaponsOf(gear: Gear): WeaponItem[] {
	let held: WeaponItem[] = [];
	for (let hand of HANDS) {
		let weapon = weaponIn(gear, hand);
		if (weapon !== null) held.push(weapon);
	}
	return held;
}

/** The weapon that fills both hands, or null. */
export function twoHanderOf(gear: Gear): WeaponItem | null {
	let weapon = weaponIn(gear, "right");
	return isTwoHanded(weapon) ? weapon : null;
}

/** The weapon for both hands the character has on, broken or not, which leaves no hand free either way. */
export function gripOf(gear: Gear): WeaponItem | null {
	return gear.right?.type === "weapon" && isTwoHanded(gear.right) ? gear.right : null;
}

/** The hand that holds the shield, or null without one. */
export function shieldHand(gear: Gear): Hand | null {
	return HANDS.find((hand) => usableIn(gear, hand)?.type === "shield") ?? null;
}

/** The object for spells held in either hand, or null. */
export function heldFocus(gear: Gear): FocusItem | null {
	let held = HANDS.map((hand) => usableIn(gear, hand)).find((item) => item?.type === "focus");
	return held?.type === "focus" ? held : null;
}

/**
 * What the hands do for spells together: the strongest thing that strikes, since a second scepter adds
 * nothing, and the object beside it.
 */
export function channelOf(gear: Gear): Focus {
	let rod = focusOf(rodOf(gear)) ?? NO_FOCUS;
	let object = focusOf(heldFocus(gear)) ?? NO_FOCUS;
	return {
		power: rod.power + object.power,
		mana: rod.mana + object.mana,
		recovery: rod.recovery + object.recovery,
		darkness: rod.darkness + object.darkness,
		allies: rod.allies + object.allies,
		own: object.own,
	};
}

/** The strongest thing held that strikes and channels spells, or null. */
export function rodOf(gear: Gear): WeaponItem | null {
	let strongest: WeaponItem | null = null;
	for (let item of weaponsOf(gear)) {
		let { power } = focusOf(item) ?? NO_FOCUS;
		if (power > (focusOf(strongest)?.power ?? 0)) strongest = item;
	}
	return strongest;
}

/** Hands with nothing made for spells. */
const NO_FOCUS: Readonly<Focus> = {
	power: 0,
	mana: 0,
	recovery: 0,
	darkness: 0,
	allies: 0,
	own: null,
};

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

/** A plain object for spells, as the smith makes it. */
export function plainFocus(id: string, material: Material, focus: FocusKind): FocusItem {
	return { ...plain(id, material), type: "focus", focus };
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
		right: plainWeapon("start-weapon", "iron", "long-sword"),
		left: plainShield("start-shield", "wood"),
		head: null,
		body: plainArmor("start-body", "leather", "body"),
		feet: null,
		accessory: null,
	};
}

/** The belt of a new character. */
export function startingBelt(): Belt {
	return { potions: BELT.start, mana: 0, stamina: 0, stones: 0, selected: "potion" };
}

/** Whether armor of a material is heavy; one piece of it still leaves the character light. */
export function isHeavy(material: Material): boolean {
	return armorOf(material).heavy;
}

/** Whether the armor worn slows the character down: at least two of its three pieces are heavy. */
export function isBurdened(gear: Gear): boolean {
	let heavy = 0;
	for (let slot of ARMOR_SLOTS) {
		let piece = gear[slot];
		if (piece !== null && isHeavy(piece.material)) heavy++;
	}
	return heavy >= HEAVY_FROM;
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
	let pieces = ARMOR_SLOTS.flatMap((slot) => usableIn(gear, slot) ?? []);
	let total = pieces.reduce((sum, piece) => sum + protectionOfItem(piece), 0);
	return pieces.map((piece) => {
		let stops = protectionOfItem(piece);
		return { piece, stops, share: stops / total };
	});
}

/** The shield held in either hand, as a guard measures it; without one its condition is zero. */
export function guardOf(gear: Gear): { condition: number; wear?: number; cost?: number } {
	let shield = HANDS.map((hand) => usableIn(gear, hand)).find((item) => item?.type === "shield");
	if (shield === undefined || shield === null) return { condition: 0 };
	let { cost, wear } = shieldOf(shield.material);
	return {
		condition: shield.condition,
		cost,
		wear,
	};
}

/** What the effects of a piece go with. */
export type EffectRule = "spells" | "own" | "answers" | "all";

/**
 * What the effects of a piece go with: every spell for what is made for them, its own hits for any other
 * weapon, every attack for a ring or an amulet, and whoever strikes from up close for armor and shields.
 */
export function ruleOf(item: Equipment): EffectRule {
	if (isForSpells(item)) return "spells";
	if (item.type === "weapon") return "own";
	return item.type === "accessory" ? "all" : "answers";
}

/** The properties that go with every attack, whatever makes it: those of the ring or the amulet. */
export function propertiesOnAll({ accessory }: Gear): ReadonlyArray<Property> {
	return accessory?.properties ?? [];
}

/**
 * The properties that answer whoever strikes from up close: those of armor and shields. A blow that no
 * shield was in the way of leaves the shield's out with `hasShield`.
 * @default hasShield true
 */
export function propertiesOnAnswer(gear: Gear, { hasShield = true } = {}): Property[] {
	return SLOTS.flatMap((slot) => {
		let piece = usableIn(gear, slot);
		if (piece === null || ruleOf(piece) !== "answers") return [];
		if (!hasShield && piece.type === "shield") return [];
		return piece.properties.filter(({ effect }) => effect !== "luck");
	});
}

/**
 * What a piece adds to a spell. One for a single hand gives a part of each effect, so two of them
 * together are worth a staff.
 */
export function propertiesOnSpell(item: HeldItem | null): Property[] {
	if (item === null || !isForSpells(item)) return [];
	let share = isTwoHanded(item) ? 1 : FOCUS.effects;
	return item.properties.map(({ amount, effect }) => ({ effect, amount: amount * share }));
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

/** A weapon as a hit measures it, or the bare fists. */
export function bladeOf(weapon: WeaponItem | null): { power: number; wear: number; bite: number } {
	if (weapon === null) return { power: FISTS, wear: 0, bite: 1 };
	let { bite, wear } = BLADE[weapon.material];
	return { power: powerOf(weapon), wear: wear * WEAPONS[weapon.weapon].wear, bite };
}

/** The character's effects under the weight of the armor worn, with any others they come with as they were. */
export function weigh<E extends Effects>(effects: E, gear: Gear): E {
	if (!isBurdened(gear)) return effects;
	return {
		...effects,
		speed: effects.speed * WEIGHT.speed,
		cost: effects.cost * WEIGHT.cost,
		roll: effects.roll * WEIGHT.roll,
	};
}

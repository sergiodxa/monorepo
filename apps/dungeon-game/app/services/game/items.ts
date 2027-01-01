/**
 * The catalog: which slot each item goes in, what it is made of, how strong it is and what it is worth.
 * Everything about an item is read from here, so the fights, the shops and the menus always agree.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { OwnShares } from "./balance";
import type { Attributes } from "./progress";
import type { SetId, SetPart, SetPieceId } from "./sets/kinds";
import type {
	AccessoryItem,
	ArmorSlot,
	BranchObject,
	Durable,
	Equipment,
	FocusKind,
	GemItem,
	Hand,
	Item,
	Material,
	Rarity,
	Slot,
	StackItem,
	UniqueId,
	WeaponKind,
} from "./types";

import {
	ACCESSORY_PRICE,
	ARMOR,
	ARMOR_SHARE,
	BLADE,
	GEAR_PRICES,
	FOCUS,
	GRIMOIRES,
	LEVEL_POWER,
	PRICE_SHARE,
	RARITY,
	SHIELD,
	WEAPONS,
} from "./balance";
import { SPELLBOOK } from "./magic/spells";
import { ATTRIBUTES, powerFrom } from "./progress";
import { jewelOf, partsOf, pieceIn, SETS, SET_PIECES } from "./sets/kinds";
import { BRANCH_OBJECTS } from "./types";

/** The materials of the blades and heads of most weapons, from the starting one to the best. */
const METALS = ["iron", "steel", "orichalcum"] as const satisfies ReadonlyArray<Material>;

/** The materials each kind of weapon is made of, from the starting one to the best. */
export const WEAPON_MATERIALS: Readonly<Record<WeaponKind, ReadonlyArray<Material>>> = {
	dagger: METALS,
	"short-sword": METALS,
	"long-sword": METALS,
	"heavy-sword": METALS,
	hammer: METALS,
	spear: METALS,
	bow: ["wood", "steel", "orichalcum"],
	cestus: ["leather", "steel", "orichalcum"],
	staff: ["wood", "steel", "orichalcum"],
	scepter: ["wood", "steel", "orichalcum"],
	trident: METALS,
	sling: ["leather", "steel", "orichalcum"],
	chakram: METALS,
};

/** The materials the objects made for spells are made of, the same as a staff's. */
export const FOCUS_MATERIALS = WEAPON_MATERIALS.staff;

/** The materials shields are made of. */
export const SHIELD_MATERIALS = ["wood", ...METALS] as const;

/** The materials armor is made of. */
export const ARMOR_MATERIALS = ["leather", ...METALS] as const;

/** What a piece of a set is. */
type SetShape = { rarity: "set" } & (
	| { type: "armor"; slot: ArmorSlot }
	| { type: "accessory"; shape: AccessoryItem["shape"] }
	| { type: "weapon"; weapon: WeaponKind }
);

/** What each piece with a name is, and its rarity. */
export const UNIQUE_PIECES: Readonly<
	Record<
		UniqueId,
		{ rarity: "legendary" | "mythic" | "set" | "trophy" } & (
			| { type: "weapon"; weapon: WeaponKind }
			| { type: "shield" }
			| { type: "armor"; slot: ArmorSlot }
			| { type: "focus"; focus: FocusKind }
			| { type: "accessory"; shape: AccessoryItem["shape"] }
		)
	>
> = {
	gram: { rarity: "legendary", type: "weapon", weapon: "long-sword" },
	fenrir: { rarity: "legendary", type: "weapon", weapon: "dagger" },
	svalinn: { rarity: "legendary", type: "shield" },
	tarnhelm: { rarity: "legendary", type: "armor", slot: "head" },
	mjolnir: { rarity: "mythic", type: "weapon", weapon: "hammer" },
	gungnir: { rarity: "mythic", type: "weapon", weapon: "spear" },
	aegis: { rarity: "mythic", type: "shield" },
	talaria: { rarity: "mythic", type: "armor", slot: "feet" },
	asterion: { rarity: "trophy", type: "armor", slot: "head" },
	mantle: { rarity: "trophy", type: "armor", slot: "body" },
	lerna: { rarity: "trophy", type: "weapon", weapon: "staff" },
	nail: { rarity: "trophy", type: "weapon", weapon: "short-sword" },
	gleipnir: { rarity: "trophy", type: "weapon", weapon: "cestus" },
	harpe: { rarity: "mythic", type: "weapon", weapon: "dagger" },
	carnwennan: { rarity: "legendary", type: "weapon", weapon: "dagger" },
	muramasa: { rarity: "mythic", type: "weapon", weapon: "short-sword" },
	damocles: { rarity: "legendary", type: "weapon", weapon: "short-sword" },
	fragarach: { rarity: "legendary", type: "weapon", weapon: "short-sword" },
	excalibur: { rarity: "mythic", type: "weapon", weapon: "long-sword" },
	durandal: { rarity: "legendary", type: "weapon", weapon: "long-sword" },
	surt: { rarity: "mythic", type: "weapon", weapon: "heavy-sword" },
	tizona: { rarity: "legendary", type: "weapon", weapon: "heavy-sword" },
	ascalon: { rarity: "legendary", type: "weapon", weapon: "heavy-sword" },
	hercules: { rarity: "legendary", type: "weapon", weapon: "hammer" },
	hephaestus: { rarity: "legendary", type: "weapon", weapon: "hammer" },
	trident: { rarity: "mythic", type: "weapon", weapon: "trident" },
	lugh: { rarity: "legendary", type: "weapon", weapon: "spear" },
	houyi: { rarity: "mythic", type: "weapon", weapon: "bow" },
	odysseus: { rarity: "legendary", type: "weapon", weapon: "bow" },
	artemis: { rarity: "legendary", type: "weapon", weapon: "bow" },
	eryx: { rarity: "mythic", type: "weapon", weapon: "cestus" },
	grendel: { rarity: "legendary", type: "weapon", weapon: "cestus" },
	melankomas: { rarity: "legendary", type: "weapon", weapon: "cestus" },
	asclepius: { rarity: "mythic", type: "weapon", weapon: "staff" },
	wukong: { rarity: "legendary", type: "weapon", weapon: "staff" },
	gridr: { rarity: "legendary", type: "weapon", weapon: "staff" },
	ayamur: { rarity: "mythic", type: "weapon", weapon: "scepter" },
	osiris: { rarity: "legendary", type: "weapon", weapon: "scepter" },
	circe: { rarity: "legendary", type: "weapon", weapon: "scepter" },
	ajax: { rarity: "legendary", type: "shield" },
	fafnir: { rarity: "mythic", type: "armor", slot: "head" },
	ra: { rarity: "legendary", type: "armor", slot: "head" },
	achilles: { rarity: "mythic", type: "armor", slot: "body" },
	nemea: { rarity: "legendary", type: "armor", slot: "body" },
	fleece: { rarity: "legendary", type: "armor", slot: "body" },
	leagues: { rarity: "legendary", type: "armor", slot: "feet" },
	theseus: { rarity: "legendary", type: "armor", slot: "feet" },
	thoth: { rarity: "mythic", type: "focus", focus: "book" },
	dead: { rarity: "legendary", type: "focus", focus: "book" },
	sibyl: { rarity: "legendary", type: "focus", focus: "book" },
	philosopher: { rarity: "mythic", type: "focus", focus: "orb" },
	pearl: { rarity: "legendary", type: "focus", focus: "orb" },
	eris: { rarity: "legendary", type: "focus", focus: "orb" },
	mimir: { rarity: "mythic", type: "focus", focus: "skull" },
	yaga: { rarity: "legendary", type: "focus", focus: "skull" },
	orpheus: { rarity: "legendary", type: "focus", focus: "skull" },
	draupnir: { rarity: "mythic", type: "accessory", shape: "ring" },
	gyges: { rarity: "legendary", type: "accessory", shape: "ring" },
	andvari: { rarity: "legendary", type: "accessory", shape: "ring" },
	horus: { rarity: "mythic", type: "accessory", shape: "amulet" },
	scarab: { rarity: "legendary", type: "accessory", shape: "amulet" },
	magatama: { rarity: "legendary", type: "accessory", shape: "amulet" },
	gjallarhorn: { rarity: "mythic", type: "focus", focus: "horn" },
	amalthea: { rarity: "legendary", type: "focus", focus: "horn" },
	olifant: { rarity: "legendary", type: "focus", focus: "horn" },
	sigrdrifa: { rarity: "mythic", type: "focus", focus: "runestone" },
	rok: { rarity: "legendary", type: "focus", focus: "runestone" },
	jelling: { rarity: "legendary", type: "focus", focus: "runestone" },
	dionysus: { rarity: "mythic", type: "focus", focus: "mask" },
	agamemnon: { rarity: "legendary", type: "focus", focus: "mask" },
	tutankhamun: { rarity: "legendary", type: "focus", focus: "mask" },
	amphitrite: { rarity: "legendary", type: "weapon", weapon: "trident" },
	retiarius: { rarity: "legendary", type: "weapon", weapon: "trident" },
	gaebulg: { rarity: "legendary", type: "weapon", weapon: "spear" },
	tathlum: { rarity: "mythic", type: "weapon", weapon: "sling" },
	waraka: { rarity: "legendary", type: "weapon", weapon: "sling" },
	balearic: { rarity: "legendary", type: "weapon", weapon: "sling" },
	hyacinthus: { rarity: "mythic", type: "weapon", weapon: "chakram" },
	acrisius: { rarity: "legendary", type: "weapon", weapon: "chakram" },
	phaistos: { rarity: "legendary", type: "weapon", weapon: "chakram" },
	scale: { rarity: "trophy", type: "accessory", shape: "amulet" },
	etna: { rarity: "trophy", type: "weapon", weapon: "hammer" },
	hide: { rarity: "trophy", type: "armor", slot: "body" },
	slough: { rarity: "trophy", type: "armor", slot: "feet" },
	root: { rarity: "trophy", type: "weapon", weapon: "scepter" },
	apple: { rarity: "trophy", type: "accessory", shape: "amulet" },
	medea: { rarity: "legendary", type: "weapon", weapon: "dagger" },
	spartacus: { rarity: "legendary", type: "weapon", weapon: "short-sword" },
	nuada: { rarity: "legendary", type: "weapon", weapon: "long-sword" },
	joyeuse: { rarity: "legendary", type: "weapon", weapon: "heavy-sword" },
	dagda: { rarity: "legendary", type: "weapon", weapon: "hammer" },
	quixote: { rarity: "legendary", type: "weapon", weapon: "spear" },
	triton: { rarity: "legendary", type: "weapon", weapon: "trident" },
	robin: { rarity: "legendary", type: "weapon", weapon: "bow" },
	ayar: { rarity: "legendary", type: "weapon", weapon: "sling" },
	discobolus: { rarity: "legendary", type: "weapon", weapon: "chakram" },
	enkidu: { rarity: "legendary", type: "weapon", weapon: "cestus" },
	merlin: { rarity: "legendary", type: "weapon", weapon: "staff" },
	midas: { rarity: "legendary", type: "weapon", weapon: "scepter" },
	arthur: { rarity: "legendary", type: "shield" },
	nights: { rarity: "legendary", type: "focus", focus: "book" },
	morgana: { rarity: "legendary", type: "focus", focus: "orb" },
	crystal: { rarity: "legendary", type: "focus", focus: "skull" },
	oberon: { rarity: "legendary", type: "focus", focus: "horn" },
	rosetta: { rarity: "legendary", type: "focus", focus: "runestone" },
	ironmask: { rarity: "legendary", type: "focus", focus: "mask" },
	moctezuma: { rarity: "legendary", type: "armor", slot: "head" },
	beowulf: { rarity: "legendary", type: "armor", slot: "body" },
	puss: { rarity: "legendary", type: "armor", slot: "feet" },
	aladdin: { rarity: "legendary", type: "accessory", shape: "ring" },
	freya: { rarity: "legendary", type: "accessory", shape: "amulet" },
	/** The mythic shields. */
	ancile: { rarity: "mythic", type: "shield" },
	mirror: { rarity: "mythic", type: "shield" },
	world: { rarity: "mythic", type: "shield" },
	prophecy: { rarity: "mythic", type: "shield" },
	charge: { rarity: "mythic", type: "shield" },
	chiron: { rarity: "mythic", type: "shield" },
	/** The legendary shields that give something back. */
	augustus: { rarity: "legendary", type: "shield" },
	lake: { rarity: "legendary", type: "shield" },
	panacea: { rarity: "legendary", type: "shield" },
	hebe: { rarity: "legendary", type: "shield" },
	/** The legendary shields that strike back. */
	ochain: { rarity: "legendary", type: "shield" },
	brynhild: { rarity: "legendary", type: "shield" },
	leonidas: { rarity: "legendary", type: "shield" },
	atlas: { rarity: "legendary", type: "shield" },
	stymphalus: { rarity: "legendary", type: "shield" },
	hippolyta: { rarity: "legendary", type: "shield" },
	hydra: { rarity: "legendary", type: "shield" },
	/** The legendary shields that resist an element. */
	salamander: { rarity: "legendary", type: "shield" },
	snowflake: { rarity: "legendary", type: "shield" },
	brontes: { rarity: "legendary", type: "shield" },
	nereus: { rarity: "legendary", type: "shield" },
	aeolus: { rarity: "legendary", type: "shield" },
	troy: { rarity: "legendary", type: "shield" },
	duban: { rarity: "legendary", type: "shield" },
	...setShapes(),
};

/** What the piece in a place of a set is. The weapon of Tiamat is a long sword until its god says otherwise. */
function shapeIn(set: SetId, part: SetPart): SetShape {
	if (part === "hand") return { rarity: "set", type: "weapon", weapon: "long-sword" };
	if (part === "jewel") return { rarity: "set", type: "accessory", shape: jewelOf(set) };
	return { rarity: "set", type: "armor", slot: part };
}

/** What each piece of a set is. */
function setShapes(): Record<SetPieceId, SetShape> {
	let shapes = SETS.flatMap((set) =>
		partsOf(set).map((part): [string, SetShape] => [pieceIn(set, part), shapeIn(set, part)]),
	);
	let own = new Set<string>(SET_PIECES);
	return Object.fromEntries(shapes.filter(([piece]) => own.has(piece))) as Record<
		SetPieceId,
		SetShape
	>;
}

/** Whether a piece is one only a boss leaves, once, which luck never finds. */
export function isTrophy({ unique }: Pick<Equipment, "unique">): boolean {
	return unique !== null && UNIQUE_PIECES[unique].rarity === "trophy";
}

/** The rarities of the pieces that are always whole, since nobody finds them twice. */
const LASTING: ReadonlySet<Rarity> = new Set<Rarity>(["mythic", "trophy", "set"]);

/** Whether a piece is always whole: a mythic one, a trophy or one of a set. */
export function isLasting({ rarity }: Pick<Equipment, "rarity">): boolean {
	return LASTING.has(rarity);
}

/** The materials an item can be made of; empty for an accessory, which has none. */
export function materialsOf(item: Equipment): ReadonlyArray<Material> {
	switch (item.type) {
		case "weapon":
			return WEAPON_MATERIALS[item.weapon];
		case "shield":
			return SHIELD_MATERIALS;
		case "focus":
			return FOCUS_MATERIALS;
		case "armor":
			return ARMOR_MATERIALS;
		case "accessory":
			return [];
	}
}

/** Whether something is worn, and not only carried. */
export function isEquipment(item: Item): item is Equipment {
	return item.type !== "grimoire" && item.type !== "gem";
}

/** Whether equal ones are kept together in one slot, with their count. */
export function isStack(item: Item): item is StackItem {
	return item.type === "gem";
}

/** Whether something is of a kind that wears down: a weapon, a shield, an object for spells or armor. */
export function isDurable(item: Item): item is Durable {
	return isEquipment(item) && item.type !== "accessory";
}

/** Whether something wears down with use, can be mended and shows how worn it is. */
export function wearsDown(item: Item): item is Durable {
	return isDurable(item) && !isLasting(item);
}

/** The ranks whose pieces stay with the character once they break, useless until somebody mends them. */
const KEPT_BROKEN: ReadonlySet<Rarity> = new Set<Rarity>(["epic", "legendary"]);

/** Whether a piece stays with the character once it breaks, for a smith to mend; any other is lost for good. */
export function staysBroken({ rarity }: Pick<Equipment, "rarity">): boolean {
	return KEPT_BROKEN.has(rarity);
}

/** Whether a piece is broken: it still takes its slot and weighs, and does nothing until it is mended. */
export function isBroken(item: Item): boolean {
	return wearsDown(item) && item.condition <= 0;
}

/** Whether an item is a weapon that takes both hands. */
export function isTwoHanded(item: Item | null): boolean {
	return item?.type === "weapon" && WEAPONS[item.weapon].hands === 2;
}

/** The two hands, in the order the menus show them. */
export const HANDS = ["right", "left"] as const satisfies ReadonlyArray<Hand>;

/** Whether the player has to choose the hand an item goes in, because either would do. */
export function needsHand(item: Item): boolean {
	return slotsOf(item) === HANDS;
}

/** The slots an item can go in; none for what is only carried. */
export function slotsOf(item: Item): ReadonlyArray<Slot> {
	switch (item.type) {
		case "weapon":
			return isTwoHanded(item) ? ["right"] : HANDS;
		case "focus":
		case "shield":
			return HANDS;
		case "armor":
			return [item.slot];
		case "accessory":
			return ["accessory"];
		case "gem":
		case "grimoire":
			return [];
	}
}

/** Gems, together. */
export function createGems(count = 1): GemItem {
	return { type: "gem", id: "gem", count };
}

/** What the floor an item is made for multiplies its strength by. */
function strengthOf(item: Durable): number {
	return 1 + (Math.max(1, item.level) - 1) * LEVEL_POWER;
}

/** How hard a weapon hits, against the starting sword, before attributes; anything else hits for zero. */
export function powerOf(item: Item): number {
	return item.type === "weapon" ? BLADE[item.material].power * strengthOf(item) : 0;
}

/** What an item in the hands does for spells. Everything but the mana is a share added to what there was. */
export interface Focus {
	/** The power of every spell. */
	power: number;
	/** The mana each hit of what the character holds gives back. */
	mana: number;
	/** How fast mana returns. */
	recovery: number;
	/** The power of the spells of darkness. */
	darkness: number;
	/** The life and the power of summoned allies. */
	allies: number;
	/** What the object of a branch does for that branch alone, or null without one. */
	own: OwnGift | null;
}

/** What the object of a branch in the hands gives to the spells of that branch. */
export interface OwnGift extends Required<OwnShares> {
	object: BranchObject;
}

/**
 * What an item in the hands does for spells, more the deeper the floor it is made for. Null for anything
 * but a staff, a scepter or an object of a mage.
 */
export function focusOf(item: Item | null): Focus | null {
	let kind = focusKindOf(item);
	if (kind === null || item === null || !("material" in item)) return null;
	let gift = FOCUS.power[item.material] * strengthOf(item);
	let { allies = 0, darkness = 0, mana, own, power, recovery = 0 } = FOCUS.kinds[kind];
	return {
		power: gift * power,
		mana,
		recovery: gift * recovery,
		darkness: gift * darkness,
		allies: gift * allies,
		own: own === undefined || !isBranchObject(kind) ? null : ownGift(kind, own, gift),
	};
}

/** Whether something made for spells is the object of a branch. */
export function isBranchObject(kind: string): kind is BranchObject {
	return BRANCH_OBJECTS.some((object) => object === kind);
}

/** What the object of a branch does, by what its material and its floor are worth. */
function ownGift(
	object: BranchObject,
	{ allies = 0, lasts = 0, power = 0, waits = 0 }: OwnShares,
	gift: number,
): OwnGift {
	return { object, allies: gift * allies, lasts: gift * lasts, power: gift * power, waits };
}

/** Which of the things made for spells an item is, or null for the rest. */
function focusKindOf(item: Item | null): keyof typeof FOCUS.kinds | null {
	if (item?.type === "focus") return item.focus;
	if (item?.type !== "weapon") return null;
	return item.weapon === "staff" || item.weapon === "scepter" ? item.weapon : null;
}

/** Whether what an item has among its effects goes with every spell, as it does for whatever is made for them. */
export function isForSpells(item: Item | null): boolean {
	return focusKindOf(item) !== null;
}

/** The strongest hit a piece of armor stops when whole; anything else stops nothing by itself. */
export function protectionOfItem(item: Item): number {
	if (item.type !== "armor") return 0;
	return armorOf(item.material).protection * ARMOR_SHARE[item.slot] * strengthOf(item);
}

/** What a material makes of armor; one armor is never made of counts as leather. */
export function armorOf(material: Material): { protection: number; wear: number; heavy: boolean } {
	return material === "wood" ? ARMOR.leather : ARMOR[material];
}

/** What a material makes of a shield; one shields are never made of counts as wood. */
export function shieldOf(material: Material): { wear: number; cost: number } {
	return material === "leather" ? SHIELD.wood : SHIELD[material];
}

/** What the character's attributes multiply the power of a kind of weapon by. */
export function skillWith(weapon: WeaponKind, attributes: Attributes): number {
	let shares = WEAPONS[weapon].attributes;
	let trained = ATTRIBUTES.reduce((sum, name) => sum + (shares[name] ?? 0) * attributes[name], 0);
	return powerFrom(trained);
}

/** The prices of an item whole, common and made for floor 1; a bow of wood costs what iron does. */
function basePrices(item: Durable): { buy: number; mend: number } {
	let kind = ({ weapon: "sword", focus: "sword", shield: "shield", armor: "armor" } as const)[
		item.type
	];
	let prices: Readonly<Partial<Record<Material, { buy: number; mend: number }>>> =
		GEAR_PRICES[kind];
	let { buy, mend } = prices[item.material] ?? GEAR_PRICES.sword.iron;
	let share = 1;
	if (item.type === "weapon") share = WEAPONS[item.weapon].price;
	if (item.type === "focus") share = FOCUS.price;
	if (item.type === "armor") share = PRICE_SHARE[item.slot];
	return { buy: buy * share, mend: mend * share };
}

/** What the floor an item is made for adds to its price. */
function levelPrice({ level }: Equipment): number {
	return 1 + (Math.max(1, level) - 1) * PRICE_SHARE.level;
}

/**
 * The coins an item costs new in a town that sees the character as neutral; gems have
 * no price.
 */
export function listPrice(item: Item): number {
	if (item.type === "gem") return 0;
	if (item.type === "grimoire") return GRIMOIRES.prices[SPELLBOOK[item.spell].rank];
	let base = item.type === "accessory" ? ACCESSORY_PRICE : basePrices(item).buy;
	return Math.round(base * RARITY[item.rarity].price * levelPrice(item));
}

/**
 * The price a sale goes by: the one of the item as it was before its first gem, since buyers pay for the
 * work of a smith. Gems are for wearing, and improving a piece to sell it brings nothing.
 */
export function salePrice(item: Item): number {
	return isEquipment(item) ? listPrice({ ...item, ...item.before }) : listPrice(item);
}

/** The coins to mend an item from broken to whole, in a town that sees the character as neutral. */
export function mendPrice(item: Durable): number {
	return basePrices(item).mend * Math.sqrt(RARITY[item.rarity].price) * levelPrice(item);
}

/** Mends a piece up to a condition, whole at most, and notes what it was mended from, which its price keeps. */
export function mendTo(item: Durable, condition: number): void {
	if (condition <= item.condition || item.condition >= 1) return;
	item.mendedFrom = Math.min(item.mendedFrom ?? 1, item.condition);
	item.condition = Math.min(1, condition);
}

/** The numbers of an item a menu can set side by side. */
export type StatId =
	| "power"
	| "speed"
	| "reach"
	| "hits"
	| "spells"
	| "recovery"
	| "darkness"
	| "allies"
	| BranchObject
	| "stamina"
	| "protection"
	| "sturdiness"
	| "properties";

/** One number to compare two objects of the same branch by. */
export function worthOfOwn({ allies, lasts, power }: OwnGift): number {
	return Math.max(allies, lasts, power);
}

/** The stats where less is better. */
const LESS_IS_BETTER: ReadonlySet<StatId> = new Set<StatId>(["stamina"]);

/** The stats of an item, with only the ones its type has. */
export function statsOf(item: Item): Partial<Record<StatId, number>> {
	switch (item.type) {
		case "weapon": {
			let { chain, stamina, wear } = WEAPONS[item.weapon];
			let time = chain.reduce((sum, swing) => sum + swing.time, 0);
			let power = chain.reduce((sum, swing) => sum + swing.power, 0) / chain.length;
			return {
				power: power * powerOf(item),
				speed: chain.length / time,
				reach: chain[0]!.reach,
				hits: chain.length,
				spells: focusOf(item)?.power ?? 0,
				stamina,
				sturdiness: 1 / (wear * BLADE[item.material].wear),
				properties: item.properties.length,
			};
		}
		case "shield": {
			let { cost, wear } = shieldOf(item.material);
			return { stamina: cost, sturdiness: 1 / wear, properties: item.properties.length };
		}
		case "focus": {
			let { allies, darkness, own, power, recovery } = focusOf(item)!;
			return {
				spells: power,
				recovery,
				darkness,
				allies,
				...(own === null ? {} : { [own.object]: worthOfOwn(own) }),
				sturdiness: 1 / BLADE[item.material].wear,
				properties: item.properties.length,
			};
		}
		case "armor":
			return {
				protection: protectionOfItem(item),
				sturdiness: 1 / armorOf(item.material).wear,
				properties: item.properties.length,
			};
		case "accessory":
			return { properties: item.properties.length };
		case "gem":
		case "grimoire":
			return {};
	}
}

/** One stat of an item beside the same one of another. */
export interface Comparison {
	stat: StatId;
	/** Zero when the other item does not have it. */
	from: number;
	to: number;
	/** Whether the change is good, or null when both are equal. */
	isBetter: boolean | null;
}

/** What changes from one item, or an empty slot, to another: every stat either of them has. */
export function compareItems(from: Item | null, to: Item): Comparison[] {
	let before = from === null ? {} : statsOf(from);
	let after = statsOf(to);
	let stats = Object.keys({ ...after, ...before }) as StatId[];
	return stats.map((stat) => {
		let [was, is] = [before[stat] ?? 0, after[stat] ?? 0];
		let isBetter = was === is ? null : is > was !== LESS_IS_BETTER.has(stat);
		return { stat, from: was, to: is, isBetter };
	});
}

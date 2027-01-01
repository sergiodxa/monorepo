/**
 * How equipment is made: its kind, material, rarity and properties, from a random stream of its own, so
 * what a playthrough finds never moves the rooms or the foes of a floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import { createRandom } from "@sdxc/random";

import type {
	ArmorSlot,
	EffectId,
	Equipment,
	FocusKind,
	Foe,
	FoeSpecies,
	Item,
	Material,
	PartKind,
	Progress,
	Property,
	Rarity,
	UniqueId,
	WeaponKind,
} from "./types";

import {
	DROPS,
	EFFECT_AMOUNTS,
	FOUND,
	GEMS,
	LEVEL_POWER,
	LOOT,
	RARITY,
	SHIELD_NAMES,
} from "./balance";
import {
	isLasting,
	ARMOR_MATERIALS,
	FOCUS_MATERIALS,
	SHIELD_MATERIALS,
	UNIQUE_PIECES,
	WEAPON_MATERIALS,
} from "./items";
import { namesInUse, objectsInUse } from "./magic/objects";
import { JEWEL_PROPERTIES } from "./sets/balance";
import { eachMonster } from "./styles/monsters";
import { RARITIES, WEAPON_KINDS } from "./types";
import { isShooting } from "./weapons/moves";

/** The kind of equipment to make. */
export type Shape =
	| { type: "weapon"; weapon: WeaponKind }
	| { type: "shield" }
	| { type: "focus"; focus: FocusKind }
	| { type: "armor"; slot: ArmorSlot }
	| { type: "accessory"; shape: "ring" | "amulet" };

/** The names a playthrough has now, each of which comes out once. */
export type Taken = () => ReadonlySet<UniqueId>;

/** One of the kinds of equipment, each of which has pieces with a name. */
export type KindOfPiece = WeaponKind | FocusKind | ArmorSlot | "shield" | "ring" | "amulet";

/** What decides a piece before luck does. */
export interface Making {
	/** The floor it is made for. */
	level: number;
	/** Multiplies the chance of each rarity above the one before it. */
	luck?: number;
	/** The luck of the character, a share added to the one of what leaves the piece. */
	fortune?: number;
	/** The kind of piece, or any. */
	shape?: Shape;
	/** The worst rarity it can have. */
	least?: Rarity;
	/** The best rarity it can have. */
	most?: Rarity;
	/** Whether it is new, or worn by whoever had it before. */
	isNew?: boolean;
	/** Tells the names that cannot come out again, asked only when a piece with a name is due. */
	taken?: Taken;
	/** What it is made of, or what its floor gives. */
	material?: Material | null;
}

/** The effects a weapon that strikes can have. */
const STRIKES = [
	"burn",
	"poison",
	"slow",
	"stun",
	"push",
	"pierce",
	"explode",
	"area",
	"stamina",
	"mana",
] as const;

/** The effects armor and shields give back to whoever hits them, and the breath they return. */
const GUARDS = ["burn", "poison", "slow", "stun", "push", "stamina", "mana"] as const;

/** The effects a piece can have that do something in a fight, apart from luck. */
export function powersFor(shape: Shape): ReadonlyArray<EffectId> {
	if (shape.type === "accessory") return GUARDS;
	if (shape.type === "focus") return STRIKES;
	if (shape.type !== "weapon") return GUARDS;
	return isShooting(shape.weapon) && shape.weapon !== "chakram"
		? [...STRIKES, "bounce", "multiply", "chase"]
		: STRIKES;
}

/** The effects a piece can have: the ones of its kind, and luck, which any can. */
export function effectsFor(shape: Shape): ReadonlyArray<EffectId> {
	return [...powersFor(shape), "luck"];
}

/** The one of some options a draw from 0 to 1 falls on, each as likely as its weight. */
export function weighted<T>(draw: number, options: ReadonlyArray<readonly [T, number]>): T {
	let total = options.reduce((sum, [, weight]) => sum + weight, 0);
	let left = draw * total;
	for (let [option, weight] of options) {
		left -= weight;
		if (left < 0) return option;
	}
	return options.at(-1)![0];
}

/** How many kinds of weapon there were at first, at the start of their list. */
const FIRST_KINDS = 10;

/**
 * A kind of weapon, each as likely as the others. Every one after the first takes an equal part of what those
 * before it had, so a seed leaves the kinds it did without it, but for the few that turn into it.
 */
export function pickWeapon(random: SeededRandom): WeaponKind {
	let place = random.next() * FIRST_KINDS;
	let kind = Math.floor(place);
	let part = place % 1;
	for (let before = FIRST_KINDS; before < WEAPON_KINDS.length; before++) {
		let kept = before / (before + 1);
		if (part < kept) part /= kept;
		else [kind, part] = [before, (part - kept) / (1 - kept)];
	}
	return WEAPON_KINDS[kind]!;
}

/** A kind of piece, with weapons the likeliest and accessories the rarest. */
export function rollShape(
	random: SeededRandom,
	types: Readonly<Record<Shape["type"], number>> = LOOT.types,
): Shape {
	let type = weighted(random.next(), Object.entries(types) as [Shape["type"], number][]);
	switch (type) {
		case "weapon":
			return { type, weapon: pickWeapon(random) };
		case "shield":
			return { type };
		case "focus":
			return { type, focus: random.pick(objectsInUse()) };
		case "armor":
			return { type, slot: random.pick(["head", "body", "feet"] as const) };
		case "accessory":
			return { type, shape: random.pick(["ring", "amulet"] as const) };
	}
}

/** The share of something that fades that a floor still has: all of it before it begins, none at its end. */
function leftOn(level: number, { from, to }: { from: number; to: number }): number {
	return Math.min(1, Math.max(0, (to - level) / (to - from)));
}

/** The rarities that go away with depth, the worst one first. */
const FADING = ["common", "uncommon"] as const;

/** The rarities that take the place of the ones that go away, so depth alone makes no piece with a name likelier. */
const HEIRS: ReadonlySet<Rarity> = new Set<Rarity>(["rare", "epic"]);

/**
 * How likely each rarity is next to the others. More luck and depth make each step up likelier, depth only down to
 * where they settle for those with a name. What fades goes to rare and epic, or to the best rarity a piece can have
 * when it can be neither.
 */
export function rarityWeights({
	fortune = 0,
	least = "common",
	level,
	luck = 1,
	most = "mythic",
}: Making): [Rarity, number][] {
	let stepOn = (floor: number) => luck * (1 + fortune) * (1 + (floor - 1) * LOOT.luckier);
	let step = stepOn(level);
	let named = stepOn(Math.min(level, LOOT.settles));
	let known = RARITIES.slice(RARITIES.indexOf(least), RARITIES.indexOf(most) + 1).filter(
		(rarity) => level >= LOOT.named || (rarity !== "legendary" && rarity !== "mythic"),
	);
	let weights = new Map(
		known.map((rarity, index) => [
			rarity,
			RARITY[rarity].weight * (isNamed(rarity) ? named : step) ** index,
		]),
	);
	for (let rarity of FADING) {
		let weight = weights.get(rarity);
		let better = known.slice(known.indexOf(rarity) + 1);
		if (weight === undefined || better.length === 0) continue;
		let heirs = better.filter((one) => HEIRS.has(one));
		if (heirs.length === 0) heirs = better.slice(-1);
		let gone = weight * (1 - leftOn(level, LOOT.fades[rarity]));
		let all = heirs.reduce((sum, heir) => sum + weights.get(heir)!, 0);
		weights.set(rarity, weight - gone);
		for (let heir of heirs) {
			let own = weights.get(heir)!;
			weights.set(heir, own + (gone * own) / all);
		}
	}
	return [...weights];
}

/**
 * How likely each of some materials is next to the others on a floor: the good ones from their own floor and
 * likelier the further below it, while the ones of the first floors go away.
 */
export function materialWeights(
	materials: ReadonlyArray<Material>,
	level: number,
): [Material, number][] {
	return materials.map((material) => {
		let { fades, from, grows, quickens, weight } = LOOT.materials[material];
		let below = level - from;
		if (below < 0) return [material, 0];
		let left = fades === null ? 1 : leftOn(level, fades);
		return [material, (weight + below * grows + below ** 2 * quickens) * left];
	});
}

/**
 * Takes an effect out of those a piece can still have. Luck takes an equal part of what each of the others
 * had, so a seed leaves the same properties it did without it, but for the few that turn into it.
 */
function drawEffect(random: SeededRandom, left: EffectId[], canBeLuck: boolean): EffectId {
	let place = random.next() * left.length;
	if (canBeLuck && place % 1 >= left.length / (left.length + 1)) return "luck";
	return left.splice(Math.floor(place), 1)[0]!;
}

/** Different properties of a piece, each with the amount its level gives. */
function rollProperties(
	random: SeededRandom,
	count: number,
	making: Making,
	shape: Shape,
): Property[] {
	let left = [...powersFor(shape)];
	let hasLuck = false;
	return Array.from({ length: Math.min(count, left.length) }, () => {
		let effect = drawEffect(random, left, !hasLuck);
		hasLuck ||= effect === "luck";
		let isWhole = effect === "bounce" || effect === "multiply";
		return propertyAt(effect, making.level, isWhole ? 1 : rollLuck(random));
	});
}

/** Whether there is as much of an effect in a piece of any floor: the ones that count whole things, and luck. */
export function isCounted(effect: EffectId): boolean {
	return effect === "bounce" || effect === "multiply" || effect === "luck";
}

/** How much of a property luck gives, around what its floor does. */
export function rollLuck(random: SeededRandom): number {
	return random.int(80, 120) / 100;
}

/** A property as a piece made for a floor has it, with its share of luck. */
export function propertyAt(effect: EffectId, level: number, luck: number): Property {
	let grown = isCounted(effect) ? 1 : (1 + (level - 1) * LEVEL_POWER) * luck;
	return { effect, amount: Math.round(EFFECT_AMOUNTS[effect] * grown * 100) / 100 };
}

/** A property of a piece made for one floor, as it would be made for another with the same luck. */
export function movedTo({ amount, effect }: Property, from: number, to: number): Property {
	let grown = isCounted(effect) ? 1 : (1 + (to - 1) * LEVEL_POWER) / (1 + (from - 1) * LEVEL_POWER);
	return { effect, amount: Math.round(amount * grown * 100) / 100 };
}

/** What tells a kind of piece from the others of its type. */
export function kindOf(shape: Shape): KindOfPiece {
	switch (shape.type) {
		case "weapon":
			return shape.weapon;
		case "shield":
			return shape.type;
		case "focus":
			return shape.focus;
		case "armor":
			return shape.slot;
		case "accessory":
			return shape.shape;
	}
}

/** The names of a rarity that luck can still find, among the ones of a kind when it is given. */
function namesLeft(rarity: Rarity, { shape, taken }: Pick<Making, "shape" | "taken">): UniqueId[] {
	let had = taken?.();
	return namesInUse().filter((name) => {
		let piece = UNIQUE_PIECES[name];
		if (piece.rarity !== rarity || had?.has(name) === true) return false;
		return shape === undefined || kindOf(piece) === kindOf(shape);
	});
}

/** Whether every piece of a rarity has a name. */
function isNamed(rarity: Rarity): boolean {
	return rarity === "legendary" || rarity === "mythic";
}

/** The rarity a draw from 0 to 1 falls on, which is epic when every name of a better one is taken. */
function rarityFor(draw: number, making: Making): Rarity {
	let rarity = weighted(draw, rarityWeights(making));
	return isNamed(rarity) && namesLeft(rarity, making).length === 0 ? "epic" : rarity;
}

/**
 * A name for a piece of a rarity, or null when it has none or every one is taken. Names of a kind already given are all
 * as likely; among every kind, those of shields are less.
 */
function rollUnique(random: SeededRandom, rarity: Rarity, making: Making): UniqueId | null {
	if (!isNamed(rarity)) return null;
	let names = namesLeft(rarity, making);
	if (names.length === 0) return null;
	if (making.shape !== undefined) return random.pick(names);
	let weightOf = (name: UniqueId) => (UNIQUE_PIECES[name].type === "shield" ? SHIELD_NAMES : 1);
	return weighted(
		random.next(),
		names.map((name) => [name, weightOf(name)] as const),
	);
}

/**
 * Makes a piece of equipment. The same stream always makes the same one, and the character's luck reads the
 * same draw again: it can only make the rarity better, and leaves any other piece as it was.
 */
export function makeEquipment(random: SeededRandom, id: string, making: Making): Equipment {
	let draw = random.next();
	let plain = rarityFor(draw, { ...making, fortune: 0 });
	let rarity = plain;
	if ((making.fortune ?? 0) > 0) {
		let lucky = rarityFor(draw, making);
		if (RARITIES.indexOf(lucky) > RARITIES.indexOf(plain)) rarity = lucky;
	}
	let unique = rollUnique(random, rarity, making);
	let shape: Shape = unique === null ? (making.shape ?? rollShape(random)) : UNIQUE_PIECES[unique];
	let least: Rarity = shape.type === "accessory" ? "uncommon" : "common";
	if (rarity === "common") rarity = least;
	let isLucky = rarity !== plain && rarity !== least;
	let piece = finish(random, id, making, { rarity, shape, unique });
	return isLucky ? { ...piece, isLucky } : piece;
}

/** Gives a piece already decided its properties, its material and how worn it is. */
function finish(
	random: SeededRandom,
	id: string,
	making: Making,
	{ rarity, shape, unique }: { rarity: Rarity; shape: Shape; unique: UniqueId | null },
): Equipment {
	let { from, to } = RARITY[rarity].properties;
	let properties = rollProperties(random, random.int(from, to), making, shape);
	let made = { id, rarity, level: Math.max(1, making.level), properties, unique };
	if (shape.type === "accessory") return { ...made, type: "accessory", shape: shape.shape };
	let worn = making.isNew ? 1 : random.int(FOUND.from * 100, FOUND.to * 100) / 100;
	let condition = isLasting({ rarity }) ? 1 : worn;
	let found = weighted(random.next(), materialWeights(materialsFor(shape), making.level));
	let material = making.material ?? found;
	if (shape.type === "weapon") {
		return { ...made, type: "weapon", weapon: shape.weapon, material, condition };
	}
	if (shape.type === "shield") return { ...made, type: "shield", material, condition };
	if (shape.type === "focus") {
		return { ...made, type: "focus", focus: shape.focus, material, condition };
	}
	return { ...made, type: "armor", slot: shape.slot, material, condition };
}

/** The materials a kind of piece can be made of, from the plainest; none for an accessory. */
export function materialsFor(shape: Shape): ReadonlyArray<Material> {
	if (shape.type === "accessory") return [];
	if (shape.type === "weapon") return WEAPON_MATERIALS[shape.weapon];
	if (shape.type === "focus") return FOCUS_MATERIALS;
	return shape.type === "shield" ? SHIELD_MATERIALS : ARMOR_MATERIALS;
}

/** Makes the next piece of a playthrough, which counts it, so each one has its own id and luck. */
export function findEquipment(seed: number, progress: Progress, making: Making): Equipment {
	let number = ++progress.made;
	return makeEquipment(createRandom(seed).derive(`loot-${number}`), `found-${number}`, making);
}

/**
 * The mythic piece of the one who went before, the only one sure to be found: a weapon the character does not
 * have, or another mythic piece once they have them all. With nothing left to give, it is an epic one.
 */
export function findMythic(
	seed: number,
	progress: Progress,
	{ level, taken }: Pick<Making, "level" | "taken">,
): Equipment {
	let id = `found-${++progress.made}`;
	let random = createRandom(seed).derive("mythic-gift");
	let names = namesLeft("mythic", { taken });
	let weapons = names.filter((name) => UNIQUE_PIECES[name].type === "weapon");
	if (names.length === 0)
		return makeEquipment(random, id, { level, isNew: true, least: "epic", most: "epic" });
	let unique = random.pick(weapons.length > 0 ? weapons : names);
	return makeNamed(random, id, unique, { level });
}

/** Makes a piece with a name, new. The rarity is the one its name has. */
export function makeNamed(
	random: SeededRandom,
	id: string,
	unique: UniqueId,
	making: Pick<Making, "level" | "material">,
): Equipment {
	let shape = UNIQUE_PIECES[unique];
	let { rarity } = shape;
	return finish(random, id, { ...making, isNew: true }, { rarity, shape, unique });
}

/** Makes the trophy of a boss, new. It takes nothing from the luck of what is found later. */
export function makeTrophy(seed: number, unique: UniqueId, level: number): Equipment {
	let random = createRandom(seed).derive(`trophy-${unique}`);
	return makeNamed(random, `trophy-${unique}`, unique, { level });
}

/** The weapon the properties of the one of a set come from, whose effects every other kind can have too. */
const ANY_KIND = { type: "weapon", weapon: "long-sword" } as const;

/**
 * Makes a piece of a set, new. Armor is as good as a common piece of its metal, and a jewel and a weapon, which is of
 * the kind asked for, have two properties; it takes nothing from the luck of what is found later.
 */
export function makeSetPiece(
	seed: number,
	unique: UniqueId,
	level: number,
	weapon: WeaponKind = "long-sword",
): Equipment {
	let id = `set-${unique}`;
	let random = createRandom(seed).derive(id);
	let shape = UNIQUE_PIECES[unique];
	let made = { id, rarity: "set" as const, level: Math.max(1, level), unique };
	if (shape.type === "armor") {
		let worn = { ...made, properties: [], material: "orichalcum" as const, condition: 1 };
		return { ...worn, type: "armor", slot: shape.slot };
	}
	if (shape.type === "weapon") {
		let properties = rollProperties(random, JEWEL_PROPERTIES, { level }, ANY_KIND);
		return { ...made, type: "weapon", weapon, properties, material: "orichalcum", condition: 1 };
	}
	let properties = rollProperties(random, JEWEL_PROPERTIES, { level }, shape);
	return {
		...made,
		properties,
		type: "accessory",
		shape: shape.type === "accessory" ? shape.shape : "ring",
	};
}

/** What a species is good for: the part of its body a neighbor may ask for, and what it is seen fighting with. */
const SPOILS: Readonly<Record<FoeSpecies, { part?: PartKind; arms?: ReadonlyArray<Shape> }>> = {
	skeleton: { part: "bone", arms: [{ type: "weapon", weapon: "short-sword" }] },
	archer: { part: "bone", arms: [{ type: "weapon", weapon: "bow" }] },
	bat: { part: "wing" },
	guard: { part: "bone", arms: [{ type: "shield" }, { type: "weapon", weapon: "short-sword" }] },
	wolf: { part: "hide" },
	goblin: { part: "ear", arms: [{ type: "weapon", weapon: "dagger" }] },
	"goblin-archer": { part: "ear", arms: [{ type: "weapon", weapon: "bow" }] },
	spider: { part: "fang" },
	treant: { part: "hide" },
	sprite: { part: "wing" },
	wasp: { part: "wing" },
	hunter: { part: "ear", arms: [{ type: "weapon", weapon: "bow" }] },
	eel: { part: "hide" },
	drowned: { part: "bone", arms: [{ type: "weapon", weapon: "spear" }] },
	crab: { part: "hide" },
	siren: { part: "ear", arms: [{ type: "weapon", weapon: "scepter" }] },
	jelly: { part: "hide" },
	golem: { part: "bone" },
	salamander: { part: "hide" },
	imp: { part: "ear", arms: [{ type: "focus", focus: "book" }] },
	"smith-shade": { part: "bone", arms: [{ type: "weapon", weapon: "hammer" }] },
	turret: { part: "bone" },
	"ice-wolf": { part: "fang" },
	fallen: { part: "bone", arms: [{ type: "weapon", weapon: "long-sword" }, { type: "shield" }] },
	wisp: { part: "wing", arms: [{ type: "focus", focus: "orb" }] },
	"frost-archer": { part: "bone", arms: [{ type: "weapon", weapon: "bow" }] },
	wight: {
		part: "bone",
		arms: [
			{ type: "weapon", weapon: "heavy-sword" },
			{ type: "focus", focus: "skull" },
		],
	},
	bellringer: { part: "bone" },
	"lantern-moth": { part: "wing" },
	"quarry-ram": { part: "hide" },
	"geode-mole": { part: "hide" },
	"prism-heron": { part: "wing" },
	"dial-tortoise": { part: "bone" },
	"marble-dancer": { part: "bone" },
	"hollow-shepherd": { part: "bone" },
	guardian: {},
	minotaur: { part: "hide", arms: [{ type: "weapon", weapon: "hammer" }] },
	arachne: { part: "fang", arms: [{ type: "weapon", weapon: "dagger" }] },
	hydra: { part: "fang", arms: [{ type: "weapon", weapon: "trident" }] },
	talos: { part: "bone", arms: [{ type: "shield" }, { type: "weapon", weapon: "cestus" }] },
	fenrir: { part: "fang", arms: [{ type: "weapon", weapon: "long-sword" }] },
	fafnir: { part: "fang", arms: [{ type: "accessory", shape: "ring" }] },
	typhon: { part: "hide", arms: [{ type: "weapon", weapon: "hammer" }] },
	leviathan: { part: "fang", arms: [{ type: "weapon", weapon: "trident" }] },
	lindorm: { part: "hide", arms: [{ type: "weapon", weapon: "spear" }] },
	nidhogg: { part: "fang", arms: [{ type: "weapon", weapon: "heavy-sword" }] },
	ladon: { part: "fang", arms: [{ type: "accessory", shape: "amulet" }] },
	forerunner: {},
	...eachMonster("spoils"),
	ifrit: { arms: [{ type: "weapon", weapon: "cestus" }] },
	gnome: { arms: [{ type: "weapon", weapon: "hammer" }] },
	sylph: { arms: [{ type: "weapon", weapon: "bow" }] },
	undine: { arms: [{ type: "weapon", weapon: "trident" }] },
	jokul: { arms: [{ type: "weapon", weapon: "hammer" }] },
	raiju: { arms: [{ type: "weapon", weapon: "dagger" }] },
	erebus: { arms: [{ type: "weapon", weapon: "staff" }] },
	lucero: { arms: [{ type: "weapon", weapon: "spear" }] },
	"tiamat-red": {},
	"tiamat-blue": {},
	"tiamat-white": {},
	"tiamat-black": {},
	"tiamat-green": {},
	"goblin-king": { part: "ear", arms: [{ type: "weapon", weapon: "hammer" }] },
	lich: { part: "bone", arms: [{ type: "weapon", weapon: "staff" }] },
	"slime-king": { part: "ear", arms: [{ type: "weapon", weapon: "cestus" }] },
	"rat-king": { part: "fang", arms: [{ type: "weapon", weapon: "dagger" }] },
	"wasp-queen": { part: "wing", arms: [{ type: "weapon", weapon: "dagger" }] },
	"toad-king": { part: "hide", arms: [{ type: "weapon", weapon: "hammer" }] },
	"triton-king": { part: "fang", arms: [{ type: "weapon", weapon: "trident" }] },
	"orc-king": {
		part: "fang",
		arms: [{ type: "shield" }, { type: "weapon", weapon: "long-sword" }],
	},
	"imp-king": { part: "wing", arms: [{ type: "weapon", weapon: "staff" }] },
	"wight-king": {
		part: "bone",
		arms: [{ type: "weapon", weapon: "long-sword" }, { type: "shield" }],
	},
	"harpy-queen": { part: "wing", arms: [{ type: "weapon", weapon: "bow" }] },
	"lamia-queen": { part: "hide", arms: [{ type: "accessory", shape: "amulet" }] },
	"lizardman-king": {
		part: "hide",
		arms: [{ type: "shield" }, { type: "weapon", weapon: "spear" }],
	},
	"oni-king": { part: "hide", arms: [{ type: "weapon", weapon: "hammer" }] },
};

/** The part of a species a neighbor may ask for, or null for one that has none. */
export function partOf(species: FoeSpecies): PartKind | null {
	return SPOILS[species].part ?? null;
}

/**
 * What a foe leaves besides its crystal, which most of them do not. The draw before the one for the arms is spent on
 * nothing, so the pieces of a seed stay the ones they were.
 */
export function spoilsOf(
	seed: number,
	progress: Progress,
	foe: Foe,
	{ fortune, level }: Pick<Making, "fortune" | "level">,
): Item[] {
	let number = ++progress.made;
	let random = createRandom(seed).derive(`spoils-${number}`);
	let { arms } = SPOILS[foe.species];
	let likelier = (foe.strong ? DROPS.strong : 1) * (foe.rare ? DROPS.rare : 1);
	random.bool();
	let hasArms = random.bool(Math.min(1, DROPS.arms * likelier));
	if (arms === undefined || !hasArms) return [];
	let luck = (foe.strong ? DROPS.luck.strong : 1) * (foe.rare ? DROPS.luck.rare : 1);
	let making = { level, luck, fortune, shape: random.pick(arms), most: DROPS.most };
	return [makeEquipment(random, `found-${number}`, making)];
}

/** What a chest holds: coins, with a piece of equipment or more of them in its place. */
export function openChest(
	seed: number,
	progress: Progress,
	{ fortune, level }: Pick<Making, "fortune" | "level">,
): { item: Item | null; coins: number } {
	let number = ++progress.made;
	let random = createRandom(seed).derive(`chest-${number}`);
	let { coins, equipment } = DROPS.chest;
	let found = random.int(coins.from, coins.to) * (1 + (level - 1) * coins.floor);
	if (!random.bool(equipment)) return { item: null, coins: Math.round(found * coins.without) };
	let making = { level, luck: DROPS.luck.chest, fortune, most: DROPS.most };
	return { item: makeEquipment(random, `found-${number}`, making), coins: Math.round(found) };
}

/** Whether the chest just opened also has a gem, from luck of its own, so the rest of it is the same. */
export function hasGem(seed: number, { made }: Pick<Progress, "made">): boolean {
	return createRandom(seed).derive(`gem-chest-${made}`).bool(GEMS.from.chest);
}

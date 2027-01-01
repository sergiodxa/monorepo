/**
 * Which element a blow on the character is of. Few of them say it with a type of damage, so it is read the way a
 * player reads it: by what flies or opens on the floor, by what it leaves on them, and by the body that strikes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Hit } from "./combat";
import type { MagicDamageType } from "./damage";
import type { MarkKind } from "./foes/mind";
import type { ArrowLook, FoeSpecies } from "./types";

import { MAGIC_DAMAGE_TYPES } from "./damage";

/** What a blow looks like: a shot in the air or a mark on the floor. */
export type BlowLook = ArrowLook | MarkKind;

/** The element each look is of, whoever it comes from. */
const LOOKS: Readonly<Partial<Record<BlowLook, MagicDamageType>>> = {
	fire: "fire",
	"ghost-flame": "fire",
	ice: "ice",
	shock: "lightning",
	wave: "water",
	water: "water",
	wind: "wind",
	feather: "wind",
	rubble: "earth",
	roots: "earth",
	stone: "earth",
	venom: "darkness",
	shade: "darkness",
	gloom: "darkness",
	beam: "light",
	ray: "light",
	energy: "energy",
};

/** What a look is in the hands of whoever uses it for something else, or null for no element at all. */
const OWN_LOOKS: Readonly<
	Partial<Record<FoeSpecies, Readonly<Partial<Record<BlowLook, MagicDamageType | null>>>>>
> = {
	sprite: { bolt: "lightning" },
	raiju: { bolt: "lightning" },
	"orc-king": { shock: "earth" },
	bellringer: { shock: null },
	cerberus: { shock: null },
	vampire: { shock: "darkness" },
	"dark-mage": { shock: "darkness", bolt: "darkness" },
};

/** Whoever is made of an element, whose claws and runs are of it too. */
const BODIES: Readonly<Partial<Record<FoeSpecies, MagicDamageType>>> = {
	"wild-fire": "fire",
	"wild-ice": "ice",
	"wild-thunder": "lightning",
	"wild-water": "water",
	"wild-air": "wind",
	"wild-earth": "earth",
	"wild-shadow": "darkness",
	"wild-light": "light",
	ifrit: "fire",
	jokul: "ice",
	raiju: "lightning",
	undine: "water",
	sylph: "wind",
	gnome: "earth",
	erebus: "darkness",
	lucero: "light",
	wisp: "ice",
	"ice-wolf": "ice",
	"frozen-knight": "ice",
	"white-slime": "ice",
	"ice-giant": "ice",
	fenrir: "ice",
	"wight-king": "ice",
};

/** Whoever pushes with its wings or its breath, so the blows of theirs that push are of wind. */
const GUSTS: ReadonlySet<FoeSpecies> = new Set(["griffin", "harpy-queen"] as const);

/** The shots and the marks made of an element, which count as spells; the rest are things somebody throws, spits or breaks. */
const SPELL_LOOKS: ReadonlySet<BlowLook> = new Set<BlowLook>([
	"fire",
	"ice",
	"bolt",
	"wind",
	"ray",
	"beam",
	"water",
	"wave",
	"energy",
	"gloom",
	"shade",
	"shock",
	"ghost-flame",
]);

/** Whether a blow on the character is a spell of a foe; what goes on burning after it lands is the floor. */
export function isSpell({ by, lingers = false, look }: Hit): boolean {
	return by?.by === "foe" && !lingers && look !== undefined && SPELL_LOOKS.has(look);
}

/** Whether a type of damage is one of the elements. */
function isElement(damage: Hit["damage"]): damage is MagicDamageType {
	return MAGIC_DAMAGE_TYPES.some((one) => one === damage);
}

/** The element of a blow on the character, or null for plain steel, teeth and stone. Poison counts as darkness. */
export function elementOf({ by, damage, effects = {}, look }: Hit): MagicDamageType | null {
	if (isElement(damage)) return damage;
	let species = by?.by === "foe" ? by.species : null;
	if (look !== undefined) {
		let own = species === null ? undefined : OWN_LOOKS[species]?.[look];
		if (own !== undefined) return own;
		let shown = LOOKS[look];
		if (shown !== undefined) return shown;
	}
	if ((effects.burn ?? 0) > 0) return "fire";
	if ((effects.poison ?? 0) > 0) return "darkness";
	if ((effects.soak ?? 0) > 0) return "water";
	if (species === null) return null;
	if (GUSTS.has(species) && (effects.drag ?? 0) < 0) return "wind";
	return BODIES[species] ?? null;
}

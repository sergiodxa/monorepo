/**
 * What a playthrough keeps of its magic: the spells in the three slots and how trained each one is, with
 * the ways to learn one from a grimoire, forget it, and improve it by using it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";
import * as checks from "remix/data-schema/checks";

import type { DamageType } from "../damage";
import type { Weave } from "../gods";
import type { GrowthEffects } from "../growth/effects";
import type { OwnGift } from "../items";
import type { GodId } from "../types";

import { GIFTS } from "../gifts";
import { powerFrom, tapered } from "../progress";

import type { SpellId } from "./spells";

import { MAGIC_POINTS, MANA, PRACTICE, SLOTS } from "./balance";
import { SPELLBOOK, SPELLS } from "./spells";

/** A spell the character knows. */
export interface KnownSpell {
	spell: SpellId;
	/** From 1, as a grimoire teaches it. */
	level: number;
	/** The casts that reached a foe since the last level. */
	uses: number;
}

/** What is saved of the character's magic. */
export interface MagicProgress {
	/** The spells by the button that casts them; null for a free one. Always as long as {@link SLOTS}. */
	slots: (KnownSpell | null)[];
	/** Whether the god already gave its first spell, so one forgotten stays forgotten. */
	gifted: boolean;
	/** What the chests have given, so luck is never bad for long and each first book comes once. */
	chests: {
		/** The chests opened in a row without a grimoire. */
		dry: number;
		/** The spells of the grimoires found, each of them once. */
		found: SpellId[];
	};
}

/**
 * A spell as a save names it. The skeleton guard and the guardian of runes of older saves read as the archer
 * and the valkyrie that took their places, so whoever knew one, or had its book, keeps it with all its practice.
 */
export const SAVED_SPELL = s.union([
	s.enum_(SPELLS),
	s.literal("skeleton-guard").transform((): SpellId => "skeleton-archer"),
	s.literal("rune-guardian").transform((): SpellId => "valkyrie"),
]);

/** A slot as the save keeps it. */
const SLOT = s.nullable(
	s.object({
		spell: SAVED_SPELL,
		level: s.number().pipe(checks.min(1)),
		uses: s.number().pipe(checks.min(0)),
	}),
);

/** A character who has yet to find a grimoire. */
function noChests(): MagicProgress["chests"] {
	return { dry: 0, found: [] };
}

/** Validates the saved magic. A save from before magic takes {@link noMagic} as its default. */
export const MAGIC_SCHEMA = s.object({
	slots: s.array(SLOT).refine((slots) => slots.length === SLOTS, "One place for each button"),
	gifted: s.boolean(),
	chests: s.defaulted(
		s.object({ dry: s.number().pipe(checks.min(0)), found: s.array(SAVED_SPELL) }),
		noChests,
	),
});

/** A character who knows no spell, as every playthrough from before magic starts. */
export function noMagic(): MagicProgress {
	return {
		slots: Array.from({ length: SLOTS }, () => null),
		gifted: false,
		chests: noChests(),
	};
}

/** The spell known by its name, or null. */
export function knownSpell(magic: MagicProgress, spell: SpellId): KnownSpell | null {
	return magic.slots.find((slot) => slot?.spell === spell) ?? null;
}

/**
 * Learns a spell at level 1 in the first free slot.
 * @returns `known` for one already in a slot, and `full` when one has to be forgotten first; both keep
 * the grimoire unread.
 */
export function learnSpell(magic: MagicProgress, spell: SpellId): "learned" | "known" | "full" {
	if (knownSpell(magic, spell) !== null) return "known";
	let free = magic.slots.indexOf(null);
	if (free === -1) return "full";
	magic.slots[free] = { spell, level: 1, uses: 0 };
	return "learned";
}

/** Forgets the spell of a slot with all its progress, and answers which one it was. */
export function forgetSpell(magic: MagicProgress, slot: number): SpellId | null {
	let known = magic.slots[slot] ?? null;
	if (known !== null) magic.slots[slot] = null;
	return known?.spell ?? null;
}

/** Changes which buttons cast two spells. */
export function swapSpells(magic: MagicProgress, one: number, other: number): void {
	let { slots } = magic;
	[slots[one], slots[other]] = [slots[other] ?? null, slots[one] ?? null];
}

/**
 * Gives the first spells of the character's god, once in a playthrough. It is safe to call every time a
 * playthrough opens, so one saved before magic receives them, and one with no free slot gets them later.
 * @returns the spells given now.
 */
export function giveFirstSpells(magic: MagicProgress, god: GodId | null): SpellId[] {
	let spells = god === null ? [] : GIFTS[god].spells;
	if (magic.gifted || spells.length === 0) return [];
	let answers = spells.map((spell) => ({ spell, answer: learnSpell(magic, spell) }));
	magic.gifted = answers.every(({ answer }) => answer !== "full");
	return answers.flatMap(({ answer, spell }) => (answer === "learned" ? [spell] : []));
}

/** The casts that reach a foe a spell needs to leave a level. */
export function usesFor(spell: SpellId, level: number): number {
	let { base, perLevel } = PRACTICE[SPELLBOOK[spell].rank];
	return Math.ceil(base + perLevel * level);
}

/** Counts one cast that reached a foe, and answers whether the spell went up a level. */
export function practice(known: KnownSpell): boolean {
	known.uses++;
	if (known.uses < usesFor(known.spell, known.level)) return false;
	known.level++;
	known.uses = 0;
	return true;
}

/** The best weapon in the hands: what it multiplies a power by, and its type of damage. */
export interface Arms {
	power: number;
	damage: DamageType;
	/** Whether they are the fists, bare or in a pair of cestus. */
	isFists?: boolean;
}

/** What the character's magic is capable of, with their skills. */
export interface MagicStats {
	/** Points in a full bar of mana. */
	mana: number;
	/** Mana that returns each second. */
	recovery: number;
	/** Multiplies the power of every spell. */
	power: number;
	/** Multiplies how long a chant takes. */
	chant: number;
	/** The chance that a spell is cast twice, from 0 to 1. */
	echo: number;
	/** How hard the best weapon in the hands hits and with what, which the spells of the weapon take. */
	arms?: Arms;
	/** Multiplies the power of the spells of darkness and necromancy on top of {@link power}. */
	darkness: number;
	/** Multiplies the life and the power of the allies a spell summons. */
	allies: { life: number; power: number };
	/** What the object of a branch in the hands does for the spells of that branch. */
	own?: OwnGift | null;
	/** What a spell different from the last one is worth, for whoever has the favor of Hecate. */
	weave?: Weave | null;
}

/** The skills that change magic, as the character's growth gives them. */
export type MagicSkills = Pick<
	GrowthEffects,
	"mana" | "manaRecovery" | "spellPower" | "chant" | "echo"
>;

/** A character without skills. */
const UNSKILLED: MagicSkills = { mana: 1, manaRecovery: 1, spellPower: 1, chant: 1, echo: 0 };

/**
 * Turns the points of magic, those of every level added up, into what they give; at zero the power is the
 * spell's own.
 */
export function magicStatsOf(points: number, skills: MagicSkills = UNSKILLED): MagicStats {
	let { mana, recovery } = MAGIC_POINTS;
	let full = tapered(points, (all) => MANA.full + all * mana.each, mana.most);
	let pace = tapered(points, (all) => 1 + all * recovery.each, recovery.most);
	return {
		mana: full * skills.mana,
		recovery: MANA.perSecond * pace * skills.manaRecovery,
		power: powerFrom(points) * skills.spellPower,
		chant: skills.chant,
		echo: skills.echo,
		darkness: 1,
		allies: { life: 1, power: 1 },
	};
}

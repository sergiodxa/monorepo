/**
 * What each piece with a name does while it is in use, as data: the effects it changes all the time, what it
 * adds to a hit and when, and what follows from each thing that happens. The numbers are in the balance.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DamageType } from "../damage";
import type { GrowthEffects } from "../growth/effects";
import type { UniqueId } from "../types";
import type { HitEffects } from "../weapons/effects";

import { UNIQUE } from "../balance";

/** Something true of a foe, of the character or of the hit between them. */
export type Condition =
	/** The hit is a charged attack, or a shot drawn all the way. */
	| "charged"
	/** It is the last of the weapon's chain. */
	| "finisher"
	/** It lands right after one from the other hand. */
	| "alternates"
	/** It comes from behind the foe. */
	| "behind"
	/** The character has just rolled, or has just rolled through an attack. */
	| "rolled"
	| "evaded"
	/** The character has a wound, or none. */
	| "hurt"
	| "unhurt"
	/** The foe has not noticed the character, is stunned, is about to attack, or is on fire. */
	| "unaware"
	| "open"
	| "attacking"
	| "burning"
	/** It is a strong one or a boss, has all of its life, or is weak to the damage. */
	| "stronger"
	| "untouched"
	| "weak"
	/** It cannot see the character: it has not noticed them, or has lost sight of them. */
	| "fooled"
	/** The last hit it took was of the other kind: a spell before a weapon, or a weapon before a spell. */
	| "joined"
	/** It is the first of a weapon since the last spell. */
	| "carved"
	/** The hit is one of the basic spells. */
	| "basic"
	/** The foe has half of its life left, or less. */
	| "failing";

/**
 * What a hit has to be made with: the piece itself, any weapon, a spell, an ally, or anything the character
 * does. A piece that says nothing goes with its own hits, with spells when it is made for them, or with all.
 */
export type Scope = "own" | "weapons" | "spells" | "allies" | "all";

/** What a piece adds to the hits that meet all of its conditions. */
export interface NamedEdge {
	scope?: Scope;
	when?: ReadonlyArray<Condition>;
	/** The types of damage it goes with, or any. */
	damage?: ReadonlyArray<DamageType>;
	/** The hit in a row it goes with: every one of this many. */
	every?: number;
	/** Multiplies the power of the hit. */
	power?: number;
	/** Adds this to its power for each hit in a row, up to some of them. */
	rising?: { each: number; most: number };
	/** Adds this to its power for each other foe the same swing has reached, up to some of them. */
	gathering?: { each: number; most: number };
	/** Adds this to its power for each stretch of `every` pixels between the character and the foe, up to some of them. */
	distant?: { each: number; most: number; every: number };
	/** Life it takes besides its own. */
	bite?: number;
	effects?: HitEffects;
	ignoresShield?: boolean;
	/** The share that reaches everyone around, with a damage of its own when it says one. */
	blast?: { share: number; damage?: DamageType };
	/** The share that leaps to the closest foe, as lightning. */
	leaps?: number;
	/** Seconds the foe loses sight of the character. */
	blind?: number;
	/** The seconds everyone within some pixels of the foe is slowed, itself too. */
	rain?: { slow: number; radius: number };
	/** What the character gets back. */
	stamina?: number;
	mana?: number;
}

/** What reaches the foes around the character, or around whoever it happened to. */
export interface Around {
	/** How far, in pixels. */
	radius: number;
	stun?: number;
	blind?: number;
	/** Against the push of a plain hit. */
	push?: number;
	/** Whether bosses and the rest of the great ones feel it too. */
	isForAll?: boolean;
	/** Whether whoever has not noticed the character stays as they are. */
	isForAwake?: boolean;
}

/** What follows from something that happened. */
export interface Answer {
	stamina?: number;
	mana?: number;
	/** Seconds nothing can hurt the character for. */
	safe?: number;
	/** Treats a wound, once on each floor of a trip, as the healing spells do. */
	heals?: boolean;
	/** The condition every piece in use recovers. */
	mends?: number;
	/** The share of its life every ally recovers. */
	feeds?: number;
	around?: Around;
	/** The share of the last hit that bursts out of who fell to it. */
	burst?: { share: number; damage: DamageType };
}

/** The moments a piece can answer. A kill counts when it was made with what the piece goes with. */
export type Moment = "kill" | "parry" | "block" | "evade" | "wound" | "ally-called" | "ally-fell";

/** Everything a piece with a name does. */
export interface NamedPower {
	/** What it changes of the character's effects while it is in use: `echo` adds, and the rest multiply. */
	effects?: Partial<GrowthEffects>;
	edges?: ReadonlyArray<NamedEdge>;
	on?: Partial<Record<Moment, Answer>>;
	/** Multiplies how far its own hits reach. */
	reach?: number;
	/** The arrows it adds to one of every few shots, and the share of its power each has. */
	arrows?: { every: number; arrows: number; share: number };
	/** Whether its arrows go through every foe. */
	pierces?: boolean;
	/**
	 * What a weapon that comes back does on its way: draws foes in where it turns, goes for one more it has
	 * yet to cut within some pixels, or takes a round about whoever threw it.
	 */
	flight?: {
		gathers?: { stays: number; radius: number; pulls: number };
		seeks?: number;
		rounds?: { radius: number; lasts: number };
	};
	/** Whether it never wears. */
	isUnworn?: boolean;
	/** Whether a hit the armor stops leaves the character on their feet. */
	isSteady?: boolean;
	/** Seconds it needs before it stops another wound. */
	guards?: number;
	/** The share of the time that what ails the character lasts. */
	ailing?: number;
	/** Seconds a foe freezes when it first sees the character. */
	stares?: number;
	/** The cast in a row that costs no mana. */
	freeCast?: number;
}

const { ajax, eryx, draupnir, excalibur, gyges, harpe, muramasa } = UNIQUE;
const { carnwennan, magatama, andvari, orpheus, pearl, ra, surt, tizona, trident, wukong } = UNIQUE;
const { dionysus, etna, sigrdrifa, tathlum } = UNIQUE;

/** What every piece with a name does. Gleipnir's is how it is held, so the hands know it. */
export const NAMED: Readonly<Record<UniqueId, NamedPower>> = {
	gram: { edges: [{ bite: UNIQUE.gram }] },
	fenrir: { on: { kill: { stamina: UNIQUE.fenrir } } },
	svalinn: { effects: { guardCost: 0 } },
	tarnhelm: { effects: { noise: UNIQUE.tarnhelm } },
	mjolnir: { edges: [{ blast: { share: UNIQUE.mjolnir } }] },
	gungnir: { edges: [{ ignoresShield: true }] },
	aegis: { on: { parry: { around: { radius: Infinity, stun: UNIQUE.aegis, isForAll: true } } } },
	talaria: { effects: { rollCost: 0 } },
	asterion: { edges: [{ when: ["charged"], power: UNIQUE.asterion }] },
	mantle: { edges: [{ when: ["rolled"], effects: { slow: UNIQUE.mantle } }] },
	lerna: { edges: [{ effects: { poison: UNIQUE.lerna } }] },
	nail: { edges: [{ when: ["behind"], power: UNIQUE.nail }] },
	gleipnir: {},
	harpe: {
		edges: [
			{ when: ["unaware"], bite: harpe.unaware },
			{ when: ["open"], bite: harpe.open },
		],
	},
	carnwennan: { on: { kill: { around: carnwennan } } },
	muramasa: {
		edges: [
			{
				when: ["finisher"],
				blast: { share: muramasa.share, damage: "wind" },
				effects: { push: muramasa.push },
			},
		],
	},
	damocles: { edges: [{ when: ["hurt"], power: UNIQUE.damocles }] },
	fragarach: { edges: [{ when: ["alternates"], power: UNIQUE.fragarach }] },
	excalibur: {
		effects: { light: excalibur.light },
		edges: [{ when: ["unhurt"], power: excalibur.power }],
	},
	durandal: { isUnworn: true, edges: [{ effects: { pierce: UNIQUE.durandal } }] },
	surt: {
		edges: [
			{ when: ["finisher"], effects: { burn: surt.burn } },
			{ when: ["burning"], power: surt.power },
		],
	},
	tizona: { on: { kill: { around: tizona } } },
	ascalon: { edges: [{ when: ["stronger"], power: UNIQUE.ascalon }] },
	hercules: { edges: [{ when: ["open"], power: UNIQUE.hercules }] },
	hephaestus: { on: { kill: { mends: UNIQUE.hephaestus } } },
	trident: {
		edges: [
			{
				when: ["finisher"],
				power: trident.power,
				effects: { push: trident.push, slow: trident.slow },
			},
		],
	},
	lugh: { edges: [{ when: ["attacking"], power: UNIQUE.lugh }] },
	houyi: { arrows: UNIQUE.houyi },
	odysseus: { pierces: true },
	artemis: { edges: [{ when: ["untouched"], power: UNIQUE.artemis }] },
	eryx: { edges: [{ rising: eryx }] },
	grendel: { edges: [{ when: ["finisher"], stamina: UNIQUE.grendel }] },
	melankomas: { on: { evade: { stamina: UNIQUE.melankomas } } },
	asclepius: { on: { kill: { heals: true } } },
	wukong: { reach: wukong.reach, edges: [{ damage: ["earth"], power: wukong.power }] },
	gridr: { effects: { chant: UNIQUE.gridr } },
	ayamur: { edges: [{ when: ["untouched"], leaps: UNIQUE.ayamur }] },
	osiris: { edges: [{ scope: "allies", mana: UNIQUE.osiris }] },
	circe: { edges: [{ when: ["basic"], power: UNIQUE.circe }] },
	ajax: { on: { block: { around: ajax }, parry: { around: ajax } } },
	fafnir: { stares: UNIQUE.fafnir },
	ra: { effects: { light: ra.light }, edges: [{ damage: ["light"], power: ra.power }] },
	achilles: { on: { wound: { safe: UNIQUE.achilles, stamina: Infinity } } },
	nemea: { isSteady: true },
	fleece: { effects: { manaRecovery: UNIQUE.fleece } },
	leagues: { effects: { runCost: 0, speed: UNIQUE.leagues } },
	theseus: { edges: [{ when: ["evaded"], power: UNIQUE.theseus }] },
	thoth: { freeCast: UNIQUE.thoth },
	dead: { on: { kill: { burst: { share: UNIQUE.dead, damage: "darkness" } } } },
	sibyl: { edges: [{ when: ["weak"], power: UNIQUE.sibyl }] },
	philosopher: { on: { kill: { mana: UNIQUE.philosopher } } },
	pearl: {
		edges: [{ damage: ["ice", "wind"], power: pearl.power, effects: { slow: pearl.slow } }],
	},
	eris: { edges: [{ blind: UNIQUE.eris }] },
	mimir: { effects: { echo: UNIQUE.mimir } },
	yaga: { edges: [{ scope: "allies", when: ["untouched"], effects: { burn: UNIQUE.yaga } }] },
	orpheus: { on: { "ally-fell": { around: orpheus } } },
	draupnir: {
		edges: [
			{
				scope: "weapons",
				every: draupnir.every,
				power: draupnir.power,
				blast: { share: draupnir.share },
			},
		],
	},
	gyges: { on: { wound: { around: gyges } } },
	andvari: {
		effects: { cost: andvari.cost },
		edges: [{ power: andvari.power }],
	},
	horus: { guards: UNIQUE.horus },
	scarab: { ailing: UNIQUE.scarab },
	magatama: { on: { block: { mana: magatama.block }, parry: { mana: magatama.parry } } },
	gjallarhorn: {
		on: {
			"ally-called": {
				around: {
					radius: Infinity,
					stun: UNIQUE.gjallarhorn,
					isForAll: true,
					isForAwake: true,
				},
			},
		},
	},
	amalthea: { on: { kill: { feeds: UNIQUE.amalthea } } },
	olifant: { edges: [{ scope: "allies", when: ["hurt"], power: UNIQUE.olifant }] },
	sigrdrifa: { edges: [{ scope: "weapons", when: ["carved"], ...sigrdrifa }] },
	rok: { edges: [{ rising: UNIQUE.rok }] },
	jelling: { edges: [{ scope: "all", when: ["joined"], power: UNIQUE.jelling }] },
	dionysus: {
		on: { evade: { around: { blind: dionysus.blind, radius: dionysus.radius } } },
		edges: [{ when: ["evaded"], power: dionysus.power }],
	},
	agamemnon: { edges: [{ when: ["fooled"], power: UNIQUE.agamemnon }] },
	tutankhamun: { on: { wound: { around: UNIQUE.tutankhamun } } },
	amphitrite: { edges: [{ gathering: UNIQUE.amphitrite }] },
	retiarius: { edges: [{ when: ["untouched"], effects: { stun: UNIQUE.retiarius } }] },
	gaebulg: { edges: [{ when: ["failing"], power: UNIQUE.gaebulg }] },
	tathlum: {
		edges: [
			{
				when: ["charged", "attacking"],
				effects: { stun: tathlum.stun },
				blast: { share: tathlum.share },
			},
		],
	},
	waraka: { edges: [{ when: ["finisher"], rain: UNIQUE.waraka }] },
	balearic: { edges: [{ distant: UNIQUE.balearic }] },
	hyacinthus: { flight: { gathers: UNIQUE.hyacinthus } },
	acrisius: { flight: { seeks: UNIQUE.acrisius } },
	phaistos: { flight: { rounds: UNIQUE.phaistos } },
	scale: { on: { evade: { around: UNIQUE.scale } } },
	etna: {
		edges: [
			{
				when: ["finisher"],
				blast: { share: etna.share, damage: "fire" },
				effects: { burn: etna.burn },
			},
		],
	},
	hide: { on: { wound: { around: UNIQUE.hide } } },
	slough: { on: { evade: { safe: UNIQUE.slough } } },
	root: { edges: [{ when: ["failing"], power: UNIQUE.root }] },
	apple: { on: { kill: UNIQUE.apple } },
};

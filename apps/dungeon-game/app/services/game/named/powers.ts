/**
 * What each piece with a name does while it is in use, as data: the effects it changes all the time, what it
 * adds to a hit and when, and what follows from each thing that happens. The numbers are in the balance.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyKind } from "../allies/kinds/index";
import type { DamageType, MagicDamageType } from "../damage";
import type { GrowthEffects } from "../growth/effects";
import type { SetPieceId } from "../sets/kinds";
import type { FoeSpecies, UniqueId } from "../types";
import type { HitEffects } from "../weapons/effects";

import { UNIQUE } from "../balance";

import type { Leaves } from "./workings";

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
	| "failing"
	/** It is poisoned, on fire or slowed. */
	| "ailing"
	/** It is soaked, or the room keeps its dark. */
	| "soaked"
	| "dark"
	/** It wounded the character a moment ago. */
	| "owing"
	/** The hit is of the first swing after a well-timed block. */
	| "countering"
	/** It is the second arrow in a row on the same foe. */
	| "second"
	/** It is a charged attack, the last of a chain or the slow one of a large weapon. */
	| "heavy"
	/** The weapon is enchanted. */
	| "enchanted"
	/** It is a strong one of any weapon: a heavy blow, a full draw or the last of a chain. */
	| "strong"
	/** The same swing reaches two foes or more. */
	| "paired"
	/** The foe is slowed. */
	| "slowed";

/** How a foe fell: before it noticed, with no idea of where the character was or from afar, on fire, poisoned, or to light. */
export type FallenAs = "unseen" | "unnoticed" | "burning" | "poisoned" | "lit";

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
	/** Adds this to its power for each foe awake around the character, up to some of them. */
	crowd?: { each: number; most: number; radius: number };
	/** Adds this to its power for each stretch of `every` pixels of the run it came out of, up to some of them. */
	rushing?: { each: number; most: number; every: number };
	/** The hit it goes with, of all that meet its conditions: one of this many. */
	beat?: number;
	/** The hit it goes with, of those the same foe takes while they meet its conditions: every one of this many. */
	insists?: number;
	/** Seconds until it can go with another hit. */
	rests?: number;
	/** What it does to the foes around the one it reached, itself too. */
	around?: Around;
	/** What it leaves on the floor, where the foe is and along the way of the hit. */
	leaves?: Leaves;
	/** Seconds the foe stands turned to gold, and leaves coins if it falls so. */
	gilds?: number;
	/** Seconds the foe dances. */
	dances?: number;
	/** Seconds the foe stands frozen. */
	freezes?: number;
	/** Seconds the foe is marked, for the ravens to know it. */
	marks?: number;
	/** Seconds the foe cannot leave the place it stands on. */
	binds?: number;
	/** What the foe does to the ones it is thrown against, for some seconds: the share of the hit, from how close. */
	flings?: { share: number; radius: number; time: number };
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
	/** How the foe has to have fallen. */
	when?: FallenAs;
	/** The hits in a row it takes. */
	hits?: number;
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
	/** Closes a share of a wound with one of every few, counting only some of each foe when it says how many. */
	closes?: { every: number; share: number; each?: number };
	/** Seconds the next heavy blow of the piece costs nothing for. */
	eases?: number;
	/** Whether the next blow is the one that answers it. */
	counters?: boolean;
	/** What it leaves on the floor, with the power of what the character does. */
	leaves?: Leaves;
	/** An ally that comes for some seconds, as strong as its spell at a level, besides the ones the spells call. */
	calls?: { kind: AllyKind; species?: FoeSpecies; seconds: number; level: number };
	/** Whether the character vanishes from sight, which shows and sounds around them. */
	veils?: boolean;
	/** What shows around the character. */
	shows?: "absorbed" | "feathered" | "poured";
	/** Whether whoever comes stands where the character is, as a copy they leave behind. */
	isBehind?: boolean;
	/** The foe that fell gets up on the side of the character, one of every few. */
	raises?: { every: number; seconds: number; level: number };
	/** A cub of the animal that was called, for some seconds and as strong as its spell at a level. */
	cubs?: { seconds: number; level: number };
	/** Takes the character to the other side of the room, out of harm for these seconds. */
	escapes?: number;
	/** The coins one of every few foes that fall leaves: some, and more on each floor. */
	coins?: { every: number; from: number; each: number };
	/** Shields that turn around the character for some seconds, each of which stops a hit from any side. */
	copies?: { count: number; lasts: number };
	/** Seconds the foes ahead turn to stone for, and the great ones, as far as some pixels and some radians to each side. */
	petrifies?: { time: number; great: number; reach: number; arc: number };
	/** Seconds until it can answer again. */
	rests?: number;
	/** The share of the last hit that bursts out of who fell to it. */
	burst?: { share: number; damage: DamageType };
}

/** The moments a piece can answer. A charged attack counts as it is let go, and a landing is the end of a roll. A kill counts when it was made with what the piece goes with. */
export type Moment =
	| "charged"
	| "landing"
	| "kill"
	| "parry"
	| "block"
	/** A spell of a foe was stopped, just in time or not. */
	| "spell-stopped"
	/** The character began to drink a potion. */
	| "drink"
	| "evade"
	/** A roll began with a foe awake close by. */
	| "roll"
	| "wound"
	| "ally-called"
	| "ally-fell"
	/** A hit in a row landed. */
	| "combo"
	/** A foe was pushed against something solid. */
	| "slam"
	/** A piece stopped a wound. */
	| "guarded";

/** An element whose blows cost nothing to block, neither stamina nor wear, and whose lasting effect never holds. */
export interface Resistance {
	element: MagicDamageType;
	/** What blocking one of its blows gives, for an element that leaves nothing lasting to resist. */
	gives?: Pick<Answer, "mana" | "mends">;
}

/** Everything a piece with a name does. */
export interface NamedPower {
	/** What it changes of the character's effects while it is in use: `echo` adds, and the rest multiply. */
	effects?: Partial<GrowthEffects>;
	/** The same, only while the character has no wound. */
	unhurt?: Partial<GrowthEffects>;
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
	/** Adds this to the speed of the character for each foe near them, up to some of them. */
	swift?: { each: number; most: number };
	/** Adds this to how fast they swing, draw and shoot for each foe near them, up to some of them. */
	frenzy?: { each: number; most: number };
	/** Adds this to the power of everything they do for each wound they have. */
	hurting?: number;
	/** Seconds the foes within some pixels of the character are slowed for, again and again. */
	chills?: { radius: number; slow: number };
	/** Multiplies the blow the armor stops. */
	toughens?: number;
	/** Whether it never wears. */
	isUnworn?: boolean;
	/** Whether a hit the armor stops leaves the character on their feet. */
	isSteady?: boolean;
	/** Seconds it needs before it stops another wound. */
	guards?: number;
	/** Seconds the character has to hold their ground for it to stop one. */
	stands?: number;
	/** Seconds it stays ready once they moved again. */
	keeps?: number;
	/** Two ravens that peck a marked foe: the seconds between two pecks, and the share of the character's power each has. */
	ravens?: { every: number; share: number; reach: number };
	/**
	 * The heads of light that rise around the character once every few hits: the share of the hit each one strikes with,
	 * how far it reaches in pixels, and the seconds until the first one strikes, between each two and after the last.
	 */
	heads?: {
		every: number;
		share: number;
		radius: number;
		rises: number;
		apart: number;
		stays: number;
	};
	/** The share of its power with which the last leap of lightning comes back to the first foe. */
	returns?: number;
	/** What multiplies the spell after some different ones in a row, which costs no mana. */
	weaves?: { spells: number; power: number };
	/** The share of the time that what ails the character lasts. */
	ailing?: number;
	/** Seconds a foe freezes when it first sees the character. */
	stares?: number;
	/** The cast in a row that costs no mana. */
	freeCast?: number;
	/** Whether the first spell in each room costs none. */
	freeFirst?: boolean;
	/** Seconds the basic spells cost none for after a great one. */
	flows?: number;
	/** The stamina that pays for each point of mana a spell lacks. */
	staminaForMana?: number;
	/** How many foes a bolt of a spell goes through, besides what the spell has learned. */
	threads?: number;
	/** Whether the mark of a rune goes to the closest foe too, as far as this many pixels. */
	marksNear?: number;
	/** What multiplies how fast mana returns while an illusion has some foe busy. */
	fooling?: number;
	/** Whether an ally comes with a shield that stops the first blow. */
	wards?: boolean;
	/** The element it resists, with poison as part of darkness. */
	resists?: Resistance;
	/** Seconds after a roll during which the next one costs nothing. */
	doubleRoll?: number;
	/** Whether the first potion on each floor stays on the belt. */
	keepsPotion?: boolean;
	/** What the shield gives back once lowered: the stamina for each blow it stopped, up to some of them. */
	repays?: { each: number; most: number };
	/** Seconds whoever wounds the character owes it for. */
	avenges?: number;
	/** Whether blocking the last element blocked costs nothing, and what it leaves on the character does not hold. */
	holdsElement?: boolean;
	/** How fast, while the shield is up, the foes near prepare a blow for the character, the great ones do, and shots come. */
	foresees?: { foes: number; great: number; shots: number; radius: number };
	/** The lunge that takes the place of the roll while the shield is up, which throws down whoever is in the way. */
	rams?: { cost: number; time: number; speed: number; near: number; push: number; stun: number };
	/** The blow with the shield the button of a weapon gives right after a block: seconds there are for it, its power, its stamina and whom it reaches. */
	bash?: {
		time: number;
		power: number;
		cost: number;
		reach: number;
		arc: number;
		stun: number;
		push: number;
	};
	/** Keeps the force of each blow blocked, more of a strong one and up to some, until a well-timed block lets it all go around. */
	hoards?: Leaves & { most: number; strong: number };
	/** Seconds whoever strikes the shield from up close is poisoned for, and what each blow more of the same foe adds. */
	venom?: { from: number; each: number; most: number; reach: number };
	/** The ring of fire around a raised shield: the seconds until it burns, how far it reaches and how long it burns for. */
	ring?: { waits: number; radius: number; burn: number };
	/** How a well-timed block sends the shield to some foes, one after another, and back. */
	flies?: { foes: number; reach: number; speed: number; share: number; stun: number };
	/** How the shield screams at a foe behind the character: from what share of its signal, how hard, and the seconds until it can again. */
	screams?: { radius: number; signal: number; power: number; stun: number; rests: number };
	/** What a throw gains by being held: the seconds it takes, and how much further and wider it goes by then. */
	winds?: { seconds: number; range: number; wide: number };
}

const { ajax, eryx, draupnir, excalibur, gyges, harpe, muramasa } = UNIQUE;
const { carnwennan, magatama, andvari, orpheus, pearl, ra, surt, tizona, trident, wukong } = UNIQUE;
const { stymphalus } = UNIQUE;
const { dionysus, enkidu, etna, oberon, sigrdrifa, tathlum } = UNIQUE;

/** A piece with a name that has a power by itself. */
export type LoneId = Exclude<UniqueId, SetPieceId>;

/** Whether a name has a power by itself, which only those of a set lack. */
export function isLone(unique: UniqueId | null): unique is LoneId {
	return unique !== null && unique in NAMED;
}

/** What every piece with a name does. Gleipnir's is how it is held, so the hands know it. */
export const NAMED: Readonly<Record<LoneId, NamedPower>> = {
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
	medea: { edges: [{ when: ["ailing"], power: UNIQUE.medea }] },
	spartacus: { edges: [{ crowd: UNIQUE.spartacus }] },
	nuada: { edges: [{ when: ["finisher"], around: UNIQUE.nuada }] },
	joyeuse: { on: { kill: { eases: UNIQUE.joyeuse } } },
	dagda: { on: { kill: { closes: UNIQUE.dagda } } },
	quixote: { edges: [{ rushing: UNIQUE.quixote }] },
	triton: { edges: [{ when: ["finisher"], leaves: UNIQUE.triton }] },
	robin: { edges: [{ when: ["second"], power: UNIQUE.robin }] },
	ayar: { edges: [{ when: ["finisher"], leaves: UNIQUE.ayar }] },
	discobolus: { winds: UNIQUE.discobolus },
	enkidu: { edges: [{ flings: enkidu.flings, effects: { push: enkidu.push } }] },
	merlin: { flows: UNIQUE.merlin },
	midas: { edges: [{ scope: "own", when: ["finisher"], gilds: UNIQUE.midas.lasts }] },
	arthur: {
		on: { parry: { counters: true } },
		edges: [{ scope: "weapons", when: ["countering"], power: UNIQUE.arthur.power }],
	},
	nights: { staminaForMana: UNIQUE.nights },
	morgana: { threads: UNIQUE.morgana },
	crystal: { wards: true },
	oberon: { edges: [{ scope: "allies", beat: oberon.every, dances: oberon.lasts }] },
	rosetta: { marksNear: UNIQUE.rosetta },
	ironmask: { fooling: UNIQUE.ironmask },
	moctezuma: { unhurt: { cost: UNIQUE.moctezuma } },
	beowulf: {
		avenges: UNIQUE.beowulf.lasts,
		edges: [
			{ when: ["owing"], power: UNIQUE.beowulf.power },
			{ scope: "allies", when: ["owing"], power: UNIQUE.beowulf.power },
		],
	},
	puss: { doubleRoll: UNIQUE.puss },
	aladdin: { keepsPotion: true },
	freya: { freeFirst: true },
	/** The mythic shields. */
	ancile: { on: { parry: { copies: UNIQUE.ancile } } },
	mirror: { on: { parry: { petrifies: UNIQUE.mirror } } },
	world: { holdsElement: true },
	prophecy: { foresees: UNIQUE.prophecy },
	charge: { rams: UNIQUE.charge },
	chiron: { on: { parry: { heals: true } } },
	/** The legendary shields that give something back. */
	augustus: { repays: UNIQUE.augustus },
	lake: { on: { "spell-stopped": { mana: UNIQUE.lake, shows: "absorbed" } } },
	panacea: { on: { parry: { closes: UNIQUE.panacea } } },
	hebe: { effects: { drink: UNIQUE.hebe }, on: { drink: { shows: "poured" } } },
	/** The legendary shields that strike back. */
	ochain: { screams: UNIQUE.ochain },
	brynhild: { ring: UNIQUE.brynhild },
	leonidas: { bash: UNIQUE.leonidas },
	atlas: { hoards: UNIQUE.atlas },
	stymphalus: {
		on: {
			block: { leaves: stymphalus, shows: "feathered" },
			parry: { leaves: stymphalus, shows: "feathered" },
		},
	},
	hippolyta: { flies: UNIQUE.hippolyta },
	hydra: { venom: UNIQUE.hydra },
	/** The legendary shields that resist an element. */
	salamander: { resists: { element: "fire" } },
	snowflake: { resists: { element: "ice" } },
	brontes: { resists: { element: "lightning", gives: UNIQUE.brontes } },
	nereus: { resists: { element: "water" } },
	aeolus: { resists: { element: "wind" } },
	troy: { resists: { element: "earth", gives: UNIQUE.troy } },
	duban: { resists: { element: "darkness" } },
};

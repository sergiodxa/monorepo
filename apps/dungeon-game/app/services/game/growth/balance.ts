/**
 * The numbers of the character's growth, gathered in one place so playtesting changes them here: how
 * much each level is worth, what unlocks a god's mission, and how strong every skill is.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Attributes } from "../progress";
import type { GodId } from "../types";

import type { FeatName } from "./types";

/** The floors of a stratum, which is what each level opens. */
export const FLOORS_PER_LEVEL = 15;

/**
 * What a level is worth: each layer multiplies the last one's points, and leveling up adds points of its
 * own to every attribute, enough that a new level starts above almost any character of the last one.
 */
export const LAYER = { growth: 2, bonus: 600 } as const;

/** How much more slowly each level learns than the one before, as a share of the first level's pace. */
export const PACE = 0.25;

/** How many levels above the floor's own a strong foe and a boss count as. */
export const RANK = { strong: 1 / 3, boss: 1 } as const;

/** Points of reputation for leveling up. */
export const LEVEL_REPUTATION = 10;

/** From how many points into a letter the god says the next one is close. */
export const CLOSE = 80;

/** The score one attribute needs for the god's mission: a D. */
export const MISSION_SCORE = 500;

/**
 * The feats of each god, with how many times each has to be done during a level before the god offers the
 * mission. The first of each god is the one the first level asks for.
 */
export const FEATS = {
	tyr: { parried: 8, faced: 80, strong: 25, borne: 30 },
	neith: { unseen: 8, ambushed: 5, charged: 25, untouched: 30 },
	kagutsuchi: { magic: 12, burning: 12, flames: 6, charged: 3 },
	athena: { firm: 12, borne: 16, planted: 12, untouched: 20 },
	thor: { heavy: 25, crushed: 20, strong: 12, crowd: 4 },
	hermes: { swift: 6, dodged: 8, untouched: 45, unseen: 10 },
	pollux: { combo: 12, flowing: 20, dodged: 10, strong: 30 },
	skadi: { slowed: 12, chilled: 12, ambushed: 3, untouched: 10 },
	illapa: { jump: 18, lightning: 20, crowd: 5, charged: 5 },
	hecate: { woven: 15, overwoven: 8, magic: 12, strong: 8 },
	shu: { slammed: 8, unseen: 8, dodged: 5, untouched: 30 },
	pachamama: { sprouted: 10, borne: 35, planted: 30, earth: 35 },
	amaterasu: { lit: 25, shone: 100, whole: 60, strong: 20 },
	morrigan: { poisoned: 12, venomed: 15, strong: 6, crowd: 3 },
	hades: { ally: 20, joined: 40, gathered: 60, whole: 50 },
	ogun: { reaped: 15, felling: 10, crowd: 7, cleared: 45 },
	cernunnos: { hunted: 15, cornered: 10, joined: 25, cleared: 45 },
	odin: { carved: 15, written: 10, read: 12, strong: 10 },
	loki: { tricked: 12, fooled: 8, unseen: 8, dodged: 8 },
	hephaestus: { enchanted: 20, tempered: 10, heavy: 25, strong: 10 },
	poseidon: { drenched: 15, sunk: 10, reaped: 15, strong: 10 },
} as const satisfies Readonly<Record<GodId, Readonly<Partial<Record<FeatName, number>>>>>;

/** The hits of a combo from which a foe that falls counts as beaten in the middle of one. */
export const FLOWING = 3;

/** The first and the last floors of a stratum a mission can be on, counted from its first floor. */
export const MISSION_FLOORS = { from: 2, to: 12 } as const;

/** What the foes of each mission multiply, against a strong one of the same floor. */
export const CHAMPION = { might: 1.25, protection: 1.2, life: 2.5 } as const;

/** The prey: how it compares with a strong foe, its hiding places, and the seconds it stays once awake. */
export const PREY = { might: 0.8, protection: 1, life: 1.5, dens: 3, patience: 12 } as const;

/** The foes that Kagutsuchi asks to be beaten with magic alone; the first one is strong. */
export const ORDEAL = { foes: 4, might: 1, protection: 1, life: 1 } as const;

/** The foes of each wave that Athena asks to be held off, and what they multiply; the last wave has a strong one. */
export const SIEGE = { waves: [2, 3, 3], might: 0.9, protection: 0.9, life: 1 } as const;

/** The giant that Thor asks to be brought down, against a strong foe of the same floor. */
export const GIANT = { might: 1.35, protection: 1.2, life: 3.5 } as const;

/**
 * The guards of what Hermes wants stolen: how many, how far from it they stand, how far they see ahead,
 * the least cosine of what they see, and the seconds each looks one way before turning.
 */
export const THEFT = {
	guards: 3,
	around: 50,
	sight: 60,
	front: 0.85,
	turns: 2.2,
	might: 1,
	protection: 1,
	life: 1,
} as const;

/** The foes that Pollux asks to be beaten with bare fists; the first one is strong. */
export const BOUT = { foes: 3, might: 1, protection: 0.85, life: 1 } as const;

/** The group that Illapa asks to fall together: how close they wait, and the little life each has. */
export const CLUSTER = { foes: 3, space: 24, might: 1, protection: 0, life: 0.1 } as const;

/** The group that Hecate asks to be hit by several different spells, and how many of them. */
export const CROSSROADS = { foes: 3, spells: 3, might: 1, protection: 0.9, life: 1.4 } as const;

/** The group that Shu asks to beat without being touched. */
export const BREEZE = { foes: 3, might: 1, protection: 0.8, life: 0.8 } as const;

/**
 * The ground that Pachamama asks to defend: the foes of each wave, how far it reaches from its middle, in
 * pixels, and the seconds the character may be out of it at once.
 */
export const FIELD = {
	waves: [2, 2, 3],
	radius: 46,
	outside: 2.5,
	might: 0.75,
	protection: 0.8,
	life: 0.8,
} as const;

/** The undead that Amaterasu asks to be given rest. */
export const VIGIL = { foes: 5, might: 0.7, protection: 0.8, life: 0.8 } as const;

/** The champion that Morrigan asks to be beaten while it is poisoned, against a strong foe of its floor. */
export const OMEN = { might: 1.15, protection: 1, life: 2.2 } as const;

/** The group that Hades asks the allies alone to beat. */
export const PROXY = { foes: 3, might: 0.75, protection: 0.7, life: 0.7 } as const;

/**
 * The group that Ogún asks to reap: how many wait together, how many of them one swing has to fell, how close
 * they stand, and the little life each has.
 */
export const REAPING = {
	foes: 5,
	once: 3,
	space: 24,
	might: 0.6,
	protection: 0,
	life: 0.1,
} as const;

/** The group that Cernunnos asks to hunt without losing an animal. */
export const PACK = { foes: 5, might: 1.8, protection: 1.1, life: 2.2 } as const;

/** The group that Odin asks to write about, and how many of them have to fall to a rune. */
export const SCRIPT = { foes: 5, runes: 3, might: 0.7, protection: 0.7, life: 0.7 } as const;

/** How many foes awake Loki wants left behind on the way down. */
export const ESCAPADE = { foes: 3 } as const;

/** The one in heavy armor that Hephaestus asks to beat with an enchanted weapon. */
export const ANVIL = { might: 1.1, protection: 1.4, life: 1.6 } as const;

/** The group that Poseidon asks to be beaten while wet, and how many of them have to be soaked as they fall. */
export const FLOOD = { foes: 4, soaked: 2, might: 0.9, protection: 0.9, life: 1 } as const;

/** How many foes near the character count as being surrounded, and how near. */
export const SURROUNDED = { foes: 3, reach: 64 } as const;

/** How much of each thing a character does in a common level, which makes different things comparable. */
export const TYPICAL = {
	magic: 80,
	melee: 160,
	bow: 120,
	hurt: 20,
	surrounded: 10,
	dodged: 10,
	guarded: 20,
	unseen: 12,
	deep: 8,
	stronger: 20,
	fought: 90,
} as const;

/**
 * How what the character did weighs the skill: the most a single thing counts, how much doing one thing
 * a lot stands out, and what simply fighting weighs, since everyone does it.
 */
export const WEIGHTS = { most: 4, contrast: 1.5, fought: 0.3 } as const;

/** Fights a level needs before never fleeing means something. */
export const OATH_FIGHTS = 25;

/** The wounds that count as badly wounded. */
export const BADLY_WOUNDED = 2;

/** Days between two hints about the unique skills. */
export const HINT_EVERY = 3;

/** The bonuses that depend on the blow; the ones that always apply are with their skill. */
export const BLOWS = {
	/** A finisher after a combo this long. */
	finalCut: { combo: 5, power: 1.6 },
	/** For each foe near besides the first, up to a limit. */
	manyHands: { each: 0.08, most: 5 },
	/** For this many seconds after a roll that something passed through. */
	riposte: { seconds: 1.2, power: 1.6 },
	giantSlayer: 1.25,
	coldStart: 1.3,
	trueFlight: 1.2,
	/** For each second a full charge is held standing still, up to a limit. */
	oath: { perSecond: 0.5, most: 1.5 },
} as const;

/** What Echo and Void Step do: the chance of a second cast, and the seconds a foe is left open. */
export const UNIQUES = { echo: 0.25, voidStep: 0.9 } as const;

/** Points a well-timed block gives back with Second Wind. */
export const SECOND_WIND = 25;

/** Where the effects of the attributes stop, however many levels the character gains. */
export const LIMITS = { stamina: 400, cost: 0.3, recovery: 3.5, speed: 1.45 } as const;

/** What a careful character learns on a common trip, for estimates; measured with scripted players. */
export const TRIP: Readonly<Attributes> = {
	strength: 135,
	endurance: 50,
	dexterity: 5,
	agility: 6,
	magic: 0,
};

/** How many skills a new level lets the player choose from. */
export const SKILLS_OFFERED = 3;

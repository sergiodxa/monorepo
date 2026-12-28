/**
 * What an ally declares: how it moves, strikes and stands blows, and what it does with the effects its
 * spell gains. Times are seconds, distances are art pixels and power is like the sword's, whose first cut has 1.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DamageType } from "../damage";
import type { SpellId } from "../magic/spells";
import type { ArrowLook } from "../types";
import type { HitEffects } from "../weapons/effects";

/** An explosion of an ally: how far it reaches, and the share of the ally's power it has. */
export interface BurstNumbers {
	radius: number;
	share: number;
}

/** What an ally that attacks from far away shoots, and how it stands. */
export interface ShotNumbers {
	/** Pixels each second it flies, how close it passes to a foe to hit, and how far it goes. */
	speed: number;
	radius: number;
	range: number;
	/** The angle between two that leave at once, in radians. */
	spread: number;
	/** The closest to a foe the ally likes to be. */
	keeps: number;
	/** Whether it stays on the spot it was sent to and shoots from there. */
	holds: boolean;
	/** The radians each second it turns toward its target, once its spell has it chase one. */
	turns?: number;
	/** The explosion where it lands, once its spell has it explode. */
	burst?: BurstNumbers;
	/** What it looks like, for one that shoots as the foe it was. */
	look?: ArrowLook;
	/** How many leave at once, how many times, and the seconds between two of those; a missing one is 1. */
	count?: number;
	times?: number;
	gap?: number;
}

/** A run of an ally through whoever is ahead: its speed, and how close it passes to hit. */
export interface RunNumbers {
	speed: number;
	touch: number;
	/**
	 * Whether running is its only attack: it starts with the way clear, and turns for a second run once its spell has
	 * it attack more than once.
	 */
	isCharge?: boolean;
}

/** Blows of an ally that land on places of the floor, one after another. */
export interface SlamNumbers {
	/** Where the first lands: on the ally, or on its foe. */
	at: "self" | "hero";
	/** How far each reaches, and how far once its spell has it reach further, for one that can. */
	radius: number;
	wider?: number;
	/** How many land, the seconds between two and how far apart they are. */
	count: number;
	gap: number;
	apart: number;
	/** How the rest are placed: a line ahead, a ring around the ally, or on its foe again. */
	shape: "line" | "ring" | "chase";
}

/** The embers an ally leaves where it walks. */
export interface TrailNumbers {
	/** The distance between two, and how far each one reaches. */
	apart: number;
	radius: number;
	/** Seconds each one glows, and seconds it leaves whoever steps on it burning. */
	lasts: number;
	burns: number;
}

/** The cold an ally spreads around itself. */
export interface ChillNumbers {
	/** How far it reaches, and how far once its spell has it reach further. */
	radius: number;
	wider: number;
	/** Seconds a foe stays slowed after it gets out. */
	slows: number;
}

/** The rune an ally writes under its foe as it strikes, which slows whoever stands on it. */
export interface RuneNumbers {
	/** Seconds from one to the next, seconds each one stays, and how far it reaches. */
	every: number;
	lasts: number;
	radius: number;
	/** Seconds a foe stays slowed after it gets out. */
	slows: number;
	/** The share of the ally's power it bursts with as it goes out, once its spell has it explode. */
	share: number;
}

/** How an ally looks after a character who is one wound from falling, once in each call. */
export interface RescueNumbers {
	/** How near them it stands, and the seconds it takes, in which it stays open to any hit. */
	near: number;
	takes: number;
	/** The wounds it treats, where the floor still has them to give. */
	treats: number;
}

/** The leaps of an ally from one foe to the next after a blow. */
export interface LeapNumbers {
	/** How many follow each blow, and how many once its spell has it bounce. */
	count: number;
	more: number;
	/** How far the next foe can be, and how far from it the ally lands. */
	reach: number;
	lands: number;
}

/** The wind an ally drags foes to itself with while it signals a blow. */
export interface GatherNumbers {
	/** How far it reaches, and how far once its spell has it reach further. */
	radius: number;
	wider: number;
	/** Pixels each second it drags a foe that gives in whole, and how close it leaves them. */
	pulls: number;
	eye: number;
}

/** The wind an ally turns aside with what foes shoot. */
export interface TurnNumbers {
	/** How near a shot has to pass. */
	near: number;
	/** The share of the ally's power it goes back with, once its spell has it give hits back. */
	share: number;
}

/** The light an ally lets go instead of a blow, which leaves foes unable to see. */
export interface FlashNumbers {
	/** How far it reaches, and how far once its spell has it reach further. */
	radius: number;
	wider: number;
	/** Seconds a foe goes on without seeing anybody. */
	blinds: number;
}

/** What an ally gives back to the character while they stand near it. */
export interface TendNumbers {
	radius: number;
	/** Stamina and mana each second, and how much once its spell improves each. */
	stamina: { from: number; to: number };
	mana: { from: number; to: number };
}

/** The mana each hit of an ally gives the character, and all it gives before it falls or is called again. */
export interface FeedNumbers {
	each: number;
	most: number;
	/** The same once its spell gives more mana. */
	more: { each: number; most: number };
}

/** How an ally that no foe notices comes out behind one, strikes it and hides. */
export interface StalkNumbers {
	/** How far a foe can be for the ally to come out behind it, and how far from it it does. */
	within: number;
	behind: number;
	/** What the power of a blow that lands from behind is multiplied by. */
	power: number;
	/** Seconds after a blow until it hides again. */
	veils: number;
	/** The foes it goes for in a row at first and once its spell has it visit more; one and then two when missing. */
	visits?: { from: number; to: number };
}

/** The silk an ally wraps a foe in with its blow. */
export interface WrapNumbers {
	/** Seconds it holds a foe, and a boss or one that fights alone. */
	holds: number;
	brief: number;
	/** Seconds until the same foe can be wrapped again. */
	again: number;
}

/** A strike that leaps: how fast it goes at its foe, and how close it passes to a foe to hit. */
export interface PounceNumbers {
	/** Pixels each second, for as long as the strike lasts. */
	speed: number;
	radius: number;
}

/**
 * What an ally that chases counts: how far from the character a foe is out on its own, and what its distance
 * is multiplied by then.
 */
export interface HuntNumbers {
	from: number;
	counts: number;
}

/**
 * What an ally gives to the others of its branch by being near. Its distances are pixels, and `power`
 * multiplies the hits of the others.
 */
export interface AuraNumbers {
	radius: number;
	power: number;
	/** The share of its life that each of the others gets back in a second. */
	mends: number;
	/** How near a foe has to be to be slowed, once its spell slows. */
	slows: number;
}

/** How an ally that stays in front of the character places itself. */
export interface StandNumbers {
	/** How far from the character it stands, on the way to the nearest foe, and how near that foe has to be. */
	ahead: number;
	near: number;
	/** The seconds it waits there for a foe to come before it goes out to strike it once. */
	waits: number;
	/** The seconds between two blows it takes for the character, once its spell has it cover them. */
	covers: number;
}

/** What an ally that carries a standard does for everybody on the side of the character near it. */
export interface RallyNumbers {
	/** How far it reaches, and how far once its spell has it reach further. */
	radius: number;
	wider: number;
	/** The share of the power of its spell that every blow near it gains. */
	gains: number;
	/** The share of its life that each of the others gets back in a second. */
	mends: number;
	/** The seconds near it that treat a wound of the character. */
	treats: number;
	/** The stamina it gives the character each second, once its spell gives it. */
	stamina: number;
	/** The seconds its standard stays in the floor where it fell, once its spell has it cover an area. */
	stays: number;
}

/** How an ally pairs up with the character on the foe they hit. */
export interface PairNumbers {
	/** Seconds of the fight since the last hit of the character for which their foe is still theirs. */
	within: number;
	/** What the distance to that foe is multiplied by when the ally chooses, and the power of a hit on it. */
	counts: number;
	power: number;
	/** What its speed is multiplied by on its way to that foe, once its spell has it chase one. */
	dash: number;
}

/** The steps of an ally that ring around it while there is a fight. */
export interface HoofNumbers {
	/** The pixels between two rings, how far each reaches, and how far once its spell has it reach further. */
	apart: number;
	radius: number;
	wider: number;
	/** The share of the ally's power and of its wounds, and the seconds of stun. */
	share: number;
	stun: number;
	/** Seconds until the same foe can feel another. */
	again: number;
	/** How near its foe the ally trots between two shots. */
	near: number;
}

/** An ally as its own file declares it. */
export interface AllyData {
	spell: SpellId;
	damage: DamageType;
	/** Whether it is a being of its element: only one of all of them comes with the character. */
	isElemental: boolean;
	/** Pixels each second between attacks. */
	speed: number;
	/** The power of the hits that end it at level 1 of its spell, and at the level of its last effect. */
	life: { from: number; to: number };
	/**
	 * The share of a hit that reaches it from the front, and from anywhere else. Under 1 at the front is a
	 * shield, and a hit on it leaves what the ally is doing as it was.
	 */
	guards: { front: number; rest: number };
	/** Whether a hit from any side leaves what it is doing as it was. */
	isFirm: boolean;
	/** What foes multiply their distance to it by when they choose whom to attack: under 1 calls them. */
	draws: number;
	/** The distance it attacks from, and half of the arc its blow covers, in radians. */
	reach: number;
	arc: number;
	/** Pixels each second it keeps coming at a foe that steps back during its signal. */
	presses: number;
	/** The signal before each strike, the moment of the strike, and the pause after it. */
	windup: number;
	strike: number;
	rest: number;
	/** How it leaps at its foe, for one that strikes whoever it goes through instead of whoever is ahead. */
	pounce?: PounceNumbers;
	/** Which foes it chases before the ones beside the character, for one that hunts. */
	hunts?: HuntNumbers;
	/** How far from itself it goes for a foe on its own, for one that would rather not fight. */
	roams?: number;
	/** Whether it is in the air until it strikes, where nothing reaches it, and past what slows on the floor. */
	flies?: boolean;
	/** How near a hidden foe has to be for it to find it. */
	finds?: number;
	/** What it gives the character while they stand near it, and the others of its branch. */
	tends?: TendNumbers;
	/** What its hits give the character, wherever they are, for one made of the same thing as mana. */
	feeds?: FeedNumbers;
	aura?: AuraNumbers;
	rallies?: RallyNumbers;
	/** Where it stands while nobody sends it anywhere, for one that stays in front of the character. */
	stands?: StandNumbers;
	/** What it shoots, for one that attacks from far away; the others strike whoever is ahead. */
	shot?: ShotNumbers;
	/** How far its blow reaches all around it, once its spell has it cover an area. */
	ground?: number;
	/** Seconds it stands before it is gone; one without them stays until it falls. */
	lasts?: number;
	/** Whether it only stands where it rose for foes to go for: it takes no orders and stays behind. */
	isStill?: boolean;
	/** Whether it is the character once more, with the weapon they hold in place of these numbers. */
	isTwin?: boolean;
	/** What it does as it falls, once its spell has it explode. */
	burst?: BurstNumbers;
	/** How it fights the same foe as the character, for one that pairs up with them. */
	pairs?: PairNumbers;
	/** How its steps ring, for one that tramples. */
	hooves?: HoofNumbers;
	/** The embers it leaves where it walks, for one made of fire. */
	trail?: TrailNumbers;
	/** The rune it writes under its foe, and how it looks after the character. */
	rune?: RuneNumbers;
	rescues?: RescueNumbers;
	/** The cold around it, for one made of ice. */
	chill?: ChillNumbers;
	/** How it goes from foe to foe, for one made of lightning. */
	leaps?: LeapNumbers;
	/** How much every blow pushes, as the push of a hit counts it, for one made of wind. */
	shoves?: number;
	/** How it drags foes together, and what it does with their shots. */
	gathers?: GatherNumbers;
	turns?: TurnNumbers;
	/** How it hides and where it strikes from, for one made of shadow. */
	stalks?: StalkNumbers;
	/** How its blows hold a foe, for one that weaves. */
	wraps?: WrapNumbers;
	/** How far from the character a foe can be for it to go for one, for an ally that never leaves them. */
	stays?: number;
	/** What it does instead of a blow, for one made of light. */
	flashes?: FlashNumbers;
	/** The attack of its species this is, and the closest a foe can be for it, for one that was a foe. */
	move?: string;
	from?: number;
	/** The share of the power of its spell each hit has, and what a hit leaves besides. */
	share?: number;
	carries?: HitEffects;
	/** What it does for a while instead of a blow: it runs, strikes the floor, or dives and comes up under a foe. */
	runs?: RunNumbers;
	slams?: SlamNumbers;
	dives?: { radius: number };
	/** Its other attacks, each as what it changes of these numbers; none takes the shot of the first. */
	also?: ReadonlyArray<Partial<AllyData>>;
}

/**
 * How the five dragons with a name fight: Typhon breaks the floor, Leviathan brings the sea, Lindorm slithers over ice,
 * Nidhogg gnaws roots in the dark and Ladon strikes with one head after another. They wait only in the Abyss.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BarLimits } from "../kings/reign";
import type { DragonColor } from "../styles/dragons/colors";
import type { FoeSpecies } from "../types";

import { DEN_FIGHT } from "../balance";

import type { Phase, Species } from "./species";

/** The dragons with a name of their own, one for each color, in the order of the colors. */
export const NAMED_DRAGONS = ["typhon", "leviathan", "lindorm", "nidhogg", "ladon"] as const;

/** One of the dragons with a name of their own. */
export type NamedDragon = (typeof NAMED_DRAGONS)[number];

/** The color of each, which is the one of the whelps that wait with it. */
export const COLOR_OF: Readonly<Record<NamedDragon, DragonColor>> = {
	typhon: "red",
	leviathan: "blue",
	lindorm: "white",
	nidhogg: "black",
	ladon: "green",
};

/** What multiplies the power of one of them, and how little of its bar a hit takes, since they wait so deep. */
export const WEIGHT: BarLimits & { might: number } = { might: 2.2, most: 0.055, ailing: 0.02 };

/** Anywhere in the room, with the pillars in between or not. */
const ANYWHERE = { range: { from: 0, to: DEN_FIGHT.reach }, blind: true } as const;

/** An attack that only comes right after another. */
const CHAINED = { ...ANYWHERE, follow: true } as const;

/** The first fist of Typhon, which the second follows. */
const FIST = {
	id: "typhon-fist",
	kind: "slam",
	mark: "slam",
	at: "hero",
	...ANYWHERE,
	windup: 1,
	rest: 0.5,
	cost: 24,
	radius: 24,
	effects: { push: 0.8 },
	next: "typhon-second-fist",
	cooldown: 5,
} as const;

/** The other fist, wider, after which it stands open. */
const SECOND_FIST = {
	...FIST,
	...CHAINED,
	id: "typhon-second-fist",
	windup: 0.9,
	rest: 1.7,
	radius: 30,
	next: undefined,
	cooldown: 0,
} as const;

/** The floor that cracks all around it, for whoever stays close. */
const QUAKE = {
	id: "typhon-quake",
	kind: "slam",
	mark: "rubble",
	at: "self",
	shape: "ring",
	windup: 0.9,
	rest: 1.1,
	cost: 28,
	range: { from: 0, to: 60 },
	radius: 22,
	count: 8,
	apart: 40,
	cooldown: 4,
} as const;

/** The burning stones that fall after the character, one behind another. */
const ERUPTION = {
	id: "typhon-eruption",
	kind: "slam",
	mark: "fire",
	at: "hero",
	shape: "chase",
	...ANYWHERE,
	windup: 0.9,
	rest: 1.4,
	cost: 34,
	radius: 16,
	count: 4,
	gap: 0.42,
	lasts: 0.8,
	power: 0.8,
	effects: { burn: 0.6 },
	cooldown: 9,
} as const;

/** The rocks it throws by the armful. */
const ROCKS = {
	id: "typhon-rocks",
	kind: "shoot",
	shot: "stone",
	windup: 0.8,
	rest: 1,
	cost: 28,
	range: { from: 70, to: DEN_FIGHT.reach },
	speed: 170,
	count: 3,
	spread: 0.34,
	power: 0.8,
	cooldown: 4,
} as const;

/** Fists and rocks, then the volcano in its back, then both at once until its arms tire. */
const TYPHON: ReadonlyArray<Phase> = [
	{ manner: "approach", speed: 26, moves: [FIST, SECOND_FIST, QUAKE, ROCKS] },
	{
		manner: "approach",
		speed: 30,
		opens: "typhon-eruption",
		moves: [
			ERUPTION,
			{
				id: "typhon-crack",
				kind: "slam",
				mark: "fire",
				at: "self",
				shape: "line",
				...ANYWHERE,
				windup: 1.05,
				rest: 1.2,
				cost: 30,
				radius: 15,
				widens: 1,
				count: DEN_FIGHT.marks.crack,
				gap: 0.07,
				apart: 26,
				lasts: 0.9,
				effects: { burn: 0.6 },
				cooldown: 7,
			},
			FIST,
			SECOND_FIST,
			QUAKE,
		],
	},
	{
		manner: "approach",
		speed: 34,
		moves: [
			{ ...FIST, windup: 0.9 },
			{ ...SECOND_FIST, windup: 0.85, rest: 0.4, next: "typhon-last-fist" },
			{
				...SECOND_FIST,
				id: "typhon-last-fist",
				windup: 0.8,
				rest: 1.9,
				radius: 40,
				power: 1.2,
			},
			ERUPTION,
			{ ...ROCKS, times: 3, gap: 0.35, rest: 1.4 },
			QUAKE,
		],
	},
];

/** Leviathan under the water of the room, until it comes up below the character. */
const SURGE = {
	id: "leviathan-surge",
	kind: "dive",
	mark: "wave",
	...ANYWHERE,
	windup: 0.6,
	rest: 1.4,
	cost: 30,
	time: 1.6,
	radius: 38,
	travels: 135,
	effects: { soak: 3, push: 1 },
	cooldown: 3,
} as const;

/** A wave that crosses the room and carries whoever it reaches along. */
const TIDE = {
	id: "leviathan-tide",
	kind: "slam",
	mark: "wave",
	at: "self",
	shape: "line",
	...ANYWHERE,
	windup: 0.95,
	rest: 1.2,
	cost: 30,
	radius: 18,
	widens: 3,
	count: DEN_FIGHT.marks.tide,
	gap: 0.09,
	apart: 25,
	effects: { drag: -70, soak: 3 },
	leaves: { kind: "puddle", lasts: 7 },
	cooldown: 3,
} as const;

/** The lash of its body all around, for whoever stays beside it. */
const COILS = {
	id: "leviathan-coils",
	kind: "sweep",
	windup: 0.7,
	rest: 1.1,
	cost: 26,
	range: { from: 0, to: 52 },
	reach: 58,
	arc: Math.PI,
	time: 0.4,
	power: 0.9,
	effects: { push: 1 },
} as const;

/** The water that turns around it and pulls whoever is in it toward its jaws. */
const MAELSTROM = {
	id: "leviathan-maelstrom",
	kind: "slam",
	mark: "wave",
	at: "self",
	shape: "ring",
	...ANYWHERE,
	windup: 1,
	rest: 0.3,
	cost: 24,
	radius: 28,
	count: 10,
	apart: 84,
	power: 0.6,
	effects: { drag: 55, soak: 3 },
	leaves: { kind: "puddle", lasts: 7 },
	cooldown: 6,
	next: "leviathan-jaws",
} as const;

/** The bite that follows the whirl. */
const JAWS = {
	...CHAINED,
	id: "leviathan-jaws",
	kind: "sweep",
	windup: 0.6,
	rest: 1.4,
	cost: 20,
	reach: 60,
	arc: 0.7,
	time: 0.25,
	step: 90,
} as const;

/** It dives and brings waves, then a whirl that pulls, then it comes up twice in a row and the tide goes after it. */
const LEVIATHAN: ReadonlyArray<Phase> = [
	{ manner: "circle", speed: 44, moves: [TIDE, SURGE, COILS] },
	{
		manner: "circle",
		speed: 48,
		opens: "leviathan-maelstrom",
		moves: [MAELSTROM, JAWS, TIDE, SURGE, COILS],
	},
	{
		manner: "circle",
		speed: 54,
		moves: [
			{ ...SURGE, rest: 0.3, next: "leviathan-breach" },
			{
				...SURGE,
				...CHAINED,
				id: "leviathan-breach",
				windup: 0.5,
				time: 1.2,
				rest: 0.4,
				next: "leviathan-flood",
			},
			{ ...TIDE, ...CHAINED, id: "leviathan-flood", windup: 0.8, rest: 1.9 },
			MAELSTROM,
			JAWS,
			COILS,
		],
	},
];

/** Lindorm across the room, with the floor frozen behind it. */
const SLITHER = {
	id: "lindorm-slither",
	kind: "run",
	windup: 0.75,
	rest: 1.2,
	cost: 28,
	range: { from: 44, to: DEN_FIGHT.reach },
	time: DEN_FIGHT.runs.slither,
	speed: 250,
	touch: 17,
	effects: { slow: 1.2 },
	trail: { kind: "ice", lasts: 1.2, radius: 11 },
} as const;

/** The strike of a serpent that has reared up. */
const FANGS = {
	id: "lindorm-fangs",
	kind: "sweep",
	windup: 0.6,
	rest: 1,
	cost: 24,
	range: { from: 0, to: 66 },
	reach: 46,
	arc: 0.75,
	time: 0.22,
	step: 130,
} as const;

/** The ring of ice it closes around the character, before it strikes at whoever stayed inside. */
const RING = {
	id: "lindorm-ring",
	kind: "slam",
	mark: "ice",
	at: "hero",
	shape: "ring",
	...ANYWHERE,
	windup: 0.9,
	rest: 0.25,
	cost: 22,
	radius: 16,
	count: 10,
	apart: 48,
	lasts: 1.1,
	power: 0.8,
	effects: { slow: 1.4 },
	leaves: { kind: "frost", lasts: 7 },
	cooldown: 6,
	next: "lindorm-pounce",
} as const;

/** What it does to whoever is inside its ring. */
const POUNCE = {
	...CHAINED,
	id: "lindorm-pounce",
	kind: "slam",
	mark: "bite",
	at: "hero",
	windup: 0.8,
	rest: 1.4,
	cost: 20,
	radius: 24,
} as const;

/** Its breath, cold enough to freeze the floor in a fan. */
const COLD = {
	id: "lindorm-cold",
	kind: "slam",
	mark: "ice",
	at: "self",
	shape: "line",
	...ANYWHERE,
	windup: 0.95,
	rest: 1.3,
	cost: 30,
	radius: 15,
	widens: 5,
	count: DEN_FIGHT.marks.cold,
	gap: 0.09,
	apart: 25,
	power: 0.85,
	effects: { slow: 1.6 },
	leaves: { kind: "frost", lasts: 7 },
	cooldown: 4,
} as const;

/** It slithers and bites, then freezes a ring to strike inside it, then crosses the room three times in a row. */
const LINDORM: ReadonlyArray<Phase> = [
	{ manner: "circle", speed: 58, moves: [SLITHER, FANGS, COLD] },
	{
		manner: "circle",
		speed: 62,
		opens: "lindorm-ring",
		moves: [RING, POUNCE, SLITHER, FANGS, COLD],
	},
	{
		manner: "circle",
		speed: 68,
		moves: [
			{ ...SLITHER, rest: 0.25, cost: 22, next: "lindorm-again" },
			{
				...SLITHER,
				...CHAINED,
				id: "lindorm-again",
				windup: 0.5,
				rest: 0.25,
				cost: 22,
				next: "lindorm-last",
			},
			{ ...SLITHER, ...CHAINED, id: "lindorm-last", windup: 0.5, rest: 1.9, cost: 22 },
			RING,
			POUNCE,
			FANGS,
		],
	},
];

/** The bite of Nidhogg, which goes through pillars and ends against a wall. */
const GNAW = {
	id: "nidhogg-gnaw",
	kind: "run",
	windup: 0.75,
	rest: 1.4,
	cost: 28,
	range: { from: 40, to: DEN_FIGHT.reach },
	time: DEN_FIGHT.runs.gnaw,
	speed: 265,
	touch: 18,
	stun: DEN_FIGHT.stun,
	breaks: true,
} as const;

/** The roots it has gnawed, which break out of the floor after the character. */
const ROOTS = {
	id: "nidhogg-roots",
	kind: "slam",
	mark: "roots",
	at: "hero",
	shape: "chase",
	...ANYWHERE,
	windup: 0.85,
	rest: 1.2,
	cost: 30,
	radius: 18,
	count: 5,
	gap: 0.3,
	power: 0.85,
	effects: { slow: 0.8 },
	cooldown: 4,
} as const;

/** Its claws, for whoever stands before it. */
const CLAWS = {
	id: "nidhogg-claws",
	kind: "sweep",
	windup: 0.6,
	rest: 0.9,
	cost: 22,
	range: { from: 0, to: 50 },
	reach: 50,
	arc: 1.2,
	time: 0.24,
	step: 60,
} as const;

/** The night it breathes around itself, which dims the light for a while. */
const NIGHT = {
	id: "nidhogg-night",
	kind: "slam",
	mark: "shade",
	at: "self",
	shape: "ring",
	...ANYWHERE,
	windup: 0.95,
	rest: 0.8,
	cost: 26,
	radius: 32,
	count: 8,
	apart: 66,
	power: 0.9,
	leaves: { kind: "shade", lasts: 9 },
	cooldown: 8,
} as const;

/** The root that breaks the floor all the way to the character. */
const DEEP_ROOT = {
	id: "nidhogg-deep-root",
	kind: "slam",
	mark: "roots",
	at: "self",
	shape: "line",
	...ANYWHERE,
	windup: 0.85,
	rest: 1.1,
	cost: 28,
	radius: 17,
	widens: 1,
	count: DEN_FIGHT.marks.root,
	gap: 0.07,
	apart: 26,
	effects: { slow: 1 },
	cooldown: 4,
} as const;

/** It gnaws whatever is in its way, then brings the night, then gnaws twice and lets the roots finish. */
const NIDHOGG: ReadonlyArray<Phase> = [
	{ manner: "approach", speed: 40, moves: [GNAW, ROOTS, CLAWS] },
	{
		manner: "circle",
		speed: 48,
		opens: "nidhogg-night",
		moves: [NIGHT, DEEP_ROOT, GNAW, ROOTS, CLAWS],
	},
	{
		manner: "circle",
		speed: 54,
		moves: [
			{ ...GNAW, rest: 0.3, cost: 22, stun: 1.2, next: "nidhogg-hunger" },
			{
				...GNAW,
				...CHAINED,
				id: "nidhogg-hunger",
				windup: 0.55,
				rest: 0.3,
				cost: 22,
				next: "nidhogg-uproot",
			},
			{ ...ROOTS, ...CHAINED, id: "nidhogg-uproot", count: 7, rest: 1.9 },
			NIGHT,
			CLAWS,
		],
	},
];

/** The bite of one head of Ladon, which the next one follows. */
const HEAD = {
	id: "ladon-bite",
	kind: "sweep",
	windup: 0.6,
	rest: 0.12,
	cost: 14,
	range: { from: 0, to: 64 },
	reach: 60,
	arc: 0.55,
	time: 0.18,
	power: 0.8,
	next: "ladon-second-bite",
} as const;

/** The second head. */
const SECOND_HEAD = {
	...HEAD,
	...CHAINED,
	id: "ladon-second-bite",
	windup: 0.45,
	next: "ladon-third-bite",
} as const;

/** The third, after which all of them need a moment. */
const THIRD_HEAD = {
	...HEAD,
	...CHAINED,
	id: "ladon-third-bite",
	windup: 0.55,
	rest: 1.4,
	power: 1,
	next: undefined,
} as const;

/** What all of its mouths spit at once, open like a fan. */
const SPIT = {
	id: "ladon-spit",
	kind: "shoot",
	shot: "venom",
	windup: 0.75,
	rest: 1,
	cost: 28,
	range: { from: 50, to: DEN_FIGHT.reach },
	speed: 135,
	count: 5,
	spread: 0.3,
	power: 0.75,
	effects: { poison: 2 },
	cooldown: 3,
} as const;

/** The golden apples that fall around the character and burst. */
const APPLES = {
	id: "ladon-apples",
	kind: "slam",
	mark: "burst",
	at: "hero",
	shape: "chase",
	...ANYWHERE,
	windup: 0.95,
	rest: 1.2,
	cost: 30,
	radius: 24,
	count: 4,
	gap: 0.42,
	cooldown: 5,
} as const;

/** The garden that grows where its breath falls and grabs the feet. */
const GARDEN = {
	id: "ladon-garden",
	kind: "slam",
	mark: "venom",
	at: "hero",
	shape: "ring",
	...ANYWHERE,
	windup: 0.95,
	rest: 0.8,
	cost: 26,
	radius: 21,
	count: 8,
	apart: 50,
	power: 0.75,
	effects: { poison: 2 },
	leaves: { kind: "sprouts", lasts: 8 },
	cooldown: 7,
} as const;

/** One head after another, then the garden and its apples, then every head without a pause until they tangle. */
const LADON: ReadonlyArray<Phase> = [
	{ manner: "approach", speed: 38, moves: [HEAD, SECOND_HEAD, THIRD_HEAD, SPIT, APPLES] },
	{
		manner: "approach",
		speed: 43,
		opens: "ladon-garden",
		moves: [GARDEN, APPLES, HEAD, SECOND_HEAD, THIRD_HEAD, SPIT],
	},
	{
		manner: "approach",
		speed: 50,
		moves: [
			{ ...HEAD, windup: 0.55 },
			{ ...SECOND_HEAD, windup: 0.4 },
			{ ...THIRD_HEAD, windup: 0.4, rest: 0.12, next: "ladon-fourth-bite" },
			{ ...SECOND_HEAD, id: "ladon-fourth-bite", windup: 0.4, next: "ladon-last-bite" },
			{ ...THIRD_HEAD, id: "ladon-last-bite", windup: 0.6, rest: 2, power: 1.1 },
			{ ...SPIT, times: 3, gap: 0.4, count: 4, rest: 1.4 },
			GARDEN,
			APPLES,
		],
	},
];

/** What they share: nothing short of a stun stops an attack they have begun, and a hit reaches as much of them as shows. */
const GREAT = { commits: true, grace: 16 } as const satisfies Partial<Species>;

/** The numbers and the phases of each. */
export const NAMED_FIGHTS: Readonly<
	Record<
		NamedDragon,
		{ numbers: Pick<Species, "stratum" | "power" | "protection">; phases: ReadonlyArray<Phase> }
	>
> = {
	typhon: { numbers: { ...GREAT, stratum: "forge", power: 1.6, protection: 2.6 }, phases: TYPHON },
	leviathan: {
		numbers: { ...GREAT, stratum: "ruins", power: 2.3, protection: 2.8 },
		phases: LEVIATHAN,
	},
	lindorm: {
		numbers: { ...GREAT, stratum: "frozen", power: 1.7, protection: 2.8 },
		phases: LINDORM,
	},
	nidhogg: { numbers: { ...GREAT, stratum: "frozen", power: 2.2, protection: 3 }, phases: NIDHOGG },
	ladon: { numbers: { ...GREAT, stratum: "forest", power: 2.2, protection: 2.8 }, phases: LADON },
};

/** Whether a species is one of the dragons with a name of their own. */
export function isNamedDragon(species: FoeSpecies): species is NamedDragon {
	return Object.hasOwn(COLOR_OF, species);
}

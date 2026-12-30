/**
 * The bosses that guard the stairs before each floor city. Each has a life bar, and at half of it roars and
 * changes how it fights: the attacks it has, the way it moves, and who it calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { KingSpecies } from "../kings/kinds";
import type { LordSpecies } from "../lords/kinds";
import type { HeadSpecies } from "../tiamat/kinds";
import type { FoeSpecies } from "../types";

import { BOSS_BAR, DEN_FIGHT } from "../balance";
import { isKing } from "../kings/kinds";
import { KING_SPECIES } from "../kings/kings";
import { isLord } from "../lords/kinds";
import { LORD_SPECIES } from "../lords/lords";
import { COATS } from "../styles/dragons/colors";
import { HEAD_FIGHTS } from "../tiamat/heads";
import { isHead } from "../tiamat/kinds";

import type { NamedDragon } from "./named-dragons";
import type { Phase, Species } from "./species";

import { FORERUNNER } from "./adventurer";
import { NAMED_DRAGONS, NAMED_FIGHTS } from "./named-dragons";

/** The species that guard a floor city's stairs, which have a life bar. */
export const GUARDS = [
	"minotaur",
	"arachne",
	"hydra",
	"talos",
	"fenrir",
	"fafnir",
	...NAMED_DRAGONS,
] as const;

/** One of the species that guard stairs. */
export type GuardSpecies = (typeof GUARDS)[number];

/** The bosses: those that guard stairs, and the one at the end of the story. */
export type BossSpecies = GuardSpecies | KingSpecies | LordSpecies | HeadSpecies | "forerunner";

/** The species whose life is a bar: the ones that guard stairs, the kings, the lords of the elements and the heads of Tiamat. */
export type BarSpecies = GuardSpecies | KingSpecies | LordSpecies | HeadSpecies;

/** What every boss with stairs behind it shares: it sees the whole room. */
const BOSS = {
	role: "boss",
	sight: 500,
	patience: { base: 0.45, each: 0 },
} as const satisfies Partial<Species>;

/** Charges that end in a wall, then pillars that break, then an axe that never stops until it tires. */
const MINOTAUR: ReadonlyArray<Phase> = [
	{
		manner: "approach",
		speed: 46,
		moves: [
			{
				id: "gore",
				kind: "run",
				windup: 0.75,
				rest: 0.8,
				cost: 28,
				range: { from: 34, to: 400 },
				time: 1.5,
				speed: 250,
				touch: 16,
				stun: 2.2,
			},
			{
				id: "horns",
				kind: "sweep",
				windup: 0.55,
				rest: 0.8,
				cost: 24,
				range: { from: 0, to: 34 },
				reach: 36,
				arc: 1.1,
				time: 0.2,
				power: 0.8,
			},
		],
	},
	{
		manner: "approach",
		speed: 52,
		opens: "stomp",
		moves: [
			{
				id: "gore",
				kind: "run",
				windup: 0.65,
				rest: 0.7,
				cost: 26,
				range: { from: 34, to: 400 },
				time: 1.5,
				speed: 270,
				touch: 16,
				stun: 1.7,
				breaks: true,
				blind: true,
			},
			{
				id: "stomp",
				kind: "slam",
				mark: "rubble",
				at: "hero",
				shape: "chase",
				windup: 0.8,
				rest: 1,
				cost: 30,
				range: { from: 0, to: 400 },
				blind: true,
				radius: 18,
				count: 4,
				gap: 0.4,
				cooldown: 5,
			},
		],
	},
	{
		manner: "approach",
		speed: 66,
		moves: [
			{
				id: "axe",
				kind: "sweep",
				windup: 0.46,
				rest: 0.4,
				cost: 16,
				range: { from: 0, to: 56 },
				reach: 40,
				arc: 1.6,
				time: 0.22,
				step: 130,
				next: "axe",
			},
		],
	},
];

/** Lunges and webs, then drops from the ceiling among her brood, then a frenzy of lunges. */
const ARACHNE: ReadonlyArray<Phase> = [
	{
		manner: "circle",
		speed: 58,
		moves: [
			{
				id: "lunge",
				kind: "run",
				windup: 0.55,
				rest: 0.95,
				cost: 30,
				range: { from: 0, to: 120 },
				time: 0.42,
				speed: 270,
				touch: 15,
				effects: { poison: 4 },
			},
			{
				id: "webs",
				kind: "shoot",
				shot: "web",
				windup: 0.7,
				rest: 0.8,
				cost: 24,
				range: { from: 60, to: 260 },
				speed: 130,
				count: 3,
				spread: 0.4,
				power: 0.5,
				cooldown: 3,
				effects: { slow: 2 },
			},
		],
	},
	{
		manner: "distance",
		speed: 58,
		opens: "brood",
		moves: [
			{
				id: "brood",
				kind: "call",
				windup: 0.7,
				rest: 0.6,
				cost: 20,
				range: { from: 0, to: 400 },
				blind: true,
				time: 0.7,
				brings: ["spider", "spider"],
				most: 1,
				crowd: 3,
			},
			{
				id: "drop",
				kind: "dive",
				mark: "slam",
				windup: 0.5,
				rest: 1.5,
				cost: 34,
				range: { from: 0, to: 400 },
				blind: true,
				time: 1.3,
				radius: 26,
			},
		],
	},
	{
		manner: "circle",
		speed: 74,
		moves: [
			{
				id: "frenzy",
				kind: "run",
				windup: 0.42,
				rest: 0.5,
				cost: 22,
				range: { from: 0, to: 170 },
				time: 0.4,
				speed: 290,
				touch: 15,
				effects: { poison: 3 },
				next: "frenzy",
			},
		],
	},
];

/** One head that bites, three that spit, and then all of them until their breath runs out. */
const HYDRA: ReadonlyArray<Phase> = [
	{
		manner: "approach",
		speed: 24,
		moves: [
			{
				id: "bite",
				kind: "sweep",
				windup: 0.6,
				rest: 1,
				cost: 30,
				range: { from: 0, to: 54 },
				reach: 54,
				arc: 0.6,
				time: 0.2,
			},
			{
				id: "spit",
				kind: "shoot",
				shot: "venom",
				windup: 0.65,
				rest: 0.9,
				cost: 26,
				range: { from: 54, to: 400 },
				speed: 145,
				power: 0.7,
				effects: { poison: 3 },
			},
		],
	},
	{
		manner: "approach",
		speed: 24,
		opens: "nest",
		moves: [
			{
				id: "nest",
				kind: "call",
				windup: 0.7,
				rest: 0.6,
				cost: 20,
				range: { from: 0, to: 400 },
				blind: true,
				time: 0.7,
				brings: ["eel", "eel"],
				most: 1,
				crowd: 3,
			},
			{
				id: "bite",
				kind: "sweep",
				windup: 0.55,
				rest: 0.9,
				cost: 26,
				range: { from: 0, to: 54 },
				reach: 54,
				arc: 1,
				time: 0.2,
			},
			{
				id: "spit",
				kind: "shoot",
				shot: "venom",
				windup: 0.7,
				rest: 1,
				cost: 28,
				range: { from: 54, to: 400 },
				speed: 145,
				count: 3,
				spread: 0.44,
				power: 0.7,
				effects: { poison: 3 },
			},
		],
	},
	{
		manner: "approach",
		speed: 28,
		moves: [
			{
				id: "breath",
				kind: "slam",
				mark: "venom",
				at: "self",
				shape: "line",
				windup: 0.9,
				rest: 0.7,
				cost: 34,
				range: { from: 0, to: 400 },
				radius: 18,
				count: 7,
				gap: 0.08,
				apart: 30,
				lasts: 1.2,
				cooldown: 2,
				effects: { poison: 3 },
			},
			{
				id: "bites",
				kind: "sweep",
				windup: 0.44,
				rest: 0.6,
				cost: 20,
				range: { from: 0, to: 58 },
				reach: 54,
				arc: 1.1,
				time: 0.2,
				next: "bites",
			},
		],
	},
];

/** A bronze front to walk around, then fists of fire, then its ichor spilling as it runs. */
const TALOS: ReadonlyArray<Phase> = [
	{
		manner: "approach",
		speed: 30,
		moves: [
			{
				id: "stomp",
				kind: "slam",
				mark: "slam",
				at: "self",
				windup: 0.9,
				rest: 1.3,
				cost: 34,
				range: { from: 0, to: 42 },
				radius: 44,
			},
			{
				id: "boulder",
				kind: "shoot",
				shot: "stone",
				windup: 0.85,
				rest: 1,
				cost: 28,
				range: { from: 42, to: 400 },
				speed: 175,
				power: 0.8,
			},
		],
	},
	{
		manner: "approach",
		speed: 36,
		opens: "forge",
		moves: [
			{
				id: "forge",
				kind: "call",
				windup: 0.7,
				rest: 0.6,
				cost: 20,
				range: { from: 0, to: 400 },
				blind: true,
				time: 0.7,
				brings: ["imp", "imp"],
				most: 1,
				crowd: 3,
			},
			{
				id: "fists",
				kind: "slam",
				mark: "fire",
				at: "self",
				shape: "line",
				windup: 0.9,
				rest: 1.5,
				cost: 32,
				range: { from: 0, to: 400 },
				radius: 17,
				count: 6,
				gap: 0.1,
				apart: 30,
				lasts: 1,
				effects: { burn: 2 },
			},
		],
	},
	{
		manner: "approach",
		speed: 52,
		moves: [
			{
				id: "spill",
				kind: "run",
				windup: 0.7,
				rest: 0.5,
				cost: 34,
				range: { from: 0, to: 400 },
				time: 0.9,
				speed: 235,
				touch: 16,
				stun: 1.6,
				effects: { burn: 2 },
				trail: { kind: "fire", lasts: 1.5, radius: 10 },
			},
		],
	},
];

/** A lone hunter, then its pack and the dark, then a broken chain and bites that follow each other. */
const FENRIR: ReadonlyArray<Phase> = [
	{
		manner: "circle",
		speed: 88,
		moves: [
			{
				id: "bite",
				kind: "run",
				windup: 0.5,
				rest: 1,
				cost: 30,
				range: { from: 0, to: 170 },
				time: 0.5,
				speed: 300,
				touch: 16,
				stun: 1.3,
			},
		],
	},
	{
		manner: "circle",
		speed: 84,
		opens: "howl",
		moves: [
			{
				id: "howl",
				kind: "call",
				windup: 0.7,
				rest: 0.6,
				cost: 20,
				range: { from: 0, to: 400 },
				blind: true,
				time: 0.8,
				brings: ["ice-wolf", "ice-wolf"],
				most: 1,
				crowd: 3,
			},
			{
				id: "vanish",
				kind: "dive",
				mark: "bite",
				windup: 0.5,
				rest: 1.5,
				cost: 34,
				range: { from: 0, to: 400 },
				blind: true,
				time: 1.2,
				radius: 22,
			},
		],
	},
	{
		manner: "circle",
		speed: 96,
		moves: [
			{
				id: "rage",
				kind: "run",
				windup: 0.42,
				rest: 0.5,
				cost: 24,
				range: { from: 0, to: 200 },
				time: 0.45,
				speed: 310,
				touch: 16,
				effects: { slow: 1.5 },
				next: "rage",
			},
			{
				id: "breath",
				kind: "slam",
				mark: "ice",
				at: "self",
				shape: "line",
				windup: 0.85,
				rest: 0.8,
				cost: 26,
				range: { from: 60, to: 400 },
				radius: 18,
				count: 7,
				gap: 0.07,
				apart: 30,
				cooldown: 5,
				effects: { slow: 2.5 },
			},
		],
	},
];

/** What all the breaths of Fafnir share: a line that opens from its mouth. */
const BREATH = {
	kind: "slam",
	at: "self",
	shape: "line",
	range: { from: 0, to: DEN_FIGHT.reach },
	blind: true,
} as const;

/** A breath that only comes right after another one, since no room is long enough to begin it. */
const CHAINED = { ...BREATH, range: { from: DEN_FIGHT.reach, to: DEN_FIGHT.reach } } as const;

/** The seconds the fire of Fafnir stays on the floor: short, since it fills most of the room. */
const EMBERS = 0.5;

/** The tail of Fafnir, for whoever stays beside it. */
const FAFNIR_TAIL = {
	id: "fafnir-tail",
	kind: "sweep",
	windup: 0.7,
	rest: 1,
	cost: 26,
	range: { from: 0, to: 46 },
	reach: 54,
	arc: 2.5,
	time: 0.35,
	power: 0.85,
	effects: { push: 1 },
	cooldown: 4,
} as const;

/** The flight of Fafnir, which comes down where its ring stops. */
const FAFNIR_LANDING = {
	id: "fafnir-landing",
	kind: "dive",
	mark: "slam",
	windup: 0.7,
	rest: 1.4,
	cost: 34,
	range: { from: 30, to: DEN_FIGHT.reach },
	time: 1.5,
	radius: 42,
	blind: true,
	cooldown: 7,
} as const;

/** Fire and wings, then its whelps with the cold and the venom, then one breath after another until it tires. */
const FAFNIR: ReadonlyArray<Phase> = [
	{
		manner: "approach",
		speed: 34,
		moves: [
			{
				...BREATH,
				...COATS.red.breath,
				id: "fafnir-fire",
				lasts: EMBERS,
				windup: 1,
				rest: 1.2,
				cost: 32,
				cooldown: 3,
			},
			FAFNIR_TAIL,
			FAFNIR_LANDING,
		],
	},
	{
		manner: "approach",
		speed: 38,
		opens: "fafnir-brood",
		moves: [
			{
				id: "fafnir-brood",
				kind: "call",
				windup: 0.8,
				rest: 0.7,
				cost: 20,
				range: { from: 0, to: DEN_FIGHT.reach },
				blind: true,
				time: 0.8,
				brings: ["white-whelp", "green-whelp"],
				most: 1,
				crowd: 3,
			},
			{
				...BREATH,
				...COATS.white.breath,
				id: "fafnir-cold",
				windup: 0.95,
				rest: 1.3,
				cost: 32,
				cooldown: 5,
			},
			{
				...BREATH,
				...COATS.green.breath,
				id: "fafnir-venom",
				windup: 0.95,
				rest: 1.3,
				cost: 32,
				cooldown: 5,
			},
			FAFNIR_TAIL,
			FAFNIR_LANDING,
		],
	},
	{
		manner: "approach",
		speed: 42,
		moves: [
			{
				...BREATH,
				...COATS.red.breath,
				id: "fafnir-first",
				lasts: EMBERS,
				windup: 0.95,
				rest: 0.5,
				cost: 28,
				next: "fafnir-second",
			},
			{
				...CHAINED,
				...COATS.blue.breath,
				id: "fafnir-second",
				windup: 0.75,
				rest: 0.5,
				cost: 28,
				next: "fafnir-third",
			},
			{ ...CHAINED, ...COATS.black.breath, id: "fafnir-third", windup: 0.75, rest: 1.8, cost: 28 },
			FAFNIR_TAIL,
		],
	},
];

/**
 * A boss from its phases: the one it begins with, the one it changes to at half of its life the first
 * time it is met, and the one it may change to instead once it has come back.
 */
function boss(
	species: GuardSpecies,
	numbers: Pick<Species, "stratum" | "power" | "protection"> & Partial<Species>,
	phases: ReadonlyArray<Phase>,
): Species {
	let { manner, moves, speed } = phases[0]!;
	let life = BOSS_BAR.life[species];
	return { ...BOSS, ...numbers, life, manner, moves, speed, phases };
}

/** One of the dragons with a name, from its fight. */
function named(species: NamedDragon): Species {
	let { numbers, phases } = NAMED_FIGHTS[species];
	return boss(species, numbers, phases);
}

/** The bosses. */
export const BOSSES: Readonly<Record<BossSpecies, Species>> = {
	minotaur: boss("minotaur", { stratum: "caves", power: 2.4, protection: 2.2 }, MINOTAUR),
	arachne: boss(
		"arachne",
		{ stratum: "forest", power: 2.1, protection: 4.4, keeps: { near: 70, far: 130 } },
		ARACHNE,
	),
	hydra: boss("hydra", { stratum: "ruins", power: 2.1, protection: 2.8 }, HYDRA),
	talos: boss(
		"talos",
		{
			stratum: "forge",
			power: 2.5,
			protection: 3,
			shield: 2.4,
			turn: { shielded: 1, bare: 0.5 },
		},
		TALOS,
	),
	fenrir: boss("fenrir", { stratum: "frozen", power: 2.3, protection: 2.8 }, FENRIR),
	fafnir: boss("fafnir", { stratum: "forge", power: 2, protection: 3, commits: true }, FAFNIR),
	typhon: named("typhon"),
	leviathan: named("leviathan"),
	lindorm: named("lindorm"),
	nidhogg: named("nidhogg"),
	ladon: named("ladon"),
	forerunner: FORERUNNER,
	...KING_SPECIES,
	...LORD_SPECIES,
	...HEAD_FIGHTS,
};

/** Who guards the stairs at the end of each stratum, and the first stairs of the Abyss; `guardOf` says who does on a floor. */
export const BOSS_OF = {
	caves: "minotaur",
	forest: "arachne",
	ruins: "hydra",
	forge: "talos",
	frozen: "fenrir",
	abyss: "fafnir",
} as const satisfies Record<string, FoeSpecies>;

/** Whether a species is a boss. */
export function isBoss(species: FoeSpecies): species is BossSpecies {
	return Object.hasOwn(BOSSES, species);
}

/** Whether a species guards the stairs of a stratum. */
export function isGuard(species: FoeSpecies): species is GuardSpecies {
	return Object.hasOwn(BOSS_BAR.life, species);
}

/** Whether a species has a life bar: the ones that guard the stairs of a stratum, the kings, the lords of the elements and the heads of Tiamat. */
export function hasBar(species: FoeSpecies): species is BarSpecies {
	return isGuard(species) || isKing(species) || isLord(species) || isHead(species);
}

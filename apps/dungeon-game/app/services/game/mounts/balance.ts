/**
 * The numbers of riding: how fast a mount goes with each thing the character does on it, what moving
 * takes from its bar, and how many hits it bears. Times are seconds and distances art pixels.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { MountId } from "./kinds";

/**
 * Pixels per second of a mount, by what the character does on it. A blow slows it to what it slows someone on
 * foot, so a boss out of breath gets the same number of blows from both.
 */
export const RIDING_SPEED = { walk: 76, run: 138, swing: 20, charge: 42, drink: 40 } as const;

/** How much further than a roll the dodge of most mounts goes. */
export const LEAP = 1.12;

/**
 * The bar of a mount: how full it can be, what running takes each second and a dodge at once, the pause before
 * it returns, how fast it does with the character on it and off it, and what an empty one needs to run again.
 */
export const VIGOR = {
	full: 100,
	run: 9,
	dodge: 22,
	delay: 0.5,
	ridden: 20,
	resting: 40,
	rested: 18,
} as const;

/**
 * A shield on the back of a rider: how many times faster it wears there than in the hand. It stops what comes
 * from behind but the blows of strong foes and bosses, which need it raised.
 */
export const BACK_SHIELD = { wear: 2 } as const;

/** The first floor an animal waits on: the one after the first camp. */
export const MET_FROM = 4;

/** The hits that reach the rider before the capybara runs away. */
export const HEARTS = 3;

/** What an animal is good at, and what it pays for it. */
export interface Traits {
	/** Pixels per second at a run. */
	run: number;
	/** How full its bar can be. */
	vigor: number;
	/** The hits that reach its rider before it runs away. */
	hearts: number;
	/** What of its bar returns each second with its rider on it. Off its back it is twice as much. */
	recovery: number;
	/** How many times as far as a roll its dodge goes, and what one takes from its bar. */
	leap: number;
	leapCost: number;
	/** How far it is heard at each gait, in pixels. */
	heard: Readonly<Record<"walk" | "run", number>>;
	/** How many times as far as usual its rider sees in the dark, and is seen by foes. */
	light: number;
	seen: number;
	/** What it does in a fight by itself: a smell when its rider is hit, a push as it dodges, or a prick for whoever hits them. */
	aid: "reek" | "shove" | "prick" | null;
}

/** How far a mount is heard at each gait, in pixels. */
export const HOOVES = { walk: 30, run: 95 } as const;

/** The numbers most of them have. */
const PLAIN = {
	run: RIDING_SPEED.run,
	vigor: VIGOR.full,
	hearts: HEARTS,
	recovery: VIGOR.ridden,
	leap: LEAP,
	leapCost: VIGOR.dodge,
	heard: HOOVES,
	light: 1,
	seen: 1,
	aid: null,
} as const satisfies Traits;

/** What tells each animal from the rest. The capybara is the measure of all of them. */
export const TRAITS = {
	capybara: PLAIN,
	hare: { ...PLAIN, run: 158, vigor: 75, hearts: 2 },
	armadillo: { ...PLAIN, run: 124, vigor: 145, hearts: 4 },
	lizard: { ...PLAIN, recovery: 32, leap: 1 },
	otter: { ...PLAIN, leap: 1.35, leapCost: 30 },
	llama: { ...PLAIN, run: 126, hearts: 5 },
	skunk: { ...PLAIN, vigor: 80, aid: "reek" },
	fox: { ...PLAIN, vigor: 80, heard: { walk: 20, run: 48 } },
	beetle: { ...PLAIN, light: 1.45, seen: 1.35 },
	boar: { ...PLAIN, heard: { walk: 45, run: 135 }, aid: "shove" },
	porcupine: { ...PLAIN, run: 126, aid: "prick" },
} as const satisfies Readonly<Record<MountId, Traits>>;

/** The animals of each stratum of the dungeon, from the first one down. The capybara waits in any of them. */
export const PAIRS: ReadonlyArray<ReadonlyArray<MountId>> = [
	["hare", "armadillo"],
	["lizard", "otter"],
	["llama", "skunk"],
	["fox", "beetle"],
	["boar", "porcupine"],
];

/**
 * The smell of a ridden skunk: how far it reaches, the seconds common foes run from it, and the ones before it has more.
 */
export const REEK = { radius: 52, time: 1.6, rest: 6 } as const;

/** The dodge of a boar: how close a foe has to be to be pushed, and at how many pixels per second. */
export const SHOVE = { near: 18, speed: 150 } as const;

/** The quills of a ridden porcupine: their share of a blow given back, in strength and in life. */
export const PRICK = { power: 0.5, bite: 0.35 } as const;

/** How many of the common floors have an animal, once the character rides the capybara. */
export const MET_ON = 0.4;

/** How far from the sides of its room, and so from the doors, an animal stays while it is met, in pixels. */
export const EDGE = 40;

/**
 * How a hare is caught. It starts when somebody comes this near, dashes, and stops to breathe a little longer each
 * time, which is when it is within reach. After this many seconds, or once left alone, it is gone.
 */
export const HARE = {
	near: 72,
	speed: 210,
	dash: 0.5,
	tires: 0.07,
	patience: 45,
	least: 30,
} as const;

/**
 * How an armadillo opens, with no foe left in its room: after some seconds with somebody this near who neither
 * runs nor strikes. Whoever goes further than `far` finds it shut again.
 */
export const ARMADILLO = { near: 44, far: 96, wait: 2 } as const;

/**
 * How a lizard comes out. It hides from whoever moves nearer than `shy`, and after some seconds of `wait` it walks to
 * whoever stands still where it `sees` them, until it is `beside` them, or as `close` as a wall lets it. It `leaves` when they step away, and gives up on
 * a walk or a dash that takes too long.
 */
export const LIZARD = {
	shy: 72,
	sees: 96,
	wait: 1.2,
	walk: 58,
	dash: 210,
	beside: 25,
	close: 16,
	leaves: 34,
	lost: 6,
	late: 1.5,
} as const;

/**
 * How an otter plays: with somebody this `near` it slides `round` them, at least so far each time, once `every` so
 * many seconds. After this many rolls it is won over, and it stops to wait for whoever goes further than `far`.
 */
export const OTTER = {
	near: 84,
	far: 170,
	round: 42,
	least: 24,
	speed: 190,
	longest: 1,
	every: 1.3,
	rolls: 3,
} as const;

/**
 * How a llama follows. It notices somebody this `near` and looks away, and walks after whoever then `leaves` it at a
 * walk. After so many seconds of `walk` it trusts them, and comes `beside` them.
 */
export const LLAMA = {
	near: 44,
	leaves: 54,
	trust: 2.2,
	speed: 70,
	beside: 26,
	lost: 200,
} as const;

/** How a skunk is met: it lets its smell out at whoever comes this `near`, and it pushes them `far` and `lasts` some seconds. */
export const SKUNK = { near: 58, far: 34, radius: 42, lasts: 3 } as const;

/** How far a fox `hears` somebody loud, how it runs, the seconds before it listens again, and the scares it takes. */
export const FOX = { hears: 124, speed: 220, dash: 0.55, least: 30, calm: 1.2, scares: 2 } as const;

/** How a beetle flies off from somebody this `near`, at how many pixels per second, and how many times. */
export const BEETLE = { near: 54, speed: 130, flights: 3, high: 12, pause: 0.5 } as const;

/**
 * How a boar charges at whoever it `sees`: the seconds it takes `aim`, runs and rests, how close it has to pass to
 * push them, and how `far`. Dodged this many times, it is tired. It forgets whoever goes further than `lost`.
 */
export const BOAR = {
	sees: 104,
	aim: 0.7,
	speed: 235,
	run: 0.75,
	rest: 0.8,
	touch: 14,
	far: 40,
	dodges: 3,
	lost: 180,
} as const;

/**
 * How a porcupine raises its quills at somebody `near`, for how many seconds, and how long it lowers them. Up, they push `far`
 * whoever gets as close as `touch`.
 */
export const PORCUPINE = { near: 64, away: 96, up: 2, down: 1.6, touch: 18, far: 26 } as const;

/**
 * How the animals live at the ranch: pixels per second of each at a walk and at a run, how often it runs, and the
 * seconds it rests. `together` is how often one goes `beside` another, `space` what they leave between them to each side and before, and
 * one stays still while the character is as near as `heeds` and for the seconds of `stays` after.
 */
export const GRAZING = {
	walk: {
		capybara: 16,
		hare: 30,
		armadillo: 13,
		lizard: 22,
		otter: 24,
		llama: 17,
		skunk: 16,
		fox: 27,
		beetle: 12,
		boar: 18,
		porcupine: 13,
	},
	run: {
		capybara: 34,
		hare: 105,
		armadillo: 28,
		lizard: 80,
		otter: 70,
		llama: 45,
		skunk: 36,
		fox: 95,
		beetle: 26,
		boar: 60,
		porcupine: 28,
	},
	runs: {
		capybara: 0.05,
		hare: 0.6,
		armadillo: 0.1,
		lizard: 0.3,
		otter: 0.45,
		llama: 0.15,
		skunk: 0.1,
		fox: 0.5,
		beetle: 0.05,
		boar: 0.3,
		porcupine: 0.05,
	},
	rest: {
		capybara: { from: 3, to: 9 },
		hare: { from: 1, to: 4 },
		armadillo: { from: 1.5, to: 5 },
		lizard: { from: 4, to: 11 },
		otter: { from: 1, to: 4 },
		llama: { from: 3, to: 8 },
		skunk: { from: 2, to: 7 },
		fox: { from: 1.5, to: 6 },
		beetle: { from: 3, to: 9 },
		boar: { from: 1.5, to: 5 },
		porcupine: { from: 3, to: 9 },
	},
	together: 0.45,
	beside: 42,
	space: { across: 46, down: 17 },
	heeds: 34,
	stays: 1,
	longest: 12,
} as const satisfies Readonly<
	Record<"walk" | "run" | "runs", Record<MountId, number>> & {
		rest: Record<MountId, { from: number; to: number }>;
		space: { across: number; down: number };
	} & Record<"together" | "beside" | "heeds" | "stays" | "longest", number>
>;

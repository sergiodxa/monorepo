/**
 * The story of the one who went before: where each fragment of it waits, what the Guild tells to
 * whoever earned it, what happens at the door of the Abyss and what its opening changes. The texts are
 * in the story's locale, under the names used here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { GodId } from "../types";

import { GODS } from "../types";

import type { FragmentId, StoryProgress, TruthId, WorldProgress } from "./types";

import { DEPTHS, HUM_FROM, STIRRED, TRUST, VEIN_GLOW } from "./balance";
import { visitCity } from "./memory";
import { TRUTHS } from "./types";

/** The floors the fragments told or left in the dungeon wait on. */
const PLACES: Readonly<Record<number, ReadonlyArray<FragmentId>>> = {
	3: ["carving-1"],
	6: ["carving-2"],
	9: ["carving-3"],
	12: ["carving-4"],
	17: ["trick-1"],
	19: ["trick-2"],
	21: ["trick-3"],
	23: ["trick-4"],
	26: ["trick-5"],
	28: ["trick-6"],
	35: ["friend-1", "friend-2"],
	40: ["friend-3"],
	45: ["friend-4", "friend-5", "friend-6"],
	47: ["worry-1"],
	49: ["worry-2"],
	52: ["worry-3"],
	54: ["worry-4"],
	57: ["worry-5"],
	59: ["worry-6"],
	62: ["plea-1"],
	64: ["plea-2"],
	67: ["plea-3"],
	69: ["plea-4"],
	72: ["plea-5"],
	73: ["plea-6"],
};

/** The stories the town tells, and the deepest floor the character has to have reached for each. */
const LEGENDS = [
	{ id: "legend-1", from: 1 },
	{ id: "legend-2", from: 5 },
	{ id: "legend-3", from: 10 },
] as const satisfies ReadonlyArray<{ id: FragmentId; from: number }>;

/** The fragments of the story that wait on a floor. */
export function fragmentsOn(floor: number): ReadonlyArray<FragmentId> {
	return PLACES[floor] ?? [];
}

/** The floor a fragment waits on, or null for the stories of the town. */
export function floorOf(fragment: FragmentId): number | null {
	let place = Object.entries(PLACES).find(([, fragments]) => fragments.includes(fragment));
	return place === undefined ? null : Number(place[0]);
}

/** The next story the town has to tell to whoever has been this deep, or null for now. */
export function nextLegend({ story }: WorldProgress, deepest: number): FragmentId | null {
	let next = LEGENDS.find(({ from, id }) => deepest >= from && !story.fragments.includes(id));
	return next?.id ?? null;
}

/** The same memory with some of its story changed. */
function withStory(world: WorldProgress, story: Partial<StoryProgress>): WorldProgress {
	return { ...world, story: { ...world.story, ...story } };
}

/** Keeps a fragment of the story once it was read or heard; the second time changes nothing. */
export function hear(world: WorldProgress, fragment: FragmentId): WorldProgress {
	let { fragments } = world.story;
	if (fragments.includes(fragment)) return world;
	return withStory(world, { fragments: [...fragments, fragment] });
}

/**
 * What the Guild would tell now, one thing at a time and always in the same order, or null while it
 * keeps quiet. It asks for a good reputation, and for having seen enough to believe it.
 */
export function nextTruth(
	{ story }: WorldProgress,
	{ deepest, reputation }: { deepest: number; reputation: number },
): TruthId | null {
	let index = story.truths.length;
	let truth = TRUTHS[index];
	if (truth === undefined) return null;
	let { first, floorEvery, last } = TRUST;
	let asked = first + ((last - first) * index) / (TRUTHS.length - 1);
	return reputation >= asked && deepest >= (index + 1) * floorEvery ? truth : null;
}

/** Keeps what the Guild told. */
export function learn(world: WorldProgress, truth: TruthId): WorldProgress {
	let { truths } = world.story;
	return truths.includes(truth) ? world : withStory(world, { truths: [...truths, truth] });
}

/** Who speaks in a conversation: the one who went before, the character, or nobody. */
export type Speaker = "them" | "you" | "narrator";

/** A line of a conversation, by its name in the locale. */
export interface Line {
	speaker: Speaker;
	line: string;
}

/** Names the lines of a scene, in order, by who says each. */
function scene(...speakers: Speaker[]): Line[] {
	return speakers.map((speaker, index) => ({ speaker, line: `line-${index + 1}` }));
}

/** The conversations of floor 75, line by line. */
export const SCENES = {
	/** The first time the character reaches the door. */
	meeting: scene("them", "you", "them", "them", "you", "them", "them"),
	/** Every later time, until they are beaten. */
	rematch: scene("them", "them"),
	/** When they yield. */
	yielding: scene("them", "them", "you", "them", "them"),
	/** The door opens. */
	opening: scene("narrator", "narrator", "them"),
} as const satisfies Record<string, ReadonlyArray<Line>>;

/** One of the conversations of floor 75. */
export type SceneId = keyof typeof SCENES;

/** How many things they say in the city, one for each visit, before starting over with the later ones. */
export const VISITS = { all: 9, first: 2 } as const;

/** What is said before the fight, or null when nobody guards the door any more. */
export function sceneAtDoor({ story }: WorldProgress): SceneId | null {
	if (story.guardian === "home") return null;
	return story.guardian === "unmet" ? "meeting" : "rematch";
}

/** Meets the one who went before, so another try starts with fewer words. */
export function meetGuardian(world: WorldProgress): WorldProgress {
	return world.story.guardian === "unmet" ? withStory(world, { guardian: "met" }) : world;
}

/** The god they fight with: the same one the character worships. */
export function godOfGuardian(own: GodId | null): GodId {
	return own ?? GODS[0];
}

/**
 * Beats the one who went before: they yield, go back to the city, and the door opens. Floor 75 becomes
 * a place the transport reaches. Their mythic weapon is given once, when this answers `isFirst`.
 */
export function beatGuardian(
	world: WorldProgress,
	day: number,
): { isFirst: boolean; world: WorldProgress } {
	if (world.story.guardian === "home") return { isFirst: false, world };
	return {
		isFirst: true,
		world: visitCity(withStory(world, { guardian: "home", opened: day }), DEPTHS.last),
	};
}

/** Whether they can be visited in the city. */
export function isGuardianHome({ story }: WorldProgress): boolean {
	return story.guardian === "home";
}

/** Visits them in the city: the line they say, and the memory of having been there. */
export function visitGuardian(world: WorldProgress): { line: string; world: WorldProgress } {
	let { visits } = world.story;
	let { all, first } = VISITS;
	let index = visits < all ? visits : first + ((visits - all) % (all - first));
	return { line: `visit-${index + 1}`, world: withStory(world, { visits: visits + 1 }) };
}

/** Whether the door of the Abyss is open. */
export function isDoorOpen({ story }: WorldProgress): boolean {
	return story.opened !== null;
}

/** What the open door does to outbreaks: how much more often they come, and if any floor is safe. */
export function outbreaksUnder(world: WorldProgress): { often: number; anyFloor: boolean } {
	let isOpen = isDoorOpen(world);
	return { often: isOpen ? STIRRED.outbreaks : 1, anyFloor: isOpen };
}

/**
 * How brightly the veins of crystal glow on a floor, from 0 to 1. The whole dungeon does at once, in one slow swell
 * that never goes out and is quicker since the door opened. Without a time it is the middle of the swell.
 */
export function crystalGlow(world: WorldProgress, floor: number, time: number | null): number {
	let { awake, least, rest, turn, whole } = VEIN_GLOW;
	let depth = Math.min(1, Math.max(0, (floor - 1) / (whole - 1)));
	let every = isDoorOpen(world) ? awake : turn;
	let swell = time === null ? 0.5 : (1 - Math.cos((Math.PI * 2 * time) / every)) / 2;
	return (least + (1 - least) * depth) * (rest + (1 - rest) * swell);
}

/** How loud the hum of the dungeon is on a floor, from 0 up to 1 on floor 75 and below. */
export function humOn(floor: number): number {
	return Math.min(1, Math.max(0, (floor - HUM_FROM + 1) / (DEPTHS.last - HUM_FROM + 1)));
}

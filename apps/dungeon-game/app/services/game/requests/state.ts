/**
 * What the people of the town ask the character for, as a playthrough keeps it: what they ask today, what is
 * under way, and what was told lately, so nobody repeats themselves within a week.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";

import type { Title } from "../rivals/titles";
import type { FoeSpecies, PartKind, Townsperson } from "../types";

import { canBeRival } from "../rivals/state";
import { TITLE_SCHEMA } from "../rivals/titles";
import { PARTS, SPECIES } from "../types";

import type { Stranger, Thing, Traveler } from "./tales";

import { REQUESTS } from "./balance";
import { ASKERS, STRANGERS, THINGS, TRAVELERS } from "./tales";

/** What a person wants done. */
export type RequestGoal =
	/** A foe with a name of its own and what people know it for, beaten on its floor. */
	| { kind: "foe"; species: FoeSpecies; name: string; title?: Title | undefined }
	/** What foes of a kind leave for whoever asks, on any floor; the one of the request is one they live on. */
	| { kind: "bring"; part: PartKind; species: FoeSpecies; count: number }
	/** Something left on a floor, brought back. */
	| { kind: "find"; thing: Thing }
	/** Somebody who went down and is late. */
	| { kind: "meet"; who: Stranger }
	/** Something for somebody in a safe zone or a city. */
	| { kind: "deliver"; thing: Thing; who: Stranger }
	/** The neighbor who asks, taken to a floor unharmed. */
	| { kind: "escort"; who: Traveler };

/** The kinds of request. */
export type RequestKind = RequestGoal["kind"];

/** Something a person asks for. */
export interface Request {
	/** The same for as long as it lasts, and never used again in the playthrough. */
	id: string;
	from: Townsperson;
	/** Which of the requests of that person it is, from 1, which picks its words; always 1 for an escort. */
	tale: number;
	floor: number;
	goal: RequestGoal;
	/** Coins. */
	pay: number;
}

/** Where something waits on the floor of a request. */
export interface Spot {
	room: number;
	x: number;
	y: number;
}

/** A request the character said yes to. */
export interface TakenRequest extends Request {
	/** Where what is looked for waits, or null for a foe, which the floor finds a room for, and for a hunt. */
	spot: Spot | null;
	/** Whether all that is left is to tell whoever asked. */
	isDone: boolean;
	/** How many of what is asked for were gathered, which takes no room in the bag; missing before the first. */
	have?: number | undefined;
	/** Whether whoever is being taken to a floor is below with the character, and no longer at the entrance. */
	isBelow?: boolean | undefined;
}

/** The requests of a playthrough. */
export interface RequestLog {
	/** The day `asked` is for; 0 before anybody asked for anything. */
	day: number;
	/** How many there have ever been, which gives each its id and its own luck. */
	made: number;
	/** What is asked today and nobody said yes to yet. */
	asked: Request[];
	taken: TakenRequest[];
	/** The last ones told, as `person/tale`, the newest last. */
	lately: string[];
}

/** The requests of a new playthrough: none yet. */
export function noRequests(): RequestLog {
	return { day: 0, made: 0, asked: [], taken: [], lately: [] };
}

const WHOLE = s
	.number()
	.refine((value) => Number.isInteger(value) && value >= 0, "Always whole, and never negative");

const THING = s.enum_(THINGS);

const STRANGER = s.enum_(STRANGERS);

const GOAL = s.variant("kind", {
	foe: s.object({
		kind: s.literal("foe"),
		species: s.enum_(SPECIES).refine(canBeRival, "Never one with a place of its own"),
		name: s.string(),
		title: s.optional(TITLE_SCHEMA),
	}),
	bring: s.object({
		kind: s.literal("bring"),
		part: s.enum_(PARTS),
		/** Missing in a request from when it asked for parts in the bag. */
		species: s.optional(s.enum_(SPECIES)),
		count: WHOLE,
	}),
	find: s.object({ kind: s.literal("find"), thing: THING }),
	meet: s.object({ kind: s.literal("meet"), who: STRANGER }),
	deliver: s.object({ kind: s.literal("deliver"), thing: THING, who: STRANGER }),
	escort: s.object({ kind: s.literal("escort"), who: s.enum_(TRAVELERS) }),
});

const REQUEST = {
	id: s.string(),
	from: s.enum_(ASKERS),
	tale: WHOLE,
	floor: WHOLE,
	goal: GOAL,
	pay: WHOLE,
};

const SPOT = s.object({ room: WHOLE, x: s.number(), y: s.number() });

/** What a request of a save wants done, which may be from before a hunt had its kind of foe. */
export type SavedGoal = s.InferOutput<typeof GOAL>;

const LOG = s.object({
	day: WHOLE,
	made: WHOLE,
	asked: s.array(s.object(REQUEST)),
	taken: s
		.array(
			s.object({
				...REQUEST,
				spot: s.nullable(SPOT),
				isDone: s.boolean(),
				have: s.optional(WHOLE),
				isBelow: s.optional(s.boolean()),
			}),
		)
		.refine((all) => all.length <= REQUESTS.most, "Too many"),
	lately: s.array(s.string()),
});

/** The requests of a save. */
export type SavedRequestLog = s.InferOutput<typeof LOG>;

/** How the requests of a save are read; one from before them has none. */
export const REQUESTS_SCHEMA = s.defaulted(LOG, (): SavedRequestLog => ({
	...noRequests(),
	asked: [],
	taken: [],
}));

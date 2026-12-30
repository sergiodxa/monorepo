/**
 * The board in the street, beside the door of the Guild: what the town should know today, with nothing to
 * accept. It tells of the wanderer, of what stirs on the floors the character has reached, and of who asks
 * for help, and remembers which of it was already read.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stirring } from "./economy/state";
import type { Place } from "./guildmates/whereabouts";
import type { Request } from "./requests/state";
import type { Progress } from "./types";

import { hear } from "./economy/adventurers";
import { wandererTold } from "./economy/weekly";
import { isGuildmate } from "./guildmates/cast";
import { calendarOf, whereabouts } from "./guildmates/whereabouts";
import { FEAST } from "./neighborhood/balance";
import { nextFeast } from "./neighborhood/feast";

/** Something the board tells. */
export type Notice =
	| { kind: Stirring["kind"]; id: string; floor: number; stirring: Stirring }
	/** The feast, from some days before it. */
	| { kind: "feast"; id: string; floor: null; day: number }
	/** Somebody asks for help; `isAtGuild` says that they spend the day inside, and not in the streets. */
	| { kind: "request"; id: string; floor: number; request: Request; isAtGuild: boolean };

/** What the character remembers of the board. */
export interface NoticeLog {
	/** The ids of the notices that were up the last time it was read. */
	read: string[];
}

/** The memory of a character who has yet to read the board. */
export function noNotices(): NoticeLog {
	return { read: [] };
}

/** The order the kinds are pinned up in. */
const ORDER = ["wanderer", "king", "outbreak", "rare"] as const satisfies ReadonlyArray<
	Stirring["kind"]
>;

/** Where everyone was the last time it was asked for each list of requests, which the page does on every frame. */
const PLACES = new WeakMap<Request[], { moment: string; places: ReadonlyMap<string, Place> }>();

/** Where everyone is today. */
function placesOf(seed: number, progress: Progress): ReadonlyMap<string, Place> {
	let { company, day, requests } = progress;
	let moment = `${seed}/${day}/${company.hired.map(({ who }) => who).join()}`;
	let known = PLACES.get(requests.asked);
	if (known?.moment === moment) return known.places;
	let places = whereabouts(calendarOf(seed, progress));
	PLACES.set(requests.asked, { moment, places });
	return places;
}

/** Whoever asks for something today and can be met in the town. Nobody asks a character the Guild does not know. */
function askedToday(seed: number, progress: Progress): Notice[] {
	let { registered, requests } = progress;
	if (!registered || requests.asked.length === 0) return [];
	let places = placesOf(seed, progress);
	return requests.asked.flatMap((request): Notice[] => {
		let { floor, from, id } = request;
		let place = isGuildmate(from) ? places.get(from)?.kind : undefined;
		if (place === "below") return [];
		return [{ kind: "request", id, floor, request, isAtGuild: place === "guild" }];
	});
}

/**
 * What the board says now, a feast first and then the wanderer. The Guild knows of a king, an outbreak or a rare foe only on the floors
 * the character has reached, as it does for its jobs.
 */
export function noticesToday(seed: number, progress: Progress): Notice[] {
	let { deepest, economy } = progress;
	let wanderer = wandererTold(economy);
	let known = economy.stirrings.filter((one) =>
		one.kind === "wanderer" ? one === wanderer : one.floor <= Math.max(1, deepest),
	);
	let stirring = ORDER.flatMap((kind) => known.filter((one) => one.kind === kind));
	let feast = nextFeast(progress.day);
	let isNear = feast - progress.day <= FEAST.told;
	return [
		...(isNear ? [{ kind: "feast", id: `feast-${feast}`, floor: null, day: feast } as const] : []),
		...stirring.map((one): Notice => {
			return { kind: one.kind, id: one.id, floor: one.floor, stirring: one };
		}),
		...askedToday(seed, progress),
	];
}

/** Whether the board says something it did not the last time it was read. */
export function hasNews(seed: number, progress: Progress): boolean {
	let { read } = progress.notices;
	return noticesToday(seed, progress).some(({ id }) => !read.includes(id));
}

/** Notes that the character read the board. What stirs is then known, as when an adventurer tells it. */
export function readNotices(seed: number, progress: Progress): void {
	let notices = noticesToday(seed, progress);
	progress.notices = { read: notices.map(({ id }) => id) };
	for (let { id, kind } of notices) {
		if (kind !== "request" && kind !== "feast") progress.economy = hear(progress.economy, id);
	}
}

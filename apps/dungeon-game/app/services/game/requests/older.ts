/**
 * Hunts a neighbor asked for before they were hunts, when they wanted parts of monsters brought in the bag. Each
 * gets the kind of foe to look for, and what was already gathered counts, so nobody starts over.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { FoeSpecies, Progress } from "../types";

import { partOf } from "../loot";
import { speciesIn } from "../stirring";
import { SPECIES } from "../types";

import type { Request, RequestLog, SavedGoal, SavedRequestLog } from "./state";

/** Any object of a save that has not been checked yet. */
type Loose = Record<string, unknown>;

/** Whether something is an object, whose fields can be looked at. */
function isLoose(value: unknown): value is Loose {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Counts the parts already held for the requests under way that ask for them, before anything is checked. `held` has
 * how many there are of each part, and loses the ones that go to a request.
 */
export function countGathered(requests: unknown, held: Map<unknown, number>): unknown {
	if (!isLoose(requests) || !Array.isArray(requests.taken)) return requests;
	let taken = requests.taken.map((request: unknown): unknown => {
		if (!isLoose(request) || !isLoose(request.goal)) return request;
		let { count, kind, part, species } = request.goal;
		if (kind !== "bring" || species !== undefined || typeof count !== "number") return request;
		let have = Math.min(count, held.get(part) ?? 0);
		held.set(part, (held.get(part) ?? 0) - have);
		return { ...request, have, isDone: have >= count };
	});
	return { ...requests, taken };
}

/** The kind of foe that leaves a part, one that lives on the floor of the request when there is any. */
function quarryOf(part: string, here: ReadonlyArray<FoeSpecies>): FoeSpecies {
	return [...here, ...SPECIES].find((species) => partOf(species) === part)!;
}

/** The requests of a save with a kind of foe for every hunt, as the ones asked today have. */
export function withQuarry(
	seed: number,
	progress: Pick<Progress, "world"> & { requests: SavedRequestLog },
): RequestLog {
	let { asked, taken } = progress.requests;
	let speciesAt = speciesIn(seed, progress);
	let settled = (goal: SavedGoal, floor: number): Request["goal"] => {
		if (goal.kind !== "bring") return goal;
		return { ...goal, species: goal.species ?? quarryOf(goal.part, speciesAt(floor)) };
	};
	return {
		...progress.requests,
		asked: asked.map((one) => ({ ...one, goal: settled(one.goal, one.floor) })),
		taken: taken.map((one) => ({ ...one, goal: settled(one.goal, one.floor) })),
	};
}

/**
 * The objects made for a branch of magic, for tests: what the game is like once some branch uses each of them,
 * whichever ones the branches of today name.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Branch } from "../services/game/magic/branch";

import { BRANCHES } from "../services/game/magic/branches/index";
import { objectsInUse } from "../services/game/magic/objects";
import { BRANCH_OBJECTS } from "../services/game/types";

/** Answers what something is while every object has a branch, and leaves the branches as they were. */
export function whenObjectsAreUsed<T>(look: () => T): T {
	let missing = BRANCH_OBJECTS.filter((object) => !objectsInUse().includes(object));
	let free = Object.values<Branch>(BRANCHES).filter(({ object }) => object === undefined);
	for (let [index, object] of missing.entries()) free[index]!.object = object;
	try {
		return look();
	} finally {
		for (let branch of free) delete branch.object;
	}
}

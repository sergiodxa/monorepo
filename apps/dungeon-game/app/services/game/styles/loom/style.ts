/**
 * The groups that wait in The Loom, the webs on its floors and how they hold whoever walks into one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineStyle } from "../style";

import type { Webs } from "./webs";

import { hangWebs, webAt, WEBS } from "./webs";

/** The style, as the generator of the floors reads it. */
export const LOOM = defineStyle<Webs>({
	id: "loom",
	parties: [
		{ from: 1, species: ["spiderling", "spiderling", "spiderling"] },
		{ from: 1, species: ["mantis"] },
		{ from: 2, species: ["weaver", "spiderling", "spiderling"] },
		{ from: 2, species: ["spiderling", "spiderling", "spiderling", "spiderling"] },
		{ from: 2, species: ["mantis", "spider"] },
		{ from: 2, species: ["weaver", "mantis"] },
		{ from: 2, species: ["mantis", "spiderling", "spiderling"] },
		{ from: 3, species: ["weaver", "treant"] },
		{ from: 3, species: ["mantis", "mantis"] },
		{ from: 3, species: ["weaver", "hunter", "spider"] },
		{ from: 3, species: ["weaver", "mantis", "spiderling", "spiderling"] },
	],
	numbers: WEBS,
	lay: hangWebs,
	changes: (webs, at, spent) => (webAt(webs, at, spent) < 0 ? null : { speed: WEBS.speed }),
});

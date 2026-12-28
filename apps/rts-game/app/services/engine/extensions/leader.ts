/**
 * Somebody whose fall takes the whole side down, for the way of playing where each one protects a king.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";

import { Extension } from "../extension";

import { defeat } from "./conquest";

export const LEADER = new Extension({
	id: "leader",
	schema: s.object({}, { unknownKeys: "error" }),
	/** The sides whose leader fell in this tick. */
	shared: (): { fallen: number[] } => ({ fallen: [] }),
	hooks: {
		removed(world, entity) {
			if (LEADER.stateOf(entity) !== undefined) LEADER.sharedOf(world).fallen.push(entity.owner);
		},
	},
	systems: [
		{
			phase: "upkeep",
			run(world) {
				for (let player of LEADER.sharedOf(world).fallen.splice(0)) defeat(world, player);
				/** Taking a side down takes any other leader it has, which changes nothing more. */
				LEADER.sharedOf(world).fallen = [];
			},
		},
	],
});

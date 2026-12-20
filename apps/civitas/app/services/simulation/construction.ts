/**
 * The construction owner: the one place building records are created, for any actor that is not
 * a government issuing a command, such as the developers. A system asks it to check or place a
 * building with `ctx.request("construction", …)` and never writes buildings itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import type { SiteRequirements } from "./catalog";
import type { Rect } from "./geometry";
import type { Owner } from "./system";
import type { Building } from "./types";

import { BUILDING_TYPES } from "./catalog";
import { CommandRejected, checkSite, startConstruction } from "./commands";
import { toCentavos } from "./money";
import { constructionFigures } from "./technology";

/** What construction is asked to do. */
export type ConstructionRequest =
	/** Whether `footprint` could hold a building with `site`'s needs; changes nothing. */
	| { kind: "check-site"; footprint: Rect; site?: SiteRequirements }
	/** Pays for and starts a building of `type` on `footprint`, owned and paid for by `actor`. */
	| { kind: "place-building"; type: string; footprint: Rect; actor: string };

/**
 * The building a placement started, null for a site check that passed, or why either was
 * refused. A refused request changes nothing.
 */
export type ConstructionAnswer = Result<Building | null, CommandRejected>;

/**
 * Creates and checks building records. A placement takes the same site rules a government's
 * build command does, without jurisdiction, and the actor's account pays the construction cost
 * to the region before the building starts.
 */
export const construction: Owner<ConstructionRequest, ConstructionAnswer> = {
	name: "construction",
	owns: ["buildings", "events", "nextId", "nextEventSeq", "layers"],
	resolve(world, request) {
		if (request.kind === "check-site") {
			let site = checkSite(world, null, request.footprint, request.site);
			return isFailure(site) ? site : success(null);
		}
		let type = BUILDING_TYPES[request.type];
		if (type === undefined) {
			return refuse("unknown-building-type", `No building type ${request.type} exists`);
		}
		if (world.data.accounts[request.actor] === undefined) {
			return refuse("unknown-actor", `No account ${request.actor} exists`);
		}
		let construction = constructionFigures(type, world.data.config.settings, world.data.time);
		if (construction === null) {
			return refuse("technology-unavailable", `${type.name} needs a technology no longer built`);
		}
		let cost = toCentavos(construction.figures.constructionCost);
		if (world.balance(request.actor) < cost) {
			return refuse("insufficient-funds", `${request.actor} cannot pay for a ${type.name}`);
		}
		let site = checkSite(world, null, request.footprint, type.site);
		if (isFailure(site)) return site;
		world.transfer(request.actor, world.data.city.external, cost, "construction");
		return success(
			startConstruction(world, type, request.footprint, request.actor, construction.technology),
		);
	},
};

/** A refused request with its reason. */
function refuse(code: CommandRejected["code"], message: string): ConstructionAnswer {
	return failure(new CommandRejected(code, message));
}

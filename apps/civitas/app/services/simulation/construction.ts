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
import type { Message } from "./messages";
import type { Owner } from "./system";
import type { Building } from "./types";
import type { World } from "./world";

import { grantedTechnologies } from "./agreements";
import { buildingFunds, payForBuilding } from "./capital-fund";
import {
	CommandRejected,
	checkDeposit,
	checkGround,
	checkSite,
	demolishBuilding,
	foundationCost,
	renovateBuilding,
	startConstruction,
} from "./commands";
import { rectIndexes, yardIndexes } from "./lots";
import { message } from "./messages";
import { toCentavos } from "./money";
import { constructionFigures, renovationFigures } from "./technology";

/** What construction is asked to do. */
export type ConstructionRequest =
	/** Whether `footprint` could hold a building with `site`'s needs; changes nothing. */
	| { kind: "check-site"; footprint: Rect; site?: SiteRequirements }
	/**
	 * Whether the ground under and beside `footprint` meets `site`'s needs, for a footprint the
	 * caller already knows nothing stands on and no water covers; changes nothing.
	 */
	| { kind: "check-ground"; footprint: Rect; site?: SiteRequirements }
	/** Pays for and starts a building of `type` on `footprint`, owned and paid for by `actor`. */
	| { kind: "place-building"; type: string; footprint: Rect; actor: string }
	/** Renovates a standing building to today's technologies, paid for by its owner. */
	| { kind: "renovate"; building: string }
	/**
	 * Replaces a standing building with a new one of `type` on `footprint` within its lot, its own
	 * footprint by default, paid for by its owner: the old one comes down, households it housed
	 * beyond what the city still holds leave, and the new one keeps the rest of the lot as its yard.
	 */
	| { kind: "redevelop"; building: string; type: string; footprint?: Rect };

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
		if (request.kind === "check-ground") {
			if (request.site === undefined) return success(null);
			let ground = checkGround(world, request.footprint, request.site);
			return isFailure(ground) ? ground : success(null);
		}
		if (request.kind === "renovate") return renovate(world, request.building);
		if (request.kind === "redevelop")
			return redevelop(world, request.building, request.type, request.footprint);
		let type = world.content.buildings[request.type];
		if (type === undefined) {
			return refuse(
				"unknown-building-type",
				message("command.unknown-building-type", { building: request.type }),
			);
		}
		if (world.data.accounts[request.actor] === undefined) {
			return refuse("unknown-actor", message("command.unknown-actor", { actor: request.actor }));
		}
		let builder = Object.values(world.data.governments).find(
			(government) => government.account === request.actor,
		);
		let construction = constructionFigures(
			type,
			world.data.config.settings,
			world.data.time,
			builder === undefined ? [] : grantedTechnologies(world, builder.id),
		);
		if (construction === null) {
			return refuse(
				"technology-unavailable",
				message("command.technology-unavailable", { building: type.id }),
			);
		}
		let cost = toCentavos(
			construction.figures.constructionCost + foundationCost(world, request.footprint, type.site),
		);
		if (buildingFunds(world, request.actor) < cost) {
			return refuse(
				"insufficient-funds",
				message("command.actor-cannot-pay", { account: request.actor, building: type.id }),
			);
		}
		let site = checkSite(world, null, request.footprint, type.site);
		if (isFailure(site)) return site;
		let deposit = checkDeposit(world, type, request.footprint);
		if (isFailure(deposit)) return deposit;
		payForBuilding(world, request.actor, world.data.city.external, cost, "construction");
		return success(
			startConstruction(world, type, request.footprint, request.actor, construction.technology),
		);
	},
};

/**
 * Renovates an operating building whose owner can pay; refused, changing nothing, when it is gone,
 * has nothing to renovate or its owner is short of the cost.
 */
function renovate(world: World, id: string): ConstructionAnswer {
	let building = world.data.buildings[id];
	let type = building === undefined ? undefined : world.content.buildings[building.type];
	if (building === undefined || type === undefined) {
		return refuse("unknown-building", message("command.building-not-found", { building: id }));
	}
	let recorded = building.technology ?? type.requires ?? [];
	let renovation = renovationFigures(type, recorded, world.data.config.settings, world.data.time);
	if (building.status !== "operating" || renovation === null) {
		return refuse(
			"nothing-to-renovate",
			message("command.nothing-to-renovate", { building: type.id }),
		);
	}
	let cost = toCentavos(renovation.cost);
	if (world.balance(building.owner) < cost) {
		return refuse(
			"insufficient-funds",
			message("command.actor-cannot-pay", { account: building.owner, building: type.id }),
		);
	}
	renovateBuilding(world, building, renovation, cost);
	return success(building);
}

/**
 * Pulls down a standing building and starts `typeId` on its footprint, when the new type fits
 * that footprint, the ground carries it and the owner can pay; refused, changing nothing,
 * otherwise.
 */
function redevelop(world: World, id: string, typeId: string, within?: Rect): ConstructionAnswer {
	let building = world.data.buildings[id];
	if (building === undefined || building.status !== "operating") {
		return refuse("unknown-building", message("command.building-not-found", { building: id }));
	}
	let type = world.content.buildings[typeId];
	if (type === undefined) {
		return refuse(
			"unknown-building-type",
			message("command.unknown-building-type", { building: typeId }),
		);
	}
	let width = world.data.config.width;
	let lot = new Set([...rectIndexes(building, width), ...yardIndexes(building, width)]);
	let footprint = within ?? {
		x: building.x,
		y: building.y,
		width: building.width,
		height: building.height,
	};
	let inLot = rectIndexes(footprint, width).every((index) => lot.has(index));
	if (type.width !== footprint.width || type.height !== footprint.height || !inLot) {
		return refuse(
			"invalid-parameter",
			message("command.redevelop-footprint", { building: type.id }),
		);
	}
	let construction = constructionFigures(type, world.data.config.settings, world.data.time);
	if (construction === null) {
		return refuse(
			"technology-unavailable",
			message("command.technology-unavailable", { building: type.id }),
		);
	}
	let cost = toCentavos(
		construction.figures.constructionCost + foundationCost(world, footprint, type.site),
	);
	if (world.balance(building.owner) < cost) {
		return refuse(
			"insufficient-funds",
			message("command.actor-cannot-pay", { account: building.owner, building: type.id }),
		);
	}
	if (type.site !== undefined) {
		let ground = checkGround(world, footprint, type.site);
		if (isFailure(ground)) return ground;
	}
	let owner = building.owner;
	demolishBuilding(world, building);
	payForBuilding(world, owner, world.data.city.external, cost, "construction");
	let raised = startConstruction(world, type, footprint, owner, construction.technology);
	for (let index of rectIndexes(footprint, width)) lot.delete(index);
	if (lot.size > 0) world.setYard(raised, lot);
	return success(raised);
}

/** A refused request with its reason. */
function refuse(code: CommandRejected["code"], reason: Message): ConstructionAnswer {
	return failure(new CommandRejected(code, reason));
}

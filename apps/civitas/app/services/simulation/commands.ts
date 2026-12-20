/**
 * The commands that change a world, and their validation. Every command is planned first, which
 * reads the world and either rejects it with a reason or returns its cost and an `apply` step;
 * nothing is written until a plan is accepted, so a rejected command leaves no trace.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import type { BuildingType, SiteRequirements, ZoneName } from "./catalog";
import type { Point, Rect } from "./geometry";
import type { MechanismKey } from "./policies";
import type { Building, Government, Power, TaxRates } from "./types";
import type { World } from "./world";

import { DAY } from "./calendar";
import { ROAD, TERRAIN, VEGETATION, ZONE } from "./catalog";
import { inArrears, prepay, takeLoan, TERM_LIMITS } from "./debt";
import { EMIGRANT_PROFILE } from "./demography";
import { elevationAt, isSea, isWater, levelFor, MAX_ELEVATION_LEVEL, SEA_LEVEL } from "./elevation";
import { orthogonalPath, rectEdgeNeighbors, rectInside, rectTiles } from "./geometry";
import { housingCapacity, population } from "./indicators";
import { toCentavos, toUnits } from "./money";
import { POLICIES, resolveParameters } from "./policies";
import { population as populationOwner } from "./population";
import { receivesSharing } from "./sharing";
import { constructionFigures } from "./technology";

/** A request to change the world, made by a government: the player's or a simulated one. */
export type Command =
	| { type: "place-building"; actor: string; building: string; x: number; y: number }
	| { type: "build-road"; actor: string; from: Point; to: Point }
	| { type: "zone"; actor: string; zone: ZoneName; area: Rect }
	| { type: "grade"; actor: string; area: Rect; elevation: number }
	| { type: "demolish"; actor: string; x: number; y: number }
	| { type: "set-tax-rate"; actor: string; tax: keyof TaxRates; rate: number }
	| { type: "enact-policy"; actor: string; policy: string; parameters?: Record<string, number> }
	| { type: "repeal-policy"; actor: string; key: MechanismKey }
	| {
			type: "borrow";
			actor: string;
			amount: number;
			termMonths: number;
			guarantee?: "shared-revenue";
	  }
	| { type: "repay"; actor: string; loan: string; amount: number };

/** Why a command was refused. */
export type RejectionCode =
	| "unknown-actor"
	| "unauthorized"
	| "unknown-building-type"
	| "private-building-type"
	| "out-of-bounds"
	| "outside-jurisdiction"
	| "occupied"
	| "unbuildable-terrain"
	| "insufficient-funds"
	| "nothing-to-demolish"
	| "invalid-rate"
	| "invalid-area"
	| "uneven-ground"
	| "elevation-out-of-range"
	| "needs-coast"
	| "needs-water"
	| "not-controlled"
	| "unknown-policy"
	| "invalid-parameter"
	| "no-policy"
	| "invalid-loan"
	| "in-arrears"
	| "unknown-loan"
	| "not-levied"
	| "technology-unavailable";

/** The powers that let a government reshape the ground. */
const GRADING_POWERS: ReadonlyArray<Power> = ["urban-planning", "infrastructure"];

/**
 * The numbers behind a refusal that measures something, so an interface can show what the ground,
 * the treasury or the map offered against what the rule allows, in the unit named.
 */
export interface RejectionDetail {
	measured: number;
	allowed: number;
	unit: "m" | "centavos";
	/** Where it was measured, when one tile decides it. */
	at?: Point;
}

/**
 * A refused command, with a code a caller can branch on, a message a player can read and, for
 * a rule that measures something, the measured and allowed values.
 */
export class CommandRejected extends Error {
	readonly code: RejectionCode;
	readonly detail?: RejectionDetail;

	constructor(code: RejectionCode, message: string, detail?: RejectionDetail) {
		super(message);
		this.name = "CommandRejected";
		this.code = code;
		if (detail !== undefined) this.detail = detail;
	}
}

/** What an accepted command will do: its cost to the actor, and the step that does it. */
export interface CommandPlan {
	/** Whole centavos charged to the actor. */
	cost: number;
	/** The tiles the command touches, which a renderer highlights while previewing it. */
	tiles: Point[];
	apply: () => void;
}

/** The highest tax rate any government may set, as a fraction. */
const MAX_TAX_RATE = 0.5;

/** The power a government needs to place each category of public building. */
const POWER_FOR_CATEGORY: Readonly<Record<string, Power>> = {
	education: "education",
	health: "healthcare",
	power: "infrastructure",
	water: "infrastructure",
	park: "urban-planning",
	port: "ports",
};

/**
 * Validates `command` against the world without changing it. Commands may arrive from another
 * thread or a saved replay, so every name is looked up as the record's own key and every
 * position must be a whole tile before any rule reads it.
 */
export function planCommand(world: World, command: Command): Result<CommandPlan, CommandRejected> {
	let government = ownEntry(world.data.governments, command.actor);
	if (government === undefined) {
		return reject("unknown-actor", `No government ${command.actor} exists`);
	}
	let positioned = checkPositions(command);
	if (isFailure(positioned)) return positioned;
	if (command.type === "place-building") return planPlacement(world, government, command);
	if (command.type === "build-road") return planRoad(world, government, command);
	if (command.type === "zone") return planZoning(world, government, command);
	if (command.type === "grade") return planGrading(world, government, command);
	if (command.type === "demolish") return planDemolition(world, government, command);
	if (command.type === "enact-policy") return planEnactment(world, government, command);
	if (command.type === "repeal-policy") return planRepeal(world, government, command);
	if (command.type === "borrow") return planBorrowing(world, government, command);
	if (command.type === "repay") return planRepayment(world, government, command);
	return planTaxRate(world, government, command);
}

/** Plans `command` and applies it when accepted, charging its cost to the actor. */
export function executeCommand(
	world: World,
	command: Command,
): Result<CommandPlan, CommandRejected> {
	let planned = planCommand(world, command);
	if (isFailure(planned)) return planned;
	planned.data.apply();
	return planned;
}

function planPlacement(
	world: World,
	government: Government,
	command: Extract<Command, { type: "place-building" }>,
): Result<CommandPlan, CommandRejected> {
	let type = ownEntry(world.content.buildings, command.building);
	if (type === undefined) {
		return reject("unknown-building-type", `No building type ${command.building} exists`);
	}
	if (type.developer !== "government") {
		return reject("private-building-type", `${type.name} is built by developers on zoned land`);
	}
	let power = POWER_FOR_CATEGORY[type.category] ?? "public-spending";
	if (!government.powers.includes(power)) {
		return reject("unauthorized", `${government.name} lacks the ${power} power`);
	}
	let footprint = { x: command.x, y: command.y, width: type.width, height: type.height };
	let construction = constructionFigures(type, world.data.config.settings, world.data.time);
	if (construction === null) {
		return reject("technology-unavailable", `${type.name} needs a technology no longer built`);
	}
	let site = checkSite(world, government, footprint, type.site);
	if (isFailure(site)) return site;
	let cost = toCentavos(construction.figures.constructionCost);
	let funds = checkFunds(world, government, cost);
	if (isFailure(funds)) return funds;
	let technology = construction.technology;

	return success({
		cost,
		tiles: [...rectTiles(footprint)],
		apply: () => {
			world.transfer(government.account, world.data.city.external, cost, "construction");
			startConstruction(world, type, footprint, government.account, technology);
		},
	});
}

function planRoad(
	world: World,
	government: Government,
	command: Extract<Command, { type: "build-road" }>,
): Result<CommandPlan, CommandRejected> {
	if (!government.powers.includes("transportation")) {
		return reject("unauthorized", `${government.name} lacks the transportation power`);
	}
	let path = [...orthogonalPath(command.from, command.to)];
	let tiles: Point[] = [];
	let steep = checkRoadGradient(world, path);
	for (let tile of path) {
		let inside = checkJurisdiction(world, government, { ...tile, width: 1, height: 1 });
		if (isFailure(inside)) return inside;
		if (world.layers.transport.get(tile) !== ROAD.none) continue;
		if (world.layers.terrain.get(tile) === TERRAIN.water) {
			return reject("unbuildable-terrain", `Roads cannot cross water at ${tile.x},${tile.y}`);
		}
		if (world.buildingAt(tile) !== undefined) {
			return reject("occupied", `A building stands at ${tile.x},${tile.y}`);
		}
		tiles.push(tile);
	}
	if (isFailure(steep)) return steep;
	let cost = toCentavos(tiles.length * world.data.config.prices.road);
	let funds = checkFunds(world, government, cost);
	if (isFailure(funds)) return funds;

	return success({
		cost,
		tiles,
		apply: () => {
			world.transfer(government.account, world.data.city.external, cost, "construction");
			for (let tile of tiles) {
				world.setTile("transport", tile, ROAD.street);
				world.setTile("zoning", tile, ZONE.none);
				world.setTile("vegetation", tile, 0);
			}
		},
	});
}

function planZoning(
	world: World,
	government: Government,
	command: Extract<Command, { type: "zone" }>,
): Result<CommandPlan, CommandRejected> {
	if (!government.powers.includes("urban-planning")) {
		return reject("unauthorized", `${government.name} lacks the urban-planning power`);
	}
	if (!Object.hasOwn(ZONE, command.zone)) {
		return reject("invalid-area", `No zone ${command.zone} exists`);
	}
	if (command.area.width < 1 || command.area.height < 1) {
		return reject("invalid-area", "A zoned area covers at least one tile");
	}
	let inside = checkJurisdiction(world, government, command.area);
	if (isFailure(inside)) return inside;
	let zone = ZONE[command.zone];
	let tiles = [...rectTiles(command.area)].filter(
		(tile) =>
			world.layers.terrain.get(tile) !== TERRAIN.water &&
			world.layers.transport.get(tile) === ROAD.none,
	);

	return success({
		cost: 0,
		tiles,
		apply: () => {
			for (let tile of tiles) world.setTile("zoning", tile, zone);
		},
	});
}

function planDemolition(
	world: World,
	government: Government,
	command: Extract<Command, { type: "demolish" }>,
): Result<CommandPlan, CommandRejected> {
	let tile = { x: command.x, y: command.y };
	let inside = checkJurisdiction(world, government, { ...tile, width: 1, height: 1 });
	if (isFailure(inside)) return inside;

	let building = world.buildingAt(tile);
	if (building !== undefined) {
		let owns = building.owner === government.account;
		if (!owns && !government.powers.includes("urban-planning")) {
			return reject("unauthorized", `${government.name} lacks the urban-planning power`);
		}
		let target = building;
		return success({
			cost: 0,
			tiles: [...rectTiles(target)],
			apply: () => demolishBuilding(world, target),
		});
	}

	let road = world.layers.transport.get(tile);
	if (road === ROAD.none)
		return reject("nothing-to-demolish", `Nothing stands at ${tile.x},${tile.y}`);
	if (road === ROAD.highway) {
		return reject("unauthorized", "The regional highway belongs to the national government");
	}
	if (!government.powers.includes("transportation")) {
		return reject("unauthorized", `${government.name} lacks the transportation power`);
	}
	return success({
		cost: 0,
		tiles: [tile],
		apply: () => world.setTile("transport", tile, ROAD.none),
	});
}

function planTaxRate(
	world: World,
	government: Government,
	command: Extract<Command, { type: "set-tax-rate" }>,
): Result<CommandPlan, CommandRejected> {
	if (!government.powers.includes("taxation")) {
		return reject("unauthorized", `${government.name} lacks the taxation power`);
	}
	if (!Object.hasOwn(government.taxRates, command.tax)) {
		return reject("invalid-rate", `No ${command.tax} tax exists`);
	}
	if (!government.levies.includes(command.tax)) {
		return reject("not-levied", `${government.name} does not levy the ${command.tax} tax`);
	}
	if (!Number.isFinite(command.rate) || command.rate < 0 || command.rate > MAX_TAX_RATE) {
		return reject("invalid-rate", `A tax rate is between 0 and ${MAX_TAX_RATE}`);
	}
	return success({
		cost: 0,
		tiles: [],
		apply: () => {
			government.taxRates[command.tax] = command.rate;
			world.changes.push({ type: "government", government: structuredClone(government) });
		},
	});
}

/**
 * Puts a catalog policy in force for the actor, replacing whatever it held for the same
 * mechanism; parameters left out take the catalog's defaults. Enacting the same policy again
 * with new parameters amends it.
 */
function planEnactment(
	world: World,
	government: Government,
	command: Extract<Command, { type: "enact-policy" }>,
): Result<CommandPlan, CommandRejected> {
	let definition = ownEntry(POLICIES, command.policy);
	if (definition === undefined || definition.retired === true) {
		return reject("unknown-policy", `No policy ${command.policy} can be enacted`);
	}
	if (!government.powers.includes(definition.power)) {
		return reject("unauthorized", `${government.name} lacks the ${definition.power} power`);
	}
	let resolved = resolveParameters(definition, command.parameters);
	if (!("parameters" in resolved)) {
		let range = definition.parameters[resolved.parameter];
		return reject(
			"invalid-parameter",
			range === undefined
				? `${definition.id} has no parameter ${resolved.parameter}`
				: `${resolved.parameter} is between ${range.min} and ${range.max} ${range.unit}`,
		);
	}
	let { parameters } = resolved;
	return success({
		cost: 0,
		tiles: [],
		apply: () => {
			government.policies[definition.key] = {
				policy: definition.id,
				parameters,
				enactedAt: world.data.time,
			};
			world.changes.push({ type: "government", government: structuredClone(government) });
		},
	});
}

/**
 * Borrows from the external market at the rate it quotes the actor, paid out at once. A
 * government with an instalment past due borrows nothing until it catches up, and only one
 * paid a share of revenue can pledge it.
 */
function planBorrowing(
	world: World,
	government: Government,
	command: Extract<Command, { type: "borrow" }>,
): Result<CommandPlan, CommandRejected> {
	let amount = Number.isFinite(command.amount) ? toCentavos(command.amount) : 0;
	let term = command.termMonths;
	if (
		amount <= 0 ||
		!Number.isSafeInteger(term) ||
		term < TERM_LIMITS.min ||
		term > TERM_LIMITS.max
	) {
		return reject(
			"invalid-loan",
			`Borrow a positive amount over ${TERM_LIMITS.min} to ${TERM_LIMITS.max} months`,
		);
	}
	if (inArrears(world.data, government.id)) {
		return reject("in-arrears", `${government.name} has an instalment past due`);
	}
	let { guarantee } = command;
	if (
		guarantee === "shared-revenue" &&
		!receivesSharing(world.data.revenueSharing, government.id)
	) {
		return reject("invalid-loan", `${government.name} receives no shared revenue to pledge`);
	}
	return success({
		cost: 0,
		tiles: [],
		apply: () => void takeLoan(world, government, amount, term, guarantee),
	});
}

/** Pays down one of the actor's loans ahead of schedule, as far as its treasury allows. */
function planRepayment(
	world: World,
	government: Government,
	command: Extract<Command, { type: "repay" }>,
): Result<CommandPlan, CommandRejected> {
	let loan = ownEntry(world.data.debt.loans, command.loan);
	if (loan === undefined || loan.borrower !== government.id) {
		return reject("unknown-loan", `${government.name} owes no loan ${command.loan}`);
	}
	let amount = Number.isFinite(command.amount) ? toCentavos(command.amount) : 0;
	if (amount <= 0) return reject("invalid-loan", "Repay a positive amount");
	if (world.balance(government.account) <= 0) {
		return reject("insufficient-funds", `${government.name} has nothing to repay with`);
	}
	return success({ cost: 0, tiles: [], apply: () => void prepay(world, loan, amount) });
}

/** Takes the actor's policy for a mechanism out of force, so any outer government's applies. */
function planRepeal(
	world: World,
	government: Government,
	command: Extract<Command, { type: "repeal-policy" }>,
): Result<CommandPlan, CommandRejected> {
	if (!Object.hasOwn(government.policies, command.key)) {
		return reject("no-policy", `${government.name} has no ${command.key} policy in force`);
	}
	return success({
		cost: 0,
		tiles: [],
		apply: () => {
			delete government.policies[command.key];
			world.changes.push({ type: "government", government: structuredClone(government) });
		},
	});
}

/**
 * Cuts or fills every tile of the area to one height, rounded to the elevation step. Land moved
 * is priced per m³ by `earthworks`; water becomes land only when the fill rises above its
 * surface, priced per m³ by `reclamation` from the bed up. Tiles already level cost nothing.
 */
function planGrading(
	world: World,
	government: Government,
	command: Extract<Command, { type: "grade" }>,
): Result<CommandPlan, CommandRejected> {
	if (!GRADING_POWERS.some((power) => government.powers.includes(power))) {
		return reject("unauthorized", `${government.name} lacks the power to grade land`);
	}
	let { elevationStep, tileSizeMeters, prices } = world.data.config;
	let level = levelFor(command.elevation, elevationStep);
	let height = level * elevationStep;
	let highest = MAX_ELEVATION_LEVEL * elevationStep;
	if (!Number.isFinite(command.elevation)) {
		return reject("elevation-out-of-range", "A graded height is a number of metres");
	}
	if (command.elevation < SEA_LEVEL) {
		return reject(
			"elevation-out-of-range",
			`${command.elevation} m lies below sea level, the lowest ground can be graded`,
			{ measured: command.elevation, allowed: SEA_LEVEL, unit: "m" },
		);
	}
	if (command.elevation > highest) {
		return reject(
			"elevation-out-of-range",
			`${command.elevation} m is above ${highest} m, the highest ground the map holds`,
			{ measured: command.elevation, allowed: highest, unit: "m" },
		);
	}
	if (command.area.width < 1 || command.area.height < 1) {
		return reject("invalid-area", "A graded area covers at least one tile");
	}
	let inside = checkJurisdiction(world, government, command.area);
	if (isFailure(inside)) return inside;
	let tileArea = tileSizeMeters ** 2;
	let price = 0;
	let tiles: Point[] = [];
	for (let tile of rectTiles(command.area)) {
		if (world.layers.transport.get(tile) !== ROAD.none || world.buildingAt(tile) !== undefined) {
			return reject("occupied", `Something stands on ${tile.x},${tile.y}`);
		}
		let current = elevationAt(world, tile);
		if (isWater(world, tile)) {
			if (height <= current) {
				return reject(
					"elevation-out-of-range",
					`Fill to ${height} m stays under the water at ${tile.x},${tile.y}, whose surface is ${current} m`,
					{ measured: height, allowed: current + elevationStep, unit: "m", at: tile },
				);
			}
			let fill = world.data.config.reclaimedWaterDepth + height - current;
			price += fill * tileArea * prices.reclamation;
		} else if (current !== height) {
			price += Math.abs(height - current) * tileArea * prices.earthworks;
		} else continue;
		tiles.push(tile);
	}
	let cost = toCentavos(price);
	let funds = checkFunds(world, government, cost);
	if (isFailure(funds)) return funds;

	return success({
		cost,
		tiles,
		apply: () => {
			if (cost > 0)
				world.transfer(government.account, world.data.city.external, cost, "earthworks");
			for (let tile of tiles) {
				world.setTile("terrain", tile, TERRAIN.grass);
				world.setTile("elevation", tile, level);
				world.setTile("vegetation", tile, VEGETATION.none);
			}
		},
	});
}

/**
 * Raises a building on `footprint` for `owner`: operating at once for a type built in zero days,
 * otherwise under construction until a scheduled completion event.
 */
export function startConstruction(
	world: World,
	type: BuildingType,
	footprint: Rect,
	owner: string,
	technology: ReadonlyArray<string>,
) {
	let immediate = type.constructionDays === 0;
	let building: Building = {
		id: world.nextId("b"),
		type: type.id,
		...footprint,
		owner,
		status: immediate ? "operating" : "construction",
		network: world.network().accessOf(footprint),
		connected: false,
		service: { electricity: 0, water: 0 },
		residents: 0,
		workers: 0,
		technology: [...technology],
	};
	let regional = world.regionalComponent();
	building.connected = building.network !== null && building.network === regional;
	if (!immediate) building.completesAt = world.data.time + type.constructionDays * DAY;
	world.addBuilding(building);
	if (building.completesAt !== undefined) {
		world.schedule({
			at: building.completesAt,
			type: "construction-complete",
			building: building.id,
		});
	}
	return building;
}

/**
 * Removes a building. Residents left without a home leave the city at once, so the population
 * never exceeds what the remaining housing holds.
 */
export function demolishBuilding(world: World, building: Building) {
	world.removeBuilding(building.id);
	let excess = population(world) - housingCapacity(world);
	if (excess > 0) {
		let request = { count: excess, profile: EMIGRANT_PROFILE, flow: "evictions" } as const;
		populationOwner.resolve(world, { kind: "remove", ...request });
	}
}

/**
 * Whether `footprint` can hold a new building: on the map, inside the actor's jurisdiction, on
 * land, off any road, clear of every other building, and on ground that meets `site`. A null
 * government skips jurisdiction, as a developer building on zoned land does.
 */
export function checkSite(
	world: World,
	government: Government | null,
	footprint: Rect,
	site?: SiteRequirements,
): Result<true, CommandRejected> {
	if (!rectInside(world.bounds, footprint)) {
		return reject("out-of-bounds", "The footprint extends past the edge of the map");
	}
	if (government !== null) {
		let inside = checkJurisdiction(world, government, footprint);
		if (isFailure(inside)) return inside;
	}
	for (let tile of rectTiles(footprint)) {
		if (world.layers.terrain.get(tile) === TERRAIN.water) {
			return reject("unbuildable-terrain", `Water at ${tile.x},${tile.y}`);
		}
		if (world.layers.transport.get(tile) !== ROAD.none) {
			return reject("occupied", `A road runs through ${tile.x},${tile.y}`);
		}
	}
	if (!world.isFree(footprint))
		return reject("occupied", "Another building stands on the footprint");
	return site === undefined ? success(true) : checkGround(world, footprint, site);
}

/** Whether the ground under and beside `footprint` meets every requirement `site` names. */
function checkGround(
	world: World,
	footprint: Rect,
	site: SiteRequirements,
): Result<true, CommandRejected> {
	let heights = [...rectTiles(footprint)].map((tile) => elevationAt(world, tile));
	let low = Math.min(...heights);
	let high = Math.max(...heights);
	if (site.minElevation !== undefined && low < site.minElevation) {
		return reject(
			"elevation-out-of-range",
			`The ground lies at ${low} m, below the ${site.minElevation} m this building needs`,
			{ measured: low, allowed: site.minElevation, unit: "m" },
		);
	}
	if (site.maxElevation !== undefined && high > site.maxElevation) {
		return reject(
			"elevation-out-of-range",
			`The ground rises to ${high} m, above the ${site.maxElevation} m this building allows`,
			{ measured: high, allowed: site.maxElevation, unit: "m" },
		);
	}
	if (site.maxSlope !== undefined && high - low > site.maxSlope) {
		return reject(
			"uneven-ground",
			`The ground falls ${high - low} m across the footprint, more than the ${site.maxSlope} m this building takes`,
			{ measured: high - low, allowed: site.maxSlope, unit: "m" },
		);
	}
	let beside = rectEdgeNeighbors(footprint);
	if (site.coastal === true && !beside.some((tile) => isSea(world, tile))) {
		return reject("needs-coast", "The site must touch the sea");
	}
	if (site.waterside === true && !beside.some((tile) => isWater(world, tile))) {
		return reject("needs-water", "The site must touch water");
	}
	return success(true);
}

/**
 * Whether the road climbs at most `config.roadMaxClimb` metres between every pair of consecutive
 * tiles along `path`, the stretches it reuses included, since traffic drives the whole route.
 */
function checkRoadGradient(world: World, path: Point[]): Result<true, CommandRejected> {
	for (let index = 1; index < path.length; index++) {
		let from = path[index - 1];
		let to = path[index];
		if (from === undefined || to === undefined) continue;
		if (!world.layers.elevation.inBounds(from) || !world.layers.elevation.inBounds(to)) continue;
		let rise = Math.abs(elevationAt(world, to) - elevationAt(world, from));
		let allowed = world.data.config.roadMaxClimb;
		if (rise > allowed) {
			return reject(
				"uneven-ground",
				`The road climbs ${rise} m into ${to.x},${to.y}, more than the ${allowed} m a street takes`,
				{ measured: rise, allowed, unit: "m", at: to },
			);
		}
	}
	return success(true);
}

/**
 * Whether every tile of `area` lies within the government's jurisdiction on the map: its own
 * territory's tiles and those of every territory inside it, so a nation governs the mapped city.
 */
function checkJurisdiction(
	world: World,
	government: Government,
	area: Rect,
): Result<true, CommandRejected> {
	if (!rectInside(world.bounds, area))
		return reject("out-of-bounds", "The area extends past the map");
	let mapped = mappedBounds(world, government.jurisdiction);
	for (let tile of rectTiles(area)) {
		let tileRect = { ...tile, width: 1, height: 1 };
		if (mapped.some((bounds) => rectInside(bounds, tileRect))) continue;
		return reject("outside-jurisdiction", `The area is outside ${government.name}'s jurisdiction`);
	}
	return success(true);
}

/** The map bounds of `territory` and of every territory whose chain of parents reaches it. */
function mappedBounds(world: World, territory: string): Rect[] {
	let bounds: Rect[] = [];
	for (let candidate of Object.values(world.data.territories)) {
		if (candidate.bounds === undefined) continue;
		let seen = new Set<string>();
		for (let id: string | null = candidate.id; id !== null && !seen.has(id);) {
			if (id === territory) {
				bounds.push(candidate.bounds);
				break;
			}
			seen.add(id);
			id = world.data.territories[id]?.parent ?? null;
		}
	}
	return bounds;
}

/**
 * Whether every position the command names is a whole tile, and a zoned area a whole number of
 * tiles: a fractional coordinate names no tile, and a road drawn from one would never arrive.
 */
function checkPositions(command: Command): Result<true, CommandRejected> {
	if (command.type === "zone" || command.type === "grade") {
		let { x, y, width, height } = command.area;
		if ([x, y, width, height].every(Number.isInteger)) return success(true);
		return reject("invalid-area", "An area is a whole number of tiles");
	}
	let points: Point[] = [];
	if (command.type === "build-road") points = [command.from, command.to];
	else if ("x" in command) points = [{ x: command.x, y: command.y }];
	for (let point of points) {
		if (!Number.isInteger(point.x) || !Number.isInteger(point.y)) {
			return reject("out-of-bounds", `${point.x},${point.y} is not a tile on the map`);
		}
	}
	return success(true);
}

/** The entry `record` holds under `key` itself, never one inherited from `Object.prototype`. */
function ownEntry<Value>(record: Readonly<Record<string, Value>>, key: string): Value | undefined {
	return Object.hasOwn(record, key) ? record[key] : undefined;
}

/** Whether the government's account covers `cost`, in whole centavos. */
function checkFunds(
	world: World,
	government: Government,
	cost: number,
): Result<true, CommandRejected> {
	let balance = world.balance(government.account);
	if (balance < cost) {
		return reject(
			"insufficient-funds",
			`${government.name} holds ${toUnits(balance).toFixed(2)} and the work costs ${toUnits(cost).toFixed(2)}`,
			{ measured: balance, allowed: cost, unit: "centavos" },
		);
	}
	return success(true);
}

/** A rejection as a failed result. */
function reject(code: RejectionCode, message: string, detail?: RejectionDetail) {
	return failure(new CommandRejected(code, message, detail));
}

/**
 * The commands that change a world, and their validation. Every command is planned first, which
 * reads the world and either rejects it with a reason or returns its cost and an `apply` step;
 * nothing is written until a plan is accepted, so a rejected command leaves no trace.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { iife } from "@sdxc/iife";
import { failure, isFailure, success } from "@sdxc/result";

import type { Agreement, AgreementOf } from "./agreements";
import type { BusLinePreview } from "./bus-riders";
import type { CanalPlan, CanalRefusal } from "./canals";
import type { BuildingType, SiteRequirements, ZoneName } from "./catalog";
import type { Point, Rect } from "./geometry";
import type { BlockedTile, ShapeEdge, ShapeMode } from "./ground-shaping";
import type { BinLevel, SweepingLevel } from "./litter";
import type { Message } from "./messages";
import type { MechanismKey, ParameterProblem, PolicyDefinition } from "./policies";
import type { ReservoirSummary } from "./reservoirs";
import type { RoadSegment } from "./road-graph";
import type { ConstructionFigures, RenovationFigures } from "./technology";
import type { Building, BusLine, Government, Power, TaxRates } from "./types";
import type { NetworkKind, UtilityDesign, UtilityNetwork } from "./utility-networks";
import type { World } from "./world";

import {
	activeAgreement,
	answer,
	grantedTechnologies,
	INTERCONNECTION_TECHNOLOGIES,
	landPlan,
	proposeAgreement,
	terminateAgreement,
} from "./agreements";
import { closeCorridor, lineNumber, nextLineNumber } from "./bus-advice";
import { previewLine } from "./bus-riders";
import { BUS_VEHICLE, emptyTransit } from "./buses";
import { DAY } from "./calendar";
import { digCanal, planCanal } from "./canals";
import { buildingFunds, payForBuilding } from "./capital-fund";
import { defaultDensity, ROAD, TERRAIN, VEGETATION, ZONE } from "./catalog";
import { apartNetworks, connectionRoute, sewerApart, sewerRoute } from "./connections";
import { controlledGovernments } from "./control";
import { inArrears, prepay, takeLoan, TERM_LIMITS } from "./debt";
import { EMIGRANT_PROFILE } from "./demography";
import { elevationAt, isSea, isWater, levelFor, MAX_ELEVATION_LEVEL, SEA_LEVEL } from "./elevation";
import { orthogonalPath, rectEdgeNeighbors, rectInside, rectTiles } from "./geometry";
import { fiscalState, RECOVERY_MONTHS } from "./governance";
import { compareIds } from "./graph";
import { buildWalls, planShape, settleWalls } from "./ground-shaping";
import { housingCapacity, population } from "./indicators";
import { platZoned } from "./land";
import { parcelOnOffer, siteLandPrice } from "./land-sales";
import { governs, hasLimits, landHolder, rightOfWay, territoryAt } from "./limits";
import { BIN_DENSITY, litterSimulated, setDistrictLevels, SWEEPING_COVERAGE } from "./litter";
import { message } from "./messages";
import { toCentavos } from "./money";
import { nameIsFree, report as reportNeighbourhood } from "./neighbourhoods";
import { policyFor } from "./policies";
import { POLICIES, resolveParameters } from "./policies";
import { population as populationOwner } from "./population";
import {
	BULK_WATER_CAPACITIES,
	BULK_WATER_DROUGHT_CUT,
	BULK_WATER_MAX_YEARS,
	BULK_WATER_PRICE,
	trunkRoute,
	waterSeller,
} from "./regional-water";
import { RESERVOIR_TYPE, summaryOf, surveyReservoir } from "./reservoirs";
import { depositsUnder, SURVEY_PRICE_PER_HECTARE, survey, visibleDeposits } from "./resources";
import { basinWorksCost } from "./river-basin";
import {
	DREDGE_COST_PER_REACH,
	DREDGE_DAYS,
	dredgeSpan,
	reportDredging,
	riverColumnBeside,
} from "./river-quality";
import { roadOfDesign } from "./road-graph";
import { ROAD_DESIGNS } from "./roads";
import {
	backedUpHomes,
	homesBelow,
	laysSewers,
	lowestOutfallLevel,
	SANITATION_GRACE,
	sanitationModelled,
	sewerJoins,
	unseweredStreets,
} from "./sewerage";
import { receivesSharing } from "./sharing";
import { carryingLimit, foundationSurcharge, SOIL } from "./soil";
import { STREET_NAME_LENGTH } from "./streets";
import { MAX_TAX_RATE, PROPERTY_BANDS, propertyRatesAt } from "./taxes";
import { applyTechnologies, constructionFigures, renovationFigures } from "./technology";
import { TRANSIT_VEHICLES } from "./transit";
import { NETWORKS, networkKind, networkOn, UTILITY_NETWORKS } from "./utility-networks";
import { runningCost, wageRates } from "./wages";
import { askRegionForWaste, beginWaste } from "./waste";
import { districtRect } from "./zones";

/**
 * Another government paying `share` of a work's cost, a fraction above zero and below one; the
 * actor pays the rest and still needs the power and the jurisdiction.
 */
export interface Funding {
	government: string;
	share: number;
}

/** A request to change the world, made by a government: the player's or a simulated one. */
export type Command =
	| {
			type: "place-building";
			actor: string;
			building: string;
			x: number;
			y: number;
			funding?: ReadonlyArray<Funding>;
			/**
			 * For a source no line of the city's reaches, also lays the lines the preview's
			 * `connection` offers, paying for them and their right of way.
			 */
			connect?: boolean;
	  }
	/**
	 * Lays a road of `design` (a street when omitted) along an L-shaped path, with the lines of
	 * `lines` under it; without `lines`, the networks streets carry by default.
	 */
	| {
			type: "build-road";
			actor: string;
			from: Point;
			to: Point;
			design?: string;
			lines?: ReadonlyArray<string>;
			funding?: ReadonlyArray<Funding>;
	  }
	/** Widens or narrows one segment the actor owns to another design. */
	| {
			type: "upgrade-road";
			actor: string;
			segment: string;
			design: string;
			funding?: ReadonlyArray<Funding>;
	  }
	/** Sets what each car and truck pays on a segment, in whole centavos, or clears it with null. */
	| {
			type: "set-road-toll";
			actor: string;
			segment: string;
			toll: { car: number; truck: number } | null;
	  }
	/**
	 * Names the stretch of street `segments` make, every one the actor's; an empty name leaves
	 * them with the street's number alone, which never changes.
	 */
	| { type: "name-street"; actor: string; segments: ReadonlyArray<string>; name: string }
	/**
	 * Sets district `district` apart from the city's sweeping or bins, at once and without a vote;
	 * null returns that level to the city's, and a level left out stays as it is.
	 */
	| {
			type: "set-litter-level";
			actor: string;
			district: number;
			sweeping?: SweepingLevel | null;
			bins?: BinLevel | null;
	  }
	/** Hands a segment the actor owns, with its upkeep, to another government. */
	| { type: "transfer-road"; actor: string; segment: string; to: string }
	/** Zones `area`, at the `density` tier id given or the zone's lowest tier. */
	| { type: "zone"; actor: string; zone: ZoneName; area: Rect; density?: string }
	/** Sets the density tier of the zoned tiles in `area` that the tier admits. */
	| { type: "set-density"; actor: string; area: Rect; density: string }
	| { type: "plat"; actor: string; area: Rect; frontage: number; depth: number }
	| { type: "grade"; actor: string; area: Rect; elevation: number }
	| {
			type: "shape-ground";
			actor: string;
			area: Rect;
			mode: ShapeMode;
			/** For `level`, the height in metres the area takes, usually the pressed tile's. */
			elevation?: number;
			/** How the area meets the ground round it; a slope when absent. */
			edge?: ShapeEdge;
	  }
	| { type: "survey"; actor: string; area: Rect }
	/**
	 * Clears the tile: its building, else its road, else its lines. With `network`, removes only
	 * that network's line there, road or no road.
	 */
	| { type: "demolish"; actor: string; x: number; y: number; network?: string }
	/**
	 * Rings `area` beside the river with an embankment and floods it as a reservoir, drowning what
	 * stands there; refused when homes are among it unless `floodHomes` says the player saw them.
	 */
	| {
			type: "build-reservoir";
			actor: string;
			area: Rect;
			floodHomes?: boolean;
			funding?: ReadonlyArray<Funding>;
	  }
	/** Lays a line of `network` in `design` (its first when omitted) along an L-shaped path. */
	| {
			type: "build-line";
			actor: string;
			network: string;
			from: Point;
			to: Point;
			design?: string;
			funding?: ReadonlyArray<Funding>;
	  }
	/** Relays one segment of a line the actor owns in another design of its network. */
	| {
			type: "upgrade-line";
			actor: string;
			network: string;
			segment: string;
			design: string;
			funding?: ReadonlyArray<Funding>;
	  }
	| { type: "renovate"; actor: string; building: string }
	/** Rebuilds a standing building as a costlier type of the same category and footprint. */
	| { type: "upgrade-building"; actor: string; building: string; to: string }
	| { type: "set-tax-rate"; actor: string; tax: keyof TaxRates | "property"; rate: number }
	| { type: "enact-policy"; actor: string; policy: string; parameters?: Record<string, number> }
	| { type: "repeal-policy"; actor: string; key: MechanismKey }
	| {
			type: "borrow";
			actor: string;
			amount: number;
			termMonths: number;
			guarantee?: "shared-revenue";
	  }
	| { type: "repay"; actor: string; loan: string; amount: number }
	/** Offers another government a monthly transfer, `amount` in currency units, as payer or payee. */
	| {
			type: "propose-agreement";
			actor: string;
			kind: "transfer";
			payer: string;
			payee: string;
			amount: number;
			months: number;
	  }
	/**
	 * Asks the government running the region's grid for leave to build on `technology` ahead of
	 * its era, for `months`; it grants it once the city's demand justifies the connection.
	 */
	| {
			type: "propose-agreement";
			actor: string;
			kind: "interconnection";
			grantor: string;
			technology: string;
			months: number;
	  }
	/**
	 * Asks the government above for bulk water by aqueduct: up to `capacity` m³ a day for `years`,
	 * at its price per m³ delivered, cut in a regional drought. Reception stations draw on it.
	 */
	| {
			type: "propose-agreement";
			actor: string;
			kind: "bulk-water";
			capacity: number;
			years: number;
	  }
	/**
	 * Asks the province to treat the sewage its towns upstream send the river, the city paying
	 * `share` of the works over `years`; it agrees from `CITY_SHARE_MINIMUM` once the city treats.
	 */
	| {
			type: "propose-agreement";
			actor: string;
			kind: "river-basin";
			share: number;
			years: number;
	  }
	/**
	 * Accepts or rejects a proposal awaiting the actor's answer; accepting a firm's request for a
	 * site names where, by the footprint's top-left tile.
	 */
	| {
			type: "respond-agreement";
			actor: string;
			agreement: string;
			accept: boolean;
			site?: Point;
	  }
	/**
	 * Starts collecting waste in a game that played without it, with the region collecting and a
	 * grace month before any backlog; in a game that collects, asks the region back alone.
	 */
	| { type: "start-waste-collection"; actor: string }
	| { type: "start-sanitation"; actor: string }
	/**
	 * Dredges the river's bed between two columns, at most `DREDGE_MAX_REACHES` stretches from
	 * the upstream one, lifting most of what years of sewage left there once the dredge is done.
	 */
	| { type: "dredge-river"; actor: string; from: number; to: number }
	/**
	 * Digs a stage of canal `width` tiles across along the drawn `path`, from water already on the
	 * map; a stage touching water at one end only makes an inlet, whose still water fouls.
	 */
	| { type: "dig-canal"; actor: string; path: Point[]; width: number }
	| { type: "terminate-agreement"; actor: string; agreement: string }
	/** Vetoes a passed opposition bill before it takes effect, at a cost in approval. */
	| { type: "veto-bill"; actor: string; bill: string }
	/**
	 * Hands a school or clinic provider to private operators, who then pay its costs and are
	 * paid by contract, or takes it back into the regulator's own budget.
	 */
	| { type: "contract-provider"; actor: string; provider: string; operator: "public" | "private" }
	/** Gives a neighbourhood a name of the player's choosing, which the city never replaces. */
	| { type: "rename-neighbourhood"; actor: string; neighbourhood: string; name: string }
	/**
	 * Lays a sewer under every street of a neighbourhood that has none, or of the whole city when
	 * `neighbourhood` is left out, at the sewer main's price a metre, so the buildings along them
	 * drain to the actor's outfall instead of cesspits.
	 */
	| {
			type: "sewer-neighbourhood";
			actor: string;
			neighbourhood?: string;
			funding?: ReadonlyArray<Funding>;
	  }
	/**
	 * Proposes a cession of a parcel beyond the city's limits at its asking price, paid at once or
	 * over `months` instalments; the seller answers by its rule and the land changes hands on yes.
	 */
	| { type: "buy-land"; actor: string; parcel: string; months?: number }
	/**
	 * Draws a bus line along the fastest roads through `waypoints`, with stops about every 400 m,
	 * running `frequency` buses an hour each way at the peak from `depot`, or from the actor's depot
	 * with the most free berths when none is named; its buses are bought now.
	 */
	| {
			type: "create-bus-line";
			actor: string;
			waypoints: ReadonlyArray<string>;
			frequency: number;
			depot?: string;
			name?: string;
	  }
	/** Redraws, retimes, renames or moves a line; buses it newly needs are bought now. */
	| {
			type: "edit-bus-line";
			actor: string;
			line: string;
			waypoints?: ReadonlyArray<string>;
			frequency?: number;
			depot?: string;
			name?: string;
	  }
	/** Stops a line; its buses are sold back at a quarter of their price. */
	| { type: "remove-bus-line"; actor: string; line: string }
	/** Turns down the line the transport advisor proposed; she proposes it again only if it grows. */
	| { type: "dismiss-bus-suggestion"; actor: string };

/** Why a command was refused. */
export type RejectionCode =
	| "unknown-actor"
	| "unauthorized"
	| "unknown-building-type"
	| "private-building-type"
	| "out-of-bounds"
	| "outside-jurisdiction"
	| "outside-limits"
	| "occupied"
	| "nothing-to-shape"
	| "unbuildable-terrain"
	| "insufficient-funds"
	| "invalid-funding"
	| "unfunded-share"
	| "nothing-to-demolish"
	| "nothing-to-renovate"
	| "not-an-upgrade"
	| "grown-not-placed"
	| "reservoir-too-small"
	| "drawn-not-placed"
	| "reservoir-too-large"
	| "floods-homes"
	| "no-deposit"
	| "unknown-building"
	| "invalid-rate"
	| "invalid-area"
	| "uneven-ground"
	| "elevation-out-of-range"
	| "needs-coast"
	| "needs-water"
	| "no-connection"
	| "soft-ground"
	| "not-controlled"
	| "unknown-policy"
	| "invalid-parameter"
	| "no-policy"
	| "invalid-loan"
	| "in-arrears"
	| "unknown-loan"
	| "unknown-provider"
	| "not-levied"
	| "technology-unavailable"
	| "city-too-small"
	| "gas-off"
	| "unknown-design"
	| "unknown-network"
	| "segment-not-found"
	| "not-owner"
	| "invalid-toll"
	| "invalid-street-name"
	| "litter-off"
	| "invalid-litter-level"
	| "route-unreachable"
	| "stop-off-network"
	| "no-depot"
	| "depot-full"
	| "invalid-frequency"
	| "unknown-line"
	| "invalid-agreement"
	| "unknown-agreement"
	| "not-a-party"
	| "bill-pending"
	| "not-vetoable"
	| "unknown-neighbourhood"
	| "sanitation-off"
	| "no-outfall"
	| "nothing-to-sewer"
	| "invalid-name"
	| "not-on-offer";

/** The most buses an hour each way a line may run at the peak. */
export const MAX_BUS_FREQUENCY = 20;

/** The share of a bus's price a removed line's buses sell back for. */
export const BUS_RESALE_SHARE = 0.25;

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
 * A refused command, with a code a caller can branch on, the catalogue message a page writes in
 * the player's language and, for a rule that measures something, the measured and allowed
 * values. Its `message` is the reason's id, for logs.
 */
export class CommandRejected extends Error {
	readonly code: RejectionCode;
	readonly reason: Message;
	readonly detail?: RejectionDetail;
	/** What the reservoir it refuses would drown, so the player can confirm flooding the homes. */
	readonly reservoir?: ReservoirSummary;
	/** What shaping ground the actor cannot afford would do, so the player sees what it costs. */
	readonly shape?: ShapeSummary;

	constructor(
		code: RejectionCode,
		reason: Message,
		detail?: RejectionDetail,
		reservoir?: ReservoirSummary,
		shape?: ShapeSummary,
	) {
		super(reason.id);
		this.name = "CommandRejected";
		this.code = code;
		this.reason = reason;
		if (detail !== undefined) this.detail = detail;
		if (reservoir !== undefined) this.reservoir = reservoir;
		if (shape !== undefined) this.shape = shape;
	}
}

/** What an accepted command will do: its cost to the actor, and the step that does it. */
export interface CommandPlan {
	/** Whole centavos charged to the actor. */
	cost: number;
	/** The tiles the command touches, which a renderer highlights while previewing it. */
	tiles: Point[];
	/** The part of `cost` paid for crossing land outside the actor's jurisdiction. */
	rightOfWay?: number;
	/** For a reservoir, what it holds and releases and everything it drowns. */
	reservoir?: ReservoirSummary;
	/** For a source no line of the city's reaches, the lines that would join it. */
	connection?: ConnectionOffer;
	/** For a reception station, its trunk main from the map's edge: metres and centavos. */
	trunk?: TrunkMain;
	/** For shaping ground, the slope round the area, what holds tiles and the earth moved. */
	shape?: ShapeSummary;
	/** For a canal, its level, mouths, the canals it joins, whether it fouls or salts, and its works. */
	canal?: Omit<CanalPlan, "tiles" | "price">;
	/** For a bus line drawn or changed, what it would run, cost and carry. */
	busLine?: BusLinePreview;
	/** Whole centavos paid back to the actor, as for the buses sold when a line shrinks or stops. */
	refund?: number;
	/** What the player should know before going ahead, which does not stop the command. */
	warnings?: Message[];
	/** For a sewage treatment work, the part of `cost` paid for the land it stands on. */
	land?: number;
	apply: () => void;
}

/**
 * What shaping ground does besides the area itself: the slope graded round it, the area's tiles
 * left short and why, the m³ cut, filled and reclaimed, and the metres of line re-laid.
 */
export interface ShapeSummary {
	slope: Point[];
	/** Tiles of the area and slope left higher than they stand, water filled in among them. */
	raised: Point[];
	/** Tiles of the area and slope left lower than they stand. */
	lowered: Point[];
	blocked: BlockedTile[];
	cut: number;
	fill: number;
	reclaimed: number;
	relaid: number;
	/** Metres of retaining wall and m² of its face; absent for an area that slopes. */
	wall?: { length: number; face: number };
}

/** The tiles `changes` would leave higher, water filled in among them, and those left lower. */
function movedTiles(
	world: World,
	changes: ReadonlyArray<{ tile: Point; level: number }>,
): { raised: Point[]; lowered: Point[] } {
	let step = world.data.config.elevationStep;
	let raised: Point[] = [];
	let lowered: Point[] = [];
	for (let { tile, level } of changes) {
		let height = level * step;
		let now = elevationAt(world, tile);
		if (height > now || isWater(world, tile)) raised.push(tile);
		else if (height < now) lowered.push(tile);
	}
	return { raised, lowered };
}

/** A reception station's trunk main, priced in its placement's cost. */
export interface TrunkMain {
	/** In metres, from the map's edge to the station. */
	length: number;
	/** In whole centavos, before right of way. */
	cost: number;
}

/**
 * The buried lines that would join a source to the networks the region supplies: which
 * networks, how far, and what they cost before right of way. Laid when the placement asks to
 * `connect`, and included in its cost then.
 */
export interface ConnectionOffer {
	networks: UtilityNetwork[];
	/** In metres, of the longest line laid. */
	length: number;
	/** In whole centavos. */
	cost: number;
}

/** The power a government needs to place each category of public building. */
export const POWER_FOR_CATEGORY: Readonly<Record<string, Power>> = {
	education: "education",
	health: "healthcare",
	power: "infrastructure",
	water: "infrastructure",
	park: "urban-planning",
	port: "ports",
	waste: "urban-services",
	transport: "transportation",
};

/**
 * Validates `command` against the world without changing it. Commands may arrive from another
 * thread or a saved replay, so every name is looked up as the record's own key and every
 * position must be a whole tile before any rule reads it.
 */
export function planCommand(world: World, command: Command): Result<CommandPlan, CommandRejected> {
	let government = ownEntry(world.data.governments, command.actor);
	if (government === undefined) {
		return reject("unknown-actor", message("command.unknown-actor", { actor: command.actor }));
	}
	let positioned = checkPositions(command);
	if (isFailure(positioned)) return positioned;
	if (command.type === "place-building") return planPlacement(world, government, command);
	if (command.type === "build-road") return planRoad(world, government, command);
	if (command.type === "upgrade-road") return planUpgrade(world, government, command);
	if (command.type === "build-line") return planLine(world, government, command);
	if (command.type === "upgrade-line") return planLineUpgrade(world, government, command);
	if (command.type === "set-road-toll") return planToll(world, government, command);
	if (command.type === "name-street") return planStreetName(world, government, command);
	if (command.type === "set-litter-level") return planLitterLevel(world, government, command);
	if (command.type === "transfer-road") return planTransfer(world, government, command);
	if (command.type === "zone") return planZoning(world, government, command);
	if (command.type === "set-density") return planDensity(world, government, command);
	if (command.type === "plat") return planPlatting(world, government, command);
	if (command.type === "grade") return planGrading(world, government, command);
	if (command.type === "shape-ground") return planShaping(world, government, command);
	if (command.type === "survey") return planSurvey(world, government, command);
	if (command.type === "demolish") return planDemolition(world, government, command);
	if (command.type === "build-reservoir") return planReservoir(world, government, command);
	if (command.type === "renovate") return planRenovation(world, government, command);
	if (command.type === "upgrade-building") return planBuildingUpgrade(world, government, command);
	if (command.type === "enact-policy") return planEnactment(world, government, command);
	if (command.type === "repeal-policy") return planRepeal(world, government, command);
	if (command.type === "borrow") return planBorrowing(world, government, command);
	if (command.type === "repay") return planRepayment(world, government, command);
	if (command.type === "propose-agreement") return planProposal(world, government, command);
	if (command.type === "start-waste-collection") return planWasteStart(world, government);
	if (command.type === "start-sanitation") return planSanitationStart(world, government);
	if (command.type === "dredge-river") return planDredging(world, government, command);
	if (command.type === "dig-canal") return planCanalStage(world, government, command);
	if (command.type === "respond-agreement") return planResponse(world, government, command);
	if (command.type === "terminate-agreement") return planTermination(world, government, command);
	if (command.type === "veto-bill") return planVeto(world, government, command);
	if (command.type === "contract-provider") return planContract(world, government, command);
	if (command.type === "rename-neighbourhood") return planRename(world, government, command);
	if (command.type === "sewer-neighbourhood") return planSewering(world, government, command);
	if (command.type === "buy-land") return planLandPurchase(world, government, command);
	if (command.type === "create-bus-line") return planBusLine(world, government, command);
	if (command.type === "edit-bus-line") return planBusLine(world, government, command);
	if (command.type === "remove-bus-line") return planBusLineRemoval(world, government, command);
	if (command.type === "dismiss-bus-suggestion") return planDismissSuggestion(world);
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
		return reject(
			"unknown-building-type",
			message("command.unknown-building-type", { building: command.building }),
		);
	}
	if (type.developer !== "government") {
		return reject(
			"private-building-type",
			message("command.private-building-type", { building: type.id }),
		);
	}
	let grownFrom = Object.values(world.content.buildings).find(
		(other) => other.expansion === type.id,
	);
	if (type.id === RESERVOIR_TYPE) {
		return reject("drawn-not-placed", message("command.reservoir-drawn", {}));
	}
	if (grownFrom !== undefined) {
		return reject(
			"grown-not-placed",
			message("command.grown-not-placed", { building: type.id, from: grownFrom.id }),
		);
	}
	let power = POWER_FOR_CATEGORY[type.category] ?? "public-spending";
	if (!government.powers.includes(power)) {
		return reject(
			"unauthorized",
			message("command.lacks-power", { government: government.id, power }),
		);
	}
	let footprint = { x: command.x, y: command.y, width: type.width, height: type.height };
	let construction = constructionFigures(
		type,
		world.data.config.settings,
		world.data.time,
		grantedTechnologies(world, government.id),
	);
	if (construction === null) {
		return reject(
			"technology-unavailable",
			message("command.technology-unavailable", { building: type.id }),
		);
	}
	if ((type.capabilities.gasPerKWh ?? 0) > 0 && world.data.config.settings.gas === "off") {
		return reject("gas-off", message("command.gas-off", { building: type.id }));
	}
	let needed = type.minimumPopulation ?? 0;
	if (world.data.stats.population < needed) {
		return reject(
			"city-too-small",
			message("command.city-too-small", { building: type.id, population: needed }),
		);
	}
	let crossing = reachesPastLimits(type);
	let site = checkSite(world, government, footprint, type.site, crossing);
	if (isFailure(site)) return site;
	let deposit = checkDeposit(world, type, footprint);
	if (isFailure(deposit)) return deposit;
	let land = landCharge(world, type, footprint);
	let cost = toCentavos(
		construction.figures.constructionCost + foundationCost(world, footprint, type.site) + land,
	);
	let funds = checkWorkFunds(world, government, cost, command.funding);
	if (isFailure(funds)) return funds;
	let joining = planConnection(world, type, footprint);
	if (command.connect === true && joining === null) {
		return reject("no-connection", message("command.no-connection", {}));
	}
	let lines = command.connect === true ? (joining?.lines ?? []) : [];
	let trunk = planTrunk(world, type, footprint);
	let extra = (command.connect === true ? (joining?.offer.cost ?? 0) : 0) + (trunk?.cost ?? 0);
	let paid = funds.data.own + extra;
	let laid = [...lines.flatMap((line) => line.tiles), ...(trunk?.route ?? [])];
	let crossed = [...rectTiles(footprint), ...laid];
	let charges = crossingCharges(world, government, crossed, paid);
	if (isFailure(charges)) return charges;
	if (extra > 0) {
		let total = checkFunds(world, government, paid + charges.data.total);
		if (isFailure(total)) return total;
	}
	let technology = construction.technology;

	let warnings = [
		...riverWarnings(world, type, footprint),
		...lowGroundWarnings(world, government, type, footprint),
	];
	return success({
		cost: paid + charges.data.total,
		...rightOfWayOf(charges.data),
		...(warnings.length === 0 ? {} : { warnings }),
		...(land > 0 ? { land: toCentavos(land) } : {}),
		tiles: crossed,
		...(joining === null || joining === undefined ? {} : { connection: joining.offer }),
		...(trunk === undefined ? {} : { trunk: { length: trunk.length, cost: trunk.cost } }),
		apply: () => {
			payWork(world, government, cost, funds.data.contributions);
			if (extra > 0) payWork(world, government, extra, []);
			payRightOfWay(world, government, charges.data);
			for (let line of lines) {
				world.setUtilities(line.network, line.tiles, line.design, government.id);
			}
			startConstruction(world, type, footprint, government.account, technology);
			if (type.outfall === true) recordOutfallLeave(world, government, footprint);
		},
	});
}

/**
 * Records the shore holder's leave for an outfall built on shore the city does not govern, so
 * the agreements list shows on whose land the city drains; nothing for one on its own land.
 */
function recordOutfallLeave(world: World, government: Government, footprint: Rect) {
	let centre = { x: footprint.x, y: footprint.y };
	let territory = territoryAt(world, centre);
	if (governs(world, government, territory)) return;
	let holder = landHolder(world, territory);
	if (holder === null || holder.id === government.id) return;
	proposeAgreement(world, government.id, holder.id, "outfall", {
		grantor: holder.id,
		grantee: government.id,
		site: { ...footprint },
	});
}

/**
 * Warnings for an intake on the river below one of the city's outfalls, or an outfall above one
 * of its intakes, with the metres between them: the intake would draw the city's own sewage.
 */
function riverWarnings(world: World, type: BuildingType, footprint: Rect): Message[] {
	let intake = type.waterSource === "intake";
	if (!intake && type.outfall !== true) return [];
	let column = riverColumnBeside(world, footprint);
	if (column === null) return [];
	let nearest = Infinity;
	for (let building of world.buildings()) {
		let other = world.content.buildings[building.type];
		if (other === undefined) continue;
		if (intake ? other.outfall !== true : other.waterSource !== "intake") continue;
		let at = riverColumnBeside(world, building);
		if (at === null) continue;
		let apart = intake ? column - at : at - column;
		if (apart >= 0) nearest = Math.min(nearest, apart);
	}
	if (nearest === Infinity) return [];
	let distance = Math.round(nearest * world.data.config.tileSizeMeters);
	return [
		intake
			? message("command.intake-below-outfall", { distance })
			: message("command.outfall-above-intake", { distance }),
	];
}

/**
 * Pesos a sewage treatment work pays for the land under `footprint`, in games where works pay
 * for their land; nothing for any other building.
 */
function landCharge(world: World, type: BuildingType, footprint: Rect): number {
	if (world.data.config.worksPayLand !== true) return 0;
	if ((type.capabilities.wastewaterTreatment ?? 0) <= 0) return 0;
	return siteLandPrice(world, footprint);
}

/**
 * A warning for an outfall standing higher than the homes below it, when it would be the
 * government's lowest: their sewage would back up on the sewers until a lift station pumps it.
 */
function lowGroundWarnings(
	world: World,
	government: Government,
	type: BuildingType,
	footprint: Rect,
): Message[] {
	if (type.outfall !== true || !sanitationModelled(world)) return [];
	let centre = {
		x: footprint.x + Math.floor(footprint.width / 2),
		y: footprint.y + Math.floor(footprint.height / 2),
	};
	let level = elevationAt(world, centre);
	if (lowestOutfallLevel(world, government.account) <= level) return [];
	let homes = [...homesBelow(world, level).values()].reduce((sum, count) => sum + count, 0);
	return homes === 0 ? [] : [message("command.outfall-above-homes", { homes })];
}

/**
 * Whether a building may stand on land beyond the city's limits, paying right of way: a small
 * river intake or a sewage outfall, which go where the water is.
 */
function reachesPastLimits(type: BuildingType): boolean {
	return (type.waterSource === "intake" || type.outfall === true) && type.scale !== "major";
}

/** How far, in tiles, `shoreSiteNear` looks for a spot a building's site rules accept. */
export const SHORE_SNAP_TILES = 2;

/**
 * The spot nearest `at`, within `SHORE_SNAP_TILES`, where `actor` may stand `building` by its site
 * rules alone, such as an outfall that needs the water's edge; null when none does. A pointer
 * snaps to it, so a placement a tile off the shore lands where the preview shows.
 */
export function shoreSiteNear(
	world: World,
	actor: string,
	building: string,
	at: Point,
): Point | null {
	let type = world.content.buildings[building];
	let government = world.data.governments[actor];
	if (type === undefined || government === undefined) return null;
	let crossing = reachesPastLimits(type);
	let offsets: Point[] = [];
	for (let dy = -SHORE_SNAP_TILES; dy <= SHORE_SNAP_TILES; dy++) {
		for (let dx = -SHORE_SNAP_TILES; dx <= SHORE_SNAP_TILES; dx++) offsets.push({ x: dx, y: dy });
	}
	offsets.sort((a, b) => a.x ** 2 + a.y ** 2 - (b.x ** 2 + b.y ** 2) || a.y - b.y || a.x - b.x);
	for (let offset of offsets) {
		let spot = { x: at.x + offset.x, y: at.y + offset.y };
		let footprint = { ...spot, width: type.width, height: type.height };
		if (!isFailure(checkSite(world, government, footprint, type.site, crossing))) return spot;
	}
	return null;
}

/**
 * The trunk main a reception station on `footprint` is fed by, buried from the map's nearest
 * edge and priced by its length; undefined for every other type.
 */
function planTrunk(
	world: World,
	type: BuildingType,
	footprint: Rect,
): { route: Point[]; length: number; cost: number } | undefined {
	if (type.trunkCostPerMeter === undefined) return undefined;
	let route = trunkRoute(world, footprint);
	let length = route.length * world.data.config.tileSizeMeters;
	return { route, length, cost: toCentavos(length * type.trunkCostPerMeter) };
}

/**
 * The lines that would join a source on `footprint` to the city's networks it stands apart
 * from, each network's first design along one shared route. Undefined for a building already
 * joined or no source at all; null for a source no line of the city's lies within reach of.
 */
export function planConnection(
	world: World,
	type: BuildingType,
	footprint: Rect,
):
	| {
			offer: ConnectionOffer;
			lines: Array<{ network: UtilityNetwork; design: string; tiles: Point[] }>;
	  }
	| null
	| undefined {
	let apart = apartNetworks(world, type, footprint);
	let sewer = sewerApart(world, type, footprint);
	if (apart.length === 0 && !sewer) return undefined;
	let routes: Array<{ network: UtilityNetwork; route: Point[] }> = [];
	if (apart.length > 0) {
		let route = connectionRoute(world, footprint, apart);
		if (route === null) return null;
		for (let network of apart) routes.push({ network, route });
	}
	if (sewer) {
		let route = sewerRoute(world, footprint);
		if (route === null) return null;
		routes.push({ network: "sewer", route });
		apart = [...apart, "sewer"];
	}
	let lines = routes.flatMap(({ network, route }) => {
		let design = networkKind(network).designs[0];
		if (design === undefined) return [];
		let layer = world.utilityLayer(network);
		let tiles = route.filter((tile) => layer.get(tile) === 0);
		return [{ network, design: design.id, tiles, costPerMeter: design.costPerMeter }];
	});
	let cost = lines.reduce(
		(sum, line) => sum + toCentavos(line.tiles.length * roadPrice(world, line.costPerMeter)),
		0,
	);
	let tileSize = world.data.config.tileSizeMeters;
	let length = Math.max(0, ...lines.map((line) => line.tiles.length)) * tileSize;
	return {
		offer: { networks: apart, length, cost },
		lines: lines.map(({ network, design, tiles }) => ({ network, design, tiles })),
	};
}

function planRoad(
	world: World,
	government: Government,
	command: Extract<Command, { type: "build-road" }>,
): Result<CommandPlan, CommandRejected> {
	let design = ownEntry(ROAD_DESIGNS, command.design ?? "street-2");
	if (design === undefined) {
		let name = command.design ?? "";
		return reject("unknown-design", message("command.unknown-road-design", { design: name }));
	}
	if (!government.powers.includes("transportation")) {
		return reject(
			"unauthorized",
			message("command.lacks-power", { government: government.id, power: "transportation" }),
		);
	}
	let path = [...orthogonalPath(command.from, command.to)];
	let tiles: Point[] = [];
	let steep = checkRoadGradient(world, path);
	let crossing = roadOfDesign(design.id) !== ROAD.street;
	for (let tile of path) {
		let inside = checkJurisdiction(world, government, { ...tile, width: 1, height: 1 }, crossing);
		if (isFailure(inside)) return inside;
		if (world.layers.transport.get(tile) !== ROAD.none) continue;
		if (world.layers.terrain.get(tile) === TERRAIN.water) {
			return reject(
				"unbuildable-terrain",
				message("command.road-crosses-water", { x: tile.x, y: tile.y }),
			);
		}
		if (world.buildingAt(tile) !== undefined) {
			return reject("occupied", message("command.road-blocked", { x: tile.x, y: tile.y }));
		}
		tiles.push(tile);
	}
	if (isFailure(steep)) return steep;
	let lines = streetLines(world, government, tiles, command.lines);
	if (isFailure(lines)) return lines;
	let perTile = roadPrice(world, design.costPerMeter);
	for (let line of lines.data) perTile += roadPrice(world, line.design.costPerMeter);
	let cost = toCentavos(tiles.length * perTile);
	let funds = checkWorkFunds(world, government, cost, command.funding);
	if (isFailure(funds)) return funds;
	let charges = crossingCharges(world, government, tiles, funds.data.own);
	if (isFailure(charges)) return charges;
	let road = roadOfDesign(design.id);

	return success({
		cost: funds.data.own + charges.data.total,
		...rightOfWayOf(charges.data),
		tiles,
		apply: () => {
			payWork(world, government, cost, funds.data.contributions);
			payRightOfWay(world, government, charges.data);
			world.setRoads(tiles, road);
			for (let line of lines.data) {
				world.setUtilities(line.network, tiles, line.design.id, government.id);
			}
			for (let tile of tiles) {
				world.setTile("zoning", tile, ZONE.none);
				world.setTile("density", tile, 0);
				world.setTile("vegetation", tile, 0);
			}
		},
	});
}

/**
 * The price of one tile of road costing `costPerMeter`: the configured road price is a street's,
 * and other designs scale it by what a metre of them costs against a metre of street.
 */
function roadPrice(world: World, costPerMeter: number): number {
	let street = ROAD_DESIGNS["street-2"]?.costPerMeter ?? costPerMeter;
	return (world.data.config.prices.road * costPerMeter) / street;
}

/** The segment `id` when the government owns it, or why the command may not touch it. */
function ownedSegment(
	world: World,
	government: Government,
	id: string,
): Result<RoadSegment, CommandRejected> {
	let segment = ownEntry(world.data.roads.segments, id);
	if (segment === undefined) {
		return reject("segment-not-found", message("command.segment-not-found", { segment: id }));
	}
	if (segment.owner !== government.id) {
		return reject("not-owner", message("command.not-road-owner", { owner: segment.owner }));
	}
	return success(segment);
}

/**
 * Plans changing a segment's design. Widening charges the difference in price over its length;
 * narrowing is free. Its node tiles change too, so a junction takes the design last laid on it.
 */
function planUpgrade(
	world: World,
	government: Government,
	command: Extract<Command, { type: "upgrade-road" }>,
): Result<CommandPlan, CommandRejected> {
	let owned = ownedSegment(world, government, command.segment);
	if (isFailure(owned)) return owned;
	let target = ownEntry(ROAD_DESIGNS, command.design);
	if (target === undefined) {
		let design = command.design;
		return reject("unknown-design", message("command.unknown-road-design", { design }));
	}
	let current = ROAD_DESIGNS[owned.data.design];
	let tiles = world.network().tilesOf(owned.data.id);
	let extra = Math.max(0, target.costPerMeter - (current?.costPerMeter ?? 0));
	let cost = toCentavos(tiles.length * roadPrice(world, extra));
	let funds = checkWorkFunds(world, government, cost, command.funding);
	if (isFailure(funds)) return funds;
	let road = roadOfDesign(target.id);
	return success({
		cost: funds.data.own,
		tiles,
		apply: () => {
			payWork(world, government, cost, funds.data.contributions);
			world.setRoads(tiles, road);
		},
	});
}

/** Plans setting or clearing a toll, which the owner's account collects. */
function planToll(
	world: World,
	government: Government,
	command: Extract<Command, { type: "set-road-toll" }>,
): Result<CommandPlan, CommandRejected> {
	let owned = ownedSegment(world, government, command.segment);
	if (isFailure(owned)) return owned;
	let toll = command.toll;
	let valid = (amount: number) => Number.isSafeInteger(amount) && amount >= 0;
	if (toll !== null && (!valid(toll.car) || !valid(toll.truck))) {
		return reject("invalid-toll", message("command.invalid-toll", {}));
	}
	let segment = owned.data;
	return success({
		cost: 0,
		tiles: world.network().tilesOf(segment.id),
		apply: () => {
			if (toll === null) delete segment.toll;
			else segment.toll = { car: toll.car, truck: toll.truck, collector: government.account };
			world.touchRoadSegment(segment);
		},
	});
}

/**
 * Plans naming a stretch of street, free of charge. The name is trimmed, and one longer than
 * `STREET_NAME_LENGTH` is refused, as is any segment the actor does not own.
 */
function planStreetName(
	world: World,
	government: Government,
	command: Extract<Command, { type: "name-street" }>,
): Result<CommandPlan, CommandRejected> {
	let name = typeof command.name === "string" ? command.name.trim() : "";
	if (name.length > STREET_NAME_LENGTH || !Array.isArray(command.segments)) {
		return reject(
			"invalid-street-name",
			message("command.invalid-street-name", { length: STREET_NAME_LENGTH }),
		);
	}
	let segments: RoadSegment[] = [];
	for (let id of new Set<string>(command.segments)) {
		let owned = ownedSegment(world, government, id);
		if (isFailure(owned)) return owned;
		segments.push(owned.data);
	}
	return success({
		cost: 0,
		tiles: segments.flatMap((segment) => world.network().tilesOf(segment.id)),
		apply: () => {
			for (let segment of segments) {
				if (name === "") delete segment.name;
				else segment.name = name;
				world.touchRoadSegment(segment);
			}
		},
	});
}

/**
 * Plans a district's own sweeping or bins, free to set: the crews and bins it then calls for
 * are paid each month with the city's. Refused where the game leaves litter out, to a government
 * without urban services, and for a district off the map or a level that does not exist.
 */
function planLitterLevel(
	world: World,
	government: Government,
	command: Extract<Command, { type: "set-litter-level" }>,
): Result<CommandPlan, CommandRejected> {
	if (!litterSimulated(world)) return reject("litter-off", message("command.litter-off", {}));
	if (!government.powers.includes("urban-services")) {
		return reject(
			"unauthorized",
			message("command.lacks-power", { government: government.id, power: "urban-services" }),
		);
	}
	let { district, sweeping, bins } = command;
	let area = Number.isInteger(district) && district >= 0 ? districtRect(world, district) : null;
	let valid =
		area !== null &&
		area.width > 0 &&
		area.height > 0 &&
		area.y < world.data.config.height &&
		(sweeping === undefined || sweeping === null || Object.hasOwn(SWEEPING_COVERAGE, sweeping)) &&
		(bins === undefined || bins === null || Object.hasOwn(BIN_DENSITY, bins));
	if (!valid) return reject("invalid-litter-level", message("command.invalid-litter-level", {}));
	return success({
		cost: 0,
		tiles: [],
		apply: () => setDistrictLevels(world, district, { sweeping, bins }),
	});
}

/** A finished depot's berths when `government` owns it; undefined for anything else. */
function depotBerths(world: World, government: Government, depot: Building): number | undefined {
	let berths = world.content.buildings[depot.type]?.capabilities.busBerths;
	if (depot.owner !== government.account || depot.status === "construction") return undefined;
	return berths;
}

/** Buses the lines kept at `depot` own, leaving out line `except`. */
function parkedAt(world: World, depot: string, except?: string): number {
	return Object.values(world.data.transit?.lines ?? {})
		.filter((line) => line.depot === depot && line.id !== except)
		.reduce((sum, line) => sum + line.fleet, 0);
}

/**
 * The government's finished depot with the most free berths, the lowest id among equals, so a
 * line drawn without naming one goes where it fits best; undefined when it has none.
 */
function roomiestDepot(
	world: World,
	government: Government,
	except?: string,
): Building | undefined {
	let best: { depot: Building; free: number } | undefined;
	for (let depot of Object.values(world.data.buildings)) {
		let berths = depotBerths(world, government, depot);
		if (berths === undefined) continue;
		let free = berths - parkedAt(world, depot.id, except);
		if (
			best === undefined ||
			free > best.free ||
			(free === best.free && compareIds(depot.id, best.depot.id) < 0)
		) {
			best = { depot, free };
		}
	}
	return best?.depot;
}

/** Plans drawing a new bus line or changing one, buying the buses it newly needs and selling those it no longer does. */
function planBusLine(
	world: World,
	government: Government,
	command: Extract<Command, { type: "create-bus-line" | "edit-bus-line" }>,
): Result<CommandPlan, CommandRejected> {
	if (!government.powers.includes("transportation")) {
		return reject(
			"unauthorized",
			message("command.lacks-power", { government: government.id, power: "transportation" }),
		);
	}
	let existing: BusLine | undefined;
	if (command.type === "edit-bus-line") {
		existing = ownEntry(world.data.transit?.lines ?? {}, command.line);
		if (existing === undefined || existing.operator !== government.id) {
			return reject("unknown-line", message("command.unknown-line", { line: command.line }));
		}
	}
	let waypoints = [...(command.waypoints ?? existing?.waypoints ?? [])];
	let frequency = command.frequency ?? existing?.frequency ?? 0;
	let named = command.depot ?? existing?.depot;
	if (!Number.isInteger(frequency) || frequency < 1 || frequency > MAX_BUS_FREQUENCY) {
		return reject(
			"invalid-frequency",
			message("command.invalid-frequency", { max: MAX_BUS_FREQUENCY }),
		);
	}
	let drawn = previewLine(world, {
		waypoints,
		frequency,
		...(existing === undefined ? {} : { replacing: existing.id }),
	});
	if (drawn === "off-network") {
		return reject("stop-off-network", message("command.stop-off-network", {}));
	}
	if (drawn === "unreachable") {
		return reject("route-unreachable", message("command.route-unreachable", {}));
	}
	let { preview } = drawn;
	let fleet = preview.buses;
	let refund = busResale(Math.max(0, (existing?.fleet ?? 0) - fleet));
	let depot =
		named === undefined
			? roomiestDepot(world, government, existing?.id)
			: ownEntry(world.data.buildings, named);
	let berths = depot === undefined ? undefined : depotBerths(world, government, depot);
	if (depot === undefined || berths === undefined) {
		return reject("no-depot", message("command.no-depot", {}));
	}
	if (parkedAt(world, depot.id, existing?.id) + fleet > berths) {
		return reject("depot-full", message("command.depot-full", { berths }));
	}
	let chosen = depot.id;
	let funds = checkFunds(world, government, preview.purchase);
	if (isFailure(funds)) return funds;
	let tiles = preview.route.flatMap((segment) => world.network().tilesOf(segment));
	return success({
		cost: preview.purchase,
		tiles,
		busLine: { ...preview, depot: chosen },
		...(refund > 0 ? { refund } : {}),
		apply: () => {
			let transit = (world.data.transit ??= emptyTransit());
			world.transfer(
				government.account,
				world.data.city.external,
				preview.purchase,
				"transit-vehicles",
			);
			if (refund > 0) {
				world.transfer(world.data.city.external, government.account, refund, "transit-vehicles");
			}
			let id = existing?.id ?? world.nextId("tl");
			let name = command.name ?? (existing?.name === existing?.id ? undefined : existing?.name);
			let line: BusLine = {
				id,
				number: existing === undefined ? nextLineNumber(transit) : lineNumber(existing),
				...(name === undefined || name === "" ? {} : { name }),
				operator: government.id,
				depot: chosen,
				waypoints,
				route: preview.route,
				stops: preview.stops,
				frequency,
				fleet,
				ridersPerDay: existing?.ridersPerDay ?? 0,
				load: preview.load,
				...(existing?.wanted === undefined ? {} : { wanted: existing.wanted }),
				...(existing?.late === undefined ? {} : { late: existing.late }),
				lastMonth: existing?.lastMonth ?? {
					crew: 0,
					fuel: 0,
					maintenance: 0,
					renewal: 0,
					fares: 0,
				},
			};
			transit.lines[id] = line;
			world.changes.push({ type: "transit-line", line: structuredClone(line) });
		},
	});
}

/** Plans turning down the advisor's proposed line; with none open it changes nothing. */
function planDismissSuggestion(world: World): Result<CommandPlan, CommandRejected> {
	return success({
		cost: 0,
		tiles: [],
		apply: () => {
			let transit = world.data.transit;
			if (transit?.corridor !== undefined) closeCorridor(world, transit);
		},
	});
}

/** Whole centavos `buses` sell back for, at `BUS_RESALE_SHARE` of their price. */
function busResale(buses: number): number {
	return toCentavos(buses * (TRANSIT_VEHICLES[BUS_VEHICLE]?.price ?? 0) * BUS_RESALE_SHARE);
}

/** Plans stopping a line: its buses are sold back at `BUS_RESALE_SHARE` of their price. */
function planBusLineRemoval(
	world: World,
	government: Government,
	command: Extract<Command, { type: "remove-bus-line" }>,
): Result<CommandPlan, CommandRejected> {
	let line = ownEntry(world.data.transit?.lines ?? {}, command.line);
	if (line === undefined || line.operator !== government.id) {
		return reject("unknown-line", message("command.unknown-line", { line: command.line }));
	}
	let resale = busResale(line.fleet);
	return success({
		cost: 0,
		refund: resale,
		tiles: line.route.flatMap((segment) => world.network().tilesOf(segment)),
		apply: () => {
			world.transfer(world.data.city.external, government.account, resale, "transit-vehicles");
			delete world.data.transit?.lines[line.id];
			world.changes.push({ type: "transit-line-removed", id: line.id });
		},
	});
}

/** Plans handing a segment to another government, which then pays its upkeep. */
function planTransfer(
	world: World,
	government: Government,
	command: Extract<Command, { type: "transfer-road" }>,
): Result<CommandPlan, CommandRejected> {
	let owned = ownedSegment(world, government, command.segment);
	if (isFailure(owned)) return owned;
	let receiver = ownEntry(world.data.governments, command.to);
	if (receiver === undefined) {
		return reject("unknown-actor", message("command.unknown-actor", { actor: command.to }));
	}
	let segment = owned.data;
	return success({
		cost: 0,
		tiles: world.network().tilesOf(segment.id),
		apply: () => {
			segment.owner = receiver.id;
			if (segment.toll !== undefined) delete segment.toll;
			world.touchRoadSegment(segment);
		},
	});
}

function planZoning(
	world: World,
	government: Government,
	command: Extract<Command, { type: "zone" }>,
): Result<CommandPlan, CommandRejected> {
	if (!government.powers.includes("urban-planning")) {
		return reject(
			"unauthorized",
			message("command.lacks-power", { government: government.id, power: "urban-planning" }),
		);
	}
	if (!Object.hasOwn(ZONE, command.zone)) {
		return reject("invalid-area", message("command.unknown-zone", { zone: command.zone }));
	}
	if (command.area.width < 1 || command.area.height < 1) {
		return reject("invalid-area", message("command.empty-area", {}));
	}
	let inside = checkJurisdiction(world, government, command.area);
	if (isFailure(inside)) return inside;
	let zone = ZONE[command.zone];
	let densities = world.content.densities;
	let density = zone === ZONE.none ? 0 : defaultDensity(densities, zone);
	if (command.density !== undefined && zone !== ZONE.none) {
		density = densities.findIndex((tier) => tier.id === command.density);
		if (densities[density]?.zones.includes(zone) !== true) {
			return reject(
				"invalid-parameter",
				message("command.density-not-allowed", { density: command.density, zone: command.zone }),
			);
		}
	}
	let tiles = [...rectTiles(command.area)].filter(
		(tile) =>
			world.layers.terrain.get(tile) !== TERRAIN.water &&
			world.layers.transport.get(tile) === ROAD.none,
	);

	return success({
		cost: 0,
		tiles,
		apply: () => {
			for (let tile of tiles) {
				world.setTile("zoning", tile, zone);
				world.setTile("density", tile, Math.max(0, density));
			}
			platZoned(world, command.area, zone);
		},
	});
}

/**
 * Sets the density tier of every zoned tile in `area` whose zone the tier admits, for a
 * government with the urban-planning power. Zones and lots stay; standing buildings stay, and
 * the tier caps only what is built next.
 */
function planDensity(
	world: World,
	government: Government,
	command: Extract<Command, { type: "set-density" }>,
): Result<CommandPlan, CommandRejected> {
	if (!government.powers.includes("urban-planning")) {
		return reject(
			"unauthorized",
			message("command.lacks-power", { government: government.id, power: "urban-planning" }),
		);
	}
	if (command.area.width < 1 || command.area.height < 1) {
		return reject("invalid-area", message("command.empty-area", {}));
	}
	let densities = world.content.densities;
	let density = densities.findIndex((tier) => tier.id === command.density);
	let tier = densities[density];
	if (tier === undefined) {
		return reject(
			"invalid-parameter",
			message("command.unknown-density", { density: command.density }),
		);
	}
	let inside = checkJurisdiction(world, government, command.area);
	if (isFailure(inside)) return inside;
	let tiles = [...rectTiles(command.area)].filter((tile) => {
		let zone = world.layers.zoning.get(tile);
		return zone !== ZONE.none && tier.zones.some((each) => each === zone);
	});
	if (tiles.length === 0) {
		return reject("invalid-area", message("command.no-zone-for-density", { density: tier.id }));
	}
	return success({
		cost: 0,
		tiles,
		apply: () => {
			for (let tile of tiles) world.setTile("density", tile, density);
		},
	});
}

/** The smallest and largest lot side a plat may ask for, in metres. */
const LOT_SIDE_METERS = { min: 5, max: 200 } as const;

/**
 * Re-plats the unleased lots of one zone in `area` with lots of `frontage` by `depth` metres,
 * for a government with the urban-planning power. Leased parcels keep their bounds.
 */
function planPlatting(
	world: World,
	government: Government,
	command: Extract<Command, { type: "plat" }>,
): Result<CommandPlan, CommandRejected> {
	if (!government.powers.includes("urban-planning")) {
		return reject(
			"unauthorized",
			message("command.lacks-power", { government: government.id, power: "urban-planning" }),
		);
	}
	if (command.area.width < 1 || command.area.height < 1) {
		return reject("invalid-area", message("command.empty-area", {}));
	}
	let sides = [command.frontage, command.depth];
	if (sides.some((side) => !(side >= LOT_SIDE_METERS.min && side <= LOT_SIDE_METERS.max))) {
		return reject(
			"invalid-parameter",
			message("command.lot-size-out-of-range", {
				min: LOT_SIDE_METERS.min,
				max: LOT_SIDE_METERS.max,
			}),
		);
	}
	let inside = checkJurisdiction(world, government, command.area);
	if (isFailure(inside)) return inside;
	let zones = new Set([...rectTiles(command.area)].map((tile) => world.layers.zoning.get(tile)));
	zones.delete(ZONE.none);
	let [code] = zones;
	let zone = Object.values(ZONE).find((each) => each === code);
	if (zone === undefined || zones.size > 1) {
		return reject("invalid-area", message("command.plat-one-zone", {}));
	}
	let pattern = { frontage: command.frontage, depth: command.depth };
	return success({
		cost: 0,
		tiles: [...rectTiles(command.area)],
		apply: () => platZoned(world, command.area, zone, pattern),
	});
}

/**
 * Renovates a standing building to the technologies new construction would record today. Its
 * owner may, and for a public category so may a government holding its power; the owner pays.
 */
function planRenovation(
	world: World,
	government: Government,
	command: Extract<Command, { type: "renovate" }>,
): Result<CommandPlan, CommandRejected> {
	let building = ownEntry(world.data.buildings, command.building);
	let type = building === undefined ? undefined : world.content.buildings[building.type];
	if (building === undefined || type === undefined) {
		return reject(
			"unknown-building",
			message("command.building-not-found", { building: command.building }),
		);
	}
	let power = POWER_FOR_CATEGORY[type.category];
	if (building.owner !== government.account) {
		if (power === undefined) {
			return reject(
				"unauthorized",
				message("command.private-building-type", { building: type.id }),
			);
		}
		if (!government.powers.includes(power)) {
			return reject(
				"unauthorized",
				message("command.lacks-power", { government: government.id, power }),
			);
		}
	}
	let settings = world.data.config.settings;
	let recorded = building.technology ?? type.requires ?? [];
	let construction = constructionFigures(type, settings, world.data.time);
	if (construction === null) {
		return reject(
			"technology-unavailable",
			message("command.technology-unavailable", { building: type.id }),
		);
	}
	let renovation = renovationFigures(type, recorded, settings, world.data.time);
	if (building.status !== "operating" || renovation === null) {
		return reject(
			"nothing-to-renovate",
			message("command.nothing-to-renovate", { building: type.id }),
		);
	}
	let cost = toCentavos(renovation.cost);
	if (world.balance(building.owner) < cost) {
		return reject(
			"insufficient-funds",
			message("command.actor-cannot-pay", { account: building.owner, building: type.id }),
		);
	}
	let target = building;
	return success({
		cost,
		tiles: [...rectTiles(target)],
		apply: () => renovateBuilding(world, target, renovation, cost),
	});
}

/**
 * Rebuilds a standing building as a costlier type of the same category and footprint, such as a
 * health post grown into a health centre. It keeps its id, site and provider; its owner pays the
 * difference in construction cost, and it closes for the new type's construction days.
 */
function planBuildingUpgrade(
	world: World,
	government: Government,
	command: Extract<Command, { type: "upgrade-building" }>,
): Result<CommandPlan, CommandRejected> {
	let building = ownEntry(world.data.buildings, command.building);
	let type = building === undefined ? undefined : world.content.buildings[building.type];
	if (building === undefined || type === undefined) {
		return reject(
			"unknown-building",
			message("command.building-not-found", { building: command.building }),
		);
	}
	let target = ownEntry(world.content.buildings, command.to);
	if (target === undefined) {
		return reject(
			"unknown-building-type",
			message("command.unknown-building-type", { building: command.to }),
		);
	}
	if (building.owner !== government.account) {
		let power = POWER_FOR_CATEGORY[type.category];
		if (power === undefined || !government.powers.includes(power)) {
			return reject(
				"unauthorized",
				message("command.private-building-type", { building: type.id }),
			);
		}
	}
	let settings = world.data.config.settings;
	let construction = constructionFigures(target, settings, world.data.time);
	if (construction === null) {
		return reject(
			"technology-unavailable",
			message("command.technology-unavailable", { building: target.id }),
		);
	}
	let current = applyTechnologies(type, building.technology ?? type.requires ?? []);
	let cost = toCentavos(construction.figures.constructionCost - current.constructionCost);
	let fits =
		target.category === type.category &&
		target.width === type.width &&
		target.height === type.height;
	if (!fits || cost <= 0 || building.status !== "operating" || building.expanding !== undefined) {
		return reject(
			"not-an-upgrade",
			message("command.not-an-upgrade", { building: type.id, target: target.id }),
		);
	}
	if (world.balance(building.owner) < cost) {
		return reject(
			"insufficient-funds",
			message("command.actor-cannot-pay", { account: building.owner, building: target.id }),
		);
	}
	let standing = building;
	return success({
		cost,
		tiles: [...rectTiles(standing)],
		apply: () => upgradeBuilding(world, standing, target, construction, cost),
	});
}

/**
 * Pays for an upgrade and turns the building into its new type, closed for the new type's
 * construction days; a scheduled event puts it back in service. A type's own `expansion` is built
 * beside it instead: the building keeps working as it was until the event makes it the new type.
 */
export function upgradeBuilding(
	world: World,
	building: Building,
	target: BuildingType,
	construction: ConstructionFigures,
	cost: number,
) {
	payForBuilding(world, building.owner, world.data.city.external, cost, "construction");
	building.technology = [...construction.technology];
	if (world.content.buildings[building.type]?.expansion === target.id) {
		building.expanding = target.id;
		building.completesAt = world.data.time + target.constructionDays * DAY;
		world.schedule({ at: building.completesAt, type: "expansion-complete", building: building.id });
		world.touchBuilding(building);
		return;
	}
	building.type = target.id;
	if (target.constructionDays > 0) {
		building.status = "renovating";
		building.completesAt = world.data.time + target.constructionDays * DAY;
		world.schedule({
			at: building.completesAt,
			type: "renovation-complete",
			building: building.id,
		});
	}
	world.touchBuilding(building);
}

/**
 * Pays for a renovation and records its technologies. The building stops working while crews
 * renovate it, for its type's construction days, then a scheduled event puts it back in service.
 */
export function renovateBuilding(
	world: World,
	building: Building,
	renovation: RenovationFigures,
	cost: number,
) {
	payForBuilding(world, building.owner, world.data.city.external, cost, "renovation");
	building.technology = [...renovation.technology];
	if (renovation.days > 0) {
		building.status = "renovating";
		building.completesAt = world.data.time + renovation.days * DAY;
		world.schedule({
			at: building.completesAt,
			type: "renovation-complete",
			building: building.id,
		});
	}
	world.touchBuilding(building);
}

function planDemolition(
	world: World,
	government: Government,
	command: Extract<Command, { type: "demolish" }>,
): Result<CommandPlan, CommandRejected> {
	let tile = { x: command.x, y: command.y };
	let inside = checkJurisdiction(world, government, { ...tile, width: 1, height: 1 }, true);
	if (isFailure(inside)) return inside;

	let building = world.buildingAt(tile);
	if (building !== undefined) {
		let owns = building.owner === government.account;
		if (!owns && !government.powers.includes("urban-planning")) {
			return reject(
				"unauthorized",
				message("command.lacks-power", { government: government.id, power: "urban-planning" }),
			);
		}
		let target = building;
		return success({
			cost: 0,
			tiles: [...rectTiles(target)],
			apply: () => demolishBuilding(world, target),
		});
	}

	if (command.network !== undefined) {
		let network = namedNetwork(command.network);
		if (network === undefined) return unknownNetwork(command.network);
		if (world.utilityLayer(network).get(tile) === 0) {
			return reject(
				"nothing-to-demolish",
				message("command.nothing-to-demolish", { x: tile.x, y: tile.y }),
			);
		}
		return planLineRemoval(world, government, tile, [network]);
	}
	let road = world.layers.transport.get(tile);
	if (road === ROAD.none && world.hasLine(tile)) {
		return planLineRemoval(world, government, tile, UTILITY_NETWORKS);
	}
	if (road === ROAD.none)
		return reject(
			"nothing-to-demolish",
			message("command.nothing-to-demolish", { x: tile.x, y: tile.y }),
		);
	let foreign = world
		.network()
		.segmentsAt(tile)
		.map((id) => world.data.roads.segments[id]?.owner)
		.find((owner) => owner !== undefined && owner !== government.id);
	if (foreign !== undefined) {
		return reject("not-owner", message("command.not-road-owner", { owner: foreign }));
	}
	if (!government.powers.includes("transportation")) {
		return reject(
			"unauthorized",
			message("command.lacks-power", { government: government.id, power: "transportation" }),
		);
	}
	return success({
		cost: 0,
		tiles: [tile],
		apply: () => world.setRoads([tile], ROAD.none),
	});
}

/**
 * Plans a reservoir on the area the player marked: the survey's cost, paid up front, and every
 * building, road and line it drowns, cleared when the works start. Drowning another owner's
 * building takes the urban-planning power, and another government's road or line refuses it.
 */
function planReservoir(
	world: World,
	government: Government,
	command: Extract<Command, { type: "build-reservoir" }>,
): Result<CommandPlan, CommandRejected> {
	let type = ownEntry(world.content.buildings, RESERVOIR_TYPE);
	if (type === undefined) {
		return reject(
			"unknown-building-type",
			message("command.unknown-building-type", { building: RESERVOIR_TYPE }),
		);
	}
	let power = POWER_FOR_CATEGORY[type.category] ?? "public-spending";
	if (!government.powers.includes(power)) {
		return reject(
			"unauthorized",
			message("command.lacks-power", { government: government.id, power }),
		);
	}
	let construction = constructionFigures(type, world.data.config.settings, world.data.time);
	if (construction === null) {
		return reject(
			"technology-unavailable",
			message("command.technology-unavailable", { building: type.id }),
		);
	}
	let surveyed = surveyReservoir(world, command.area);
	if (isFailure(surveyed)) return reject(surveyed.error.code, surveyed.error.reason);
	let inside = checkJurisdiction(world, government, command.area);
	if (isFailure(inside)) return inside;
	let plan = surveyed.data;
	let drowned = plan.lost.buildings.flatMap((id) => world.data.buildings[id] ?? []);
	let foreignBuilding = drowned.some((building) => building.owner !== government.account);
	if (foreignBuilding && !government.powers.includes("urban-planning")) {
		return reject(
			"unauthorized",
			message("command.lacks-power", { government: government.id, power: "urban-planning" }),
		);
	}
	let tiles = [...rectTiles(command.area)];
	let roads = tiles.filter((tile) => world.layers.transport.get(tile) !== ROAD.none);
	let foreignRoad = roads
		.flatMap((tile) => world.network().segmentsAt(tile))
		.map((id) => world.data.roads.segments[id]?.owner)
		.find((owner) => owner !== undefined && owner !== government.id);
	if (foreignRoad !== undefined) {
		return reject("not-owner", message("command.not-road-owner", { owner: foreignRoad }));
	}
	let lines = tiles.filter((tile) => world.hasLine(tile));
	for (let network of UTILITY_NETWORKS) {
		let foreign = lines
			.flatMap((tile) => world.utilityNetwork(network).segmentsAt(tile))
			.map((id) => world.data.utilities[network].segments[id]?.owner)
			.find((owner) => owner !== undefined && owner !== government.id);
		if (foreign !== undefined) {
			return reject("not-owner", message("command.not-road-owner", { owner: foreign }));
		}
	}
	if (plan.lost.homes > 0 && command.floodHomes !== true) {
		let reason = message("command.reservoir-floods-homes", {
			homes: plan.lost.homes,
			residents: plan.lost.residents,
		});
		return failure(new CommandRejected("floods-homes", reason, undefined, summaryOf(plan)));
	}
	let cost = toCentavos(plan.cost);
	let funds = checkWorkFunds(world, government, cost, command.funding);
	if (isFailure(funds)) return funds;
	let charges = crossingCharges(world, government, plan.feeder?.route ?? [], funds.data.own);
	if (isFailure(charges)) return charges;
	let technology = construction.technology;
	return success({
		cost: funds.data.own + charges.data.total,
		...rightOfWayOf(charges.data),
		tiles,
		reservoir: summaryOf(plan),
		apply: () => {
			payWork(world, government, cost, funds.data.contributions);
			payRightOfWay(world, government, charges.data);
			for (let building of drowned) demolishBuilding(world, building);
			if (roads.length > 0) world.setRoads(roads, ROAD.none);
			for (let network of UTILITY_NETWORKS) {
				let carrying = lines.filter((tile) => world.utilityLayer(network).get(tile) !== 0);
				if (carrying.length > 0) world.setUtilities(network, carrying, null, government.id);
			}
			let reservoir = startConstruction(world, type, plan.area, government.account, technology);
			reservoir.reservoir = { capacity: plan.storage, stored: 0 };
			world.touchBuilding(reservoir);
		},
	});
}

/**
 * Removes the lines of `networks` on a tile; a line another government owns stays, and the tile
 * with it. Lifting a line is free, as demolishing a road is.
 */
function planLineRemoval(
	world: World,
	government: Government,
	tile: Point,
	networks: ReadonlyArray<UtilityNetwork>,
): Result<CommandPlan, CommandRejected> {
	for (let network of networks) {
		let foreign = world
			.utilityNetwork(network)
			.segmentsAt(tile)
			.map((id) => world.data.utilities[network].segments[id]?.owner)
			.find((owner) => owner !== undefined && owner !== government.id);
		if (foreign !== undefined) {
			return reject("not-owner", message("command.not-road-owner", { owner: foreign }));
		}
	}
	return success({
		cost: 0,
		tiles: [tile],
		apply: () => {
			for (let network of networks) world.setUtilities(network, [tile], null, government.id);
		},
	});
}

/** The network a command names, when the catalog has it. */
function namedNetwork(name: string): UtilityNetwork | undefined {
	return UTILITY_NETWORKS.find((network) => network === name);
}

/** The refusal for a command naming a network the catalog lacks. */
function unknownNetwork(network: string): Result<never, CommandRejected> {
	return reject("unknown-network", message("command.unknown-network", { network }));
}

/** The design `id` of a network, or the refusal naming it. */
function lineDesign(kind: NetworkKind, id: string): Result<UtilityDesign, CommandRejected> {
	let design = kind.designs.find((entry) => entry.id === id);
	if (design !== undefined) return success(design);
	return reject("unknown-design", message("command.unknown-line-design", { design: id }));
}

/**
 * Plans laying a line by hand. Tiles that already carry the network are kept as they are, so a
 * line drawn across a street joins the one under it; buried designs stop at water, and no line
 * runs under a building, which connects along its edge instead.
 */
function planLine(
	world: World,
	government: Government,
	command: Extract<Command, { type: "build-line" }>,
): Result<CommandPlan, CommandRejected> {
	let network = namedNetwork(command.network);
	if (network === undefined) return unknownNetwork(command.network);
	let kind = networkKind(network);
	let design = lineDesign(kind, command.design ?? kind.designs[0]?.id ?? "");
	if (isFailure(design)) return design;
	if (!government.powers.includes("infrastructure")) {
		return reject(
			"unauthorized",
			message("command.lacks-power", { government: government.id, power: "infrastructure" }),
		);
	}
	let layer = world.utilityLayer(network);
	let tiles: Point[] = [];
	for (let tile of orthogonalPath(command.from, command.to)) {
		let inside = checkJurisdiction(world, government, { ...tile, width: 1, height: 1 }, true);
		if (isFailure(inside)) return inside;
		if (layer.get(tile) !== 0) continue;
		let water = world.layers.terrain.get(tile) === TERRAIN.water;
		if (water && design.data.placement === "buried") {
			return reject(
				"unbuildable-terrain",
				message("command.line-crosses-water", { x: tile.x, y: tile.y }),
			);
		}
		if (world.buildingAt(tile) !== undefined) {
			return reject("occupied", message("command.line-blocked", { x: tile.x, y: tile.y }));
		}
		tiles.push(tile);
	}
	let cost = toCentavos(tiles.length * roadPrice(world, design.data.costPerMeter));
	let funds = checkWorkFunds(world, government, cost, command.funding);
	if (isFailure(funds)) return funds;
	let charges = crossingCharges(world, government, tiles, funds.data.own);
	if (isFailure(charges)) return charges;
	let chosen = design.data.id;
	return success({
		cost: funds.data.own + charges.data.total,
		...rightOfWayOf(charges.data),
		tiles,
		apply: () => {
			payWork(world, government, cost, funds.data.contributions);
			payRightOfWay(world, government, charges.data);
			world.setUtilities(network, tiles, chosen, government.id);
		},
	});
}

/**
 * Plans relaying a segment in another design of its network, paying the difference per metre
 * when the new design costs more; a cheaper design is laid for free.
 */
function planLineUpgrade(
	world: World,
	government: Government,
	command: Extract<Command, { type: "upgrade-line" }>,
): Result<CommandPlan, CommandRejected> {
	let network = namedNetwork(command.network);
	if (network === undefined) return unknownNetwork(command.network);
	let kind = networkKind(network);
	let segment = ownEntry(world.data.utilities[network].segments, command.segment);
	if (segment === undefined) {
		return reject(
			"segment-not-found",
			message("command.segment-not-found", { segment: command.segment }),
		);
	}
	if (segment.owner !== government.id) {
		return reject("not-owner", message("command.not-road-owner", { owner: segment.owner }));
	}
	let target = lineDesign(kind, command.design);
	if (isFailure(target)) return target;
	let current = kind.designs.find((entry) => entry.id === segment.design);
	let tiles = world.utilityNetwork(network).tilesOf(segment.id);
	let extra = Math.max(0, target.data.costPerMeter - (current?.costPerMeter ?? 0));
	let cost = toCentavos(tiles.length * roadPrice(world, extra));
	let funds = checkWorkFunds(world, government, cost, command.funding);
	if (isFailure(funds)) return funds;
	let chosen = target.data.id;
	return success({
		cost: funds.data.own,
		tiles,
		apply: () => {
			payWork(world, government, cost, funds.data.contributions);
			world.setUtilities(network, tiles, chosen, government.id);
		},
	});
}

/**
 * The lines a new street lays under it: the networks `chosen` names, or by default every network
 * streets carry, and a sewer once the builder has an outfall, unless the policy over the
 * builder's jurisdiction is to lay them by hand. A network the game has switched off is never laid.
 */
function streetLines(
	world: World,
	government: Government,
	tiles: ReadonlyArray<Point>,
	chosen: ReadonlyArray<string> | undefined,
): Result<Array<{ network: UtilityNetwork; design: UtilityDesign }>, CommandRejected> {
	let networks: UtilityNetwork[] = [];
	if (chosen !== undefined) {
		for (let name of chosen) {
			let network = namedNetwork(name);
			if (network === undefined) return unknownNetwork(name);
			networks.push(network);
		}
	} else {
		let policy = policyFor(world.data, government.jurisdiction, "street-utilities");
		if (policy?.policy === "street-utilities/by-hand") return success([]);
		networks = NETWORKS.filter((kind) => kind.alongStreets).map((kind) => kind.id);
		if (laysSewers(world, government.account)) networks.push("sewer");
	}
	let lines: Array<{ network: UtilityNetwork; design: UtilityDesign }> = [];
	if (tiles.length === 0) return success(lines);
	for (let kind of NETWORKS) {
		let design = kind.designs[0];
		if (!networks.includes(kind.id) || design === undefined) continue;
		if (networkOn(world.data.config.settings, kind.id)) lines.push({ network: kind.id, design });
	}
	return success(lines);
}

function planTaxRate(
	world: World,
	government: Government,
	command: Extract<Command, { type: "set-tax-rate" }>,
): Result<CommandPlan, CommandRejected> {
	if (!government.powers.includes("taxation")) {
		return reject(
			"unauthorized",
			message("command.lacks-power", { government: government.id, power: "taxation" }),
		);
	}
	if (command.tax !== "property" && !Object.hasOwn(government.taxRates, command.tax)) {
		return reject("invalid-rate", message("command.unknown-tax", { tax: command.tax }));
	}
	let kinds = command.tax === "property" ? PROPERTY_BANDS : [command.tax];
	if (!kinds.every((kind) => government.levies.includes(kind))) {
		return reject(
			"not-levied",
			message("command.tax-not-levied", { government: government.id, tax: command.tax }),
		);
	}
	if (!Number.isFinite(command.rate) || command.rate < 0 || command.rate > MAX_TAX_RATE) {
		return reject("invalid-rate", message("command.tax-rate-out-of-range", { max: MAX_TAX_RATE }));
	}
	return success({
		cost: 0,
		tiles: [],
		apply: () => {
			if (command.tax === "property") {
				Object.assign(government.taxRates, propertyRatesAt(government.taxRates, command.rate));
			} else {
				government.taxRates[command.tax] = command.rate;
			}
			world.changes.push({ type: "government", government: structuredClone(government) });
		},
	});
}

/** Why a policy's parameter was refused: unknown to the policy, off its grid, or out of range. */
function parameterRefusal(definition: PolicyDefinition, problem: ParameterProblem) {
	let { parameter } = problem;
	let range = definition.parameters[parameter];
	if (range === undefined) {
		return message("command.unknown-policy-parameter", { policy: definition.id, parameter });
	}
	let { min, max, unit } = range;
	if (problem.problem === "off-step") {
		return message("command.policy-parameter-off-step", {
			policy: definition.id,
			parameter,
			min,
			step: range.step ?? 0,
			unit,
		});
	}
	return message("command.policy-parameter-out-of-range", {
		policy: definition.id,
		parameter,
		min,
		max,
		unit,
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
		return reject("unknown-policy", message("command.unknown-policy", { policy: command.policy }));
	}
	if (!government.powers.includes(definition.power)) {
		return reject(
			"unauthorized",
			message("command.lacks-power", { government: government.id, power: definition.power }),
		);
	}
	let resolved = resolveParameters(definition, command.parameters);
	if (!("parameters" in resolved)) {
		return reject("invalid-parameter", parameterRefusal(definition, resolved));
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
/** The most months one transfer agreement may run: thirty years. */
const MAX_AGREEMENT_MONTHS = 360;

/**
 * Plans a transfer proposal: the actor is the payer or the payee, the other party is a different
 * known government, and the amount and months are positive; the counterparty answers by its rule
 * when the player does not control it.
 */
function planProposal(
	world: World,
	government: Government,
	command: Extract<Command, { type: "propose-agreement" }>,
): Result<CommandPlan, CommandRejected> {
	if (command.kind === "interconnection") return planInterconnection(world, government, command);
	if (command.kind === "bulk-water") return planBulkWater(world, government, command);
	if (command.kind === "river-basin") return planBasinAgreement(world, government, command);
	let { payer, payee } = command;
	let counterparty = payer === government.id ? payee : payer;
	let amount = Number.isFinite(command.amount) ? toCentavos(command.amount) : 0;
	let valid =
		command.kind === "transfer" &&
		(payer === government.id || payee === government.id) &&
		counterparty !== government.id &&
		ownEntry(world.data.governments, counterparty) !== undefined &&
		amount > 0 &&
		Number.isSafeInteger(command.months) &&
		command.months >= 1 &&
		command.months <= MAX_AGREEMENT_MONTHS;
	if (!valid) {
		return reject(
			"invalid-agreement",
			message("command.invalid-agreement", { maxMonths: MAX_AGREEMENT_MONTHS }),
		);
	}
	return success({
		cost: 0,
		tiles: [],
		apply: () =>
			void proposeAgreement(world, government.id, counterparty, "transfer", {
				payer,
				payee,
				amount,
				months: command.months,
			}),
	});
}

/**
 * Plans a request for interconnection: to another government, for a technology the region can
 * grant, for a term within the agreements' limit.
 */
function planInterconnection(
	world: World,
	government: Government,
	command: Extract<Command, { type: "propose-agreement"; kind: "interconnection" }>,
): Result<CommandPlan, CommandRejected> {
	let { grantor, technology, months } = command;
	let valid =
		grantor !== government.id &&
		ownEntry(world.data.governments, grantor) !== undefined &&
		INTERCONNECTION_TECHNOLOGIES.includes(technology) &&
		Number.isSafeInteger(months) &&
		months >= 1 &&
		months <= MAX_AGREEMENT_MONTHS;
	if (!valid) {
		return reject(
			"invalid-agreement",
			message("command.invalid-agreement", { maxMonths: MAX_AGREEMENT_MONTHS }),
		);
	}
	let terms = { grantor, grantee: government.id, technology, months };
	return success({
		cost: 0,
		tiles: [],
		apply: () => void proposeAgreement(world, government.id, grantor, "interconnection", terms),
	});
}

/**
 * Plans asking the government above for bulk water. Refused for a government with none above
 * it, one already buying or asking, and a volume or term the seller does not offer.
 */
function planBulkWater(
	world: World,
	government: Government,
	command: Extract<Command, { type: "propose-agreement"; kind: "bulk-water" }>,
): Result<CommandPlan, CommandRejected> {
	let seller = waterSeller(world, government);
	if (seller === null) return reject("invalid-agreement", message("command.no-water-seller", {}));
	let pending = Object.values(world.data.agreements).some(
		(agreement) =>
			agreement.kind === "bulk-water" &&
			(agreement.status === "active" || agreement.status === "proposed") &&
			agreement.terms.buyer === government.id,
	);
	if (pending) return reject("invalid-agreement", message("command.buying-water", {}));
	let capacities: ReadonlyArray<number> = BULK_WATER_CAPACITIES;
	let valid =
		capacities.includes(command.capacity) &&
		Number.isSafeInteger(command.years) &&
		command.years >= 1 &&
		command.years <= BULK_WATER_MAX_YEARS;
	if (!valid) {
		return reject(
			"invalid-agreement",
			message("command.invalid-bulk-water", {
				small: BULK_WATER_CAPACITIES[0],
				large: BULK_WATER_CAPACITIES[1],
				maxYears: BULK_WATER_MAX_YEARS,
			}),
		);
	}
	let terms = {
		buyer: government.id,
		seller: seller.id,
		capacity: command.capacity,
		pricePerCubicMetre: BULK_WATER_PRICE,
		droughtCut: BULK_WATER_DROUGHT_CUT,
		years: command.years,
	};
	return success({
		cost: 0,
		tiles: [],
		apply: () => void proposeAgreement(world, government.id, seller.id, "bulk-water", terms),
	});
}

/** The most years a basin agreement's works may take. */
export const BASIN_MAX_YEARS = 10;

/**
 * Plans asking the province for a basin agreement: refused where the river comes in clean,
 * while one is already asked for or under way, or for a share or term out of range.
 */
function planBasinAgreement(
	world: World,
	government: Government,
	command: Extract<Command, { type: "propose-agreement"; kind: "river-basin" }>,
): Result<CommandPlan, CommandRejected> {
	let province = waterSeller(world, government);
	let cost = basinWorksCost(world);
	if (province === null || cost <= 0) {
		return reject("invalid-agreement", message("command.no-upstream-towns", {}));
	}
	let pending = Object.values(world.data.agreements).some(
		(agreement) =>
			agreement.kind === "river-basin" &&
			(agreement.status === "active" || agreement.status === "proposed"),
	);
	if (pending) return reject("invalid-agreement", message("command.basin-under-way", {}));
	let valid =
		Number.isFinite(command.share) &&
		command.share > 0 &&
		command.share <= 1 &&
		Number.isSafeInteger(command.years) &&
		command.years >= 1 &&
		command.years <= BASIN_MAX_YEARS;
	if (!valid) {
		return reject(
			"invalid-agreement",
			message("command.invalid-basin", { maxYears: BASIN_MAX_YEARS }),
		);
	}
	let terms = {
		province: province.id,
		city: government.id,
		cost: toCentavos(cost),
		share: command.share,
		years: command.years,
	};
	return success({
		cost: 0,
		tiles: [],
		apply: () => void proposeAgreement(world, government.id, province.id, "river-basin", terms),
	});
}

/**
 * Plans turning waste on in a game that plays without it, or asking the region back to collect
 * a city whose agreement ended; refused while the region already collects.
 */
function planWasteStart(
	world: World,
	government: Government,
): Result<CommandPlan, CommandRejected> {
	if (!government.powers.includes("urban-services")) {
		return reject(
			"unauthorized",
			message("command.lacks-power", { government: government.id, power: "urban-services" }),
		);
	}
	if (world.data.config.settings.waste === "collected") {
		if (activeAgreement(world, government.id, "waste-collection") !== undefined) {
			return reject("invalid-parameter", message("command.waste-already-collected", {}));
		}
		return success({ cost: 0, tiles: [], apply: () => askRegionForWaste(world) });
	}
	return success({
		cost: 0,
		tiles: [],
		apply: () => {
			world.data.config.settings = { ...world.data.config.settings, waste: "collected" };
			world.changes.push({ type: "settings", settings: world.data.config.settings });
			beginWaste(world);
		},
	});
}

/**
 * Plans taking up sanitation in a game that plays without it, as a save from before sewers does:
 * the city's homes drain to cesspits from then on, and for `SANITATION_GRACE` no lot waits for a
 * sewer and no overflow calls for extra care, so the city has a year to lay its first sewers.
 */
function planSanitationStart(
	world: World,
	government: Government,
): Result<CommandPlan, CommandRejected> {
	if (!government.powers.includes("infrastructure")) {
		return reject(
			"unauthorized",
			message("command.lacks-power", { government: government.id, power: "infrastructure" }),
		);
	}
	if (sanitationModelled(world)) {
		return reject("invalid-parameter", message("command.sanitation-already-on", {}));
	}
	return success({
		cost: 0,
		tiles: [],
		apply: () => {
			world.data.config.settings = { ...world.data.config.settings, sanitation: "modelled" };
			world.data.sanitationGrace = world.data.time + SANITATION_GRACE;
			world.changes.push({ type: "settings", settings: world.data.config.settings });
		},
	});
}

/**
 * Plans dredging a span of the river: paid at once, at `DREDGE_COST_PER_REACH` a stretch, and
 * done after `DREDGE_DAYS`, when each stretch's bed loses `DREDGE_SHARE` of what lies on it.
 * Refused in a game that keeps no river quality, or on a span already being dredged.
 */
function planDredging(
	world: World,
	government: Government,
	command: Extract<Command, { type: "dredge-river" }>,
): Result<CommandPlan, CommandRejected> {
	if (!government.powers.includes("infrastructure")) {
		return reject(
			"unauthorized",
			message("command.lacks-power", { government: government.id, power: "infrastructure" }),
		);
	}
	let span = dredgeSpan(world, command.from, command.to);
	if (span === null) return reject("invalid-parameter", message("command.no-river", {}));
	let busy = (world.data.riverDredging ?? []).some(
		(dredge) => dredge.from <= span.to && dredge.to >= span.from,
	);
	if (busy) return reject("invalid-parameter", message("command.dredging-under-way", {}));
	let cost = toCentavos((span.to - span.from + 1) * DREDGE_COST_PER_REACH);
	let funds = checkFunds(world, government, cost);
	if (isFailure(funds)) return funds;
	return success({
		cost,
		tiles: [],
		apply: () => {
			world.transfer(government.account, world.data.city.external, cost, "dredging");
			let done = world.data.time + DREDGE_DAYS * DAY;
			let dredge = { from: span.from, to: span.to, done };
			world.data.riverDredging = [...(world.data.riverDredging ?? []), dredge];
			reportDredging(world);
		},
	});
}

/**
 * Plans a stage of canal: earthworks, lined banks and the province's permit paid at once, the
 * water in from the day it is dug. Refused where it crosses a street, a building or land the
 * actor does not govern, naming the first, or where neither end reaches water.
 */
function planCanalStage(
	world: World,
	government: Government,
	command: Extract<Command, { type: "dig-canal" }>,
): Result<CommandPlan, CommandRejected> {
	if (!GRADING_POWERS.some((power) => government.powers.includes(power))) {
		return reject("unauthorized", message("command.cannot-grade", { government: government.id }));
	}
	let verdicts = new Map<string, boolean>();
	let governed = (tile: Point) => {
		let territory = territoryAt(world, tile);
		let verdict = verdicts.get(territory) ?? governs(world, government, territory);
		verdicts.set(territory, verdict);
		return verdict;
	};
	let planned = planCanal(world, command.path, command.width, governed);
	if ("refusal" in planned) return canalRefused(planned.refusal);
	let { tiles, price, ...canal } = planned.plan;
	let cost = toCentavos(price);
	let funds = checkFunds(world, government, cost);
	if (isFailure(funds)) return funds;
	return success({
		cost,
		tiles,
		canal,
		apply: () => {
			world.transfer(government.account, world.data.city.external, cost, "earthworks");
			digCanal(world, planned.plan);
		},
	});
}

/** The rejection a canal refusal reads as, naming the street, building or tile in the way. */
function canalRefused(refusal: CanalRefusal): Result<CommandPlan, CommandRejected> {
	if (!("tile" in refusal)) {
		if (refusal.reason === "out-of-map") {
			return reject("out-of-bounds", message("command.out-of-map", {}));
		}
		if (refusal.reason === "nothing-to-dig") {
			return reject("nothing-to-shape", message("command.canal-nothing-to-dig", {}));
		}
		if (refusal.reason === "no-water") {
			return reject("invalid-area", message("command.canal-no-water", {}));
		}
		return reject("invalid-area", message("command.canal-too-short", {}));
	}
	let { x, y } = refusal.tile;
	if (refusal.reason === "street") {
		let street = refusal.street;
		return reject("occupied", message("command.canal-crosses-street", { street, x, y }));
	}
	if (refusal.reason === "building") {
		let building = refusal.building;
		return reject("occupied", message("command.canal-crosses-building", { building, x, y }));
	}
	return reject("outside-jurisdiction", message("command.canal-outside", { x, y }));
}

/** Finds the agreement a command names, refusing one that does not exist. */
function findAgreement(
	world: World,
	government: Government,
	id: string,
): Result<Agreement, CommandRejected> {
	let agreement = ownEntry(world.data.agreements, id);
	if (agreement === undefined) {
		return reject(
			"unknown-agreement",
			message("command.unknown-agreement", { government: government.id, agreement: id }),
		);
	}
	return success(agreement);
}

/** Plans an answer to a proposal, which only its counterparty may give while it is proposed. */
function planResponse(
	world: World,
	government: Government,
	command: Extract<Command, { type: "respond-agreement" }>,
): Result<CommandPlan, CommandRejected> {
	let found = findAgreement(world, government, command.agreement);
	if (isFailure(found)) return found;
	let agreement = found.data;
	if (agreement.counterparty !== government.id || agreement.status !== "proposed") {
		return reject(
			"not-a-party",
			message("command.not-awaiting-answer", {
				government: government.id,
				agreement: agreement.id,
			}),
		);
	}
	if (agreement.kind === "firm-request" && command.accept) {
		return planRequestedSite(world, government, agreement, command.site);
	}
	return success({
		cost: 0,
		tiles: [],
		apply: () => {
			answer(world, agreement, { by: government.id, accepted: command.accept, reason: "player" });
			world.changes.push({ type: "agreement", agreement: structuredClone(agreement) });
		},
	});
}

/**
 * Plans accepting a firm's request on `site`: the footprint must suit the building as one the
 * city places itself would, and the firm raises it there at its own cost, owned by the city's
 * businesses.
 */
function planRequestedSite(
	world: World,
	government: Government,
	agreement: AgreementOf<"firm-request">,
	site: Point | undefined,
): Result<CommandPlan, CommandRejected> {
	let type = ownEntry(world.content.buildings, agreement.terms.building);
	if (type === undefined) {
		return reject(
			"unknown-building-type",
			message("command.unknown-building-type", { building: agreement.terms.building }),
		);
	}
	if (site === undefined) {
		return reject(
			"invalid-agreement",
			message("command.request-needs-site", { building: type.id }),
		);
	}
	let footprint = { x: site.x, y: site.y, width: type.width, height: type.height };
	let placed = checkSite(world, government, footprint, type.site);
	if (isFailure(placed)) return placed;
	let construction = constructionFigures(type, world.data.config.settings, world.data.time, []);
	let technology = construction?.technology ?? [];
	return success({
		cost: 0,
		tiles: [...rectTiles(footprint)],
		apply: () => {
			agreement.terms.site = footprint;
			startConstruction(world, type, footprint, world.data.city.businesses, technology);
			answer(world, agreement, { by: government.id, accepted: true, reason: "player" });
			world.changes.push({ type: "agreement", agreement: structuredClone(agreement) });
		},
	});
}

/** Plans ending an active agreement, which either party may do. */
function planTermination(
	world: World,
	government: Government,
	command: Extract<Command, { type: "terminate-agreement" }>,
): Result<CommandPlan, CommandRejected> {
	let found = findAgreement(world, government, command.agreement);
	if (isFailure(found)) return found;
	let agreement = found.data;
	let party = agreement.proposer === government.id || agreement.counterparty === government.id;
	if (!party || agreement.status !== "active") {
		return reject(
			"not-a-party",
			message("command.not-in-force", { government: government.id, agreement: agreement.id }),
		);
	}
	return success({ cost: 0, tiles: [], apply: () => terminateAgreement(world, agreement) });
}

/**
 * Vetoes an opposition bill the actor's chamber passed and that has not yet taken effect; the
 * chamber votes to override it at its next session.
 */
function planVeto(
	world: World,
	government: Government,
	command: Extract<Command, { type: "veto-bill" }>,
): Result<CommandPlan, CommandRejected> {
	let bill = ownEntry(world.data.bills, command.bill);
	let chamber = bill === undefined ? undefined : world.data.chambers[bill.chamber];
	let vetoable =
		bill !== undefined &&
		bill.sponsor !== undefined &&
		bill.status === "passed" &&
		bill.enactedAt === undefined &&
		bill.demand?.buildsAt === undefined &&
		chamber?.government === government.id;
	if (bill === undefined || !vetoable) {
		return reject(
			"not-vetoable",
			message("command.not-vetoable", { government: government.id, bill: command.bill }),
		);
	}
	return success({
		cost: 0,
		tiles: [],
		apply: () => {
			bill.status = "vetoed";
			bill.vetoedAt = world.data.time;
			bill.overrideVotesAt = bill.enactsAt ?? world.data.time;
			delete bill.enactsAt;
			world.changes.push({ type: "bill", bill: structuredClone(bill) });
		},
	});
}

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
			message("command.invalid-loan-terms", {
				minMonths: TERM_LIMITS.min,
				maxMonths: TERM_LIMITS.max,
			}),
		);
	}
	if (inArrears(world.data, government.id)) {
		return reject("in-arrears", message("command.in-arrears", { government: government.id }));
	}
	let { guarantee } = command;
	if (
		guarantee === "shared-revenue" &&
		!receivesSharing(world.data.revenueSharing, government.id)
	) {
		return reject(
			"invalid-loan",
			message("command.no-shared-revenue", { government: government.id }),
		);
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
		return reject(
			"unknown-loan",
			message("command.unknown-loan", { government: government.id, loan: command.loan }),
		);
	}
	let amount = Number.isFinite(command.amount) ? toCentavos(command.amount) : 0;
	if (amount <= 0) return reject("invalid-loan", message("command.repay-positive", {}));
	if (world.balance(government.account) <= 0) {
		return reject(
			"insufficient-funds",
			message("command.nothing-to-repay", { government: government.id }),
		);
	}
	return success({ cost: 0, tiles: [], apply: () => void prepay(world, loan, amount) });
}

/**
 * Moves a provider between public and private operation. Only its regulator may; the provider's
 * buildings change owner with it, so wages and upkeep follow whoever runs it.
 */
/** The longest neighbourhood name a player may give, in characters. */
const MAX_NAME_LENGTH = 40;

/**
 * Plans renaming a neighbourhood, which needs urban planning powers. The name is trimmed, at
 * most `MAX_NAME_LENGTH` characters, and held by no other neighbourhood in any letter case.
 */
/** What sewering the streets that lack one would lay and cost. */
export interface SewerOffer {
	/** In metres of sewer: the streets', and the run joining them to the sewers already laid. */
	length: number;
	/** In whole centavos. */
	cost: number;
	/**
	 * Whether a road joins these streets to the sewers already laid; refused while none does, and
	 * then `length` and `cost` are its own streets', before an outfall as well.
	 */
	joined: boolean;
	/** Lots developers passed over today for want of a sewer here. */
	waiting: number;
	/**
	 * Homes here lower than the asking government's lowest outfall, whose sewage would back up
	 * on a sewer until a lift station pumps it; absent when none is, or without an outfall.
	 */
	below?: number;
}

/** One sewage treatment work a city could build, with its whole price. */
export interface WorksOption {
	building: string;
	/** Where it would stand, and how far that is from the outfall, in metres. */
	site: Point;
	distance: number;
	/** m³ a day it treats. */
	capacity: number;
	/**
	 * Whole centavos: building it, the land under it, the sewer main laid to it from the
	 * network, and the three together, which is what placing it at `site` with its connection costs.
	 */
	construction: number;
	land: number;
	main: number;
	cost: number;
	/** Whole centavos a month in upkeep and wages, and `cost` plus ten years of them. */
	monthly: number;
	tenYears: number;
}

/** What a lift station for one neighbourhood's homes backing up below their outfall would cost. */
export interface LiftOffer {
	/** Homes, and the residents in them, whose sewage backs up today. */
	homes: number;
	people: number;
	/**
	 * The nearest spot to its lowest such home where a lift station stands beside the same sewer;
	 * placing `liftStation` there takes the offer. Null when none within reach does.
	 */
	site: Point | null;
	/** Whole centavos placing it there costs; the station's own price when there is no site. */
	cost: number;
}

/** Each neighbourhood's offer to sewer its streets, and the whole city's. */
export interface SewerOffers {
	/** By neighbourhood id, for every neighbourhood with a street that lacks a sewer. */
	neighbourhoods: Record<string, SewerOffer>;
	/** Every street in the city's limits that lacks one, named neighbourhood or not. */
	city: SewerOffer;
	/**
	 * By neighbourhood id, "" for unnamed land, for every one with homes backing up below its
	 * outfall; absent while none does.
	 */
	lifts?: Record<string, LiftOffer>;
	/**
	 * Every sewage treatment work the government could add, each priced on a site beside its
	 * lowest outfall and on sites about 1 and 2 km from it, with land and sewer main, so near and
	 * far works compare at their whole price; absent without an outfall.
	 */
	works?: WorksOption[];
	/**
	 * Whether the asking government has an outfall, built or under way; without one every offer
	 * is refused with `no-outfall`.
	 */
	outfall: boolean;
}

/**
 * The offers to `actor` to sewer the streets that lack one, priced as `sewer-neighbourhood`
 * charges them; nothing to offer in a game without sanitation.
 */
export function sewerOffers(world: World, actor: string): SewerOffers {
	let account = world.data.governments[actor]?.account;
	let outfall = account !== undefined && laysSewers(world, account);
	let offers: SewerOffers = {
		neighbourhoods: {},
		city: { length: 0, cost: 0, joined: true, waiting: 0 },
		outfall,
	};
	let design = networkKind("sewer").designs[0];
	if (!sanitationModelled(world) || design === undefined) return offers;
	let tileSize = world.data.config.tileSizeMeters;
	let price = roadPrice(world, design.costPerMeter);
	let streets = unseweredStreets(world);
	let joins = sewerJoins(world, streets);
	let waiting = waitingForSewers(world);
	let below =
		account === undefined
			? new Map<string, number>()
			: homesBelow(world, lowestOutfallLevel(world, account));
	let offer = (
		tiles: ReadonlyArray<Point>,
		joined: boolean,
		lots: number,
		low: number,
	): SewerOffer => ({
		length: tiles.length * tileSize,
		cost: toCentavos(tiles.length * price),
		joined,
		waiting: lots,
		...(low > 0 ? { below: low } : {}),
	});
	for (let [neighbourhood, own] of streets) {
		if (neighbourhood === "") continue;
		let tiles = sewerRun(streets, joins, neighbourhood);
		let lots = waiting.get(neighbourhood) ?? 0;
		let low = below.get(neighbourhood) ?? 0;
		offers.neighbourhoods[neighbourhood] = offer(tiles ?? own, tiles !== null, lots, low);
	}
	let all = [...waiting.values()].reduce((sum, lots) => sum + lots, 0);
	let lowAll = [...streets.keys()].reduce((sum, id) => sum + (below.get(id) ?? 0), 0);
	offers.city = offer(sewerRun(streets, joins, undefined) ?? [], true, all, lowAll);
	let government = world.data.governments[actor];
	let works = government === undefined ? [] : worksOptions(world, government);
	if (works.length > 0) offers.works = works;
	let lifts = government === undefined ? {} : liftOffers(world, government);
	if (Object.keys(lifts).length > 0) offers.lifts = lifts;
	return offers;
}

/** Metres from the outfall at which the works offer prices a site, beside it first. */
const WORKS_SITE_METRES = [0, 1_000, 2_000];

/** How far, in tiles, the works offer looks round each distance for a site that takes them. */
const WORKS_SITE_TILES = 25;

/**
 * The treatment works on offer, each priced for its building, ground, land and sewer main as
 * `place-building` with its connection charges them, whatever the treasury holds, on the site
 * nearest each of `WORKS_SITE_METRES` from the lowest outfall, heading away from the homes;
 * a site no sewer can reach offers nothing.
 */
function worksOptions(world: World, government: Government): WorksOption[] {
	let outfall = world
		.buildings()
		.filter((building) => building.owner === government.account)
		.filter((building) => world.content.buildings[building.type]?.outfall === true)
		.sort((a, b) => elevationAt(world, a) - elevationAt(world, b) || compareIds(a.id, b.id))[0];
	if (outfall === undefined) return [];
	let types = Object.values(world.content.buildings).filter(
		(type) =>
			(type.capabilities.wastewaterTreatment ?? 0) > 0 &&
			type.outfall !== true &&
			type.developer === "government",
	);
	let largest = [...types].sort((a, b) => b.width * b.height - a.width * a.height)[0];
	if (largest === undefined) return [];
	let tileSize = world.data.config.tileSizeMeters;
	let heading = awayFromHomes(world, outfall);
	let rates = wageRates(world);
	let options: WorksOption[] = [];
	for (let metres of WORKS_SITE_METRES) {
		let site = iife(() => {
			let turns = [heading, { x: -heading.y, y: heading.x }, { x: heading.y, y: -heading.x }];
			for (let way of [...turns, { x: -heading.x, y: -heading.y }]) {
				let target = {
					x: Math.round(outfall.x + (way.x * metres) / tileSize),
					y: Math.round(outfall.y + (way.y * metres) / tileSize),
				};
				let found = worksSiteNear(world, government, largest, target);
				if (found !== null) return found;
			}
			return null;
		});
		if (site === null) continue;
		let distance = Math.round(Math.hypot(site.x - outfall.x, site.y - outfall.y) * tileSize);
		for (let type of types) {
			let footprint = { ...site, width: type.width, height: type.height };
			let figures = constructionFigures(type, world.data.config.settings, world.data.time);
			if (figures === null) continue;
			let construction = toCentavos(
				figures.figures.constructionCost + foundationCost(world, footprint, type.site),
			);
			let land = toCentavos(landCharge(world, type, footprint));
			let joining = planConnection(world, type, footprint);
			if (joining === null) continue;
			let main = joining?.offer.cost ?? 0;
			let running = runningCost(world, type.id, rates);
			let monthly = toCentavos((running?.upkeep ?? 0) + (running?.wages ?? 0));
			let cost = construction + land + main;
			options.push({
				building: type.id,
				site,
				distance,
				capacity: type.capabilities.wastewaterTreatment ?? 0,
				construction,
				land,
				main,
				cost,
				monthly,
				tenYears: cost + monthly * 120,
			});
		}
	}
	return options;
}

/**
 * The unit step from the centre of the city's homes towards `from` and beyond, along which works
 * move away from the homes they would smell to; due west with nobody living in the city.
 */
function awayFromHomes(world: World, from: Point): Point {
	let homes = world.buildings().filter((building) => building.residents > 0);
	if (homes.length === 0) return { x: -1, y: 0 };
	let x = homes.reduce((sum, home) => sum + home.x, 0) / homes.length;
	let y = homes.reduce((sum, home) => sum + home.y, 0) / homes.length;
	let length = Math.hypot(from.x - x, from.y - y);
	return length === 0 ? { x: -1, y: 0 } : { x: (from.x - x) / length, y: (from.y - y) / length };
}

/** The spot nearest `at` where `type`'s site rules hold, within `WORKS_SITE_TILES`; null when none do. */
export function worksSiteNear(
	world: World,
	government: Government,
	type: BuildingType,
	at: Point,
): Point | null {
	let offsets: Point[] = [];
	for (let dy = -WORKS_SITE_TILES; dy <= WORKS_SITE_TILES; dy++) {
		for (let dx = -WORKS_SITE_TILES; dx <= WORKS_SITE_TILES; dx++) offsets.push({ x: dx, y: dy });
	}
	offsets.sort((a, b) => a.x ** 2 + a.y ** 2 - (b.x ** 2 + b.y ** 2) || a.y - b.y || a.x - b.x);
	for (let offset of offsets) {
		let footprint = {
			x: at.x + offset.x,
			y: at.y + offset.y,
			width: type.width,
			height: type.height,
		};
		if (isFailure(checkSite(world, government, footprint, type.site))) continue;
		return { x: footprint.x, y: footprint.y };
	}
	return null;
}

/** How far, in tiles, a lift offer looks from the lowest backed-up home for a site. */
const LIFT_SITE_TILES = 8;

/** A lift station's offer for each neighbourhood whose homes back up below their outfall. */
function liftOffers(world: World, government: Government): Record<string, LiftOffer> {
	let offers: Record<string, LiftOffer> = {};
	let type = world.content.buildings.liftStation;
	if (type === undefined) return offers;
	let sewers = world.utilityNetwork("sewer");
	for (let [id, backed] of backedUpHomes(world)) {
		let network = sewers.accessOf(backed.lowest);
		let site = liftSiteNear(world, government, type, network, backed.lowest);
		let fallback = toCentavos(type.constructionCost);
		let cost = iife(() => {
			if (site === null) return fallback;
			let plan = planPlacement(world, government, {
				type: "place-building",
				actor: government.id,
				building: type.id,
				...site,
				connect: true,
			});
			return isFailure(plan) ? fallback : plan.data.cost;
		});
		offers[id] = { homes: backed.homes, people: backed.people, site, cost };
	}
	return offers;
}

/**
 * The spot nearest `home` where a lift station's site rules hold and its edge touches the sewer
 * network `network`; null when no spot within `LIFT_SITE_TILES` does.
 */
function liftSiteNear(
	world: World,
	government: Government,
	type: BuildingType,
	network: number | null,
	home: Rect,
): Point | null {
	if (network === null) return null;
	let sewers = world.utilityNetwork("sewer");
	let offsets: Point[] = [];
	for (let dy = -LIFT_SITE_TILES; dy <= LIFT_SITE_TILES; dy++) {
		for (let dx = -LIFT_SITE_TILES; dx <= LIFT_SITE_TILES; dx++) offsets.push({ x: dx, y: dy });
	}
	offsets.sort((a, b) => a.x ** 2 + a.y ** 2 - (b.x ** 2 + b.y ** 2) || a.y - b.y || a.x - b.x);
	for (let offset of offsets) {
		let footprint = {
			x: home.x + offset.x,
			y: home.y + offset.y,
			width: type.width,
			height: type.height,
		};
		if (sewers.accessOf(footprint) !== network) continue;
		if (isFailure(checkSite(world, government, footprint, type.site))) continue;
		return { x: footprint.x, y: footprint.y };
	}
	return null;
}

/**
 * The sewer `wanted` lays: its streets and the run joining them to the sewers already laid, or
 * null when no road joins them; with no neighbourhood, every street and every run that joins.
 */
function sewerRun(
	streets: ReadonlyMap<string, ReadonlyArray<Point>>,
	joins: ReadonlyMap<string, ReadonlyArray<Point> | null>,
	wanted: string | undefined,
): Point[] | null {
	if (wanted !== undefined) {
		let join = joins.get(wanted);
		if (join === null || join === undefined) return null;
		return [...(streets.get(wanted) ?? []), ...join];
	}
	let laid = new Map<string, Point>();
	for (let [group, tiles] of streets) {
		for (let tile of [...tiles, ...(joins.get(group) ?? [])]) laid.set(`${tile.x},${tile.y}`, tile);
	}
	return [...laid.values()];
}

/** Lots developers passed over today for want of a sewer, by neighbourhood id, over every zone. */
function waitingForSewers(world: World): Map<string, number> {
	let waiting = new Map<string, number>();
	for (let report of world.diagnostics.development) {
		for (let [id, lots] of Object.entries(report.sewer?.waiting ?? {})) {
			waiting.set(id, (waiting.get(id) ?? 0) + lots);
		}
	}
	return waiting;
}

/**
 * Plans sewering a neighbourhood's streets: refused in a game without sanitation, before the
 * actor has an outfall for the sewers to drain to, and where every street already has one.
 */
function planSewering(
	world: World,
	government: Government,
	command: Extract<Command, { type: "sewer-neighbourhood" }>,
): Result<CommandPlan, CommandRejected> {
	if (!government.powers.includes("infrastructure")) {
		return reject(
			"unauthorized",
			message("command.lacks-power", { government: government.id, power: "infrastructure" }),
		);
	}
	if (!sanitationModelled(world)) {
		return reject("sanitation-off", message("command.sanitation-off", {}));
	}
	let wanted = command.neighbourhood;
	if (
		wanted !== undefined &&
		!world.data.neighbourhoods.some((neighbourhood) => neighbourhood.id === wanted)
	) {
		return reject(
			"unknown-neighbourhood",
			message("command.unknown-neighbourhood", { neighbourhood: wanted }),
		);
	}
	if (!laysSewers(world, government.account)) {
		return reject("no-outfall", message("command.no-outfall", {}));
	}
	let streets = unseweredStreets(world);
	if (wanted === undefined ? streets.size === 0 : !streets.has(wanted)) {
		return reject("nothing-to-sewer", message("command.nothing-to-sewer", {}));
	}
	let tiles = sewerRun(streets, sewerJoins(world, streets), wanted);
	if (tiles === null) return reject("no-connection", message("command.sewer-unjoined", {}));
	let design = networkKind("sewer").designs[0];
	if (design === undefined) return unknownNetwork("sewer");
	let cost = toCentavos(tiles.length * roadPrice(world, design.costPerMeter));
	let funds = checkWorkFunds(world, government, cost, command.funding);
	if (isFailure(funds)) return funds;
	let chosen = design.id;
	return success({
		cost: funds.data.own,
		tiles,
		apply: () => {
			payWork(world, government, cost, funds.data.contributions);
			world.setUtilities("sewer", tiles, chosen, government.id);
		},
	});
}

function planRename(
	world: World,
	government: Government,
	command: Extract<Command, { type: "rename-neighbourhood" }>,
): Result<CommandPlan, CommandRejected> {
	if (!government.powers.includes("urban-planning")) {
		return reject(
			"unauthorized",
			message("command.lacks-power", { government: government.id, power: "urban-planning" }),
		);
	}
	let neighbourhood = world.data.neighbourhoods.find(({ id }) => id === command.neighbourhood);
	if (neighbourhood === undefined) {
		return reject(
			"unknown-neighbourhood",
			message("command.unknown-neighbourhood", { neighbourhood: command.neighbourhood }),
		);
	}
	let name = typeof command.name === "string" ? command.name.trim() : "";
	if (
		name.length === 0 ||
		name.length > MAX_NAME_LENGTH ||
		!nameIsFree(world, name, neighbourhood.id)
	) {
		return reject(
			"invalid-name",
			message("command.invalid-neighbourhood-name", { maxLength: MAX_NAME_LENGTH }),
		);
	}
	return success({
		cost: 0,
		tiles: [],
		apply: () => {
			neighbourhood.name = name;
			neighbourhood.namedBy = "player";
			reportNeighbourhood(world, neighbourhood, "renamed");
		},
	});
}

function planContract(
	world: World,
	government: Government,
	command: Extract<Command, { type: "contract-provider" }>,
): Result<CommandPlan, CommandRejected> {
	let provider = ownEntry(world.data.providers, command.provider);
	if (provider === undefined || provider.regulator !== government.id) {
		return reject(
			"unknown-provider",
			message("command.unknown-provider", {
				government: government.id,
				provider: command.provider,
			}),
		);
	}
	let account = command.operator === "private" ? world.data.city.businesses : government.account;
	return success({
		cost: 0,
		tiles: [],
		apply: () => {
			provider.operator = command.operator;
			provider.account = account;
			for (let id of provider.buildings) {
				let building = world.data.buildings[id];
				if (building === undefined) continue;
				building.owner = account;
				world.touchBuilding(building);
			}
			world.changes.push({ type: "provider", provider: structuredClone(provider) });
		},
	});
}

/** Takes the actor's policy for a mechanism out of force, so any outer government's applies. */
function planRepeal(
	world: World,
	government: Government,
	command: Extract<Command, { type: "repeal-policy" }>,
): Result<CommandPlan, CommandRejected> {
	if (!Object.hasOwn(government.policies, command.key)) {
		return reject(
			"no-policy",
			message("command.no-policy-in-force", { government: government.id, key: command.key }),
		);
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
		return reject("unauthorized", message("command.cannot-grade", { government: government.id }));
	}
	let { elevationStep, tileSizeMeters, prices } = world.data.config;
	let level = levelFor(command.elevation, elevationStep);
	let height = level * elevationStep;
	let highest = MAX_ELEVATION_LEVEL * elevationStep;
	if (!Number.isFinite(command.elevation)) {
		return reject("elevation-out-of-range", message("command.height-not-a-number", {}));
	}
	if (command.elevation < SEA_LEVEL) {
		return reject(
			"elevation-out-of-range",
			message("command.height-below-sea", { height: command.elevation, lowest: SEA_LEVEL }),
			{ measured: command.elevation, allowed: SEA_LEVEL, unit: "m" },
		);
	}
	if (command.elevation > highest) {
		return reject(
			"elevation-out-of-range",
			message("command.height-above-map", { height: command.elevation, highest }),
			{ measured: command.elevation, allowed: highest, unit: "m" },
		);
	}
	if (command.area.width < 1 || command.area.height < 1) {
		return reject("invalid-area", message("command.empty-area", {}));
	}
	let inside = checkJurisdiction(world, government, command.area);
	if (isFailure(inside)) return inside;
	let tileArea = tileSizeMeters ** 2;
	let price = 0;
	let tiles: Point[] = [];
	for (let tile of rectTiles(command.area)) {
		if (world.layers.transport.get(tile) !== ROAD.none || world.buildingAt(tile) !== undefined) {
			return reject("occupied", message("command.grade-occupied", { x: tile.x, y: tile.y }));
		}
		let current = elevationAt(world, tile);
		if (isWater(world, tile)) {
			if (height <= current) {
				return reject(
					"elevation-out-of-range",
					message("command.fill-under-water", { height, x: tile.x, y: tile.y, surface: current }),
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
				payForBuilding(world, government.account, world.data.city.external, cost, "earthworks");
			for (let tile of tiles) {
				if (height > elevationAt(world, tile) || isWater(world, tile)) {
					world.setTile("soil", tile, SOIL.madeGround);
				}
				world.setTile("terrain", tile, TERRAIN.grass);
				world.setTile("elevation", tile, level);
				world.setTile("vegetation", tile, VEGETATION.none);
			}
			settleWalls(world, tiles);
		},
	});
}

/**
 * Shapes ground: levels, raises, lowers or flattens an area, leaving what stands on it, water
 * and land the actor does not govern at their height and ramping the rest to meet them, and
 * grades a slope round it. Refused when no tile of the area could move.
 */
function planShaping(
	world: World,
	government: Government,
	command: Extract<Command, { type: "shape-ground" }>,
): Result<CommandPlan, CommandRejected> {
	if (!GRADING_POWERS.some((power) => government.powers.includes(power))) {
		return reject("unauthorized", message("command.cannot-grade", { government: government.id }));
	}
	if (command.area.width < 1 || command.area.height < 1) {
		return reject("invalid-area", message("command.empty-area", {}));
	}
	if (!rectInside(world.bounds, command.area)) {
		return reject("out-of-bounds", message("command.out-of-map", {}));
	}
	let elevation = command.elevation ?? 0;
	if (command.mode === "level") {
		let highest = MAX_ELEVATION_LEVEL * world.data.config.elevationStep;
		if (command.elevation === undefined || !Number.isFinite(elevation)) {
			return reject("elevation-out-of-range", message("command.height-not-a-number", {}));
		}
		if (elevation < SEA_LEVEL || elevation > highest) {
			return reject(
				"elevation-out-of-range",
				message("command.height-above-map", { height: elevation, highest }),
				{ measured: elevation, allowed: elevation < SEA_LEVEL ? SEA_LEVEL : highest, unit: "m" },
			);
		}
	}
	let verdicts = new Map<string, boolean>();
	let governed = (tile: Point) => {
		let territory = territoryAt(world, tile);
		let verdict = verdicts.get(territory) ?? governs(world, government, territory);
		verdicts.set(territory, verdict);
		return verdict;
	};
	let edge: ShapeEdge = command.edge === "wall" ? "wall" : "slope";
	let plan = planShape(world, command.area, command.mode, elevation, governed, edge);
	let moved = plan.changes.some(
		({ tile }) =>
			tile.x >= command.area.x &&
			tile.y >= command.area.y &&
			tile.x < command.area.x + command.area.width &&
			tile.y < command.area.y + command.area.height,
	);
	if (!moved) {
		let first = plan.blocked[0];
		if (first === undefined)
			return reject("nothing-to-shape", message("command.already-level", {}));
		return reject(
			"occupied",
			message("command.shape-blocked", { x: first.x, y: first.y, count: plan.blocked.length }),
		);
	}
	let cost = toCentavos(plan.price);
	let { changes, slope, blocked, cut, fill, reclaimed, relaid, wall } = plan;
	let tiles = movedTiles(world, changes);
	let shape: ShapeSummary = { slope, ...tiles, blocked, cut, fill, reclaimed, relaid };
	if (edge === "wall") shape.wall = wall;
	let funds = checkFunds(world, government, cost);
	if (isFailure(funds)) {
		let { code, reason, detail } = funds.error;
		return failure(new CommandRejected(code, reason, detail, undefined, shape));
	}
	return success({
		cost,
		tiles: changes.map(({ tile }) => tile),
		shape,
		apply: () => {
			if (cost > 0)
				world.transfer(government.account, world.data.city.external, cost, "earthworks");
			let step = world.data.config.elevationStep;
			for (let { tile, level } of changes) {
				if (level * step > elevationAt(world, tile) || isWater(world, tile)) {
					world.setTile("soil", tile, SOIL.madeGround);
				}
				world.setTile("terrain", tile, TERRAIN.grass);
				world.setTile("elevation", tile, level);
				world.setTile("vegetation", tile, VEGETATION.none);
			}
			settleWalls(
				world,
				changes.map(({ tile }) => tile),
			);
			if (edge === "wall") buildWalls(world, command.area);
		},
	});
}

/**
 * Surveys `area` for deposits at a price per hectare, revealing every deposit lying under any of
 * its tiles; ground with nothing under it costs the same, since finding nothing is an answer.
 */
function planSurvey(
	world: World,
	government: Government,
	command: Extract<Command, { type: "survey" }>,
): Result<CommandPlan, CommandRejected> {
	if (!GRADING_POWERS.some((power) => government.powers.includes(power))) {
		return reject("unauthorized", message("command.cannot-survey", { government: government.id }));
	}
	if (command.area.width < 1 || command.area.height < 1) {
		return reject("invalid-area", message("command.empty-area", {}));
	}
	let inside = checkJurisdiction(world, government, command.area);
	if (isFailure(inside)) return inside;
	let hectares =
		(command.area.width * command.area.height * world.data.config.tileSizeMeters ** 2) / 10_000;
	let cost = toCentavos(hectares * SURVEY_PRICE_PER_HECTARE);
	let funds = checkFunds(world, government, cost);
	if (isFailure(funds)) return funds;

	return success({
		cost,
		tiles: [...rectTiles(command.area)],
		apply: () => {
			payForBuilding(world, government.account, world.data.city.external, cost, "survey");
			world.data.deposits = survey(world.data.deposits, command.area);
			let discovery = world.data.config.settings.resourceDiscovery;
			world.changes.push({
				type: "deposits",
				deposits: structuredClone(visibleDeposits(world.data.deposits, discovery)),
			});
		},
	});
}

/**
 * Whether an extractor's footprint lies over a deposit of its resource that the game has
 * revealed; any other type passes.
 */
export function checkDeposit(
	world: World,
	type: BuildingType,
	footprint: Rect,
): Result<true, CommandRejected> {
	if (type.extracts === undefined) return success(true);
	let { resource } = type.extracts;
	let visible = visibleDeposits(world.data.deposits, world.data.config.settings.resourceDiscovery);
	let found = depositsUnder(visible, footprint).some((deposit) => deposit.resource === resource);
	if (found) return success(true);
	return reject("no-deposit", message("command.no-deposit", { building: type.id, resource }));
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
 * The extra cost, in currency units, of the deep foundations a building with `site`'s load needs
 * where the weakest soil under `footprint` cannot bear it; nothing for a type with no load.
 */
export function foundationCost(world: World, footprint: Rect, site?: SiteRequirements): number {
	let load = site?.load ?? 0;
	if (load === 0) return 0;
	let codes = [...rectTiles(footprint)].map((tile) => world.layers.soil.get(tile));
	let area = footprint.width * footprint.height * world.data.config.tileSizeMeters ** 2;
	return foundationSurcharge(load, codes, area);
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
	crossing = false,
): Result<true, CommandRejected> {
	if (!rectInside(world.bounds, footprint)) {
		return reject("out-of-bounds", message("command.out-of-map", {}));
	}
	if (government !== null) {
		let inside = checkJurisdiction(world, government, footprint, crossing);
		if (isFailure(inside)) return inside;
	}
	for (let tile of rectTiles(footprint)) {
		if (world.layers.terrain.get(tile) === TERRAIN.water) {
			return reject(
				"unbuildable-terrain",
				message("command.water-on-site", { x: tile.x, y: tile.y }),
			);
		}
		if (world.layers.transport.get(tile) !== ROAD.none) {
			return reject("occupied", message("command.road-on-site", { x: tile.x, y: tile.y }));
		}
		if (world.hasLine(tile)) {
			return reject("occupied", message("command.line-on-site", { x: tile.x, y: tile.y }));
		}
	}
	if (!world.isFree(footprint)) return reject("occupied", message("command.building-on-site", {}));
	return site === undefined ? success(true) : checkGround(world, footprint, site);
}

/** Whether the ground under and beside `footprint` meets every requirement `site` names. */
export function checkGround(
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
			message("command.ground-too-low", { lowest: low, minimum: site.minElevation }),
			{ measured: low, allowed: site.minElevation, unit: "m" },
		);
	}
	if (site.maxElevation !== undefined && high > site.maxElevation) {
		return reject(
			"elevation-out-of-range",
			message("command.ground-too-high", { highest: high, maximum: site.maxElevation }),
			{ measured: high, allowed: site.maxElevation, unit: "m" },
		);
	}
	if (site.maxSlope !== undefined && high - low > site.maxSlope) {
		return reject(
			"uneven-ground",
			message("command.ground-too-steep", { fall: high - low, maximum: site.maxSlope }),
			{ measured: high - low, allowed: site.maxSlope, unit: "m" },
		);
	}
	let beside = rectEdgeNeighbors(footprint);
	if (site.coastal === true && !beside.some((tile) => isSea(world, tile))) {
		return reject("needs-coast", message("command.needs-coast", {}));
	}
	if (site.waterside === true && !beside.some((tile) => isWater(world, tile))) {
		return reject("needs-water", message("command.needs-water", {}));
	}
	if (site.load !== undefined) {
		let limit = carryingLimit([...rectTiles(footprint)].map((tile) => world.layers.soil.get(tile)));
		if (site.load > limit) {
			return reject("soft-ground", message("command.ground-too-soft", { load: site.load, limit }));
		}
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
				message("command.road-too-steep", { rise, allowed, x: to.x, y: to.y }),
				{ measured: rise, allowed, unit: "m", at: to },
			);
		}
	}
	return success(true);
}

/**
 * The tiles of `area` outside the government's jurisdiction, which only a network `crossing` the
 * land may use, paying a right of way; any other work there is refused, and a city told that the
 * land lies beyond its limits.
 */
function checkJurisdiction(
	world: World,
	government: Government,
	area: Rect,
	crossing = false,
): Result<Point[], CommandRejected> {
	if (!rectInside(world.bounds, area))
		return reject("out-of-bounds", message("command.out-of-map", {}));
	let verdicts = new Map<string, boolean>();
	let crossed: Point[] = [];
	for (let tile of rectTiles(area)) {
		let territory = territoryAt(world, tile);
		let governed = verdicts.get(territory) ?? governs(world, government, territory);
		verdicts.set(territory, governed);
		if (governed) continue;
		if (crossing) {
			crossed.push(tile);
			continue;
		}
		if (hasLimits(world) && governs(world, government, world.municipality)) {
			return reject("outside-limits", message("command.outside-limits", { x: tile.x, y: tile.y }));
		}
		return reject(
			"outside-jurisdiction",
			message("command.outside-jurisdiction", { government: government.id }),
		);
	}
	return success(crossed);
}

/** A network's right of way, in centavos per land holder's account, and their total. */
interface CrossingCharges {
	payments: Array<{ account: string; amount: number }>;
	total: number;
}

/**
 * What a network on `tiles` owes the holders of land it crosses outside the government's
 * jurisdiction, refused when the government cannot pay it beside the work's own `cost`.
 */
function crossingCharges(
	world: World,
	government: Government,
	tiles: Iterable<Point>,
	cost: number,
): Result<CrossingCharges, CommandRejected> {
	let payments: CrossingCharges["payments"] = [];
	for (let [holder, pesos] of rightOfWay(world, government, tiles)) {
		let account = world.data.governments[holder]?.account;
		if (account !== undefined) payments.push({ account, amount: toCentavos(pesos) });
	}
	let total = payments.reduce((sum, payment) => sum + payment.amount, 0);
	if (total === 0) return success({ payments, total });
	let funds = checkFunds(world, government, cost + total);
	if (isFailure(funds)) return funds;
	return success({ payments, total });
}

/** A plan's right of way, reported only when it crosses land outside the actor's jurisdiction. */
function rightOfWayOf(charges: CrossingCharges): { rightOfWay?: number } {
	return charges.total === 0 ? {} : { rightOfWay: charges.total };
}

/**
 * Buys a parcel the province offers: the price goes to the province at once, and the land joins
 * the city's territory, so the city may zone and build on it from the next command.
 */
function planLandPurchase(
	world: World,
	government: Government,
	command: Extract<Command, { type: "buy-land" }>,
): Result<CommandPlan, CommandRejected> {
	if (!government.powers.includes("urban-planning")) {
		return reject(
			"unauthorized",
			message("command.lacks-power", { government: government.id, power: "urban-planning" }),
		);
	}
	let parcel = parcelOnOffer(world, government, command.parcel);
	let limits = world.data.limits;
	let seller = parcel === undefined ? undefined : world.data.governments[parcel.seller];
	if (parcel === undefined || limits === undefined || seller === undefined) {
		return reject("not-on-offer", message("command.not-on-offer", { parcel: command.parcel }));
	}
	let months = command.months ?? 1;
	if (!Number.isSafeInteger(months) || months < 1 || months > MAX_AGREEMENT_MONTHS) {
		return reject(
			"invalid-agreement",
			message("command.invalid-agreement", { maxMonths: MAX_AGREEMENT_MONTHS }),
		);
	}
	let plan = landPlan(world.data, government.id, parcel.price, months);
	let first = plan.instalment;
	let funds = checkFunds(world, government, first);
	if (isFailure(funds)) return funds;
	let { width } = world.data.config;
	let tiles = parcel.tiles.map((index) => ({ x: index % width, y: Math.floor(index / width) }));
	let terms = {
		from: seller.id,
		to: government.id,
		territory: parcel.territory,
		tiles: parcel.tiles,
		price: parcel.price,
		asking: parcel.price,
		months,
		...(months > 1 ? { rate: plan.rate, instalment: plan.instalment } : {}),
	};
	return success({
		cost: first,
		tiles,
		apply: () => void proposeAgreement(world, government.id, seller.id, "cession", terms),
	});
}

/** Pays each land holder its right of way. */
function payRightOfWay(world: World, government: Government, charges: CrossingCharges) {
	for (let payment of charges.payments) {
		world.transfer(government.account, payment.account, payment.amount, "right-of-way");
	}
}

/**
 * Whether every position the command names is a whole tile, and a zoned area a whole number of
 * tiles: a fractional coordinate names no tile, and a road drawn from one would never arrive.
 */
function checkPositions(command: Command): Result<true, CommandRejected> {
	if (
		command.type === "zone" ||
		command.type === "grade" ||
		command.type === "shape-ground" ||
		command.type === "plat" ||
		command.type === "survey" ||
		command.type === "set-density" ||
		command.type === "build-reservoir"
	) {
		let { x, y, width, height } = command.area;
		if ([x, y, width, height].every(Number.isInteger)) return success(true);
		return reject("invalid-area", message("command.area-not-whole-tiles", {}));
	}
	let points: Point[] = [];
	if (command.type === "build-road" || command.type === "build-line") {
		points = [command.from, command.to];
	} else if ("x" in command) points = [{ x: command.x, y: command.y }];
	for (let point of points) {
		if (!Number.isInteger(point.x) || !Number.isInteger(point.y)) {
			return reject("out-of-bounds", message("command.not-a-tile", {}));
		}
	}
	return success(true);
}

/** The entry `record` holds under `key` itself, never one inherited from `Object.prototype`. */
function ownEntry<Value>(record: Readonly<Record<string, Value>>, key: string): Value | undefined {
	return Object.hasOwn(record, key) ? record[key] : undefined;
}

/** What each funder puts toward a work, in whole centavos, and the part left to the actor. */
interface WorkFunds {
	contributions: { account: string; amount: number }[];
	own: number;
}

/**
 * Whether a work of `cost` is paid for: every funder agrees to its share and holds it, and the
 * actor's account covers the rest. A share is rounded down, so the actor pays any odd centavo.
 */
function checkWorkFunds(
	world: World,
	government: Government,
	cost: number,
	funding: ReadonlyArray<Funding> = [],
): Result<WorkFunds, CommandRejected> {
	let total = funding.reduce((sum, funder) => sum + funder.share, 0);
	let funders = new Set(funding.map((funder) => funder.government));
	let valid =
		total < 1 &&
		funders.size === funding.length &&
		!funders.has(government.id) &&
		funding.every((funder) => funder.share > 0 && funder.share < 1);
	if (!valid) return reject("invalid-funding", message("command.invalid-funding", {}));
	let contributions: WorkFunds["contributions"] = [];
	for (let share of funding) {
		let funder = ownEntry(world.data.governments, share.government);
		if (funder === undefined) {
			return reject("unknown-actor", message("command.unknown-actor", { actor: share.government }));
		}
		let amount = Math.floor(cost * share.share);
		let agreed = checkFunderAgrees(world, funder, amount);
		if (isFailure(agreed)) return agreed;
		contributions.push({ account: funder.account, amount });
	}
	let own = cost - contributions.reduce((sum, contribution) => sum + contribution.amount, 0);
	let funds = checkFunds(world, government, own);
	if (isFailure(funds)) return funds;
	return success({ contributions, own });
}

/**
 * Whether `funder` puts `amount` toward a work. A government the player controls pays what its
 * treasury holds. A simulated one pays out of its running surplus: it agrees when a year of
 * that surplus covers the amount and it is in no fiscal emergency. A national treasury funds
 * cities through its grants and transfers, so it agrees to no single work.
 */
function checkFunderAgrees(
	world: World,
	funder: Government,
	amount: number,
): Result<true, CommandRejected> {
	let unbounded = world.data.accounts[funder.account]?.unbounded !== false;
	let controlled = controlledGovernments(world.data).includes(funder.id);
	if (unbounded) {
		if (controlled) return success(true);
		return reject("unfunded-share", message("command.funder-national", { government: funder.id }));
	}
	let balance = world.balance(funder.account);
	if (balance < amount) {
		return reject(
			"unfunded-share",
			message("command.funder-cannot-pay", { government: funder.id, balance, amount }),
			{ measured: balance, allowed: amount, unit: "centavos" },
		);
	}
	if (controlled) return success(true);
	let fiscal = fiscalState(world, funder.id);
	let surplus = Math.max(0, fiscal?.net ?? 0) * RECOVERY_MONTHS;
	if (fiscal?.emergency !== false || surplus < amount) {
		return reject(
			"unfunded-share",
			message("command.funder-no-surplus", { government: funder.id, amount, surplus }),
			{ measured: surplus, allowed: amount, unit: "centavos" },
		);
	}
	return success(true);
}

/** Pays for a work: each funder's share reaches the actor, which pays the builders in full. */
function payWork(
	world: World,
	government: Government,
	cost: number,
	contributions: WorkFunds["contributions"],
): void {
	for (let contribution of contributions) {
		world.transfer(contribution.account, government.account, contribution.amount, "co-funding");
	}
	payForBuilding(world, government.account, world.data.city.external, cost, "construction");
}

/** Whether the government's account covers `cost`, in whole centavos. */
function checkFunds(
	world: World,
	government: Government,
	cost: number,
): Result<true, CommandRejected> {
	let balance = buildingFunds(world, government.account);
	if (balance < cost) {
		return reject(
			"insufficient-funds",
			message("command.insufficient-funds", { government: government.id, balance, cost }),
			{ measured: balance, allowed: cost, unit: "centavos" },
		);
	}
	return success(true);
}

/** A rejection as a failed result. */
function reject(code: RejectionCode, reason: Message, detail?: RejectionDetail) {
	return failure(new CommandRejected(code, reason, detail));
}

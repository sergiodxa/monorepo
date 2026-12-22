/**
 * The land owner: the one place parcels and their leases are created, renewed and ended. The
 * nation holds the land and sets the terms from the game's settings, so a developer leases a
 * site before it builds, and the land's premiums and ground rents reach the nation's treasury.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

import type { Zone } from "./catalog";
import type { Point, Rect } from "./geometry";
import type { LeaseUse } from "./leases";
import type { LotPattern } from "./parcels";
import type { Owner } from "./system";
import type { WorldState } from "./types";
import type { World } from "./world";

import { annuityFactor, monthlyRate } from "./appraisal";
import { MONTH } from "./calendar";
import { premiumAccountFor } from "./capital-fund";
import { ROAD, ZONE } from "./catalog";
import { rectContains, rectTiles } from "./geometry";
import { groundRent, leasePolicyOf, leaseTerm, renewalDecision, renewalPremium } from "./leases";
import { lotPatternInTiles, platBlock, subtractRect } from "./parcels";

/** A lease on a parcel: who holds it, from when, until when, and the premium it paid. */
export interface Lease {
	holder: string;
	startsAt: number;
	/** The minute it ends, or null for land sold freehold, which never returns. */
	expiresAt: number | null;
	/** The premium for the current term, in centavos; renewals and ground rent follow it. */
	premium: number;
	/** What the holder pays each month toward the premium, in centavos; 0 once paid up front. */
	instalment: number;
}

/** A rectangle of land the nation leases out for one use. */
export interface Parcel extends Rect {
	id: string;
	use: LeaseUse;
	/** The lease in force, or null when the land is back with the government. */
	lease: Lease | null;
}

/** Why a lease could not be granted. */
export class LandRejected extends Error {
	override name = "LandRejected";
	constructor(
		public code: "occupied-parcel" | "insufficient-funds" | "unknown-account",
		message: string,
	) {
		super(message);
	}
}

/** What happened to an expired lease at its month's close. */
export interface LeaseOutcome {
	parcel: string;
	holder: string;
	/** Renewed for another term, or the cause it returned to the government. */
	result: "renewed" | "policy-reverts" | "planned-work" | "reserved" | "use-not-permitted";
}

/** What the land owner is asked to do. */
export type LandRequest =
	/**
	 * Leases `footprint` to `holder` for `use` as a new parcel, for a `premium` in centavos paid to
	 * the nation as the game's settings say: up front, or in monthly instalments over the term.
	 * A footprint that overlaps a leased parcel is refused.
	 */
	| { kind: "lease-site"; footprint: Rect; use: LeaseUse; holder: string; premium: number }
	/** Collects the month's ground rent, then renews or ends every lease that has expired. */
	| { kind: "close-month" };

/** The parcel a lease created, the outcomes of a month's close, or why a lease was refused. */
export type LandAnswer = Result<Parcel | LeaseOutcome[], LandRejected>;

/** The yearly rate land is valued and its premium spread at: what money earns elsewhere. */
export const LAND_DISCOUNT_RATE = 0.08;

/**
 * The monthly instalment that pays `premium` over `months` at the land rate, or the perpetual
 * interest on it when the land never returns.
 */
export function instalmentFor(premium: number, months: number | null): number {
	let rate = monthlyRate(LAND_DISCOUNT_RATE);
	if (premium <= 0) return 0;
	if (months === null) return Math.round(premium * rate);
	return Math.round(premium / annuityFactor(rate, months));
}

/** The zone each lease use is permitted on. */
const ZONE_FOR_USE: Readonly<Record<LeaseUse, Zone>> = {
	residential: ZONE.residential,
	commercial: ZONE.commercial,
	industrial: ZONE.industrial,
	mixed: ZONE.mixed,
};

/** Leases land to developers and closes the leases' months. */
export const land: Owner<LandRequest, LandAnswer> = {
	name: "land",
	owns: ["parcels", "nextId", "buildings.*.owner"],
	resolve(world, request) {
		if (request.kind === "lease-site") return leaseSite(world, request);
		return success(closeMonth(world));
	},
};

/** The world's parcels, none in a save from before land was leased. */
export function parcelsOf(state: Pick<WorldState, "parcels">): Record<string, Parcel> {
	return state.parcels ?? {};
}

/**
 * The account of the government that holds the land: the one whose jurisdiction has no parent,
 * the nation, or the player's own when the world has no nation above it.
 */
export function landAccount(
	state: Pick<WorldState, "governments" | "territories" | "player" | "city">,
): string {
	for (let government of Object.values(state.governments)) {
		if (state.territories[government.jurisdiction]?.parent === null) return government.account;
	}
	return state.governments[state.player.government]?.account ?? state.city.external;
}

/** Grants a new parcel's lease once its premium is paid. */
function leaseSite(
	world: World,
	request: Extract<LandRequest, { kind: "lease-site" }>,
): LandAnswer {
	let state = world.data;
	if (state.accounts[request.holder] === undefined) {
		return failure(new LandRejected("unknown-account", `No account ${request.holder} exists`));
	}
	let lots: Parcel[] = [];
	for (let parcel of Object.values(parcelsOf(state))) {
		if (!overlaps(parcel, request.footprint)) continue;
		if (parcel.lease !== null) {
			return failure(new LandRejected("occupied-parcel", `${parcel.id} is already leased`));
		}
		lots.push(parcel);
	}
	let premium = Math.max(0, Math.round(request.premium));
	let upfront = paysUpfront(state);
	if (upfront && world.balance(request.holder) < premium) {
		return failure(
			new LandRejected("insufficient-funds", `${request.holder} cannot pay the premium`),
		);
	}
	if (upfront) {
		world.transfer(
			request.holder,
			premiumAccountFor(world, landAccount(state)),
			premium,
			"lease-premium",
		);
	}
	let policy = leasePolicyOf(state.config.settings);
	let freehold = state.config.settings.landTenure === "freehold";
	let months = freehold ? null : leaseTerm(policy, request.use) / MONTH;
	let parcel: Parcel = {
		id: world.nextId("p"),
		...pick(request.footprint),
		use: request.use,
		lease: {
			holder: request.holder,
			startsAt: state.time,
			expiresAt: freehold ? null : state.time + leaseTerm(policy, request.use),
			premium,
			instalment: upfront ? 0 : instalmentFor(premium, months),
		},
	};
	let parcels = carve(world, lots, request.footprint);
	parcels[parcel.id] = parcel;
	world.changes.push({ type: "parcel", parcel: structuredClone(parcel) });
	return success(parcel);
}

/**
 * Charges each lease its ground rent and premium instalment, then settles every lease past its
 * term: renewed for the premium the settings ask, which a holder short of funds pays as far as
 * it can, or returned to the government with the buildings on it.
 */
function closeMonth(world: World): LeaseOutcome[] {
	let state = world.data;
	let policy = leasePolicyOf(state.config.settings);
	let lessor = landAccount(state);
	let outcomes: LeaseOutcome[] = [];
	for (let parcel of Object.values(parcelsOf(state))) {
		let lease = parcel.lease;
		if (lease === null) continue;
		let rent = Math.round(groundRent(policy, lease.premium));
		if (rent > 0) world.transfer(lease.holder, lessor, rent, "ground-rent");
		if (lease.instalment > 0) {
			world.transfer(
				lease.holder,
				premiumAccountFor(world, lessor),
				lease.instalment,
				"lease-premium",
			);
		}
		if (lease.expiresAt === null || lease.expiresAt > state.time) continue;
		let decision = renewalDecision(policy, {
			usePermitted: zonedFor(world, parcel),
			reserved: false,
			plannedWork: false,
		});
		if (decision.renew) {
			let premium = Math.round(renewalPremium(policy, lease.premium));
			let upfront = paysUpfront(state);
			if (upfront)
				world.transfer(lease.holder, premiumAccountFor(world, lessor), premium, "lease-renewal");
			let term = leaseTerm(policy, parcel.use);
			parcel.lease = {
				...lease,
				startsAt: lease.expiresAt,
				expiresAt: lease.expiresAt + term,
				instalment: upfront ? 0 : instalmentFor(premium, term / MONTH),
			};
			world.changes.push({ type: "parcel", parcel: structuredClone(parcel) });
			outcomes.push({ parcel: parcel.id, holder: lease.holder, result: "renewed" });
			continue;
		}
		parcel.lease = null;
		for (let building of world.buildings()) {
			if (building.owner !== lease.holder || !overlaps(parcel, building)) continue;
			building.owner = lessor;
			world.touchBuilding(building);
		}
		world.changes.push({ type: "parcel", parcel: structuredClone(parcel) });
		outcomes.push({ parcel: parcel.id, holder: lease.holder, result: decision.cause });
	}
	return outcomes;
}

/** Whether premiums are paid in full when a lease starts; saves from before the setting pay monthly. */
function paysUpfront(state: Pick<WorldState, "config">): boolean {
	return state.config.settings.premiumPayment === "upfront";
}

/** Whether every tile of the parcel is still zoned for its use. */
function zonedFor(world: World, parcel: Parcel): boolean {
	let zone = ZONE_FOR_USE[parcel.use];
	for (let tile of rectTiles(parcel)) if (world.layers.zoning.get(tile) !== zone) return false;
	return true;
}

/** Whether two rectangles share a tile. */
/** Lot sizes zoning plats in metres, frontage along the street by depth back from it. */
export const LOT_PATTERNS: Readonly<Record<LeaseUse, LotPattern>> = {
	residential: { frontage: 20, depth: 30 },
	mixed: { frontage: 20, depth: 30 },
	commercial: { frontage: 20, depth: 30 },
	industrial: { frontage: 40, depth: 40 },
};

/**
 * Plats `area` as `zone`: unleased lots overlapping it are removed, then the area is cut into
 * lots by `pattern` in metres, the zone's own by default, running back from the streets beside
 * it. A lot that would overlap a leased parcel, a road or water is left unplatted, and so is
 * everything when the zone is none.
 */
export function platZoned(world: World, area: Rect, zone: Zone, pattern?: LotPattern) {
	let state = world.data;
	let parcels = { ...parcelsOf(state) };
	for (let parcel of Object.values(parcels)) {
		if (parcel.lease !== null || !overlaps(parcel, area)) continue;
		delete parcels[parcel.id];
		world.changes.push({ type: "parcel-removed", id: parcel.id });
	}
	let use = USE_FOR_ZONE[zone];
	if (use !== null) {
		let tiles = lotPatternInTiles(pattern ?? LOT_PATTERNS[use], state.config.tileSizeMeters);
		let isRoad = (point: Point) =>
			rectContains(world.bounds, point) && world.layers.transport.get(point) !== ROAD.none;
		for (let lot of platBlock(area, tiles, isRoad)) {
			if (!platable(world, parcels, lot, zone)) continue;
			let parcel: Parcel = { id: world.nextId("p"), ...lot, use, lease: null };
			parcels[parcel.id] = parcel;
			world.changes.push({ type: "parcel", parcel: structuredClone(parcel) });
		}
	}
	state.parcels = parcels;
}

/** Whether every tile of `lot` is zoned `zone`, free of roads and water, and of other parcels. */
function platable(world: World, parcels: Record<string, Parcel>, lot: Rect, zone: Zone): boolean {
	if (Object.values(parcels).some((parcel) => overlaps(parcel, lot))) return false;
	for (let tile of rectTiles(lot)) {
		if (world.layers.zoning.get(tile) !== zone) return false;
		if (world.layers.transport.get(tile) !== ROAD.none) return false;
	}
	return true;
}

/**
 * Takes a new lease's footprint out of the unleased lots it overlaps, keeping what is left of
 * each as new unleased lots, so parcels never overlap. Edits the world's parcels in place and
 * answers them, so a lease costs the lots it touches rather than a copy of every parcel.
 */
function carve(world: World, lots: ReadonlyArray<Parcel>, footprint: Rect): Record<string, Parcel> {
	world.data.parcels ??= {};
	let parcels = world.data.parcels;
	for (let lot of lots) {
		delete parcels[lot.id];
		world.changes.push({ type: "parcel-removed", id: lot.id });
		for (let piece of subtractRect(lot, footprint)) {
			let rest: Parcel = { id: world.nextId("p"), ...piece, use: lot.use, lease: null };
			parcels[rest.id] = rest;
			world.changes.push({ type: "parcel", parcel: structuredClone(rest) });
		}
	}
	return parcels;
}

/** The lease use each zone permits, none for unzoned land. */
const USE_FOR_ZONE: Readonly<Record<Zone, LeaseUse | null>> = {
	[ZONE.none]: null,
	[ZONE.residential]: "residential",
	[ZONE.commercial]: "commercial",
	[ZONE.industrial]: "industrial",
	[ZONE.mixed]: "mixed",
};

function overlaps(a: Rect, b: Rect): boolean {
	return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

/** A rectangle's own fields, so a footprint carries nothing else into a parcel. */
function pick(rect: Rect): Rect {
	return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
}

/**
 * The kinds of care a health building gives, each a capacity a module provides: primary visits
 * at health posts and centres, emergencies, diagnostics, hospital beds, operations and intensive
 * care. Residents' episodes by service add up to a month's need of each kind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CareService } from "./care";
import type { Capabilities } from "./catalog";
import type { AgeBand } from "./demography";
import type { Stats } from "./types";
import type { World } from "./world";

import { CARE_SERVICE_ORDER, CARE_SERVICES, careNeedByBand } from "./care";
import { AGE_BANDS } from "./demography";

/** A kind of care one module type provides, and the unit its capacity counts. */
export type CareKind =
	| "primary"
	| "emergency"
	| "diagnostics"
	| "inpatient"
	| "surgery"
	| "intensive";

/** Every kind in the order systems walk them, so draws and reports are deterministic. */
export const CARE_KINDS: ReadonlyArray<CareKind> = [
	"primary",
	"emergency",
	"diagnostics",
	"inpatient",
	"surgery",
	"intensive",
];

/** The capability that holds a building's monthly capacity of each kind. */
export const CARE_CAPABILITY: Readonly<Record<CareKind, keyof Capabilities>> = {
	primary: "primaryCare",
	emergency: "emergencyCare",
	diagnostics: "diagnostics",
	inpatient: "beds",
	surgery: "operations",
	intensive: "intensiveCare",
};

/** Bed-days a delivery occupies, which is how births reach the wards. */
export const BED_DAYS_PER_DELIVERY = 3;

/**
 * How many units of a kind one episode of each service takes. Medicines are dispensed at the
 * visit that prescribes them, so they take no capacity of their own.
 */
const UNITS: Readonly<Record<CareService, readonly [CareKind, number] | null>> = {
	consultation: ["primary", 1],
	prenatal: ["primary", 1],
	rehabilitation: ["primary", 1],
	procedure: ["primary", 1],
	medicine: null,
	diagnostic: ["diagnostics", 1],
	emergency: ["emergency", 1],
	"bed-day": ["inpatient", 1],
	maternity: ["inpatient", BED_DAYS_PER_DELIVERY],
	surgery: ["surgery", 1],
	"intensive-care": ["intensive", 1],
};

/** The kind of care a service is given in; medicines come with the primary visit that prescribes them. */
export function kindOfService(service: CareService): CareKind {
	return UNITS[service]?.[0] ?? "primary";
}

/** A month's units of every kind, and the urgent ones among them. */
export interface KindNeed {
	need: Record<CareKind, number>;
	urgent: Record<CareKind, number>;
}

/** Zero of every kind. */
export function noKinds(): Record<CareKind, number> {
	return { primary: 0, emergency: 0, diagnostics: 0, inpatient: 0, surgery: 0, intensive: 0 };
}

/**
 * A month's units of each kind the cohorts need, from their yearly episodes; a kind's urgent
 * units are the time-sensitive share of the services it serves.
 */
export function monthlyNeedByKind(
	cohorts: ReadonlyArray<number>,
	bands: ReadonlyArray<AgeBand> = AGE_BANDS,
): KindNeed {
	let yearly = careNeedByBand(cohorts, bands);
	let need = noKinds();
	let urgent = noKinds();
	for (let service of CARE_SERVICE_ORDER) {
		let units = UNITS[service];
		if (units === null) continue;
		let [kind, perEpisode] = units;
		let episodes = yearly[service].reduce((sum, count) => sum + count, 0) / 12;
		need[kind] += episodes * perEpisode;
		urgent[kind] += episodes * perEpisode * CARE_SERVICES[service].urgentShare;
	}
	return { need, urgent };
}

/** A building's monthly capacity of each kind at full staffing. */
export function careCapacities(capabilities: Capabilities): Record<CareKind, number> {
	let capacity = noKinds();
	for (let kind of CARE_KINDS) capacity[kind] = capabilities[CARE_CAPABILITY[kind]] ?? 0;
	return capacity;
}

/** Whether a building gives care of any kind. */
export function givesCare(capabilities: Capabilities): boolean {
	return CARE_KINDS.some((kind) => (capabilities[CARE_CAPABILITY[kind]] ?? 0) > 0);
}

/**
 * What one unit of each kind is worth against a primary visit, from the regulated charges: an
 * aggregate weighted this way treats a missing bed-day as weightier than a missing check-up.
 */
export const KIND_WEIGHT: Readonly<Record<CareKind, number>> = {
	primary: 1,
	emergency: 7.5,
	diagnostics: 2.25,
	inpatient: 11.25,
	surgery: 125,
	intensive: 55,
};

/**
 * The fewest staff a health building keeps, as a share of its full complement: below it, care
 * given no longer lowers its payroll, so a half-empty module costs about half, never nothing.
 */
export const MIN_STAFFING_SHARE = 0.4;

/** How much care given elsewhere counts towards a city's access to care, against care at home. */
export const REFERRAL_ACCESS = 0.5;

/** The share of its staff a health building keeps, following yesterday's load. */
export function staffingShare(world: World, building: { id: string }): number {
	let load = world.data.stats.healthcare.load?.[building.id] ?? 1;
	return Math.max(MIN_STAFFING_SHARE, Math.min(1, load));
}

/**
 * The share of their care need residents get: care at home in full and care elsewhere in the
 * province at `REFERRAL_ACCESS`, so a town that sends its patients away is served, but less well.
 */
export function careAccess(care: Stats["healthcare"]): number {
	if (care.demand <= 0) return 1;
	return Math.min(1, (care.treated + (care.referred ?? 0) * REFERRAL_ACCESS) / care.demand);
}

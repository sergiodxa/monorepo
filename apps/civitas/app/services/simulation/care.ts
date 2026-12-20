/**
 * Healthcare need as care episodes by service and age: a table of yearly episodes per
 * resident by age range, births that bring prenatal and maternity care, and seeded monthly
 * draws. Providers serve these episodes, so an ageing city needs more care for the same size.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Random } from "@sdxc/random";

import type { AgeBand } from "./demography";

import { AGE_BANDS, stochasticRound } from "./demography";

/** A kind of care a provider offers and a patient needs. */
export type CareService =
	| "consultation"
	| "diagnostic"
	| "medicine"
	| "procedure"
	| "bed-day"
	| "surgery"
	| "intensive-care"
	| "emergency"
	| "prenatal"
	| "maternity"
	| "rehabilitation";

/** How a service is needed, and how much of it cannot wait. */
export interface CareServiceDefinition {
	id: CareService;
	name: string;
	/**
	 * Share of episodes that are time-sensitive: treated at once or not at all, never queued
	 * and never conditioned on payment.
	 */
	urgentShare: number;
	/** Episodes per birth, for care that follows pregnancies rather than residents' ages. */
	perBirth?: number;
}

/** Yearly episodes per resident for ages from `from` up to, not including, `to`. */
export interface NeedRange {
	from: number;
	to: number;
	perYear: number;
}

/**
 * Prenatal visits per birth: coverage begins at conception, so each expected birth brings
 * this many consultations to its mother's band.
 */
export const PRENATAL_VISITS_PER_BIRTH = 8;

/** Every care service, keyed by its stable id. */
export const CARE_SERVICES: Readonly<Record<CareService, CareServiceDefinition>> = {
	consultation: { id: "consultation", name: "Consultations", urgentShare: 0 },
	diagnostic: { id: "diagnostic", name: "Diagnostics", urgentShare: 0 },
	medicine: { id: "medicine", name: "Medicines dispensed", urgentShare: 0 },
	procedure: { id: "procedure", name: "Outpatient procedures", urgentShare: 0 },
	"bed-day": { id: "bed-day", name: "Hospital bed-days", urgentShare: 0.4 },
	surgery: { id: "surgery", name: "Operations", urgentShare: 0.3 },
	"intensive-care": { id: "intensive-care", name: "Intensive-care days", urgentShare: 1 },
	emergency: { id: "emergency", name: "Emergencies", urgentShare: 1 },
	prenatal: {
		id: "prenatal",
		name: "Prenatal visits",
		urgentShare: 0,
		perBirth: PRENATAL_VISITS_PER_BIRTH,
	},
	maternity: { id: "maternity", name: "Deliveries", urgentShare: 1, perBirth: 1 },
	rehabilitation: { id: "rehabilitation", name: "Rehabilitation sessions", urgentShare: 0 },
};

/** The order every loop over services follows, so draws from one stream are deterministic. */
export const CARE_SERVICE_ORDER: ReadonlyArray<CareService> = Object.keys(
	CARE_SERVICES,
) as CareService[];

/**
 * Yearly episodes per resident by age, for services that follow age. Illustrative figures,
 * shaped like OECD utilisation (many visits in infancy and old age, hospital use rising
 * steeply after 65), to be calibrated by headless experiments; services that follow births
 * have no ranges.
 */
export const CARE_NEED: Readonly<Record<CareService, ReadonlyArray<NeedRange>>> = {
	consultation: ranges([0, 6], [5, 2.5], [45, 4], [65, 7], [80, 10]),
	diagnostic: ranges([0, 0.8], [15, 1.2], [45, 2.5], [65, 4], [80, 5]),
	medicine: ranges([0, 2], [15, 3], [45, 8], [65, 18], [80, 25]),
	procedure: ranges([0, 0.05], [15, 0.08], [45, 0.15], [65, 0.25]),
	"bed-day": ranges([0, 0.4], [5, 0.1], [15, 0.3], [45, 0.6], [65, 1.8], [80, 4]),
	surgery: ranges([0, 0.02], [15, 0.05], [45, 0.09], [65, 0.15], [80, 0.12]),
	"intensive-care": ranges([0, 0.03], [5, 0.01], [45, 0.04], [65, 0.1], [80, 0.15]),
	emergency: ranges([0, 0.4], [5, 0.2], [15, 0.3], [65, 0.5], [80, 0.9]),
	prenatal: [],
	maternity: [],
	rehabilitation: ranges([0, 0.2], [45, 0.6], [65, 1.5], [80, 2]),
};

/** Expected episodes per year (or per month) by service, then by age band. */
export type CareNeed = Record<CareService, number[]>;

/**
 * Yearly episodes of `service` per resident of `band`: the table averaged year by year over
 * the band's ages, so any band layout reads the same table. An open-ended band takes the rate
 * at its lower age. Services that follow births answer 0.
 */
export function needPerResident(service: CareService, band: AgeBand): number {
	let table = CARE_NEED[service];
	if (!Number.isFinite(band.to)) return rateAt(table, band.from);
	let years = band.to - band.from;
	if (years <= 0) return 0;
	let total = 0;
	for (let range of table) {
		let overlap = Math.min(range.to, band.to) - Math.max(range.from, band.from);
		if (overlap > 0) total += overlap * range.perYear;
	}
	return total / years;
}

/**
 * Expected yearly episodes of every service for each band of `cohorts`. Care that follows
 * births is booked to the mothers' bands, from each band's fertility.
 */
export function careNeedByBand(
	cohorts: ReadonlyArray<number>,
	bands: ReadonlyArray<AgeBand> = AGE_BANDS,
): CareNeed {
	let need = {} as CareNeed;
	for (let service of CARE_SERVICE_ORDER) {
		let perBirth = CARE_SERVICES[service].perBirth;
		need[service] = bands.map((band, index) => {
			let residents = cohorts[index] ?? 0;
			if (perBirth !== undefined) return residents * band.fertility * perBirth;
			return residents * needPerResident(service, band);
		});
	}
	return need;
}

/** Episodes that cannot wait, summed over services, by band. */
export function urgentNeed(need: CareNeed): number[] {
	let bands = need.consultation.length;
	let urgent = Array.from({ length: bands }, () => 0);
	for (let service of CARE_SERVICE_ORDER) {
		let share = CARE_SERVICES[service].urgentShare;
		for (let band = 0; band < bands; band++) {
			urgent[band] = (urgent[band] ?? 0) + (need[service][band] ?? 0) * share;
		}
	}
	return urgent;
}

/** Every band's episodes of one service added together. */
export function totalNeed(byBand: ReadonlyArray<number>): number {
	return byBand.reduce((sum, count) => sum + count, 0);
}

/**
 * Whole episodes for one month from a yearly need, each band and service rounded
 * stochastically from `random` in a fixed order, so a seed reproduces them and the long-run
 * mean is a twelfth of the year's need.
 */
export function monthlyEpisodes(need: CareNeed, random: Random): CareNeed {
	let episodes = {} as CareNeed;
	for (let service of CARE_SERVICE_ORDER) {
		episodes[service] = need[service].map((yearly) => stochasticRound(yearly / 12, random));
	}
	return episodes;
}

/** Contiguous ranges from `[from, perYear]` steps, the last one open-ended. */
function ranges(...steps: ReadonlyArray<readonly [number, number]>): NeedRange[] {
	return steps.map(([from, perYear], index) => ({
		from,
		to: steps[index + 1]?.[0] ?? Infinity,
		perYear,
	}));
}

/** The rate of the range holding `age`, or 0 outside the table. */
function rateAt(table: ReadonlyArray<NeedRange>, age: number): number {
	return table.find((range) => age >= range.from && age < range.to)?.perYear ?? 0;
}

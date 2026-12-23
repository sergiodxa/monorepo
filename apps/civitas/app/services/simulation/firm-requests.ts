/**
 * Firms asking the city for a site: once a city is large and well-off enough to keep one going,
 * a firm offers to raise a building at its own cost, and the player picks where or says no. Each
 * request is an agreement, so the city's list of agreements shows it, its answer and its end.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AgreementOf } from "./agreements";
import type { Rect } from "./geometry";
import type { World } from "./world";

import { proposeAgreement } from "./agreements";
import { MONTH, YEAR } from "./calendar";
import { totalPopulation } from "./demography";
import {
	applicants,
	firstYearSeats,
	PRIVATE_ENROLMENT,
	privateShare,
	seatsByProgramme,
} from "./higher-education";

/**
 * What a firm offers and asks for: the building it raises, the seats, programmes and jobs it
 * brings, the residents whose families could pay for it, and, once the player picks one, its site.
 */
export interface FirmRequestTerms {
	/** The kind of request, a key of `FIRM_REQUESTS`. */
	request: string;
	/** The firm asking, which owns and runs the building. */
	firm: string;
	/** The city's government, which answers. */
	grantee: string;
	building: string;
	/** When an unanswered request lapses, in game minutes. */
	expiresAt: number;
	seats: number;
	jobs: number;
	programmes: ReadonlyArray<string>;
	/** Residents of the classes whose families would pay its fees, when the firm asked. */
	paying: number;
	/** The footprint the player picked; set as the request is accepted. */
	site?: Rect;
}

/**
 * One kind of request: the building a firm offers, how long the offer stays open, how long a no
 * keeps it away and a lapse less so, and whether the city is ready for it today.
 */
export interface FirmRequestKind {
	firm: string;
	building: string;
	openMonths: number;
	declinedYears: number;
	lapsedYears: number;
	/** Residents of paying families when the city could keep the building going, else null. */
	ready: (world: World) => number | null;
}

/** Residents from which a firm considers opening a private university in the city. */
export const PRIVATE_UNIVERSITY_FROM = 100_000;

/**
 * Share of a private university's first-year seats the city's own paying families must fill
 * before a firm asks; students from the region fill the rest of what keeps it open.
 */
export const LOCAL_INTAKE_FROM = 0.15;

/**
 * Every kind of request a firm makes. A private university asks once the city passes
 * `PRIVATE_UNIVERSITY_FROM` and its paying families fill `LOCAL_INTAKE_FROM` of its first year;
 * it waits three years after a no, and one after an offer left unanswered.
 */
export const FIRM_REQUESTS: Readonly<Record<string, FirmRequestKind>> = {
	"private-university": {
		firm: "firm-private-university",
		building: "privateUniversity",
		openMonths: 6,
		declinedYears: 3,
		lapsedYears: 1,
		ready: universityReady,
	},
};

/**
 * Residents of paying families when they would fill `LOCAL_INTAKE_FROM` of a private university's
 * first-year seats, from this year's applicants and the city's real incomes; null in a city too
 * small, too poor, or that already has one.
 */
function universityReady(world: World): number | null {
	let type = world.content.buildings.privateUniversity;
	if (type === undefined) return null;
	let population = world.data.population[world.municipality];
	if (totalPopulation(population?.cohorts ?? []) < PRIVATE_UNIVERSITY_FROM) return null;
	if (world.buildings().some((building) => building.type === type.id)) return null;
	let seats = seatsByProgramme(type.capabilities.higherEducation ?? 0, type.teaches ?? []);
	let taught = new Set(seats.keys());
	let share = privateShare(population?.classes);
	let intake = applicants(world.data.stats.education.exams.graduates)
		.filter((each) => taught.has(each.programme))
		.reduce((sum, each) => sum + each.count * share, 0);
	if (intake < LOCAL_INTAKE_FROM * firstYearSeats(seats)) return null;
	let classes = population?.classes ?? [];
	return Math.round(
		classes.reduce((sum, count, index) => sum + count * (PRIVATE_ENROLMENT[index] ?? 0), 0),
	);
}

/**
 * Once a month: lapses each request left unanswered past its time, then has each firm ask the
 * player's city when it is ready and no request of its kind is open or kept away by an answer.
 */
export function reviewFirmRequests(world: World): void {
	let requests = firmRequests(world);
	for (let request of requests) {
		if (request.status === "proposed" && world.data.time >= request.terms.expiresAt) {
			request.status = "ended";
			request.endedAt = world.data.time;
			request.endReason = "lapsed";
			world.changes.push({ type: "agreement", agreement: structuredClone(request) });
		}
	}
	let grantee = world.data.player.government;
	for (let [id, kind] of Object.entries(FIRM_REQUESTS)) {
		let past = requests.filter((request) => request.terms.request === id);
		if (past.some((request) => keptAway(world, kind, request))) continue;
		let paying = kind.ready(world);
		let type = world.content.buildings[kind.building];
		if (paying === null || type === undefined) continue;
		proposeAgreement(world, kind.firm, grantee, "firm-request", {
			request: id,
			firm: kind.firm,
			grantee,
			building: type.id,
			expiresAt: world.data.time + kind.openMonths * MONTH,
			seats: type.capabilities.higherEducation ?? 0,
			jobs: type.capabilities.jobs ?? 0,
			programmes: [...(type.teaches ?? [])],
			paying,
		});
	}
}

/**
 * Whether `request` keeps its firm from asking again today: while it is open or was accepted,
 * for `declinedYears` after the player said no, and for `lapsedYears` after it lapsed.
 */
function keptAway(world: World, kind: FirmRequestKind, request: AgreementOf<"firm-request">) {
	if (request.status === "proposed" || request.status === "active") return true;
	if (request.endReason === "completed") return true;
	let since = request.endReason === "lapsed" ? (request.endedAt ?? 0) : request.proposedAt;
	let years = request.endReason === "lapsed" ? kind.lapsedYears : kind.declinedYears;
	return world.data.time < since + years * YEAR;
}

/** Every firm request the world holds, oldest first. */
function firmRequests(world: World): Array<AgreementOf<"firm-request">> {
	return Object.keys(world.data.agreements)
		.sort()
		.flatMap((id) => {
			let agreement = world.data.agreements[id];
			return agreement?.kind === "firm-request" ? [agreement] : [];
		});
}

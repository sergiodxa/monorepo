/**
 * Institutes and universities: the seats their buildings hold within reach of students' homes,
 * the academic year that admits the city's secondary graduates and graduates them, the students
 * who leave to study and come back for work, and the governments that pay to run them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Site } from "../catchment";
import type { Graduation, HigherCohort, Intake, Tier } from "../higher-education";
import type { SystemContext, System } from "../system";
import type {
	Building,
	Government,
	HigherEducationStats,
	PrivateCampus,
	ResidencyStats,
	Territory,
} from "../types";
import type { World } from "../world";

import { DAY, MONTH, YEAR } from "../calendar";
import { reach } from "../catchment";
import { holderOf } from "../control";
import { AGE_BANDS, totalPopulation } from "../demography";
import {
	admit,
	advance,
	applicants,
	countOf,
	firstYearSeats,
	MIN_INTAKE_FILL,
	privateShare,
	programmeOf,
	seatsByProgramme,
	studentsByProgramme,
	SHORT_INTAKES_TO_CLOSE,
	splitPrivate,
	studentsOf,
	TUITION_BASKETS,
} from "../higher-education";
import { efficiency } from "../indicators";
import { toCentavos } from "../money";
import { qualifiedWorkers } from "../qualifications";
import { capabilitiesOf } from "../technology";
import { basicWage, postsByQualification, typeWage, wageRates } from "../wages";

/** The longest trip to an institute or university, in minutes by road, that students make. */
export const HIGHER_TRAVEL_MINUTES = 60;

/** Residents from which the province pays a town's institutes to run. */
export const INSTITUTE_FUNDED_FROM = 5_000;

/** Residents from which the government `universityFunding` names pays a city's universities. */
export const UNIVERSITY_FUNDED_FROM = 30_000;

/** Share of graduates who studied away and come back, when a job asking for their degree is open. */
export const RETURN_SHARE = 0.4;

/** Share of a university's graduates without a job asking for their degree who leave the city. */
export const DRAIN_SHARE = 0.6;

/** Share of a university's free first-year seats students from the region take. */
export const REGIONAL_FILL = 0.6;

/** The age-band index of 15–24 year olds, who study and graduate. */
const STUDENT_BAND = 2;

/** An age profile with everyone aged 15–24. */
const STUDENT_PROFILE: ReadonlyArray<number> = [0, 0, 1, 0, 0, 0, 0];

/** The age-band indexes whose degree holders count as holding a job that asks for it. */
const WORKING_BANDS: ReadonlyArray<number> = [2, 3, 4];

/** Share of an institute's positions that teach; the rest run the building. */
const LECTURING_SHARE = 0.7;

/**
 * Medical students one resident physician supervises through their clinical years: a faculty
 * of medicine seats no more students than the city's physicians can teach at the bedside.
 */
export const STUDENTS_PER_PHYSICIAN = 3;

/** Hospital beds per residency place: a ward of 1,040 beds trains 130 residents. */
export const BEDS_PER_RESIDENT = 8;

/** Residents one resident specialist supervises on the wards. */
export const RESIDENTS_PER_SPECIALIST = 2;

/**
 * Share of a supervising specialist's time spent teaching residents, which the city's clinical
 * staff loses: a hospital that trains treats a little less.
 */
export const TEACHING_TIME_SHARE = 0.1;

/**
 * Share of a ward's residency places the region's specialists supervise when the city's own are
 * too few, about one year's intake, so a city with a ward and no specialists still trains its
 * first ones.
 */
export const REGIONAL_SUPERVISION = 0.25;

/** Share of the young physicians not yet in a residency who start one when a place is free. */
export const RESIDENCY_UPTAKE = 0.5;

/** Share of the posts at operating theatres and intensive care units that need a specialist. */
export const SPECIALIST_POST_SHARE = 0.25;

/** Share of the clinical posts health buildings leave open that ask for a physician. */
const PHYSICIAN_POST_SHARE = 0.4;

/** An empty year of higher education, before any institute or university opens. */
export function noHigherEducation(): HigherEducationStats {
	return { seats: 0, students: 0, staffed: 1, entrants: 0, graduates: {}, funded: false };
}

/** Every building teaching higher education, with its seats as it runs today; closed campuses teach nobody. */
function higherSites(world: World): Array<Site & { teaches: ReadonlyArray<string> }> {
	let sites: Array<Site & { teaches: ReadonlyArray<string> }> = [];
	for (let building of world.buildings()) {
		let capacity = capabilitiesOf(building, world.content).higherEducation ?? 0;
		if (capacity === 0 || world.data.privateCampuses?.[building.id]?.closed === true) continue;
		let teaches = world.content.buildings[building.type]?.teaches ?? [];
		let running = efficiency(building, world.content);
		sites.push({ building, capacity: capacity * running, teaches });
	}
	return sites;
}

/** Whether a firm runs the building, which makes it a private university. */
function isPrivate(world: World, building: Building): boolean {
	return world.content.buildings[building.type]?.developer === "firm";
}

/** Whether every programme a building teaches belongs to `tier`. */
function teachesTier(teaches: ReadonlyArray<string>, tier: Tier): boolean {
	return teaches.length > 0 && teaches.every((id) => programmeOf(id)?.tier === tier);
}

/** Seats by programme at public buildings, at private campuses, and at those still admitting. */
export interface HigherSeats {
	seats: Map<string, number>;
	privateSeats: Map<string, number>;
	admitting: Map<string, number>;
	total: number;
	staffed: number;
}

/**
 * Seats each programme has within reach of students' homes. Universities and the institutes of
 * a town the province runs bring lecturers from the region; a smaller town's institutes take the
 * resident teachers its schools left over this month, and every post is filled when any staff is
 * allowed. Medicine seats stop at what the city's physicians supervise, public seats first.
 */
export function higherSeats(world: World, institutesFunded: boolean): HigherSeats {
	let sites = higherSites(world).sort(
		(a, b) => Number(isPrivate(world, a.building)) - Number(isPrivate(world, b.building)),
	);
	let needed = 0;
	for (let site of sites) {
		if (!teachesTier(site.teaches, "institute")) continue;
		let jobs = capabilitiesOf(site.building, world.content).jobs ?? 0;
		needed += jobs * LECTURING_SHARE * efficiency(site.building, world.content);
	}
	let staffed = 1;
	if (!institutesFunded && world.data.config.settings.staffing !== "any" && needed > 0) {
		let schools = world.data.stats.education.staff;
		let spare = schools === undefined ? 0 : schools.local - schools.needed;
		staffed = Math.min(1, Math.max(0, spare) / needed);
	}
	let staffedSites = sites.map((site) => ({
		...site,
		capacity: Math.floor(site.capacity * (teachesTier(site.teaches, "institute") ? staffed : 1)),
	}));
	let capacity = staffedSites.reduce((sum, site) => sum + site.capacity, 0);
	let served =
		capacity === 0 ? 0 : reach(world, capacity, staffedSites, HIGHER_TRAVEL_MINUTES).served;
	let within = capacity === 0 ? 0 : served / capacity;
	let clinical = clinicalPlaces(world);
	let result: HigherSeats = {
		seats: new Map(),
		privateSeats: new Map(),
		admitting: new Map(),
		total: 0,
		staffed,
	};
	for (let site of staffedSites) {
		let firm = isPrivate(world, site.building);
		let closing = world.data.privateCampuses?.[site.building.id]?.closing ?? null;
		for (let [id, count] of seatsByProgramme(site.capacity * within, site.teaches)) {
			let seated = count;
			if (id === "medicine") {
				seated = Math.min(count, clinical);
				clinical -= seated;
			}
			result.total += seated;
			let into = firm ? [result.privateSeats] : [result.seats];
			if (firm && closing === null) into.push(result.admitting);
			for (let map of into) map.set(id, (map.get(id) ?? 0) + seated);
		}
	}
	result.total = Math.floor(result.total);
	return result;
}

/**
 * Medical students the city can teach at the bedside: none without an operating hospital ward,
 * and otherwise `STUDENTS_PER_PHYSICIAN` for each resident physician, or every seat when any
 * staff is allowed.
 */
function clinicalPlaces(world: World): number {
	let wards = [...world.buildings()].some(
		(building) =>
			(capabilitiesOf(building, world.content).beds ?? 0) > 0 &&
			efficiency(building, world.content) > 0,
	);
	if (!wards) return 0;
	if (world.data.config.settings.staffing === "any") return Infinity;
	let qualified = world.data.population[world.municipality]?.qualified ?? {};
	return qualifiedWorkers(qualified, AGE_BANDS, "physician") * STUDENTS_PER_PHYSICIAN;
}

/**
 * Residency places on the city's wards: one per `BEDS_PER_RESIDENT` beds, and no more than
 * `RESIDENTS_PER_SPECIALIST` for each resident specialist, though never under the
 * `REGIONAL_SUPERVISION` share the region supervises; every place when any staff is allowed.
 * With them, the specialists the city has and those its surgery and intensive care need.
 */
export function residencyOf(world: World): {
	places: number;
	specialists: number;
	needed: number;
} {
	let beds = 0;
	let specialised = 0;
	for (let building of world.buildings()) {
		let capabilities = capabilitiesOf(building, world.content);
		let running = efficiency(building, world.content);
		beds += (capabilities.beds ?? 0) * running;
		if ((capabilities.operations ?? 0) > 0 || (capabilities.intensiveCare ?? 0) > 0) {
			specialised += (capabilities.jobs ?? 0) * running;
		}
	}
	let qualified = world.data.population[world.municipality]?.qualified ?? {};
	let specialists = Math.floor(qualifiedWorkers(qualified, AGE_BANDS, "specialist"));
	let places = Math.floor(beds / BEDS_PER_RESIDENT);
	if (world.data.config.settings.staffing !== "any") {
		let supervised = Math.max(
			specialists * RESIDENTS_PER_SPECIALIST,
			Math.ceil(places * REGIONAL_SUPERVISION),
		);
		places = Math.min(places, supervised);
	}
	return { places, specialists, needed: Math.ceil(specialised * SPECIALIST_POST_SHARE) };
}

/**
 * Young physicians who start a residency at the year's close: `RESIDENCY_UPTAKE` of the
 * physicians aged 15–44 not already in one, as far as free places go.
 */
function startResidencies(world: World, roll: HigherCohort[], places: number): number {
	let enrolled = roll
		.filter((cohort) => cohort.programme === "residency")
		.reduce((sum, cohort) => sum + cohort.students, 0);
	let physicians = world.data.population[world.municipality]?.qualified?.physician ?? [];
	let young = (physicians[STUDENT_BAND] ?? 0) + (physicians[STUDENT_BAND + 1] ?? 0);
	let starting = Math.min(
		Math.max(0, places - enrolled),
		Math.floor(Math.max(0, young - enrolled) * RESIDENCY_UPTAKE),
	);
	if (starting > 0) {
		roll.push({ programme: "residency", from: "physician", year: 1, students: starting });
	}
	return starting;
}

/** Students on the city's own roll, leaving out physicians in a residency. */
function studying(world: World): number {
	return studentsOf(
		(world.data.higherRoll ?? []).filter((cohort) => cohort.programme !== "residency"),
	);
}

/**
 * The residency's figures for the stats: places, physicians in residency and the `entrants` of
 * the last year's close, the specialists the city has and needs, and the clinical staff its
 * own supervising specialists' teaching takes from care; the region's take nothing from it.
 */
function residencyStats(world: World, entrants: number): ResidencyStats {
	let { places, specialists, needed } = residencyOf(world);
	let residents = studentsOf(
		(world.data.higherRoll ?? []).filter((cohort) => cohort.programme === "residency"),
	);
	let teaching = Math.min(specialists, residents / RESIDENTS_PER_SPECIALIST) * TEACHING_TIME_SHARE;
	return { places, residents, entrants, specialists, needed, teaching };
}

/** Residents of the town. */
function residentsOf(world: World): number {
	return totalPopulation(world.data.population[world.municipality]?.cohorts ?? []);
}

/**
 * The government that pays a tier's buildings to run, or null when the town pays for them
 * itself: the government holding education over a town of 5,000 for institutes, and for
 * universities in a city of 30,000 the nation, the province or nobody as `universityFunding`
 * says; a smaller city runs its university at its own expense.
 */
function payingGovernment(world: World, tier: Tier): Government | null {
	let residents = residentsOf(world);
	if (tier === "institute") {
		if (residents < INSTITUTE_FUNDED_FROM) return null;
		return holderOf(world.data, world.municipality, "education") ?? null;
	}
	if (residents < UNIVERSITY_FUNDED_FROM) return null;
	let funding = world.data.config.settings.universityFunding;
	if (funding === "city") return null;
	if (funding === "province") return holderOf(world.data, world.municipality, "education") ?? null;
	let country = enclosing(world, "country");
	return country === null ? null : (holderOf(world.data, country.id, "public-spending") ?? null);
}

/** The account of the government that pays a tier's buildings to run, or null when the town does. */
function payerOf(world: World, tier: Tier): string | null {
	return payingGovernment(world, tier)?.account ?? null;
}

/**
 * Who pays for a college of `typeId` to run today, for a build card: undefined when the type is
 * no public institute or university, null when the player's government pays, and otherwise the
 * id of the government that pays its upkeep and staff.
 */
export function collegePayer(world: World, typeId: string): string | null | undefined {
	let type = world.content.buildings[typeId];
	let teaches = type?.teaches ?? [];
	if (type === undefined || type.developer !== "government" || teaches.length === 0) {
		return undefined;
	}
	let tier: Tier = teachesTier(teaches, "institute") ? "institute" : "university";
	let government = payingGovernment(world, tier);
	return government === null || government.id === world.data.player.government
		? null
		: government.id;
}

/** The innermost territory of `kind` enclosing the town, or null. */
function enclosing(world: World, kind: string): Territory | null {
	for (let id: string | null = world.municipality; id !== null;) {
		let territory: Territory | undefined = world.data.territories[id];
		if (territory === undefined) return null;
		if (territory.kind === kind) return territory;
		id = territory.parent;
	}
	return null;
}

/**
 * The month's running costs, upkeep and payroll, of every public institute and university a
 * government pays for and does not own, paid to its owner as `education-grant`. Private
 * universities live on tuition. Returns the centavos.
 */
function payGrants(world: World): number {
	let rates = wageRates(world);
	let basic = basicWage(world);
	let payers: Record<Tier, string | null> = {
		institute: payerOf(world, "institute"),
		university: payerOf(world, "university"),
		residency: null,
	};
	let paid = 0;
	for (let site of higherSites(world)) {
		if (isPrivate(world, site.building)) continue;
		let tier: Tier = teachesTier(site.teaches, "institute") ? "institute" : "university";
		let payer = payers[tier];
		if (payer === null || site.building.owner === payer) continue;
		let type = world.content.buildings[site.building.type];
		let payroll = site.building.workers * basic * typeWage(rates, site.building.type);
		let cost = toCentavos((type?.monthlyUpkeep ?? 0) + payroll);
		paid += world.transfer(payer, site.building.owner, cost, "education-grant");
	}
	return paid;
}

/**
 * Jobs asking for each qualification that residents holding it do not fill: the openings a
 * graduate takes, so a city with no use for engineers sees its engineers leave. The clinical
 * posts health buildings leave open go to physicians and nurses.
 */
function openPosts(world: World): Map<string, number> {
	let qualified = world.data.population[world.municipality]?.qualified ?? {};
	let open = new Map<string, number>();
	for (let [id, asked] of postsByQualification(world)) {
		let held = WORKING_BANDS.reduce((sum, band) => sum + (qualified[id]?.[band] ?? 0), 0);
		open.set(id, Math.max(0, Math.floor(asked - held)));
	}
	let clinical = world.data.stats.healthcare.staff;
	if (clinical !== undefined) {
		let gap = Math.max(0, clinical.needed - clinical.local);
		open.set("physician", (open.get("physician") ?? 0) + Math.floor(gap * PHYSICIAN_POST_SHARE));
		open.set("nurse", (open.get("nurse") ?? 0) + Math.floor(gap * (1 - PHYSICIAN_POST_SHARE)));
	}
	return open;
}

/** Beds homes have free, which bounds the students the region sends to live in the city. */
function freeBeds(world: World): number {
	let free = 0;
	for (let building of world.buildings()) {
		let beds = capabilitiesOf(building, world.content).housing ?? 0;
		if (beds > 0) free += Math.max(0, beds - building.residents);
	}
	return free;
}

/** What one academic year's close moved, for the stats. */
interface YearMoves {
	graduates: Record<string, number>;
	leftToStudy: number;
	returned: number;
	regional: number;
	drained: number;
	entrants: number;
	/** Physicians who started a residency. */
	residents: number;
}

/**
 * Qualifies the city's graduates, and with students moving lets a university's graduates who
 * find no job asking for their degree leave. Returns the degrees awarded and the leavers.
 */
function graduate(
	{ request }: SystemContext,
	graduations: ReadonlyArray<Graduation>,
	open: Map<string, number>,
	moving: boolean,
): { graduates: Record<string, number>; drained: number } {
	let graduates: Record<string, number> = {};
	let drained = 0;
	for (let { programme, from, to, count } of graduations) {
		let awarded = request("population", {
			kind: "qualify",
			band: programmeOf(programme)?.band ?? STUDENT_BAND,
			from,
			to,
			count,
		});
		graduates[to] = (graduates[to] ?? 0) + awarded;
		if (!moving || programmeOf(programme)?.tier !== "university") continue;
		let jobs = Math.min(awarded, open.get(to) ?? 0);
		open.set(to, (open.get(to) ?? 0) - jobs);
		drained += request("population", {
			kind: "remove-holders",
			band: STUDENT_BAND,
			qualification: to,
			count: Math.round((awarded - jobs) * DRAIN_SHARE),
			flow: "departures",
		});
	}
	return { graduates, drained };
}

/** Brings back up to `RETURN_SHARE` of the graduates who studied away, as jobs open for them. */
function bringBack(
	{ request }: SystemContext,
	graduations: ReadonlyArray<Graduation>,
	open: Map<string, number>,
): number {
	let returned = 0;
	for (let { to, count } of graduations) {
		let coming = Math.min(Math.round(count * RETURN_SHARE), open.get(to) ?? 0);
		if (coming === 0) continue;
		open.set(to, (open.get(to) ?? 0) - coming);
		returned += request("population", {
			kind: "add",
			count: coming,
			profile: STUDENT_PROFILE,
			flow: "arrivals",
			qualification: to,
		});
	}
	return returned;
}

/**
 * Sends university students who found no seat away to study, as students leaving with their
 * secondary qualification, and returns the cohorts entering the roll of students away in `year`.
 */
function sendAway(
	{ request }: SystemContext,
	unplaced: ReadonlyArray<Intake>,
	year = 1,
): HigherCohort[] {
	let away: HigherCohort[] = [];
	for (let each of unplaced) {
		if (programmeOf(each.programme)?.tier !== "university") continue;
		let left = request("population", {
			kind: "remove-holders",
			band: STUDENT_BAND,
			qualification: each.from,
			count: each.count,
			flow: "departures",
		});
		if (left > 0) away.push({ programme: each.programme, from: each.from, year, students: left });
	}
	return away;
}

/**
 * Fills up to `REGIONAL_FILL` of each university programme's free first-year seats with students
 * from the region, as many as free beds hold beyond the `housed` students already taken in, who
 * arrive holding secondary school.
 */
function admitRegional(
	context: SystemContext,
	roll: ReadonlyArray<HigherCohort>,
	seats: ReadonlyMap<string, number>,
	housed = 0,
): { roll: HigherCohort[]; regional: number } {
	let next = [...roll];
	let occupied = studentsByProgramme(roll);
	let beds = Math.floor(freeBeds(context.world) / 2) - housed;
	let regional = 0;
	for (let [id, count] of seats) {
		if (programmeOf(id)?.tier !== "university") continue;
		let room = Math.max(0, Math.floor(count) - (occupied.get(id) ?? 0));
		let coming = Math.min(Math.floor(room * REGIONAL_FILL), beds - regional);
		if (coming <= 0) continue;
		let arrived = context.request("population", {
			kind: "add",
			count: coming,
			profile: STUDENT_PROFILE,
			flow: "arrivals",
			qualification: "secondary",
		});
		if (arrived === 0) continue;
		next.push({ programme: id, from: "secondary", year: 1, students: arrived });
		regional += arrived;
	}
	return { roll: next, regional };
}

/**
 * Closes the academic year: graduations, students away and back, and this year's entrants. A
 * private university takes its share of applicants first, and those it cannot seat apply to the
 * public seats with everyone else.
 */
function closeYear(context: SystemContext, seated: HigherSeats): YearMoves {
	let { world } = context;
	let moving = world.data.config.settings.studentMigration === "counted";
	let local = advance(world.data.higherRoll ?? []);
	let held = advance(world.data.privateRoll ?? []);
	let away = advance(world.data.studyingAway ?? []);
	let open = openPosts(world);
	let { graduates, drained } = graduate(
		context,
		[...local.graduates, ...held.graduates],
		open,
		moving,
	);
	let returned = moving ? bringBack(context, away.graduates, open) : 0;
	let applying = applicants(world.data.stats.education.exams.graduates);
	let classes = world.data.population[world.municipality]?.classes;
	let split = splitPrivate(applying, seated.admitting, privateShare(classes));
	let privately = admit(held.roll, split.going, seated.privateSeats);
	let admitted = admit(local.roll, [...split.staying, ...privately.unplaced], seated.seats);
	let leaving = moving ? sendAway(context, admitted.unplaced) : [];
	let regional = moving
		? admitRegional(context, admitted.roll, seated.seats)
		: { roll: admitted.roll, regional: 0 };
	let privateRegional = moving
		? admitRegional(context, privately.roll, seated.admitting, regional.regional)
		: { roll: privately.roll, regional: 0 };
	reviewIntakes(world, countOf(privately.admitted) + privateRegional.regional, seated.admitting);
	let residents = startResidencies(world, regional.roll, residencyOf(world).places);
	world.data.higherRoll = regional.roll;
	world.data.privateRoll = privateRegional.roll;
	world.data.studyingAway = [...away.roll, ...leaving];
	return {
		graduates,
		drained,
		returned,
		leftToStudy: studentsOf(leaving),
		regional: regional.regional + privateRegional.regional,
		entrants:
			countOf(admitted.admitted) +
			countOf(privately.admitted) +
			regional.regional +
			privateRegional.regional,
		residents,
	};
}

/** Each private university in the city, with a fresh record for one seen the first time. */
function privateCampuses(world: World): Array<{ building: Building; campus: PrivateCampus }> {
	let campuses = (world.data.privateCampuses ??= {});
	let found: Array<{ building: Building; campus: PrivateCampus }> = [];
	for (let building of world.buildings()) {
		if (!isPrivate(world, building)) continue;
		let campus = (campuses[building.id] ??= { shortIntakes: 0, closing: null, closed: false });
		found.push({ building, campus });
	}
	return found;
}

/**
 * Counts the year's intake at the private universities still admitting against their first-year
 * seats: after `SHORT_INTAKES_TO_CLOSE` intakes under `MIN_INTAKE_FILL` in a row, each announces
 * it closes a year later, which is the warning the city gets and the year its students have left.
 */
function reviewIntakes(world: World, entrants: number, admitting: ReadonlyMap<string, number>) {
	let seats = firstYearSeats(admitting);
	if (seats === 0) return;
	let short = entrants < seats * MIN_INTAKE_FILL;
	for (let { campus } of privateCampuses(world)) {
		if (campus.closing !== null) continue;
		campus.shortIntakes = short ? campus.shortIntakes + 1 : 0;
		if (campus.shortIntakes >= SHORT_INTAKES_TO_CLOSE) campus.closing = world.data.time + YEAR;
	}
}

/** Private universities still admitting whose last intake was short: one more and they close. */
function strugglingCampuses(world: World): number {
	return Object.values(world.data.privateCampuses ?? {}).filter(
		(campus) => !campus.closed && campus.closing === null && campus.shortIntakes > 0,
	).length;
}

/** The private universities that announced they will close, with the time each closes. */
function closingCampuses(world: World): Array<{ building: string; at: number }> {
	return Object.entries(world.data.privateCampuses ?? {}).flatMap(([building, campus]) =>
		campus.closing === null || campus.closed ? [] : [{ building, at: campus.closing }],
	);
}

/**
 * Closes each private university whose announced date has come. Its share of the private roll,
 * by seats, moves to public seats where they have room; the rest leave to study elsewhere when
 * students move, or join the public roll when they do not. Returns the students moved.
 */
function closeCampuses(context: SystemContext, seated: HigherSeats): number {
	let { world } = context;
	let campuses = privateCampuses(world).filter(({ campus }) => !campus.closed);
	let due = campuses.filter(
		({ campus }) => campus.closing !== null && world.data.time >= campus.closing,
	);
	if (due.length === 0) return 0;
	let seats = (building: Building) => capabilitiesOf(building, world.content).higherEducation ?? 0;
	let all = campuses.reduce((sum, { building }) => sum + seats(building), 0);
	let closing = due.reduce((sum, { building }) => sum + seats(building), 0);
	for (let { campus } of due) campus.closed = true;
	let share = all === 0 ? 1 : closing / all;
	let staying: HigherCohort[] = [];
	let moved: HigherCohort[] = [];
	for (let cohort of world.data.privateRoll ?? []) {
		let leaving = Math.round(cohort.students * share);
		if (cohort.students > leaving) staying.push({ ...cohort, students: cohort.students - leaving });
		if (leaving > 0) moved.push({ ...cohort, students: leaving });
	}
	world.data.privateRoll = staying;
	let roll = [...(world.data.higherRoll ?? [])];
	let occupied = studentsByProgramme(roll);
	let moving = world.data.config.settings.studentMigration === "counted";
	let transferred = 0;
	for (let cohort of moved) {
		let room = Math.max(
			0,
			Math.floor(seated.seats.get(cohort.programme) ?? 0) - (occupied.get(cohort.programme) ?? 0),
		);
		let placed = moving ? Math.min(room, cohort.students) : cohort.students;
		if (placed > 0) {
			roll.push({ ...cohort, students: placed });
			occupied.set(cohort.programme, (occupied.get(cohort.programme) ?? 0) + placed);
		}
		transferred += placed;
		if (cohort.students === placed) continue;
		let gone = sendAway(
			context,
			[{ programme: cohort.programme, from: cohort.from, count: cohort.students - placed }],
			cohort.year,
		);
		world.data.studyingAway = [...(world.data.studyingAway ?? []), ...gone];
		transferred += studentsOf(gone);
	}
	world.data.higherRoll = roll;
	return transferred;
}

/**
 * Households pay each private university a month's tuition for its students, split over the
 * campuses still teaching by their seats. Returns the centavos paid.
 */
function payTuition(world: World): number {
	let students = studentsOf(world.data.privateRoll ?? []);
	if (students === 0) return 0;
	let campuses = privateCampuses(world).filter(({ campus }) => !campus.closed);
	let seats = (building: Building) => capabilitiesOf(building, world.content).higherEducation ?? 0;
	let all = campuses.reduce((sum, { building }) => sum + seats(building), 0);
	if (all === 0) return 0;
	let fee = students * TUITION_BASKETS * basicWage(world);
	let paid = 0;
	for (let { building } of campuses) {
		let due = toCentavos((fee * seats(building)) / all);
		paid += world.transfer(world.data.city.households, building.owner, due, "tuition");
	}
	return paid;
}

/** Runs daily; the academic year moves on the day after education's exams close it. */
export const higherEducation: System = {
	name: "higher-education",
	interval: DAY,
	owns: ["stats.higherEducation", "higherRoll", "studyingAway", "privateRoll", "privateCampuses"],
	phases: {
		/**
		 * The day after the exams close an academic year, moves every student on, graduates the
		 * final years and admits the year's secondary graduates, and closes the private
		 * universities whose day has come; students arrive and leave before census houses the city.
		 */
		declare(context) {
			let { world } = context;
			let { time } = world.data;
			let yearClose = time > DAY && time % YEAR === DAY;
			let due = Object.values(world.data.privateCampuses ?? {}).some(
				(campus) => !campus.closed && campus.closing !== null && time >= campus.closing,
			);
			if (!yearClose && !due) return;
			let seated = higherSeats(world, payerOf(world, "institute") !== null);
			let previous = world.data.stats.higherEducation ?? noHigherEducation();
			let transferred = due ? closeCampuses(context, seated) : previous.transferred;
			let moving = world.data.config.settings.studentMigration === "counted";
			let idle =
				(world.data.higherRoll ?? []).length === 0 &&
				residencyOf(world).places === 0 &&
				(world.data.privateRoll ?? []).length === 0 &&
				(world.data.studyingAway ?? []).length === 0 &&
				seated.total === 0 &&
				!moving;
			if (!yearClose || idle) {
				world.data.stats.higherEducation = { ...previous, transferred };
				return;
			}
			let { residents, ...moves } = closeYear(context, seated);
			world.data.stats.higherEducation = {
				...previous,
				...moves,
				transferred,
				residency: residencyStats(world, residents),
			};
		},
		/** Counts the seats within reach of students' homes and the students on every roll. */
		allocate({ world }) {
			let funded = payerOf(world, "institute") !== null;
			let { total, staffed } = higherSeats(world, funded);
			let previous = world.data.stats.higherEducation ?? noHigherEducation();
			world.data.stats.higherEducation = {
				...previous,
				seats: total,
				students: studying(world),
				residency: residencyStats(world, previous.residency?.entrants ?? 0),
				away: studentsOf(world.data.studyingAway ?? []),
				privateStudents: studentsOf(world.data.privateRoll ?? []),
				closing: closingCampuses(world),
				shortIntake: strugglingCampuses(world),
				staffed,
				funded,
			};
		},
		/**
		 * On the first day of a month, the governments that run them pay public institutes and
		 * universities, and households pay private universities their students' tuition.
		 */
		settle({ world }) {
			if (world.data.time % MONTH !== 0) return;
			let stats = world.data.stats.higherEducation;
			if (stats === undefined) return;
			if (stats.seats > 0) stats.grant = payGrants(world);
			if ((world.data.privateRoll ?? []).length > 0) stats.tuition = payTuition(world);
		},
	},
	invariants: [
		{
			name: "every-student-in-a-year-of-a-programme",
			watch: () => (world) =>
				[
					...(world.data.higherRoll ?? []),
					...(world.data.privateRoll ?? []),
					...(world.data.studyingAway ?? []),
				].flatMap((cohort) => {
					let programme = programmeOf(cohort.programme);
					if (programme === undefined) {
						return [`students in unknown programme ${cohort.programme}`];
					}
					if (cohort.year < 1 || cohort.year > programme.years || cohort.students <= 0) {
						return [`${cohort.students} in year ${cohort.year} of ${cohort.programme}`];
					}
					return [];
				}),
		},
	],
};

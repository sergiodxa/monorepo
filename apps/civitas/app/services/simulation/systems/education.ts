/**
 * Schools: the seats a city's schools can teach given the qualified teachers it has, the pupils
 * who reach them, and the exams that close each academic year, graduating pupils with primary
 * or their track's secondary. Seats without teachers teach nobody, and teach less when short.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Post, Site } from "../catchment";
import type { StaffPosts } from "../recruitment";
import type { RoomKind } from "../school-roll";
import type { ProgressionPolicy, ScholarshipTier } from "../schooling";
import type { System } from "../system";
import type { Provider } from "../types";
import type { World } from "../world";

import { DAY, MONTH, YEAR } from "../calendar";
import { reach } from "../catchment";
import { AGE_BANDS, splitByProfile, students } from "../demography";
import { efficiency } from "../indicators";
import { toCentavos } from "../money";
import { policyFor } from "../policies";
import { emptyQualified, qualifiedWorkers } from "../qualifications";
import { nextRegional, noStaff, payRegionalPremium } from "../recruitment";
import { DEFAULT_PROGRESSION, enrolArrivals, seedRoll, yearEnd } from "../school-roll";
import { capabilitiesOf } from "../technology";

/** Share of a school's positions that teach; the rest run the building. */
export const TEACHING_SHARE = 0.7;

/** The age at which children start primary school. */
const ENTRY_AGE = 6;

/** The age-band index of 5–14 year olds, who finish primary at 12. */
const PRIMARY_BAND = 1;

/** The age-band index of 15–24 year olds, who finish secondary at 18. */
const SECONDARY_BAND = 2;

/** What the city's schools can teach today. */
export interface Schooling {
	seats: number;
	teachersNeeded: number;
	teachers: number;
	/** Share of seats with a teacher, 1 when no school needs one. */
	staffed: number;
	/** Each operating school and the seats its teachers can teach. */
	sites: Site[];
	/** Each operating school and the teaching posts it needs. */
	posts: Post[];
	/** Teachers among residents, before regional staff. */
	local: number;
}

/** The longest trip to school, in minutes by road, that pupils make. */
export const SCHOOL_TRAVEL_MINUTES = 40;

/**
 * Seats schools can teach: every operating school's seats, scaled by the share of its
 * teaching positions qualified teachers fill. A game played with `staffing: "any"` staffs
 * every school.
 */
export function schooling(world: World): Schooling {
	let open: Site[] = [];
	let posts: Post[] = [];
	for (let building of world.buildings()) {
		let capabilities = capabilitiesOf(building, world.content);
		let capacity = capabilities.education ?? 0;
		if (capacity === 0) continue;
		let running = efficiency(building, world.content);
		open.push({ building, capacity: capacity * running });
		posts.push({ building, needed: (capabilities.jobs ?? 0) * TEACHING_SHARE * running });
	}
	let teachersNeeded = posts.reduce((sum, post) => sum + post.needed, 0);
	let residents = world.data.population[world.municipality];
	let qualified = residents?.qualified ?? emptyQualified(AGE_BANDS.length);
	let local = qualifiedWorkers(qualified, AGE_BANDS, "teacher");
	let teachers = local + (world.data.stats.education.staff?.regional ?? 0);
	let staffed =
		world.data.config.settings.staffing === "any" || teachersNeeded === 0
			? 1
			: Math.min(1, teachers / teachersNeeded);
	let sites = open.map((site) => ({ ...site, capacity: Math.floor(site.capacity * staffed) }));
	let seats = sites.reduce((sum, site) => sum + site.capacity, 0);
	return { seats, teachersNeeded, teachers, staffed, sites, posts, local };
}

/** Each school provider and the seats its buildings teach, before staffing. */
function providerSeats(world: World): Array<{ provider: Provider; seats: number }> {
	return Object.values(world.data.providers)
		.filter((provider) => provider.kind === "education")
		.map((provider) => {
			let seats = 0;
			for (let id of provider.buildings) {
				let building = world.data.buildings[id];
				if (building === undefined) continue;
				let capacity = capabilitiesOf(building, world.content).education ?? 0;
				seats += capacity * efficiency(building, world.content);
			}
			return { provider, seats };
		});
}

/**
 * Pays private schools for the month's pupils under the per-student policy in force. Pupils
 * enrolled as the month begins are split across providers by their seats, so each is paid for
 * once; public schools are already paid for through their government's budget.
 */
function payPerStudent(world: World): { enrolled: number; funded: number } {
	let enrolled = world.data.stats.education.enrolled;
	let policy = policyFor(world.data, world.municipality, "school-funding");
	let payer = policy === null ? undefined : world.data.governments[policy.government];
	if (policy === null || payer === undefined || enrolled === 0) return { enrolled, funded: 0 };
	let schools = providerSeats(world);
	let shares = splitByProfile(
		enrolled,
		schools.map((school) => school.seats),
	);
	let funded = 0;
	let rate = toCentavos(policy.parameters.perStudent ?? 0);
	for (let [index, school] of schools.entries()) {
		let pupils = shares[index] ?? 0;
		if (pupils === 0 || school.provider.account === payer.account) continue;
		world.transfer(payer.account, school.provider.account, pupils * rate, "education-payment");
		funded += pupils;
	}
	return { enrolled, funded };
}

/** Upper-secondary pupils one specialist room teaches across its track's three grades. */
export const PUPILS_PER_ROOM = 50;

/**
 * Upper-secondary places each kind of specialist room gives the city: every operating school's
 * rooms, scaled by how well it runs, times the pupils a room teaches.
 */
export function trackPlaces(world: World): Record<RoomKind, number> {
	let places: Record<RoomKind, number> = { laboratory: 0, computerLab: 0, workshop: 0 };
	for (let building of world.buildings()) {
		let capabilities = capabilitiesOf(building, world.content);
		if ((capabilities.education ?? 0) === 0) continue;
		let running = efficiency(building, world.content);
		places.laboratory += (capabilities.laboratories ?? 0) * running * PUPILS_PER_ROOM;
		places.computerLab += (capabilities.computerLabs ?? 0) * running * PUPILS_PER_ROOM;
		places.workshop += (capabilities.workshops ?? 0) * running * PUPILS_PER_ROOM;
	}
	return {
		laboratory: Math.floor(places.laboratory),
		computerLab: Math.floor(places.computerLab),
		workshop: Math.floor(places.workshop),
	};
}

/** The scholarship tiers of the policy in force, none with no scholarships enacted. */
function scholarshipTiers(world: World): ScholarshipTier[] {
	let policy = policyFor(world.data, world.municipality, "scholarships");
	if (policy?.policy !== "scholarships/merit-tiers") return [];
	return [
		{ id: "merit", minScore: policy.parameters.meritScore ?? 90 },
		{ id: "excellence", minScore: policy.parameters.excellenceScore ?? 95 },
	];
}

/**
 * Pays schools each tier's increment for the scholars of the last exams, split across providers
 * by their seats; schools of the paying government are paid for through its budget already.
 * Returns the centavos paid.
 */
function payScholarships(world: World): number {
	let policy = policyFor(world.data, world.municipality, "scholarships");
	let payer = policy === null ? undefined : world.data.governments[policy.government];
	let scholars = world.data.stats.education.exams.scholars ?? {};
	if (policy?.policy !== "scholarships/merit-tiers" || payer === undefined) return 0;
	let schools = providerSeats(world);
	let increments: Record<string, number> = {
		merit: toCentavos(policy.parameters.meritIncrement ?? 0),
		excellence: toCentavos(policy.parameters.excellenceIncrement ?? 0),
	};
	let paid = 0;
	for (let [tier, count] of Object.entries(scholars)) {
		let shares = splitByProfile(
			count,
			schools.map((school) => school.seats),
		);
		for (let [index, school] of schools.entries()) {
			let pupils = shares[index] ?? 0;
			if (pupils === 0 || school.provider.account === payer.account) continue;
			let amount = pupils * (increments[tier] ?? 0);
			paid += world.transfer(payer.account, school.provider.account, amount, "scholarship-payment");
		}
	}
	return paid;
}

/** School days in a month, each a ride to school and one back. */
export const SCHOOL_DAYS_PER_MONTH = 20;

/** The school bus policy in force, with its time limit and rate; null with none in force. */
function schoolBuses(
	world: World,
): { busMinutes: number; perPupilKm: number; payer: string } | null {
	let policy = policyFor(world.data, world.municipality, "school-transport");
	if (policy === null || policy.policy === "school-transport/none") return null;
	let government = world.data.governments[policy.government];
	let payer =
		policy.policy === "school-transport/family-paid"
			? world.data.city.households
			: (government?.account ?? world.data.city.households);
	return {
		busMinutes: policy.parameters.busMinutes ?? SCHOOL_TRAVEL_MINUTES,
		perPupilKm: policy.parameters.perPupilKm ?? 0,
		payer,
	};
}

/**
 * Pays the month's school buses: every pupil-km a day beyond walking reach, there and back, each
 * school day, from the policy's payer to the operators outside the city. Returns the centavos.
 */
function payTransport(world: World, kmPerDay: number): number {
	let buses = schoolBuses(world);
	if (buses === null || kmPerDay === 0) return 0;
	let cost = toCentavos(kmPerDay * 2 * SCHOOL_DAYS_PER_MONTH * buses.perPupilKm);
	return world.transfer(buses.payer, world.data.city.external, cost, "school-transport");
}

/** Runs daily, after census; the academic year closes with exams as each year ends. */
export const education: System = {
	name: "education",
	interval: DAY,
	owns: ["stats.education", "schools"],
	phases: {
		/** Gives every new school a provider before seats are counted. */
		declare({ request }) {
			request("providers", { kind: "sync", service: "education" });
		},
		/**
		 * Seats the pupils who reach a school, starts the roll the first day it is empty, and closes
		 * the academic year as each year ends: arrivals join their age's grade, then exams,
		 * progression, and graduates' qualifications.
		 */
		allocate({ world, request }) {
			let cohorts = world.data.population[world.municipality]?.cohorts ?? [];
			let pupils = Math.floor(students(cohorts));
			let { seats, staffed, sites } = schooling(world);
			let buses = schoolBuses(world);
			let access = reach(world, pupils, sites, buses?.busMinutes ?? SCHOOL_TRAVEL_MINUTES);
			let enrolled = access.served;
			let { funding, exams, previousExams, staff, transport } = world.data.stats.education;
			let bused = access.trips.filter((trip) => trip.minutes > SCHOOL_TRAVEL_MINUTES);
			world.data.stats.education = {
				capacity: seats,
				students: pupils,
				enrolled,
				unmet: { unreached: access.unmet["no-reachable-provider"], full: access.unmet.full },
				funding,
				exams,
				previousExams,
				staff,
				transport: {
					carried: bused.reduce((sum, trip) => sum + trip.count, 0),
					km: bused.reduce((sum, trip) => sum + trip.count * trip.km, 0),
					paid: transport?.paid ?? 0,
				},
			};
			let share = pupils === 0 ? 0 : enrolled / pupils;
			let attending = (age: number) => Math.round(pupilsAged(cohorts, age) * share);
			if (world.data.schools.length === 0) {
				world.data.schools = seedRoll(attending, staffed);
				return;
			}
			if (world.data.time === 0 || world.data.time % YEAR !== 0) return;

			let year = yearEnd(
				enrolArrivals(world.data.schools, attending, staffed),
				attending(ENTRY_AGE),
				staffed,
				progression(world),
				world.random("education"),
				scholarshipTiers(world),
				trackPlaces(world),
			);
			world.data.schools = year.roll;
			world.data.stats.education.previousExams = world.data.stats.education.exams;
			world.data.stats.education.exams = year.results;
			for (let [qualification, count] of Object.entries(year.results.graduates)) {
				let primary = qualification === "primary";
				request("population", {
					kind: "qualify",
					band: primary ? PRIMARY_BAND : SECONDARY_BAND,
					from: primary ? null : "primary",
					to: qualification,
					count,
				});
			}
		},
		/**
		 * On the first day of a month, pays private schools for the pupils they enrol, and hires
		 * teachers from the rest of the province for the posts residents leave unfilled.
		 */
		settle({ world }) {
			if (world.data.time % MONTH !== 0) return;
			world.data.stats.education.staff = recruit(world, schooling(world));
			let carried = world.data.stats.education.transport;
			if (carried !== undefined) carried.paid = payTransport(world, carried.km);
			world.data.stats.education.funding = {
				...payPerStudent(world),
				scholarships: payScholarships(world),
			};
		},
	},
	invariants: [
		{
			name: "exams-account-for-every-pupil",
			watch: () => (world) => {
				let { sitting, promoted, repeating, droppedOut } = world.data.stats.education.exams;
				let decided = promoted + repeating + droppedOut;
				return decided === sitting ? [] : [`${decided} decided of ${sitting} who sat exams`];
			},
		},
		{
			name: "single-funding",
			watch: () => (world) => {
				let { enrolled, funded } = world.data.stats.education.funding;
				return funded <= enrolled ? [] : [`${funded} pupils paid for of ${enrolled} enrolled`];
			},
		},
		{
			name: "enrollment-within-seats",
			watch: () => (world) => {
				let { capacity, enrolled, students: pupils } = world.data.stats.education;
				if (enrolled <= capacity && enrolled <= pupils) return [];
				return [`${enrolled} enrolled in ${capacity} seats among ${pupils} pupils`];
			},
		},
	],
};

/**
 * This month's teachers: residents first, then regional hires closing a third of the gap, paid
 * their premium. With any staff allowed, schools need no posts filled.
 */
function recruit(world: World, schools: Schooling): StaffPosts {
	let { teachersNeeded: needed, local, posts } = schools;
	if (world.data.config.settings.staffing === "any") return noStaff();
	let current = world.data.stats.education.staff?.regional ?? 0;
	let regional = nextRegional(current, needed, local);
	payRegionalPremium(world, regional, posts);
	return { needed, local, regional };
}

/** Residents of one year of age, from the age band that holds it. */
function pupilsAged(cohorts: ReadonlyArray<number>, age: number): number {
	let index = AGE_BANDS.findIndex((band) => age >= band.from && age < band.to);
	let band = AGE_BANDS[index];
	if (band === undefined || !Number.isFinite(band.to)) return 0;
	return (cohorts[index] ?? 0) / (band.to - band.from);
}

/** The progression rule in force and its pass mark, or the default with none in force. */
function progression(world: World): ProgressionPolicy {
	let policy = policyFor(world.data, world.municipality, "grade-progression");
	if (policy === null) return DEFAULT_PROGRESSION;
	let rule = (policy.policy.split("/")[1] ?? "compensatory") as ProgressionPolicy["rule"];
	return { ...DEFAULT_PROGRESSION, rule, pass: policy.parameters.pass ?? DEFAULT_PROGRESSION.pass };
}

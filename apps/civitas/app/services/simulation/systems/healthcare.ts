/**
 * Health care by kind: health posts and centres give primary visits, and hospital modules give
 * emergencies, diagnostics, beds, operations and intensive care, each only as far as its staff
 * and the modules it depends on allow. Care the city lacks goes to the province, up to a limit.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CareKind, KindNeed } from "../care-kinds";
import type { Post, Site } from "../catchment";
import type { StaffPosts } from "../recruitment";
import type { System } from "../system";
import type { Building, CareByKind, KindCare, Stats } from "../types";
import type { World } from "../world";

import { DAY, MONTH } from "../calendar";
import { careNeedByBand, urgentNeed } from "../care";
import { billCare, noClaims, treatedEpisodes } from "../care-billing";
import {
	CARE_KINDS,
	careCapacities,
	KIND_WEIGHT,
	kindOfService,
	monthlyNeedByKind,
	noKinds,
	staffingShare,
} from "../care-kinds";
import { homeDistricts, reach } from "../catchment";
import { AGE_BANDS, ageBandsFor, stochasticRound, totalPopulation } from "../demography";
import {
	exposureFactors,
	exposureTarget,
	nextBurden,
	riversideFactors,
	sewageFactors,
} from "../exposure-care";
import { efficiency } from "../indicators";
import { toCentavos } from "../money";
import { policyFor } from "../policies";
import { providersByBuilding } from "../providers";
import { emptyQualified, qualifiedWorkers } from "../qualifications";
import { nextRegional, noStaff, payRegionalPremium } from "../recruitment";
import { sanitationGraced, sanitationModelled } from "../sewerage";
import { capabilitiesOf } from "../technology";
import { wageLevel } from "../wage-level";
import { dirtyCare } from "../waste";

/** Share of a health building's positions that are clinical; the rest run the building. */
export const CLINICAL_SHARE = 0.8;

/**
 * Share of untreated urgent units that end in death: emergencies, deliveries, urgent admissions
 * and intensive care with nowhere to go. Illustrative, to be calibrated by experiments.
 */
export const UNTREATED_URGENT_FATALITY = 0.02;

/** The longest trip to a health building, in minutes by road, that patients make. */
export const CLINIC_TRAVEL_MINUTES = 60;

/**
 * Clinical pay above the base wage, as a share of the base wage per worker: physicians,
 * specialists, nurses and technicians earn about 1.6 times it, and four in five are clinical.
 */
export const HEALTH_PAY_SUPPLEMENT = 0.48;

/**
 * Residents whose hospital care the rest of the province takes in: past this, a city's own
 * emergencies, beds, theatres and intensive care decide what its residents get.
 */
export const REFERRAL_RESIDENTS = 20_000;

/**
 * An urgent unit treated in another town carries this share of the untreated fatality, for the
 * hours a transfer takes.
 */
export const REFERRAL_FATALITY = 0.25;

/**
 * Hospital care a module gives only beside others on the same provider: beds need an emergency
 * department to admit through, operations need beds and diagnostics, intensive care needs beds.
 */
export const CARE_DEPENDENCIES: Readonly<Record<CareKind, ReadonlyArray<CareKind>>> = {
	primary: [],
	emergency: [],
	diagnostics: [],
	inpatient: ["emergency"],
	surgery: ["inpatient", "diagnostics"],
	intensive: ["inpatient"],
};

/**
 * Share of non-urgent care residents forgo for each unit of charge share they face: the
 * uninsured skip check-ups and follow-ups they would pay for, never emergencies.
 */
export const FORGONE_PER_CHARGE = 0.5;

/** Share of residents with a private plan, who are charged nothing at public providers. */
const INSURED_SHARE = 0.35;

/** What the city's health buildings can give today. */
export interface Care {
	/** Units of each kind a month, staffed and with their dependencies met. */
	capacity: Record<CareKind, number>;
	/** Units of each kind standing idle for want of a module they depend on. */
	blocked: Record<CareKind, number>;
	staffNeeded: number;
	staff: number;
	/** Share of clinical posts filled, 1 when no building needs staff. */
	staffed: number;
	/** Each operating building giving each kind, with what its staff let it give. */
	sites: Record<CareKind, Site[]>;
	/** Each operating building's full capacity of each kind, before staffing. */
	full: Map<string, Record<CareKind, number>>;
	/** Each operating health building and the clinical posts it needs at today's load. */
	posts: Post[];
	/** Nurses and physicians among residents, before regional staff. */
	local: number;
}

/**
 * This month's clinical staff: residents first, then regional hires closing a third of the
 * gap, paid their premium. With any staff allowed, health buildings need no posts filled.
 */
function recruit(world: World, care: Care): StaffPosts {
	let { staffNeeded: needed, local, posts } = care;
	if (world.data.config.settings.staffing === "any") return noStaff();
	let current = world.data.stats.healthcare.staff?.regional ?? 0;
	let regional = nextRegional(current, needed, local);
	payRegionalPremium(world, regional, posts);
	return { needed, local, regional };
}

/**
 * Care the city's buildings can give: each kind's capacity scaled by its building's efficiency
 * and the share of clinical posts filled, and kept only where its provider also runs every kind
 * it depends on. Supervising specialists' teaching time leaves resident staff short by that
 * much. A game played with `staffing: "any"` staffs every building.
 */
export function clinicCare(world: World): Care {
	let open: Array<{ building: Building; capacity: Record<CareKind, number>; running: number }> = [];
	let posts: Post[] = [];
	let offered = new Map<string, Set<CareKind>>();
	let providers = providersByBuilding(world);
	for (let building of world.buildings()) {
		let capabilities = capabilitiesOf(building, world.content);
		let capacity = careCapacities(capabilities);
		if (CARE_KINDS.every((kind) => capacity[kind] === 0)) continue;
		let running = efficiency(building, world.content);
		open.push({ building, capacity, running });
		let jobs = Math.ceil((capabilities.jobs ?? 0) * staffingShare(world, building));
		posts.push({ building, needed: jobs * CLINICAL_SHARE * running });
		if (running === 0) continue;
		let provider = providers.get(building.id)?.id ?? building.id;
		let kinds = offered.get(provider) ?? new Set<CareKind>();
		for (let kind of CARE_KINDS) if (capacity[kind] > 0) kinds.add(kind);
		offered.set(provider, kinds);
	}
	let staffNeeded = posts.reduce((sum, post) => sum + post.needed, 0);
	let qualified = world.data.population[world.municipality]?.qualified ?? emptyQualified(0);
	let teaching = world.data.stats.higherEducation?.residency?.teaching ?? 0;
	let local = Math.max(
		0,
		qualifiedWorkers(qualified, AGE_BANDS, "nurse") +
			qualifiedWorkers(qualified, AGE_BANDS, "physician") -
			teaching,
	);
	let staff = local + (world.data.stats.healthcare.staff?.regional ?? 0);
	let staffed =
		world.data.config.settings.staffing === "any" || staffNeeded === 0
			? 1
			: Math.min(1, staff / staffNeeded);

	let capacity = noKinds();
	let blocked = noKinds();
	let sites = Object.fromEntries(CARE_KINDS.map((kind) => [kind, [] as Site[]])) as Record<
		CareKind,
		Site[]
	>;
	let full = new Map<string, Record<CareKind, number>>();
	for (let { building, capacity: own, running } of open) {
		full.set(building.id, own);
		let provider = providers.get(building.id)?.id ?? building.id;
		let kinds = offered.get(provider) ?? new Set<CareKind>();
		for (let kind of CARE_KINDS) {
			let units = Math.floor(own[kind] * running * staffed);
			if (units === 0) continue;
			if (CARE_DEPENDENCIES[kind].some((needed) => !kinds.has(needed))) {
				blocked[kind] += units;
				continue;
			}
			capacity[kind] += units;
			sites[kind].push({ building, capacity: units });
		}
	}
	return { capacity, blocked, staffNeeded, staff, staffed, sites, full, posts, local };
}

/**
 * The charge share residents face at public buildings under the health-charges policy: none when
 * care is free, the copay's share, or the whole regulated fee.
 */
export function publicChargeShare(world: World): number {
	let charges = policyFor(world.data, world.municipality, "health-charges");
	if (charges === null || charges.policy === "health-charges/free") return 0;
	if (charges.policy === "health-charges/full-fee") return 1;
	return charges.parameters.copayShare ?? 0;
}

/** Care residents forgo for the charges they face: a share of the uninsured's non-urgent need. */
function forgoneShare(world: World): number {
	return (1 - INSURED_SHARE) * FORGONE_PER_CHARGE * publicChargeShare(world);
}

/** Today's care by kind: what each building gave, what went elsewhere, and what was left. */
/**
 * Share of workers' days lost when nobody gets the primary care or the hospital beds they need:
 * an estimate on Latin American absenteeism of 3–4% of workdays, about half of it from illness
 * a clinic would have treated early or a ward would have cut short.
 */
export const WORKDAYS_LOST_UNTREATED = { primary: 0.015, inpatient: 0.025 } as const;

/**
 * Share of workers' days lost this month to illness left untreated: each kind's share of need
 * given neither in the city nor elsewhere, times what it costs at none given.
 */
export function workdaysLost(byKind: Pick<CareByKind, "primary" | "inpatient">): number {
	let lost = 0;
	for (let kind of ["primary", "inpatient"] as const) {
		let { need, treated, referred } = byKind[kind];
		if (need <= 0) continue;
		let untreated = Math.max(0, 1 - (treated + referred) / need);
		lost += untreated * WORKDAYS_LOST_UNTREATED[kind];
	}
	return lost;
}

/**
 * Workdays a household loses to each primary visit its exposure to dirt, dirty air or sewage
 * calls for: the sick adult, or the parent who stays home with a sick child.
 */
export const WORKDAYS_PER_EXPOSED_VISIT = 3;

/** Days a worker is due at work in a month. */
const WORKDAYS_PER_MONTH = 21;

/**
 * Share of workers' days lost this month to illness exposure causes, treated or not: the
 * primary visits it adds above what residents' ages call for, each costing a household's
 * worker a few days; a city without workers loses none.
 */
export function exposureWorkdaysLost(extraVisits: number, workers: number): number {
	if (workers <= 0 || extraVisits <= 0) return 0;
	return (extraVisits * WORKDAYS_PER_EXPOSED_VISIT) / (workers * WORKDAYS_PER_MONTH);
}

function allocateCare(world: World): Stats["healthcare"] {
	let cohorts = world.data.population[world.municipality]?.cohorts ?? [];
	let residents = totalPopulation(cohorts);
	let { need } = exposedNeed(world, cohorts);
	let care = clinicCare(world);
	let forgone = forgoneShare(world);
	let regional = residents <= 0 ? 1 : Math.min(1, REFERRAL_RESIDENTS / residents);
	let homes = homeDistricts(world);
	let byKind = {} as Record<CareKind, KindCare>;
	let served = new Map<string, number>();
	let weighted = { capacity: 0, demand: 0, treated: 0, referred: 0, unreached: 0, full: 0 };
	for (let kind of CARE_KINDS) {
		let needed = Math.round(need[kind]);
		let sought = Math.round(needed * (1 - forgone));
		let access = reach(world, sought, care.sites[kind], CLINIC_TRAVEL_MINUTES, homes);
		for (let [id, count] of Object.entries(access.byBuilding)) {
			let fullCapacity = care.full.get(id)?.[kind] ?? 0;
			if (fullCapacity > 0) served.set(id, Math.max(served.get(id) ?? 0, count / fullCapacity));
		}
		let left = sought - access.served;
		let referred = kind === "primary" ? 0 : Math.min(left, Math.round(needed * regional));
		let rest = left - referred;
		let unreachedShare = left === 0 ? 0 : access.unmet["no-reachable-provider"] / left;
		let unreached = Math.round(rest * unreachedShare);
		byKind[kind] = {
			need: needed,
			treated: access.served,
			referred,
			unreached: unreached + (needed - sought),
			full: rest - unreached,
			blocked: care.blocked[kind],
		};
		let weight = KIND_WEIGHT[kind];
		weighted.capacity += care.capacity[kind] * weight;
		weighted.demand += needed * weight;
		weighted.treated += access.served * weight;
		weighted.referred += referred * weight;
		weighted.unreached += byKind[kind].unreached * weight;
		weighted.full += byKind[kind].full * weight;
	}
	let load: Record<string, number> = {};
	for (let id of care.full.keys()) load[id] = served.get(id) ?? 0;
	let previous = world.data.stats.healthcare;
	return {
		capacity: Math.round(weighted.capacity),
		demand: Math.round(weighted.demand),
		treated: Math.min(Math.round(weighted.treated), Math.round(weighted.capacity)),
		unmet: { unreached: Math.round(weighted.unreached), full: Math.round(weighted.full) },
		referred: Math.round(weighted.referred),
		byKind,
		workdaysLost:
			workdaysLost(byKind) +
			exposureWorkdaysLost(
				need.primary -
					monthlyNeedByKind(cohorts, ageBandsFor(world.data.config.settings.fertility)).need
						.primary,
				world.data.stats.employed,
			),
		load,
		claims: previous.claims,
		staff: previous.staff,
		spending: previous.spending,
		...(previous.exposure === undefined ? {} : { exposure: previous.exposure }),
		firstBedReferral:
			previous.firstBedReferral ?? (byKind.inpatient.referred > 0 ? world.data.time : undefined),
	};
}

/**
 * A month's need of each kind, raised by the burden long exposure to dirty air and noise has
 * built up and by last month's overflowing cesspits, and children's by the waste they live
 * among; a game that counts none of these needs what its cohorts' ages alone call for.
 */
function exposedNeed(world: World, cohorts: ReadonlyArray<number>): KindNeed {
	let bands = ageBandsFor(world.data.config.settings.fertility);
	let base = monthlyNeedByKind(cohorts, bands);
	let counted = world.data.config.settings.exposureCare === "counted";
	let sewage = sewageOf(world);
	let children = cohorts.map((count, band) => (band < CHILD_BANDS ? count : 0));
	let adults = cohorts.map((count, band) => (band < CHILD_BANDS ? 0 : count));
	let childNeed = monthlyNeedByKind(children, bands);
	let adultNeed = monthlyNeedByKind(adults, bands);
	let dirty = dirtyCare(world, childNeed.need, adultNeed.need);
	let dirtyUrgent = dirtyCare(world, childNeed.urgent, adultNeed.urgent);
	let clean = CARE_KINDS.every((kind) => dirty[kind] === 0);
	if (!counted && sewage === null && clean) return base;
	let air = counted ? exposureFactors(world.data.stats.healthcare.exposure) : null;
	let need = noKinds();
	let urgent = noKinds();
	for (let kind of CARE_KINDS) {
		let factor = (air?.[kind] ?? 1) * (sewage?.[kind] ?? 1);
		need[kind] = base.need[kind] * factor + dirty[kind];
		urgent[kind] = base.urgent[kind] * factor + dirtyUrgent[kind];
	}
	return { need, urgent };
}

/** Age bands of children: under 5 and 5 to 14. */
const CHILD_BANDS = 2;

/**
 * The extra care last month's overflowing cesspits and dirty river call for, by kind, in a game
 * that simulates sanitation; null while none overflows and the river beside homes runs clean.
 */
function sewageOf(world: World): Record<CareKind, number> | null {
	let stats = world.data.stats.sanitation;
	if (!sanitationModelled(world) || sanitationGraced(world)) return null;
	let riverside = stats?.riverside ?? 0;
	if (stats === undefined || (stats.overflowing <= 0 && riverside <= 0)) return null;
	let sewage = sewageFactors(stats.overflowing, stats.sewered + stats.cesspits);
	let river = riversideFactors(riverside);
	let factors = noKinds();
	for (let kind of CARE_KINDS) factors[kind] = sewage[kind] * river[kind];
	return factors;
}

/**
 * Moves the exposure burden a month towards what today's air and noise would settle at, in a
 * game that counts it; a city nobody lives in keeps the burden it had.
 */
function updateExposure(world: World) {
	if (world.data.config.settings.exposureCare !== "counted") return;
	let target = exposureTarget(world);
	if (target === null) return;
	world.data.stats.healthcare.exposure = nextBurden(world.data.stats.healthcare.exposure, target);
}

/**
 * Last month's deaths from urgent care: every urgent unit left untreated carries the full
 * fatality, and every one sent to another town a share of it for the transfer.
 */
function urgentDeaths(world: World): number {
	let byKind = world.data.stats.healthcare.byKind;
	if (byKind === undefined) return 0;
	let cohorts = world.data.population[world.municipality]?.cohorts ?? [];
	let { urgent } = exposedNeed(world, cohorts);
	let expected = 0;
	for (let kind of CARE_KINDS) {
		let { need, unreached, full, referred } = byKind[kind];
		if (need <= 0) continue;
		let untreated = Math.min(need, unreached + full) / need;
		let away = referred / need;
		expected += urgent[kind] * (untreated + away * REFERRAL_FATALITY);
	}
	return stochasticRound(expected * UNTREATED_URGENT_FATALITY, world.random("healthcare"));
}

/**
 * Pays a month of what health buildings spend beyond base wages and upkeep: clinical pay above
 * the base wage for the staff at work, and supplies in proportion to the care each gave.
 */
function paySpending(world: World): { pay: number; supplies: number } {
	let wage = world.data.config.prices.wage * wageLevel(world);
	let load = world.data.stats.healthcare.load ?? {};
	let spent = { pay: 0, supplies: 0 };
	let { external } = world.data.city;
	let providers = providersByBuilding(world);
	for (let building of world.buildings()) {
		let capabilities = capabilitiesOf(building, world.content);
		let supplies = capabilities.careSupplies ?? 0;
		if (supplies === 0 && load[building.id] === undefined) continue;
		let payer = providers.get(building.id)?.account ?? building.owner;
		let pay = toCentavos(building.workers * wage * HEALTH_PAY_SUPPLEMENT);
		spent.pay += world.transfer(payer, external, pay, "clinical-pay");
		let used = toCentavos(supplies * Math.min(1, load[building.id] ?? 0));
		spent.supplies += world.transfer(payer, external, used, "care-supplies");
	}
	return spent;
}

/**
 * Bills last month's care at charging providers: private ones at the regulated fee, public ones
 * at the share the health-charges policy sets, which is none while public care is free.
 */
function billMonth(world: World) {
	let byKind = world.data.stats.healthcare.byKind;
	let cohorts = world.data.population[world.municipality]?.cohorts ?? [];
	let share = publicChargeShare(world);
	let publicAccounts = new Set(Object.values(world.data.governments).map((each) => each.account));
	let weights = new Map<string, number>();
	let charged = noKinds();
	let sites = clinicCare(world).sites;
	let providers = providersByBuilding(world);
	for (let kind of CARE_KINDS) {
		let care = byKind?.[kind];
		if (care === undefined || care.need <= 0) continue;
		let billable = 0;
		let total = 0;
		for (let site of sites[kind]) {
			let account = providers.get(site.building.id)?.account ?? site.building.owner;
			let factor = publicAccounts.has(account) ? share : 1;
			let weight = site.capacity * KIND_WEIGHT[kind] * factor;
			total += site.capacity;
			billable += site.capacity * factor;
			if (weight > 0) weights.set(account, (weights.get(account) ?? 0) + weight);
		}
		if (total > 0) charged[kind] = (care.treated / care.need) * (billable / total);
	}
	if (weights.size === 0) {
		world.data.stats.healthcare.claims = noClaims();
		return;
	}
	let episodes = treatedEpisodes(
		cohorts,
		(service) => charged[kindOfService(service)],
		world.random("healthcare"),
		ageBandsFor(world.data.config.settings.fertility),
	);
	let billed = billCare(world, episodes, weights, world.data.advances ?? []);
	world.data.stats.healthcare.claims = billed.claims;
	world.data.advances = billed.advances;
}

/** Runs daily, after census; untreated urgent care takes its toll on the first day of a month. */
export const healthcare: System = {
	name: "healthcare",
	interval: DAY,
	owns: ["stats.healthcare", "advances"],
	phases: {
		/**
		 * Gives every new health building a provider, then on the first day of a month, before
		 * residents are housed, takes the deaths of urgent care last month left untreated.
		 */
		declare({ world, request }) {
			request("providers", { kind: "sync", service: "health" });
			if (world.data.time % MONTH !== 0) return;
			let deaths = urgentDeaths(world);
			if (deaths === 0) return;
			let cohorts = world.data.population[world.municipality]?.cohorts ?? [];
			let profile = urgentNeed(
				careNeedByBand(cohorts, ageBandsFor(world.data.config.settings.fertility)),
			);
			request("population", { kind: "remove", count: deaths, profile, flow: "deaths" });
		},
		allocate({ world }) {
			world.data.stats.healthcare = allocateCare(world);
		},
		/**
		 * On the first day of a month, staffs health buildings, pays their clinical pay and
		 * supplies, and bills charged care to private plans, the public plan and households.
		 */
		settle({ world }) {
			if (world.data.time % MONTH !== 0) return;
			world.data.stats.healthcare.staff = recruit(world, clinicCare(world));
			world.data.stats.healthcare.spending = paySpending(world);
			updateExposure(world);
			billMonth(world);
		},
	},
	invariants: [
		{
			name: "claims-settled-once",
			watch: () => (world) => {
				let claims = world.data.stats.healthcare.claims;
				let parts =
					claims.privatePays + claims.publicPays + claims.paidNow + claims.advanced + claims.unpaid;
				return parts === claims.charged ? [] : [`${parts} settled of ${claims.charged} charged`];
			},
		},
		{
			name: "treatment-within-capacity",
			watch: () => (world) => {
				let { capacity, demand, treated } = world.data.stats.healthcare;
				if (treated <= capacity && treated <= demand) return [];
				return [`${treated} treated with capacity ${capacity} for a need of ${demand}`];
			},
		},
	],
};

/**
 * Weekly migration across the city's border, driven by household budgets and access to schools and
 * care. Households move in for vacant homes and open jobs when what they would keep beats the
 * region's income; they leave when out of work, outpaid by the region, or short of services.
 *
 * Owns the city's cohorts' arrivals and departures and the savings migrants bring and take; reads the
 * census's stats, buildings and the households account; runs weekly, before demographics. Those
 * the city prices out of every home within reach leave by their own classes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ArrivalCause, CareShortfall, DepartureCause } from "../diagnostics";
import type { System } from "../system";
import type { ServiceRepute } from "../types";
import type { World } from "../world";

import { WEEK } from "../calendar";
import { CARE_KINDS } from "../care-kinds";
import { arrivalClasses, serviceLeavers, wasteArrivals, wasteLeavers } from "../class-income";
import { EMIGRANT_PROFILE, MIGRANT_PROFILE, stochasticRound, totalPopulation } from "../demography";
import { connectionsOf, departureLimit } from "../growth";
import {
	arrivingHousehold,
	cityShare,
	regionDepartureShare,
	residentHousehold,
	vacantDwellings,
} from "../households";
import { homeRent, pricedOut, rentBurden } from "../housing";
import { housingCapacity } from "../indicators";
import { roundCentavos, toCentavos, toUnits } from "../money";
import { policyFor } from "../policies";
import { currentAccess, nextRepute, serviceAccess } from "../service-pull";
import { HOUSING_PRESSURE } from "../social-classes";
import { regionalIncome } from "../wage-level";
import { dirtShare, wasteCollected } from "../waste";

/** Runs weekly, after utilities and before demographics and the census. */
export const migration: System = {
	name: "migration",
	interval: WEEK,
	owns: ["serviceRepute"],
	phases: {
		declare({ world, request }) {
			let cohorts = world.data.population[world.municipality]?.cohorts;
			if (cohorts === undefined) return;
			let random = world.random("migration");
			let { stats } = world.data;
			let { migration: rules, prices } = world.data.config;
			let { external, households } = world.data.city;

			let regionIncome = regionalIncome(world, rules.referenceIncome);
			let offer = arrivingHousehold(world);
			let room = housingCapacity(world) - totalPopulation(cohorts);
			let openJobs =
				stats.jobs - stats.employed + (connectionsOf(world).regionalJobs - stats.commuters);
			let movers =
				offer === null || offer.workers === 0 || room <= 0
					? 0
					: Math.min(offer.dwellings, Math.max(0, openJobs) / offer.workers);
			let choosing = offer === null ? 0 : cityShare(offer.value, regionIncome, rules.elasticity);
			let felt = world.data.config.settings.missingServices;
			let repute: ServiceRepute | undefined;
			if (felt === "felt") {
				repute = nextRepute(world.data.serviceRepute, currentAccess(stats));
				world.data.serviceRepute = repute;
			}
			let clean = wasteCollected(world) ? 1 - dirtShare(world) : 1;
			let byClass =
				world.data.config.settings.wasteTolerance === "by-class" &&
				world.data.config.settings.arrivals === "open-posts";
			let services = serviceAccess(
				stats,
				totalPopulation(cohorts),
				felt,
				repute,
				byClass ? 1 : clean,
			);
			if (byClass) services = { ...services, clean };
			let arrivalMix =
				world.data.config.settings.arrivals === "open-posts" && offer !== null
					? arrivingMix(world, offer.size, byClass ? avoidedDirt(world, clean) : 0)
					: null;
			let reach = arrivalMix === null ? 1 : arrivalMix.reduce((sum, share) => sum + share, 0);
			let expected =
				offer === null
					? 0
					: movers * rules.arrivalShare * choosing * services.pull * offer.size * reach;
			let arrivals = Math.min(Math.max(0, room), stochasticRound(expected, random));
			if (arrivals > 0) {
				request("population", {
					kind: "add",
					count: arrivals,
					profile: MIGRANT_PROFILE,
					flow: "arrivals",
					...(arrivalMix === null ? {} : { classes: arrivalMix }),
				});
				let savings = toCentavos(arrivals * prices.migrantSavings);
				world.transfer(external, households, savings, "migrant-savings");
			}

			let home = residentHousehold(world);
			let homes = home === null || home.size === 0 ? 0 : totalPopulation(cohorts) / home.size;
			let regionLead = home === null ? 0 : regionIncome - home.value;
			let savings = homes === 0 ? 0 : toUnits(world.balance(households)) / homes;
			let living = home === null ? 0 : home.rent + home.bills + home.schooling + home.healthcare;
			let priced = pricedOut(world);
			let { cause, leaving, classes } = departureCause(world, {
				homes,
				home,
				savings,
				living,
				priced,
				regionLead,
				servicesLeaving: services.leaving,
				felt: felt === "felt",
				dirt: byClass ? 1 - clean : 0,
			});
			let residents = totalPopulation(cohorts);
			let departures = Math.min(
				departureLimit(world, residents),
				stochasticRound(leaving * rules.departureShare * (home?.size ?? 0), random),
			);
			if (departures > 0) {
				let left = request("population", {
					kind: "remove",
					count: departures,
					profile: EMIGRANT_PROFILE,
					flow: "departures",
					...(classes === undefined ? {} : { classes }),
				});
				departures = left;
				let share = roundCentavos((world.balance(households) * left) / residents);
				world.transfer(households, external, share, "emigrant-savings");
			}

			world.report("migration", {
				arrivals,
				departures,
				arrival: {
					cause: arrivalCause(offer === null || room <= 0, openJobs, choosing),
					budget: offer,
					referenceIncome: regionIncome,
					share: choosing,
					vacantDwellings: offer?.dwellings ?? 0,
					openJobs,
					movers,
				},
				services,
				unreached: {
					pupils: stats.education.unmet.unreached,
					buses: busesRun(world),
				},
				care: careShortfalls(world),
				...(world.data.stats.healthcare.exposure === undefined
					? {}
					: { exposure: world.data.stats.healthcare.exposure }),
				departure: {
					cause,
					budget: home,
					regionLead,
					paybackMonths: rules.paybackMonths,
					movingCost: rules.movingCost,
					savings,
					livingCost: living,
					unemployed: stats.unemployed,
					pricedOut: priced,
					scarcity: stats.housing?.scarcity ?? 1,
				},
			});
		},
	},
};

/** The classes arriving families come in, within reach of a home, minus those the dirt repels. */
function arrivingMix(world: World, size: number, dirt: number): number[] | null {
	let mix = withinReach(world, arrivalClasses(world, size));
	return mix !== null && dirt > 0 ? wasteArrivals(mix, dirt) : mix;
}

/** What a month's departure decision weighs, beyond the world itself. */
interface Leaving {
	homes: number;
	home: ReturnType<typeof residentHousehold>;
	/** Each household's savings and monthly cost of living, in currency units. */
	savings: number;
	living: number;
	/** Residents of each class no home in the city fits. */
	priced: number[];
	/** How much more a household earns elsewhere in the region, in currency units a month. */
	regionLead: number;
	/** Weekly share of households leaving over missing services. */
	servicesLeaving: number;
	felt: boolean;
	/** The dirt the classes judge by their own tolerance; 0 when every class judges it alike. */
	dirt: number;
}

/**
 * Households leaving this month and the cause that weighs most: the first of savings run out,
 * being priced out or missing services, unless the region's better pay lures more; felt services
 * and uncollected waste add their own leavers, and name the cause when they are the larger share.
 */
function departureCause(
	world: World,
	{ homes, home, savings, living, priced, regionLead, servicesLeaving, felt, dirt }: Leaving,
): { cause: DepartureCause; leaving: number; classes: number[] | undefined } {
	let { stats } = world.data;
	let rules = world.data.config.migration;
	let cause: DepartureCause = null;
	let leaving = 0;
	let classes: number[] | undefined;
	let pricedPeople = priced.reduce((sum, count) => sum + count, 0);
	if (homes > 0 && savings < living && stats.laborForce > 0 && stats.unemployed > 0) {
		cause = "savings-exhausted";
		leaving = stats.unemployed / (stats.laborForce / homes);
	} else if (homes > 0 && pricedPeople > 0 && (home?.size ?? 0) > 0) {
		cause = "priced-out";
		leaving = pricedPeople / (home?.size ?? 1);
		classes = priced;
	} else if (homes > 0 && servicesLeaving > 0) {
		cause = "services-missing";
		leaving = homes * servicesLeaving;
	}
	let lured = homes * regionDepartureShare(regionLead, rules.paybackMonths, rules.movingCost);
	if (lured > 0 && lured >= leaving) {
		cause = "region-pays-better";
		leaving = lured;
		classes = undefined;
	}
	if (felt && cause !== null && cause !== "services-missing" && homes > 0) {
		let families = homes * servicesLeaving;
		if (families > leaving) {
			cause = "services-missing";
			classes = undefined;
		}
		leaving += families;
	}
	let residents = world.data.population[world.municipality]?.classes ?? [];
	if (dirt > 0 && homes > 0) {
		let leavers = wasteLeavers(residents, dirt);
		let families = leavers.reduce((sum, count) => sum + count, 0) / (home?.size ?? 1);
		if (families > leaving) {
			cause = "waste-uncollected";
			classes = leavers;
		}
		leaving += families;
	}
	if (cause === "services-missing" && world.data.config.settings.wageLevel === "town") {
		classes = serviceLeavers(residents);
	}
	return { cause, leaving, classes };
}

/**
 * How dirty families choosing the city believe it to be: what they see today, or what residents
 * have lived with lately when that is worse, so the better-off return only as word of clean
 * streets spreads after collection resumes.
 */
function avoidedDirt(world: World, clean: number): number {
	let remembered = world.data.opinion.waste ?? 1;
	return Math.max(1 - clean, 1 - remembered);
}

/**
 * The arriving class mix without the classes the cheapest vacant home would price out at once:
 * a family that could pay no rent the city offers stays where it is, so the shares that remain
 * sum below 1 by those who stayed. Null when no post is open.
 */
function withinReach(world: World, classes: number[] | null): number[] | null {
	if (classes === null) return null;
	let fallback = HOUSING_PRESSURE[world.data.config.settings.housingPressure].fallback;
	if (!Number.isFinite(fallback)) return classes;
	let cheapest = Infinity;
	for (let building of world.buildings()) {
		if (vacantDwellings(building, world.content) <= 0) continue;
		cheapest = Math.min(cheapest, homeRent(world, building));
	}
	if (!Number.isFinite(cheapest)) return classes;
	return classes.map((share, index) => (rentBurden(world, cheapest, index) > fallback ? 0 : share));
}

/** Whether a school bus policy extends how far the city's pupils reach a school. */
function busesRun(world: World): boolean {
	let policy = policyFor(world.data, world.municipality, "school-transport");
	return policy !== null && policy.policy !== "school-transport/none";
}

/**
 * What decided the week's arrivals: no dwelling to move into, no job to come for, or the
 * comparison of budgets, which the city wins when more than half of movers would choose it.
 */
function arrivalCause(noDwelling: boolean, openJobs: number, share: number): ArrivalCause {
	if (noDwelling) return "no-vacant-dwelling";
	if (openJobs <= 0) return "no-open-job";
	return share < 0.5 ? "region-pays-better" : "chosen";
}

/**
 * Every kind of care with something to tell: units untreated, referred or idle this month, and
 * the week the city first sent residents to another town for a hospital bed.
 */
function careShortfalls(world: World): CareShortfall[] {
	let { byKind, firstBedReferral } = world.data.stats.healthcare;
	if (byKind === undefined) return [];
	let shortfalls: CareShortfall[] = [];
	for (let kind of CARE_KINDS) {
		let care = byKind[kind];
		let unmet = care.unreached + care.full;
		let firstReferral =
			kind === "inpatient" &&
			firstBedReferral !== undefined &&
			world.data.time - firstBedReferral < WEEK;
		if (unmet + care.referred + care.blocked === 0 && !firstReferral) continue;
		shortfalls.push({ kind, unmet, referred: care.referred, blocked: care.blocked, firstReferral });
	}
	return shortfalls;
}

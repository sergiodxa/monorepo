/**
 * Clinics: the care a city's clinics can give given the nurses and physicians it has, the care
 * its residents need, and the deaths that follow when urgent care goes untreated. Rooms without
 * clinical staff treat nobody, so a city grows its care by growing its health workforce.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Post, Site } from "../catchment";
import type { StaffPosts } from "../recruitment";
import type { System } from "../system";
import type { World } from "../world";

import { DAY, MONTH } from "../calendar";
import { careNeedByBand, totalNeed, urgentNeed } from "../care";
import { billCare, treatedEpisodes } from "../care-billing";
import { reach } from "../catchment";
import { AGE_BANDS, healthcareNeed, stochasticRound } from "../demography";
import { efficiency } from "../indicators";
import { providerOf } from "../providers";
import { emptyQualified, qualifiedWorkers } from "../qualifications";
import { nextRegional, noStaff, payRegionalPremium } from "../recruitment";
import { capabilitiesOf } from "../technology";

/** Share of a clinic's positions that are clinical; the rest run the building. */
export const CLINICAL_SHARE = 0.6;

/**
 * Share of untreated urgent episodes that end in death: emergencies, deliveries and intensive
 * care with no clinic to reach. Illustrative, to be calibrated by experiments.
 */
export const UNTREATED_URGENT_FATALITY = 0.02;

/** What the city's clinics can treat today. */
export interface Care {
	capacity: number;
	staffNeeded: number;
	staff: number;
	/** Share of clinical positions filled, 1 when no clinic needs staff. */
	staffed: number;
	/** Each operating clinic and the care its staff can give. */
	sites: Site[];
	/** Each operating clinic and the clinical posts it needs. */
	posts: Post[];
	/** Nurses and physicians among residents, before regional staff. */
	local: number;
}

/** The longest trip to a clinic, in minutes by road, that patients make. */
export const CLINIC_TRAVEL_MINUTES = 60;

/**
 * This month's clinical staff: residents first, then regional hires closing a third of the
 * gap, paid their premium. With any staff allowed, clinics need no posts filled.
 */
function recruit(world: World, clinics: Care): StaffPosts {
	let { staffNeeded: needed, local, posts } = clinics;
	if (world.data.config.settings.staffing === "any") return noStaff();
	let current = world.data.stats.healthcare.staff?.regional ?? 0;
	let regional = nextRegional(current, needed, local);
	payRegionalPremium(world, regional, posts);
	return { needed, local, regional };
}

/**
 * Care clinics can give: every operating clinic's capacity, scaled by the share of its clinical
 * positions that nurses and physicians, residents or regional hires, fill. A game played with `staffing: "any"` staffs every
 * clinic.
 */
export function clinicCare(world: World): Care {
	let open: Site[] = [];
	let posts: Post[] = [];
	for (let building of world.buildings()) {
		let capabilities = capabilitiesOf(building, world.content);
		let care = capabilities.healthcare ?? 0;
		if (care === 0) continue;
		let running = efficiency(building, world.content);
		open.push({ building, capacity: care * running });
		posts.push({ building, needed: (capabilities.jobs ?? 0) * CLINICAL_SHARE * running });
	}
	let staffNeeded = posts.reduce((sum, post) => sum + post.needed, 0);
	let qualified = world.data.population[world.municipality]?.qualified ?? emptyQualified(0);
	let local =
		qualifiedWorkers(qualified, AGE_BANDS, "nurse") +
		qualifiedWorkers(qualified, AGE_BANDS, "physician");
	let staff = local + (world.data.stats.healthcare.staff?.regional ?? 0);
	let staffed =
		world.data.config.settings.staffing === "any" || staffNeeded === 0
			? 1
			: Math.min(1, staff / staffNeeded);
	let sites = open.map((site) => ({ ...site, capacity: Math.floor(site.capacity * staffed) }));
	let capacity = sites.reduce((sum, site) => sum + site.capacity, 0);
	return { capacity, staffNeeded, staff, staffed, sites, posts, local };
}

/** Runs daily, after census; untreated urgent care takes its toll on the first day of a month. */
export const healthcare: System = {
	name: "healthcare",
	interval: DAY,
	owns: ["stats.healthcare", "advances"],
	phases: {
		/**
		 * Gives every new clinic a provider, then on the first day of a month, before residents are
		 * housed, takes the deaths of urgent care yesterday's clinics left untreated.
		 */
		declare({ world, request }) {
			request("providers", { kind: "sync", service: "health" });
			if (world.data.time % MONTH !== 0) return;
			let { demand, treated } = world.data.stats.healthcare;
			if (demand === 0 || !Number.isFinite(treated)) return;
			let cohorts = world.data.population[world.municipality]?.cohorts ?? [];
			let urgent = urgentNeed(careNeedByBand(cohorts));
			let deaths = stochasticRound(
				(totalNeed(urgent) / 12) * (1 - treated / demand) * UNTREATED_URGENT_FATALITY,
				world.random("healthcare"),
			);
			if (deaths === 0) return;
			request("population", { kind: "remove", count: deaths, profile: urgent, flow: "deaths" });
		},
		allocate({ world }) {
			let cohorts = world.data.population[world.municipality]?.cohorts ?? [];
			let demand = Math.round(healthcareNeed(cohorts));
			let { capacity, sites } = clinicCare(world);
			let access = reach(world, demand, sites, CLINIC_TRAVEL_MINUTES);
			world.data.stats.healthcare = {
				capacity,
				demand,
				treated: access.served,
				unmet: { unreached: access.unmet["no-reachable-provider"], full: access.unmet.full },
				claims: world.data.stats.healthcare.claims,
				staff: world.data.stats.healthcare.staff,
			};
		},
		/**
		 * On the first day of a month, bills the month's treated care to private plans, the public
		 * plan and households, advances what households cannot pay, and collects instalments.
		 */
		settle({ world }) {
			if (world.data.time % MONTH !== 0) return;
			world.data.stats.healthcare.staff = recruit(world, clinicCare(world));
			let { demand, treated } = world.data.stats.healthcare;
			let cohorts = world.data.population[world.municipality]?.cohorts ?? [];
			let share = demand === 0 ? 0 : treated / demand;
			let episodes = treatedEpisodes(cohorts, share, world.random("healthcare"));
			let weights = new Map<string, number>();
			for (let site of clinicCare(world).sites) {
				let account = providerOf(world, site.building.id)?.account ?? site.building.owner;
				weights.set(account, (weights.get(account) ?? 0) + site.capacity);
			}
			let billed = billCare(world, episodes, weights, world.data.advances ?? []);
			world.data.stats.healthcare.claims = billed.claims;
			world.data.advances = billed.advances;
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

/**
 * The starting political geography of a new world, as data: territories, the governments that
 * hold authority over them and the powers each one holds. The default models Argentina, a
 * federal country whose autonomous capital, Buenos Aires, governs itself like a province.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ScenarioChamber } from "./elections";
import type { Step } from "./opening";
import type { ScenarioAggregate } from "./region";
import type { RevenueSharingRule } from "./sharing";
import type { Power, SavedWorldState, TaxKind, TaxRates } from "./types";

import { DEFAULT_PROPERTY_RATES, PROPERTY_BANDS } from "./taxes";

/** A territory in the scenario; `playable` marks the one the map covers in detail. */
export interface ScenarioTerritory {
	id: string;
	kind: string;
	name: string;
	/** What players call it day to day, where `name` is the formal title. */
	shortName?: string;
	parent: string | null;
	playable?: boolean;
}

/** A government in the scenario, with the powers its constitution grants it. */
export interface ScenarioGovernment {
	id: string;
	name: string;
	jurisdiction: string;
	powers: Power[];
	taxRates: TaxRates;
	/** The kinds of tax it collects. */
	levies: TaxKind[];
	/** For a joint authority, the governments that share it. */
	members?: string[];
	/** Whether it starts with the treasury that funds the founding grant. */
	funder?: boolean;
	/** Whether the player acts as this government. */
	player?: boolean;
}

/** A political geography: territories from the world down, and their governments. */
export interface Scenario {
	name: string;
	territories: ScenarioTerritory[];
	governments: ScenarioGovernment[];
	/** How taxes are shared when a game shares them; a game that does not keeps none. */
	revenueSharing: RevenueSharingRule[];
	/** Steps that build a developed start at minute 0, already built and paid as founding capital. */
	opening?: Step[];
	/** The playable city's residents by age band at founding, booked under the `founding` flow. */
	population?: number[];
	/**
	 * Opening balances in currency units, by government id, or `households` and `businesses` for
	 * the city's: each account starts at exactly this balance, funded as founding capital.
	 */
	balances?: Record<string, number>;
	/** Simulated months run after the opening, before the player takes over, so developers build. */
	warmupMonths?: number;
	/**
	 * Catalog policies in force from the founding, each enacted by the government that holds its
	 * power over the playable city; saves from before a policy existed keep none.
	 */
	policies?: string[];
	/**
	 * A stored world the game starts from in place of the founding: the scenario editor's capture
	 * or a large city shipped whole. It is checked against every invariant before it plays.
	 */
	start?: SavedWorldState;
	/** The cities around the playable one, simulated in aggregate. */
	aggregates: ScenarioAggregate[];
	/** The chambers that vote governments' bills when a game plays with them. */
	chambers?: ScenarioChamber[];
}

/**
 * Argentina's federal revenue sharing (Law 23.548), applied to the national income tax collected
 * in the city: 42.34% to the nation, 54.66% to the provinces with Buenos Aires's 19.93%
 * coefficient, a 2% recovery share of which Buenos Aires holds 1.5701 points, and 2.95% of the
 * pool to the city from the nation's portion, the share the Supreme Court restored in 2022.
 * The 1% discretionary fund and the other provinces' shares stay with the nation.
 */
export const COPARTICIPACION: RevenueSharingRule = {
	id: "coparticipacion",
	collector: "g-ar",
	taxes: ["income"],
	primary: [
		{ to: "g-ar-caba", share: 0.0295 },
		{ to: "provinces", share: 0.5466 },
		{ to: "recovery", share: 0.02 },
	],
	secondary: [
		{ from: "provinces", to: "g-ar-ba", coefficient: 0.1993 },
		{ from: "recovery", to: "g-ar-ba", coefficient: 0.785 },
	],
};

/**
 * The Provincia de Buenos Aires's cities around the playable one, governed by the province: the
 * conurbano's north, west and south corridors and its main cities, with 2022 census populations
 * rounded, the land each has left to build on, and positions in kilometres from the city.
 */
export const BUENOS_AIRES_CITIES: ScenarioAggregate[] = [
	{
		territory: "t-ar-ba-norte",
		population: 3_400_000,
		developableLand: 6_000,
		position: { x: -10, y: -25 },
	},
	{
		territory: "t-ar-ba-oeste",
		population: 4_000_000,
		developableLand: 5_000,
		position: { x: -25, y: 0 },
	},
	{
		territory: "t-ar-ba-sur",
		population: 4_400_000,
		developableLand: 7_000,
		position: { x: 5, y: 25 },
	},
	{
		territory: "t-ar-ba-la-plata",
		population: 900_000,
		developableLand: 4_000,
		position: { x: 45, y: 50 },
	},
	{
		territory: "t-ar-ba-mar-del-plata",
		population: 680_000,
		developableLand: 3_000,
		position: { x: 300, y: 330 },
	},
	{
		territory: "t-ar-ba-bahia-blanca",
		population: 340_000,
		developableLand: 2_500,
		position: { x: -330, y: 520 },
	},
];

/**
 * Argentina's federal structure, reduced to what the first playable city needs. The nation keeps
 * policing and ports; the Autonomous City of Buenos Aires, the player, holds provincial-level
 * powers; commuter rail across the metropolitan area belongs to an authority city and province share.
 */
export const ARGENTINA: Scenario = {
	name: "Argentina — Ciudad Autónoma de Buenos Aires",
	territories: [
		{ id: "t-world", kind: "world", name: "World", parent: null },
		{ id: "t-ar", kind: "country", name: "Argentina", parent: "t-world" },
		{ id: "t-ar-ba", kind: "province", name: "Provincia de Buenos Aires", parent: "t-ar" },
		{
			id: "t-ar-caba",
			kind: "autonomous-city",
			name: "Ciudad Autónoma de Buenos Aires",
			shortName: "Buenos Aires",
			parent: "t-ar",
			playable: true,
		},
		{
			id: "t-ar-amba",
			kind: "metropolitan-area",
			name: "Área Metropolitana de Buenos Aires",
			parent: "t-ar",
		},
		{ id: "t-ar-ba-norte", kind: "aggregate-city", name: "Conurbano Norte", parent: "t-ar-ba" },
		{ id: "t-ar-ba-oeste", kind: "aggregate-city", name: "Conurbano Oeste", parent: "t-ar-ba" },
		{ id: "t-ar-ba-sur", kind: "aggregate-city", name: "Conurbano Sur", parent: "t-ar-ba" },
		{ id: "t-ar-ba-la-plata", kind: "aggregate-city", name: "La Plata", parent: "t-ar-ba" },
		{
			id: "t-ar-ba-mar-del-plata",
			kind: "aggregate-city",
			name: "Mar del Plata",
			parent: "t-ar-ba",
		},
		{ id: "t-ar-ba-bahia-blanca", kind: "aggregate-city", name: "Bahía Blanca", parent: "t-ar-ba" },
	],
	governments: [
		{
			id: "g-ar",
			name: "Gobierno Nacional",
			jurisdiction: "t-ar",
			powers: [
				"taxation",
				"foreign-policy",
				"regulation",
				"infrastructure",
				"public-spending",
				"policing",
				"ports",
			],
			taxRates: {
				income: 0.05,
				business: 0.05,
				property1: 0,
				property2: 0,
				property3: 0,
				property4: 0,
				property5: 0,
			},
			levies: ["income"],
			funder: true,
		},
		{
			id: "g-ar-ba",
			name: "Gobierno de la Provincia de Buenos Aires",
			jurisdiction: "t-ar-ba",
			powers: [
				"taxation",
				"urban-planning",
				"transportation",
				"infrastructure",
				"education",
				"healthcare",
				"public-spending",
				"regulation",
			],
			taxRates: {
				income: 0.03,
				business: 0.04,
				property1: 0,
				property2: 0,
				property3: 0,
				property4: 0,
				property5: 0,
			},
			levies: ["business"],
		},
		{
			id: "g-ar-caba",
			name: "Gobierno de la Ciudad de Buenos Aires",
			jurisdiction: "t-ar-caba",
			powers: [
				"taxation",
				"urban-planning",
				"transportation",
				"infrastructure",
				"education",
				"healthcare",
				"public-spending",
				"regulation",
				"urban-services",
			],
			taxRates: { income: 0.04, business: 0.05, ...DEFAULT_PROPERTY_RATES },
			levies: ["business", ...PROPERTY_BANDS],
			player: true,
		},
		{
			id: "g-ar-amba-rail",
			name: "Autoridad Metropolitana de Transporte Ferroviario",
			jurisdiction: "t-ar-amba",
			powers: ["commuter-rail"],
			taxRates: {
				income: 0,
				business: 0,
				property1: 0,
				property2: 0,
				property3: 0,
				property4: 0,
				property5: 0,
			},
			levies: [],
			members: ["g-ar-caba", "g-ar-ba"],
		},
	],
	revenueSharing: [COPARTICIPACION],
	policies: [
		"school-funding/per-student-payment",
		"grade-progression/strict",
		"scholarships/merit-tiers",
		"health-coverage/universal-public-insurance",
		"health-coordination/private-primary",
		"health-advances/recoverable-advances",
	],
	aggregates: BUENOS_AIRES_CITIES,
	chambers: [
		{
			id: "c-ar-caba",
			government: "g-ar-caba",
			executive: "governing",
			chair: "governing",
			blocs: [
				{ id: "governing", seats: 24, supportThreshold: 0 },
				{
					id: "moderate-opposition",
					seats: 20,
					supportThreshold: 0.5,
					emergencySupport: true,
					proposes: "deficit",
				},
				{
					id: "hard-opposition",
					seats: 16,
					supportThreshold: 0.65,
					proposes: "unpopular",
				},
			],
			elections: {
				month: 10,
				everyYears: 2,
				firstYear: 2025,
				classes: [
					{ governing: 12, "moderate-opposition": 10, "hard-opposition": 8 },
					{ governing: 12, "moderate-opposition": 10, "hard-opposition": 8 },
				],
				voteWeights: { "moderate-opposition": 0.6, "hard-opposition": 0.4 },
			},
		},
	],
};

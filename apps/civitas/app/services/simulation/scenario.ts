/**
 * The starting political geography of a new world, as data: territories, the governments that
 * hold authority over them and the powers each one holds. The default models Argentina, a
 * federal country whose autonomous capital, Buenos Aires, governs itself like a province.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Power, TaxRates } from "./types";

/** A territory in the scenario; `playable` marks the one the map covers in detail. */
export interface ScenarioTerritory {
	id: string;
	kind: string;
	name: string;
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
}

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
			parent: "t-ar",
			playable: true,
		},
		{
			id: "t-ar-amba",
			kind: "metropolitan-area",
			name: "Área Metropolitana de Buenos Aires",
			parent: "t-ar",
		},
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
			taxRates: { income: 0.05, business: 0.05 },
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
			taxRates: { income: 0.03, business: 0.04 },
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
			],
			taxRates: { income: 0.04, business: 0.05 },
			player: true,
		},
		{
			id: "g-ar-amba-rail",
			name: "Autoridad Metropolitana de Transporte Ferroviario",
			jurisdiction: "t-ar-amba",
			powers: ["commuter-rail"],
			taxRates: { income: 0, business: 0 },
			members: ["g-ar-caba", "g-ar-ba"],
		},
	],
};

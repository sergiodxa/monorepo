/**
 * The sanitation solve for one network component: where each building's wastewater goes
 * (treated, discharged untreated, soaked into the ground or overflowing to the surface) and what
 * it carries to the outfall and the aquifer. A pure function, so utilities and tests share it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * Metres between the ground and the water table below which a cesspit or septic field stops
 * absorbing: the pit stands in saturated ground, so its wastewater surfaces instead.
 */
export const SEPTIC_MIN_DEPTH = 1.5;

/** Pollutant masses carried by wastewater, in kg a day. */
export interface SanitationLoads {
	/** Biochemical oxygen demand. */
	bod: number;
	nitrogen: number;
}

/** One building's wastewater and how it is disposed of, for a day. */
export interface SanitationBuilding {
	id: string;
	/** m³ a day returned as wastewater. */
	wastewater: number;
	/** What that wastewater carries, in kg a day. */
	loads: SanitationLoads;
	/** Whether a sewer runs along its edge; otherwise it uses on-site sanitation. */
	sewered: boolean;
	/** m³ a day its soil absorbs from a cesspit or septic field, used only when unsewered. */
	onSiteAbsorption: number;
	/** Metres from the ground under it down to the water table. */
	waterTableDepth: number;
}

/** The share of each load a treatment level removes, from 0 to 1. */
export interface TreatmentRemoval {
	bod: number;
	nitrogen: number;
}

/** A sewer component: the buildings on it and what serves them. */
export interface SanitationComponent {
	buildings: ReadonlyArray<SanitationBuilding>;
	/** m³ a day the component's treatment plants treat. */
	treatmentCapacity: number;
	/** What the component's treatment removes from the flow it treats. */
	removal: TreatmentRemoval;
	/** Whether an outfall lets the component discharge; without one, collected sewage backs up. */
	outfall: boolean;
	/** kWh each collected m³ costs to lift where the network climbs; 0 for a gravity network. */
	liftEnergy: number;
}

/** Why a building's wastewater is not all disposed of safely. */
export type SanitationCause = "no-outfall" | "below-outfall" | "treatment-full" | "septic-overflow";

/** How one building's wastewater was disposed of. */
export interface BuildingSanitation {
	id: string;
	/**
	 * Share of its wastewater disposed of safely: treated when sewered, absorbed by the ground when
	 * on site. A building with no wastewater is fully served.
	 */
	service: number;
	cause: SanitationCause | null;
}

/** The component's daily flows: every m³ generated ends in exactly one of the four disposals. */
export interface SanitationResult {
	buildings: BuildingSanitation[];
	/** m³ a day of wastewater generated. */
	generated: number;
	/** m³ a day treated and discharged through the outfall. */
	treated: number;
	/** m³ a day collected but discharged through the outfall untreated. */
	untreated: number;
	/** m³ a day soaked into the ground by on-site sanitation. */
	absorbed: number;
	/** m³ a day reaching the surface: failed on-site sanitation, or sewage backing up. */
	overflow: number;
	/** kg a day reaching the receiving water through the outfall, after treatment. */
	outfallLoads: SanitationLoads;
	/** kg a day reaching the surface with the overflow. */
	overflowLoads: SanitationLoads;
	/** kg of nitrogen a day leached into the unconfined aquifer with the absorbed water. */
	aquiferNitrogen: number;
	/** kWh a day spent lifting collected sewage. */
	liftKWh: number;
}

/** Loads with every mass at zero. */
function noLoads(): SanitationLoads {
	return { bod: 0, nitrogen: 0 };
}

/** Adds `share` of `loads` into `into`. */
function addLoads(into: SanitationLoads, loads: SanitationLoads, share: number) {
	into.bod += loads.bod * share;
	into.nitrogen += loads.nitrogen * share;
}

/**
 * Solves one component for a day. Sewered buildings share the treatment capacity in proportion
 * to their flow; flow above capacity leaves untreated, and with no outfall all of it backs up as
 * overflow. Unsewered buildings soak up to their soil's absorption, nothing when the water table
 * lies within `SEPTIC_MIN_DEPTH`, and the rest overflows.
 */
export function solveSanitation(component: SanitationComponent): SanitationResult {
	let result: SanitationResult = {
		buildings: [],
		generated: 0,
		treated: 0,
		untreated: 0,
		absorbed: 0,
		overflow: 0,
		outfallLoads: noLoads(),
		overflowLoads: noLoads(),
		aquiferNitrogen: 0,
		liftKWh: 0,
	};
	let collected = 0;
	for (let building of component.buildings) {
		if (building.sewered) collected += Math.max(0, building.wastewater);
	}
	let treatedShare = 0;
	if (component.outfall && collected > 0) {
		treatedShare = Math.min(1, Math.max(0, component.treatmentCapacity) / collected);
	}
	for (let building of component.buildings) {
		let wastewater = Math.max(0, building.wastewater);
		result.generated += wastewater;
		if (wastewater === 0) {
			result.buildings.push({ id: building.id, service: 1, cause: null });
			continue;
		}
		if (building.sewered) {
			result.buildings.push(disposeSewered(result, building, wastewater, component, treatedShare));
			continue;
		}
		result.buildings.push(disposeOnSite(result, building, wastewater));
	}
	if (component.outfall) result.liftKWh = collected * Math.max(0, component.liftEnergy);
	return result;
}

/** Books a sewered building's flow into `result` and answers its service. */
function disposeSewered(
	result: SanitationResult,
	building: SanitationBuilding,
	wastewater: number,
	component: SanitationComponent,
	treatedShare: number,
): BuildingSanitation {
	if (!component.outfall) {
		result.overflow += wastewater;
		addLoads(result.overflowLoads, building.loads, 1);
		return { id: building.id, service: 0, cause: "no-outfall" };
	}
	let treated = wastewater * treatedShare;
	result.treated += treated;
	result.untreated += wastewater - treated;
	result.outfallLoads.bod +=
		building.loads.bod * (treatedShare * (1 - component.removal.bod) + (1 - treatedShare));
	result.outfallLoads.nitrogen +=
		building.loads.nitrogen *
		(treatedShare * (1 - component.removal.nitrogen) + (1 - treatedShare));
	return {
		id: building.id,
		service: treatedShare,
		cause: treatedShare < 1 ? "treatment-full" : null,
	};
}

/** Books an unsewered building's flow into `result` and answers its service. */
function disposeOnSite(
	result: SanitationResult,
	building: SanitationBuilding,
	wastewater: number,
): BuildingSanitation {
	let capacity =
		building.waterTableDepth < SEPTIC_MIN_DEPTH ? 0 : Math.max(0, building.onSiteAbsorption);
	let absorbed = Math.min(wastewater, capacity);
	let absorbedShare = absorbed / wastewater;
	result.absorbed += absorbed;
	result.overflow += wastewater - absorbed;
	result.aquiferNitrogen += building.loads.nitrogen * absorbedShare;
	addLoads(result.overflowLoads, building.loads, 1 - absorbedShare);
	return {
		id: building.id,
		service: absorbedShare,
		cause: absorbedShare < 1 ? "septic-overflow" : null,
	};
}

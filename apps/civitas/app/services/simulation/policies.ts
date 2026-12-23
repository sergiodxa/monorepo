/**
 * Policies and laws as catalog data: each policy configures one mechanism a system already runs,
 * through named parameters in documented units, and never touches an outcome directly. Opposing
 * policies share a mechanism key, so a game or an experiment switches between them in one step.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ComponentId } from "./opinion";
import type { Power, WorldState } from "./types";

/** A decision a system makes that a government may set by policy. */
export type MechanismKey =
	| "utility-tariffs"
	| "street-utilities"
	| "school-funding"
	| "asset-maintenance"
	| "asset-renewal"
	| "health-coverage"
	| "health-coordination"
	| "health-advances"
	| "health-charges"
	| "grade-progression"
	| "scholarships"
	| "school-transport"
	| "fuel-pricing"
	| "transit-fares"
	| "street-sweeping"
	| "litter-bins"
	| "litter-campaign";

/** How a policy becomes law once institutions apply; every kind takes effect at once today. */
export type Enactment = "decree" | "law" | "constitutional";

/**
 * What residents judge a parameter by, and which way moving it relieves them: the opposition
 * proposes one step that way while they are unhappy with `component`.
 */
export interface ParameterConcern {
	component: ComponentId;
	relief: "raise" | "lower";
	/** At the relieving limit the opposition proposes repealing the policy instead. */
	repealAtLimit?: true;
}

/** One number a policy sets, read by the system named in `readBy`. */
export interface ParameterDefinition {
	unit: string;
	default: number;
	min: number;
	max: number;
	readBy: string;
	/** Values lie on this grid from `min`, so a chamber votes whole steps. */
	step?: number;
	concern?: ParameterConcern;
}

/** A catalog entry. Its id never changes once a save references it; a retired one stays. */
export interface PolicyDefinition {
	id: string;
	key: MechanismKey;
	/** The power whose holder enacts it, over the holder's own territory. */
	power: Power;
	enactment: Enactment;
	parameters: Readonly<Record<string, ParameterDefinition>>;
	/** Kept so saves that hold it load; no government may enact it again. */
	retired?: true;
}

/** A policy a government has in force, with every parameter filled. */
export interface EnactedPolicy {
	policy: string;
	parameters: Record<string, number>;
	/** Minutes since the founding. */
	enactedAt: number;
}

/** Every policy a government has in force, at most one per mechanism. */
export type PolicySet = Partial<Record<MechanismKey, EnactedPolicy>>;

/** Currency units per kWh: the electricity tariff a flat or cross-subsidised scheme bills. */
const ELECTRICITY_TARIFF: ParameterDefinition = {
	unit: "currency/kWh",
	default: 0.18,
	min: 0,
	max: 5,
	readBy: "economy",
};

/** Currency units per m³: the water tariff a flat or cross-subsidised scheme bills. */
const WATER_TARIFF: ParameterDefinition = {
	unit: "currency/m³",
	default: 1.4,
	min: 0,
	max: 20,
	readBy: "economy",
};

/** The catalog, keyed by id. */
export const POLICIES: Readonly<Record<string, PolicyDefinition>> = {
	/**
	 * A tax on each litre households and shops buy, paid to the government that levies it. It
	 * raises the pump price, which speeds the turn to electric cars.
	 */
	"fuel-pricing/tax": {
		id: "fuel-pricing/tax",
		key: "fuel-pricing",
		power: "taxation",
		enactment: "law",
		parameters: {
			perLitre: {
				unit: "currency/litre",
				default: 0.3,
				min: 0,
				max: 3,
				readBy: "economy",
				step: 0.05,
				concern: { component: "affordability", relief: "lower", repealAtLimit: true },
			},
		},
	},
	/**
	 * A subsidy on each litre households and shops buy, paid by the government to the supplier.
	 * It lowers the pump price, which slows the turn to electric cars.
	 */
	"fuel-pricing/subsidy": {
		id: "fuel-pricing/subsidy",
		key: "fuel-pricing",
		power: "taxation",
		enactment: "law",
		parameters: {
			perLitre: { unit: "currency/litre", default: 0.2, min: 0, max: 2, readBy: "economy" },
		},
	},
	/** One fare for every bus ride in the city, which the bus lines' operator collects. */
	"transit-fares/flat": {
		id: "transit-fares/flat",
		key: "transit-fares",
		power: "transportation",
		enactment: "decree",
		parameters: {
			perTrip: {
				unit: "currency/trip",
				default: 0.6,
				min: 0.05,
				max: 5,
				readBy: "transit",
				step: 0.05,
				concern: { component: "affordability", relief: "lower" },
			},
		},
	},
	/** Nobody sweeps the streets; what people drop stays until the wind takes it. */
	"street-sweeping/none": {
		id: "street-sweeping/none",
		key: "street-sweeping",
		power: "urban-services",
		enactment: "decree",
		parameters: {},
	},
	/** Crews sweep the busiest streets a few times a week and clear half of what is dropped. */
	"street-sweeping/basic": {
		id: "street-sweeping/basic",
		key: "street-sweeping",
		power: "urban-services",
		enactment: "decree",
		parameters: {},
	},
	/** Crews sweep every street people walk, often enough to clear what an untaught city drops. */
	"street-sweeping/standard": {
		id: "street-sweeping/standard",
		key: "street-sweeping",
		power: "urban-services",
		enactment: "decree",
		parameters: {},
	},
	/** Crews sweep daily and twice where crowds pass, clearing more than an untaught city drops. */
	"street-sweeping/intensive": {
		id: "street-sweeping/intensive",
		key: "street-sweeping",
		power: "urban-services",
		enactment: "decree",
		parameters: {},
	},
	/** Half the bins foot traffic calls for, so more litter reaches the street. */
	"litter-bins/few": {
		id: "litter-bins/few",
		key: "litter-bins",
		power: "urban-services",
		enactment: "decree",
		parameters: {},
	},
	/** A bin for about every 150 people walking a district. */
	"litter-bins/enough": {
		id: "litter-bins/enough",
		key: "litter-bins",
		power: "urban-services",
		enactment: "decree",
		parameters: {},
	},
	/** Half again as many bins as foot traffic calls for, so less reaches the street. */
	"litter-bins/many": {
		id: "litter-bins/many",
		key: "litter-bins",
		power: "urban-services",
		enactment: "decree",
		parameters: {},
	},
	/** Lessons in schools and campaigns in the street teach residents to keep litter off it, over years. */
	"litter-campaign/on": {
		id: "litter-campaign/on",
		key: "litter-campaign",
		power: "urban-services",
		enactment: "decree",
		parameters: {},
	},
	/** No campaign; residents keep the habit they have, worn down by the litter they live among. */
	"litter-campaign/off": {
		id: "litter-campaign/off",
		key: "litter-campaign",
		power: "urban-services",
		enactment: "decree",
		parameters: {},
	},
	/** Rides cost nothing; the operator pays every line's running cost from its own account. */
	"transit-fares/free": {
		id: "transit-fares/free",
		key: "transit-fares",
		power: "transportation",
		enactment: "decree",
		parameters: {},
	},
	"utility-tariffs/flat": {
		id: "utility-tariffs/flat",
		key: "utility-tariffs",
		power: "infrastructure",
		enactment: "decree",
		parameters: { electricityTariff: ELECTRICITY_TARIFF, waterTariff: WATER_TARIFF },
	},
	"utility-tariffs/cross-subsidy": {
		id: "utility-tariffs/cross-subsidy",
		key: "utility-tariffs",
		power: "infrastructure",
		enactment: "law",
		parameters: {
			electricityTariff: ELECTRICITY_TARIFF,
			waterTariff: WATER_TARIFF,
			householdShare: { unit: "share", default: 0.5, min: 0, max: 1, readBy: "economy" },
			businessMultiplier: { unit: "multiple", default: 1.5, min: 1, max: 5, readBy: "economy" },
		},
	},
	/**
	 * Streets bring a distribution line and a water main along them, at added cost: the rule with
	 * no policy in force. `by-hand` lays the street alone, leaving lines and pipes to the player.
	 */
	"street-utilities/along-streets": {
		id: "street-utilities/along-streets",
		key: "street-utilities",
		power: "transportation",
		enactment: "decree",
		parameters: {},
	},
	"street-utilities/by-hand": {
		id: "street-utilities/by-hand",
		key: "street-utilities",
		power: "transportation",
		enactment: "decree",
		parameters: {},
	},
	/**
	 * Private schools are paid per enrolled student each month, once per student, by the government
	 * holding education over the student's territory. With no policy in force public schools are
	 * paid for through their governments' own budgets and private ones receive nothing.
	 */
	/**
	 * Each month the government pays a school a tier's increment for every pupil whose last exams
	 * reached it: merit from one score, excellence from a higher one.
	 */
	"scholarships/merit-tiers": {
		id: "scholarships/merit-tiers",
		key: "scholarships",
		power: "education",
		enactment: "law",
		parameters: {
			meritScore: { unit: "score", default: 90, min: 40, max: 100, readBy: "education" },
			excellenceScore: { unit: "score", default: 95, min: 40, max: 100, readBy: "education" },
			meritIncrement: {
				unit: "currency/month",
				default: 60,
				min: 0,
				max: 5000,
				readBy: "education",
			},
			excellenceIncrement: {
				unit: "currency/month",
				default: 120,
				min: 0,
				max: 5000,
				readBy: "education",
			},
		},
	},
	/**
	 * School buses paid by the government holding education: pupils reach schools up to the bus
	 * time away, and every km a pupil rides beyond walking reach costs the rate per school day.
	 */
	"school-transport/public-buses": {
		id: "school-transport/public-buses",
		key: "school-transport",
		power: "education",
		enactment: "law",
		parameters: {
			busMinutes: { unit: "minutes", default: 75, min: 40, max: 180, readBy: "education" },
			perPupilKm: { unit: "currency/km", default: 0.25, min: 0, max: 10, readBy: "education" },
		},
	},
	/** School buses the families of the pupils they carry pay for, at the same reach and rate. */
	"school-transport/family-paid": {
		id: "school-transport/family-paid",
		key: "school-transport",
		power: "education",
		enactment: "law",
		parameters: {
			busMinutes: { unit: "minutes", default: 75, min: 40, max: 180, readBy: "education" },
			perPupilKm: { unit: "currency/km", default: 0.25, min: 0, max: 10, readBy: "education" },
		},
	},
	/** Public health posts, centres and hospitals charge nothing; the rule with none in force. */
	"health-charges/free": {
		id: "health-charges/free",
		key: "health-charges",
		power: "healthcare",
		enactment: "law",
		parameters: {},
	},
	/**
	 * Public buildings charge a share of the regulated fee, which brings in money and makes the
	 * uninsured skip some of the non-urgent care they would pay for.
	 */
	"health-charges/copay": {
		id: "health-charges/copay",
		key: "health-charges",
		power: "healthcare",
		enactment: "law",
		parameters: {
			copayShare: {
				unit: "share",
				default: 0.2,
				min: 0.05,
				max: 0.9,
				readBy: "healthcare",
				step: 0.05,
				concern: { component: "clinics", relief: "lower" },
			},
		},
	},
	/** Public buildings charge the whole regulated fee, as private providers do. */
	"health-charges/full-fee": {
		id: "health-charges/full-fee",
		key: "health-charges",
		power: "healthcare",
		enactment: "law",
		parameters: {},
	},
	/** No school buses: pupils reach only the schools within walking time; the rule with none in force. */
	"school-transport/none": {
		id: "school-transport/none",
		key: "school-transport",
		power: "education",
		enactment: "law",
		parameters: {},
	},
	/** No scholarships: the rule with none in force. */
	"scholarships/none": {
		id: "scholarships/none",
		key: "scholarships",
		power: "education",
		enactment: "law",
		parameters: {},
	},
	"school-funding/per-student-payment": {
		id: "school-funding/per-student-payment",
		key: "school-funding",
		power: "education",
		enactment: "law",
		parameters: {
			perStudent: {
				unit: "currency/month",
				default: 180,
				min: 0,
				max: 5000,
				readBy: "education",
				step: 20,
				concern: { component: "schools", relief: "raise" },
			},
		},
	},
	/**
	 * A government funds this share of the maintenance its buildings and roads need each month;
	 * with no budget in force it funds all of it. Underfunded assets wear faster.
	 */
	"asset-maintenance/budget": {
		id: "asset-maintenance/budget",
		key: "asset-maintenance",
		power: "public-spending",
		enactment: "decree",
		parameters: {
			funded: { unit: "share-of-need", default: 1, min: 0, max: 1.5, readBy: "reliability" },
		},
	},
	/** Public buildings worth renovating wait for the player's approval: the rule with none in force. */
	"asset-renewal/on-approval": {
		id: "asset-renewal/on-approval",
		key: "asset-renewal",
		power: "public-spending",
		enactment: "decree",
		parameters: {},
	},
	/** Every public building worth renovating is renovated at once, while the treasury can pay. */
	"asset-renewal/automatic": {
		id: "asset-renewal/automatic",
		key: "asset-renewal",
		power: "public-spending",
		enactment: "decree",
		parameters: {},
	},
	/** Every asset gets all the maintenance it needs: the rule with no budget in force. */
	"asset-maintenance/full": {
		id: "asset-maintenance/full",
		key: "asset-maintenance",
		power: "public-spending",
		enactment: "decree",
		parameters: {},
	},
	/** Schools are paid for only through the budgets of the governments that run them. */
	/**
	 * A public plan pays this share of every charge for care, for every resident, on top of or
	 * before any private plan as the coordination rule says.
	 */
	"health-coverage/universal-public-insurance": {
		id: "health-coverage/universal-public-insurance",
		key: "health-coverage",
		power: "healthcare",
		enactment: "law",
		parameters: {
			benefitShare: { unit: "share", default: 0.7, min: 0, max: 1, readBy: "healthcare" },
		},
	},
	/** Care is paid by private plans and households alone: the rule with no policy in force. */
	"health-coverage/private-plans-only": {
		id: "health-coverage/private-plans-only",
		key: "health-coverage",
		power: "healthcare",
		enactment: "law",
		parameters: {},
	},
	/** The private plan pays first and the public plan tops it up: the rule with none in force. */
	"health-coordination/private-primary": {
		id: "health-coordination/private-primary",
		key: "health-coordination",
		power: "healthcare",
		enactment: "decree",
		parameters: {},
	},
	"health-coordination/public-primary": {
		id: "health-coordination/public-primary",
		key: "health-coordination",
		power: "healthcare",
		enactment: "decree",
		parameters: {},
	},
	"health-coordination/public-only": {
		id: "health-coordination/public-only",
		key: "health-coordination",
		power: "healthcare",
		enactment: "decree",
		parameters: {},
	},
	"health-coordination/private-only": {
		id: "health-coordination/private-only",
		key: "health-coordination",
		power: "healthcare",
		enactment: "decree",
		parameters: {},
	},
	/**
	 * The state pays clinics what households cannot pay at once, and collects it in instalments
	 * capped at a share of disposable income, writing off what is left after a set number of years.
	 */
	"health-advances/recoverable-advances": {
		id: "health-advances/recoverable-advances",
		key: "health-advances",
		power: "healthcare",
		enactment: "law",
		parameters: {
			affordableShare: { unit: "share", default: 0.1, min: 0, max: 0.5, readBy: "healthcare" },
			monthlyInterest: { unit: "share", default: 0, min: 0, max: 0.05, readBy: "healthcare" },
			writeOffYears: { unit: "years", default: 10, min: 1, max: 40, readBy: "healthcare" },
		},
	},
	/** Clinics forgo what households cannot pay: the rule with no policy in force. */
	"health-advances/no-advances": {
		id: "health-advances/no-advances",
		key: "health-advances",
		power: "healthcare",
		enactment: "law",
		parameters: {},
	},
	/** Each required subject must pass on its own for a pupil to move on. */
	"grade-progression/strict": {
		id: "grade-progression/strict",
		key: "grade-progression",
		power: "education",
		enactment: "law",
		parameters: {
			pass: { unit: "score", default: 70, min: 40, max: 90, readBy: "education" },
		},
	},
	/** A pupil's average across subjects decides: the rule with none in force. */
	"grade-progression/compensatory": {
		id: "grade-progression/compensatory",
		key: "grade-progression",
		power: "education",
		enactment: "law",
		parameters: {
			pass: { unit: "score", default: 70, min: 40, max: 90, readBy: "education" },
		},
	},
	/** Every pupil moves on each year, whatever their exams say. */
	"grade-progression/automatic": {
		id: "grade-progression/automatic",
		key: "grade-progression",
		power: "education",
		enactment: "law",
		parameters: {},
	},
	"school-funding/public-provision": {
		id: "school-funding/public-provision",
		key: "school-funding",
		power: "education",
		enactment: "law",
		parameters: {},
	},
};

/** Why a policy's parameters were refused, for the command that named them to explain. */
export interface ParameterProblem {
	parameter: string;
	problem: "unknown-parameter" | "out-of-range" | "off-step";
}

/**
 * Fills a policy's parameters from its defaults and checks every given one against its range.
 * A parameter the policy does not define, or a value that is no finite number in range, is a
 * problem.
 */
export function resolveParameters(
	definition: PolicyDefinition,
	given: Readonly<Record<string, number>> = {},
): { parameters: Record<string, number> } | ParameterProblem {
	for (let parameter of Object.keys(given)) {
		if (!Object.hasOwn(definition.parameters, parameter)) {
			return { parameter, problem: "unknown-parameter" };
		}
	}
	let parameters: Record<string, number> = {};
	for (let [parameter, range] of Object.entries(definition.parameters)) {
		let value = Object.hasOwn(given, parameter) ? given[parameter] : range.default;
		if (typeof value !== "number" || !Number.isFinite(value)) {
			return { parameter, problem: "out-of-range" };
		}
		if (value < range.min || value > range.max) return { parameter, problem: "out-of-range" };
		if (!onStep(range, value)) return { parameter, problem: "off-step" };
		parameters[parameter] = value;
	}
	return { parameters };
}

/** Whether `value` lies on the parameter's grid of whole steps from its minimum. */
function onStep(range: ParameterDefinition, value: number): boolean {
	if (range.step === undefined) return true;
	let steps = (value - range.min) / range.step;
	return Math.abs(steps - Math.round(steps)) < 1e-6;
}

/**
 * The value one step from `from` in the direction that relieves the parameter's concern, on its
 * grid and within its range; `"repeal"` at the limit when the concern asks for it, and null when
 * the parameter carries no concern or step, or sits at its limit.
 */
export function reliefStep(range: ParameterDefinition, from: number): number | "repeal" | null {
	let { concern, step } = range;
	if (concern === undefined || step === undefined) return null;
	let moved = concern.relief === "raise" ? from + step : from - step;
	let to = Math.min(range.max, Math.max(range.min, moved));
	to = Math.round((range.min + Math.round((to - range.min) / step) * step) * 1e6) / 1e6;
	if (to !== from) return to;
	return concern.repealAtLimit === true ? "repeal" : null;
}

/** The parts of a world that say who governs a territory and what they enacted. */
type GovernedState = Pick<WorldState, "governments" | "territories">;

/**
 * The policy in force for `key` over a territory: from the innermost government over it, or
 * over one of its ancestors, that holds the policy's power and has enacted one. A local policy
 * thereby overrides a national one, and null means none applies, so the caller uses the
 * scenario's own rule.
 */
export function policyFor(
	state: GovernedState,
	territory: string,
	key: MechanismKey,
): (EnactedPolicy & { government: string; definition: PolicyDefinition }) | null {
	let current: string | null = territory;
	while (current !== null) {
		for (let government of Object.values(state.governments)) {
			if (government.jurisdiction !== current) continue;
			let enacted = government.policies[key];
			if (enacted === undefined) continue;
			let definition = POLICIES[enacted.policy];
			if (definition === undefined || !government.powers.includes(definition.power)) continue;
			return { ...enacted, government: government.id, definition };
		}
		current = state.territories[current]?.parent ?? null;
	}
	return null;
}

/** The two metered utilities a tariff prices. */
export type Utility = "electricity" | "water";

/**
 * What one unit of a utility costs `account` in a territory, in currency units: the scenario's
 * tariff when no policy applies, the policy's tariff under a flat scheme, and under a
 * cross-subsidy a share of it for households and a multiple of it for businesses.
 */
export function utilityTariff(
	state: GovernedState & Pick<WorldState, "config" | "city">,
	territory: string,
	account: string,
	utility: Utility,
): number {
	let prices = state.config.prices;
	let scenario = utility === "electricity" ? prices.electricityTariff : prices.waterTariff;
	let policy = policyFor(state, territory, "utility-tariffs");
	if (policy === null) return scenario;
	let tariff = policy.parameters[`${utility}Tariff`] ?? scenario;
	if (policy.policy !== "utility-tariffs/cross-subsidy") return tariff;
	if (account === state.city.households) return tariff * (policy.parameters.householdShare ?? 1);
	if (account === state.city.businesses)
		return tariff * (policy.parameters.businessMultiplier ?? 1);
	return tariff;
}

/**
 * Enacts each catalog policy in `ids` at its default parameters for the innermost government
 * over `territory` that holds the policy's power, as a scenario does at founding. An id with no
 * holder is left unenacted, so every key without one reads its catalog default.
 */
export function enactAtFounding(
	state: GovernedState,
	territory: string,
	ids: ReadonlyArray<string>,
): void {
	for (let id of ids) {
		let definition = POLICIES[id];
		if (definition === undefined) continue;
		let holder = powerHolder(state, territory, definition.power);
		let resolved = resolveParameters(definition);
		if (holder === undefined || !("parameters" in resolved)) continue;
		holder.policies[definition.key] = { policy: id, parameters: resolved.parameters, enactedAt: 0 };
	}
}

/** The innermost government over `territory`, or over one of its ancestors, holding `power`. */
function powerHolder(
	state: GovernedState,
	territory: string,
	power: Power,
): WorldState["governments"][string] | undefined {
	let current: string | null = territory;
	while (current !== null) {
		let jurisdiction = current;
		let holder = Object.values(state.governments)
			.filter((government) => government.jurisdiction === jurisdiction)
			.find((government) => government.powers.includes(power));
		if (holder !== undefined) return holder;
		current = state.territories[current]?.parent ?? null;
	}
	return undefined;
}

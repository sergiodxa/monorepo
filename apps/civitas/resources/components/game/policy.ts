/**
 * The policies panel's words and form reading: each mechanism the player can set, its
 * alternative policies in plain language, and the enact or repeal command a submitted form
 * makes. The engine owns the catalog, the ranges and every check.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Command } from "~/app/services/simulation/commands";
import type {
	EnactedPolicy,
	MechanismKey,
	ParameterDefinition,
	PolicyDefinition,
} from "~/app/services/simulation/policies";

import { POLICIES } from "~/app/services/simulation/policies";

/** Each mechanism's name on the panel. */
export const MECHANISM_NAMES: Readonly<Record<MechanismKey, string>> = {
	"utility-tariffs": "Utility tariffs",
	"street-utilities": "Utilities along streets",
	"school-funding": "School funding",
};

/** Each policy as the panel offers it, by policy id. */
export const POLICY_COPY: Readonly<Record<string, { name: string; description: string }>> = {
	"utility-tariffs/flat": {
		name: "Flat tariff",
		description: "Everyone pays the same price per kWh of electricity and m³ of water.",
	},
	"utility-tariffs/cross-subsidy": {
		name: "Cross-subsidy",
		description:
			"Households pay a share of the price and businesses a multiple of it, so homes are billed less.",
	},
	"street-utilities/along-streets": {
		name: "Along every street",
		description:
			"Every new street also lays a power line and a water main, at added cost. This is the rule when nothing is in force. Takes effect once streets carry utility networks.",
	},
	"street-utilities/by-hand": {
		name: "Laid by hand",
		description:
			"Streets are laid bare, and you lay power lines and water pipes yourself. Takes effect once streets carry utility networks.",
	},
	"school-funding/per-student-payment": {
		name: "Pay private schools per student",
		description:
			"Each month the city pays private schools a set amount for every pupil they enrol, once per pupil. Public schools stay paid for through the city's budget.",
	},
	"school-funding/public-provision": {
		name: "Public schools only",
		description:
			"Schools are paid for through the budgets of the governments that run them; private schools receive nothing. This is the rule when nothing is in force.",
	},
};

/** Each parameter's label, by parameter name. */
export const PARAMETER_LABELS: Readonly<Record<string, string>> = {
	electricityTariff: "Electricity price",
	waterTariff: "Water price",
	householdShare: "Households pay",
	businessMultiplier: "Businesses pay",
	perStudent: "Per pupil each month",
};

/** A mechanism and the policies a government can choose for it, in catalog order. */
export interface Mechanism {
	key: MechanismKey;
	policies: PolicyDefinition[];
}

/** Every mechanism with at least one policy still offered; retired policies stay out. */
export function mechanisms(): Mechanism[] {
	let grouped = new Map<MechanismKey, PolicyDefinition[]>();
	for (let policy of Object.values(POLICIES)) {
		if (policy.retired === true) continue;
		grouped.set(policy.key, [...(grouped.get(policy.key) ?? []), policy]);
	}
	return [...grouped].map(([key, policies]) => ({ key, policies }));
}

/** A parameter's field scale: shares in percent, everything else as the engine stores it. */
export function parameterScale(parameter: ParameterDefinition): number {
	return parameter.unit === "share" ? 100 : 1;
}

/** The unit after a parameter's field. */
export function parameterUnit(parameter: ParameterDefinition): string {
	if (parameter.unit === "share") return "% of the price";
	if (parameter.unit === "multiple") return "× the price";
	if (parameter.unit === "currency/kWh") return "$ per kWh";
	if (parameter.unit === "currency/m³") return "$ per m³";
	return parameter.unit;
}

/** A policy's name on the panel, or its id where none is written. */
export function policyName(id: string): string {
	return POLICY_COPY[id]?.name ?? id;
}

/** The closed line of a mechanism: what is in force, or that none is. */
export function inForceLine(enacted: EnactedPolicy | undefined): string {
	return enacted === undefined ? "None in force" : `In force: ${policyName(enacted.policy)}`;
}

/**
 * The command a submitted policy form makes for `actor`: a repeal when the repeal button sent
 * it, otherwise an enactment of the chosen policy with the parameters it shows. Null when the
 * form names no policy.
 */
export function readPolicyCommand(
	form: FormData,
	intent: string | null,
	actor: string,
): Command | null {
	let key = form.get("mechanism");
	if (intent === "repeal" && typeof key === "string") {
		return { type: "repeal-policy", actor, key: key as MechanismKey };
	}
	let id = form.get("policy");
	let policy = typeof id === "string" ? POLICIES[id] : undefined;
	if (policy === undefined) return null;
	let parameters: Record<string, number> = {};
	for (let [name, parameter] of Object.entries(policy.parameters)) {
		let raw = form.get(`${policy.id}:${name}`);
		if (typeof raw !== "string" || raw === "") continue;
		parameters[name] = Number(raw) / parameterScale(parameter);
	}
	return { type: "enact-policy", actor, policy: policy.id, parameters };
}

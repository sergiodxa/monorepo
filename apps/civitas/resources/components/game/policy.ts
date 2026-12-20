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

import type { Locale } from "./language";

import { messageOr } from "./names";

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

/** A mechanism's name, or its key until a bundle names it. */
export function mechanismName(locale: Locale, key: string): string {
	return messageOr(locale, `policies.mechanisms.${key}`, key);
}

/** Where a policy's copy sits in the bundles: under its mechanism, by its own name. */
function policyKey(id: string): string {
	return `policies.catalog.${id.replace("/", ".")}`;
}

/** A policy's name, or its id until a bundle names it. */
export function policyName(locale: Locale, id: string): string {
	return messageOr(locale, `${policyKey(id)}.name`, id);
}

/** What a policy does, or nothing until a bundle says so. */
export function policyDescription(locale: Locale, id: string): string {
	return messageOr(locale, `${policyKey(id)}.description`, "");
}

/** A parameter's label, or its name until a bundle names it. */
export function parameterLabel(locale: Locale, name: string): string {
	return messageOr(locale, `policies.parameters.${name}`, name);
}

/** The unit after a parameter's field, or the engine's unit until a bundle words it. */
export function parameterUnit(locale: Locale, parameter: ParameterDefinition): string {
	return messageOr(locale, `policies.units.${parameter.unit}`, parameter.unit);
}

/** The closed line of a mechanism: what is in force, or that none is. */
export function inForceLine(locale: Locale, enacted: EnactedPolicy | undefined): string {
	if (enacted === undefined) return locale.t("policies.noneInForce");
	return locale.t("policies.inForce", { policy: policyName(locale, enacted.policy) });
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

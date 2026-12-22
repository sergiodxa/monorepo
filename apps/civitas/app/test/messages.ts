/**
 * Checks a message against the engine's catalogue, for tests of anything that tells a player
 * something: it must carry exactly the parameters its entry lists, each a raw value of its kind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Message, ParamKind } from "~/app/services/simulation/messages";

import { MESSAGES } from "~/app/services/simulation/messages";

/** The kinds whose values are strings; every other kind but `buildings` is a finite number. */
const STRING_KINDS: ReadonlySet<ParamKind> = new Set<ParamKind>([
	"zone",
	"utility",
	"careKind",
	"building",
	"account",
	"reason",
	"government",
	"power",
	"tax",
	"policy",
	"name",
]);

/** What is wrong with `sent` against the catalogue; empty when it conforms. */
export function nonconformities(sent: Message): string[] {
	let kinds = MESSAGES[sent.id] as Record<string, ParamKind> | undefined;
	if (kinds === undefined) return [`${sent.id} is not in the catalogue`];
	let params = sent.params as Record<string, unknown>;
	let found: string[] = [];
	let expected = Object.keys(kinds).sort().join(",");
	if (Object.keys(params).sort().join(",") !== expected) {
		found.push(`${sent.id} carries ${Object.keys(params).join(",")}, not ${expected}`);
	}
	for (let [param, kind] of Object.entries(kinds)) {
		let value = params[param];
		let ok = holds(kind, value);
		if (!ok) found.push(`${sent.id}.${param} holds ${JSON.stringify(value)}, not a ${kind}`);
	}
	return found;
}

/** Whether `value` is a raw value of `kind`. */
function holds(kind: ParamKind, value: unknown): boolean {
	if (STRING_KINDS.has(kind)) return typeof value === "string";
	if (kind === "buildings") {
		return (
			typeof value === "object" &&
			value !== null &&
			Object.values(value).every((count) => Number.isInteger(count))
		);
	}
	return typeof value === "number" && Number.isFinite(value);
}

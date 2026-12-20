/**
 * The road inspector's form reading: which command a submitted segment form makes, by the
 * button that sent it. Tolls are typed in currency units and sent in centavos; the engine
 * checks every value and owns the rules for who may change a road.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Command } from "~/app/services/simulation/commands";

import { toCentavos } from "~/app/services/simulation/money";

/** A field's text, or an empty string when the form left it out. */
function field(form: FormData, name: string): string {
	let value = form.get(name);
	return typeof value === "string" ? value : "";
}

/**
 * The command a segment form makes for `actor`: an upgrade, a toll, clearing the toll, or a
 * transfer, by the submitting button's `intent`. Null for an intent the form should not send.
 */
export function readRoadCommand(
	form: FormData,
	intent: string | null,
	actor: string,
): Command | null {
	let segment = field(form, "segment");
	if (intent === "upgrade") {
		return { type: "upgrade-road", actor, segment, design: field(form, "design") };
	}
	if (intent === "toll") {
		let toll = {
			car: toCentavos(Number(field(form, "car"))),
			truck: toCentavos(Number(field(form, "truck"))),
		};
		return { type: "set-road-toll", actor, segment, toll };
	}
	if (intent === "clear-toll") return { type: "set-road-toll", actor, segment, toll: null };
	if (intent === "transfer")
		return { type: "transfer-road", actor, segment, to: field(form, "to") };
	return null;
}

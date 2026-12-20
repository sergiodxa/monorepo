/**
 * The engine's catalogue in the player's language: every id the engine can send has a sentence,
 * and a refusal reads with its figures formatted and its government named.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { MESSAGE_IDS, message } from "~/app/services/simulation/messages";

import { messageKey, say } from "./engine-messages";
import { localeFor } from "./language";
import { hasMessage } from "./names";

const NAMES = {
	governments: { "g-city": { name: "Ciudad Norte" } },
	accounts: {},
};

test("words every message the engine can send", () => {
	let missing = MESSAGE_IDS.filter((id) => !hasMessage(messageKey(id)));

	expect(missing).toEqual([]);
});

test("writes a refusal with its money formatted and its government named", () => {
	let refusal = message("command.insufficient-funds", {
		government: "g-city",
		balance: 12_000_00,
		cost: 45_000_00,
	});

	expect(say(localeFor("en"), NAMES, refusal)).toBe(
		"Ciudad Norte has $12,000 and this costs $45,000.",
	);
	expect(say(localeFor("es"), NAMES, refusal)).toBe(
		"Ciudad Norte tiene $\u00a012.000 y esto cuesta $\u00a045.000.",
	);
});

test("writes a load in the unit of its utility", () => {
	let report = message("utility.isolated", {
		utility: "water",
		network: 2,
		demand: 120,
		available: 80,
		served: 0.5,
	});

	expect(say(localeFor("es"), NAMES, report)).toBe(
		"Agua en la red aislada 2: 120 m³ por día pedidos, 80 m³ por día disponibles, 50% cubierto.",
	);
});
